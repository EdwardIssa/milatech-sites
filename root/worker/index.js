// milatech-root worker entry (2026-12-11).
//
// The site is static assets. This script exists for exactly one route:
//   POST /api/liquor-leads   free intake forms on /liquor-licenses
// Everything else is handed straight back to the static assets, so pages,
// _headers and _redirects behave exactly as they did when this worker was
// assets-only.
//
// Why: the forms used to POST to api.owed.milatech.tech/enterprise-leads.
// Owed was shut down 2026-12-08 and that API now returns 410 Gone, so every
// free seller, county-report and broker lead fell back to a mailto link.
// Leads now land durably in D1 (milatech-leads.liquor_leads) on the same
// origin, which also removes api.owed.milatech.tech from the CSP.
//
// Email notification: if a RESEND_API_KEY secret is set on THIS worker, each
// stored lead is also emailed to edward@milatech.tech and the row is marked
// notified=1. No key is set as of 2026-12-11 (the old key lives, unreadable,
// inside the shut-down owed-api worker), so storage is the system of record
// and a failed or absent email never loses a lead.

const ALLOWED_ORIGINS = new Set([
  "https://milatech.tech",
  "https://www.milatech.tech",
]);
const KINDS = new Set(["report", "sell", "broker"]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_BODY_BYTES = 16384;
const MAX_PER_IP_PER_HOUR = 5;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function clean(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function notify(env, lead, id) {
  if (!env.RESEND_API_KEY) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Mila Tech <edward@milatech.tech>",
        to: ["edward@milatech.tech"],
        reply_to: lead.email,
        subject: `Liquor lead (${lead.kind}) - ${lead.name}`,
        text: [
          `New ${lead.kind} lead #${id} from milatech.tech/liquor-licenses`,
          "",
          `Name: ${lead.name}`,
          `Email: ${lead.email}`,
          `Company: ${lead.company || "-"}`,
          "",
          lead.message,
        ].join("\n"),
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function handleLead(request, env) {
  const origin = request.headers.get("Origin") || "";
  if (!ALLOWED_ORIGINS.has(origin)) return json({ error: "Forbidden origin." }, 403);

  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > MAX_BODY_BYTES) return json({ error: "Request too large." }, 413);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON." }, 400);
  }
  if (!body || typeof body !== "object") return json({ error: "Invalid request." }, 400);

  // Honeypot: real visitors never see the website field. Answer like a
  // success and store nothing, so bots learn nothing.
  if (clean(body.website, 200)) return json({ ok: true }, 201);

  const lead = {
    kind: clean(body.kind, 20),
    company: clean(body.company, 200) || null,
    name: clean(body.name, 120),
    email: clean(body.email, 254).toLowerCase(),
    segment: clean(body.segment, 40) || null,
    message: clean(body.message, 4000),
  };
  if (!KINDS.has(lead.kind)) return json({ error: "Unknown form." }, 400);
  if (!lead.name || !lead.message) return json({ error: "Name and details are required." }, 400);
  if (!EMAIL_RE.test(lead.email)) return json({ error: "A valid email is required." }, 400);

  const ip = request.headers.get("CF-Connecting-IP") || "";
  const ipHash = ip ? await sha256Hex(`milatech-liquor:${ip}`) : null;
  if (ipHash) {
    const recent = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM liquor_leads WHERE ip_hash = ? AND created_at >= datetime('now', '-1 hour')"
    ).bind(ipHash).first();
    if (recent && recent.n >= MAX_PER_IP_PER_HOUR) {
      return json({ error: "Too many requests. Please email edward@milatech.tech instead." }, 429);
    }
  }

  const res = await env.DB.prepare(
    "INSERT INTO liquor_leads (kind, company, name, email, segment, message, ip_hash, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  ).bind(
    lead.kind, lead.company, lead.name, lead.email, lead.segment, lead.message,
    ipHash, clean(request.headers.get("User-Agent") || "", 300) || null
  ).run();
  const id = res.meta.last_row_id;

  if (await notify(env, lead, id)) {
    await env.DB.prepare("UPDATE liquor_leads SET notified = 1 WHERE id = ?").bind(id).run();
  }
  return json({ ok: true, id }, 201);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/liquor-leads") {
      if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
      try {
        return await handleLead(request, env);
      } catch {
        // The page shows its mailto fallback on any non-2xx, so a storage
        // failure is loud for the visitor instead of silently losing a lead.
        return json({ error: "Lead storage unavailable." }, 503);
      }
    }
    return env.ASSETS.fetch(request);
  },
};
