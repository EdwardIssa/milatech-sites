// Mila Audio app: Web Audio trimmer, all local, zero network calls for tool ops.
(function(){
const $=id=>document.getElementById(id); const app=$('app');
  /* Buyer-source capture (2026-12-18): first-touch referrer HOST + utm_* from the landing
     URL, plus a random per-session id, kept in sessionStorage only (no cookie, no IP,
     no full referrer URL). session_id rides to Stripe as client_reference_id via /buy. */
  var mtSrc = (function(){
    var out = { referrer_host: null, utm_source: null, utm_medium: null, utm_campaign: null, session_id: null };
    try {
      var ss = window.sessionStorage;
      var sid = null;
      try { sid = ss.getItem('mt_sid'); } catch (_) {}
      if (!sid || !/^[A-Za-z0-9_-]{8,80}$/.test(sid) || sid.indexOf('aud_') !== 0) {
        var hex = '';
        if (window.crypto && crypto.getRandomValues) { var b = new Uint8Array(16); crypto.getRandomValues(b); for (var i = 0; i < b.length; i++) hex += ('0' + b[i].toString(16)).slice(-2); }
        else { for (var j = 0; j < 32; j++) hex += '0123456789abcdef'[Math.floor(Math.random() * 16)]; }
        sid = 'aud_' + hex;
        try { ss.setItem('mt_sid', sid); } catch (_) {}
      }
      out.session_id = sid;
      var stored = null;
      try { stored = JSON.parse(ss.getItem('mt_src') || 'null'); } catch (_) {}
      if (stored && typeof stored === 'object') {
        out.referrer_host = stored.referrer_host || null;
        out.utm_source = stored.utm_source || null;
        out.utm_medium = stored.utm_medium || null;
        out.utm_campaign = stored.utm_campaign || null;
      } else {
        try { if (document.referrer) { var rh = new URL(document.referrer).hostname; if (rh && rh !== location.hostname) out.referrer_host = rh; } } catch (_) {}
        try {
          var q = new URLSearchParams(location.search);
          out.utm_source = q.get('utm_source') || null;
          out.utm_medium = q.get('utm_medium') || null;
          out.utm_campaign = q.get('utm_campaign') || null;
        } catch (_) {}
        try { ss.setItem('mt_src', JSON.stringify({ referrer_host: out.referrer_host, utm_source: out.utm_source, utm_medium: out.utm_medium, utm_campaign: out.utm_campaign })); } catch (_) {}
        try { if (out.referrer_host) ss.setItem('mt_ref', out.referrer_host); } catch (_) {}
        try { if (out.utm_source || out.utm_medium || out.utm_campaign) ss.setItem('mt_utm', JSON.stringify({ utm_source: out.utm_source, utm_medium: out.utm_medium, utm_campaign: out.utm_campaign })); } catch (_) {}
      }
    } catch (_) {}
    return out;
  })();
  function mtrack(e){ try { var b = JSON.stringify({ e: e, p: location.pathname, referrer_host: mtSrc.referrer_host, utm_source: mtSrc.utm_source, utm_medium: mtSrc.utm_medium, utm_campaign: mtSrc.utm_campaign, session_id: mtSrc.session_id }); if (navigator.sendBeacon) { navigator.sendBeacon('/api/event', new Blob([b], { type: 'text/plain' })); } else { fetch('/api/event', { method: 'POST', body: b, headers: { 'content-type': 'text/plain' }, keepalive: true }).catch(function(){}); } } catch (_) {} }
  document.addEventListener('click', function(e){ var el = e.target; while (el && el !== document) { if (el.tagName === 'A') { var h = el.getAttribute('href') || ''; var isBuy = false; try { isBuy = el.pathname === '/buy'; } catch (_) {} if (!isBuy) isBuy = (h === '/buy' || h.slice(-4) === '/buy'); if (isBuy) { mtrack('pro_clicked'); if (mtSrc.session_id) { try { el.setAttribute('href', '/buy?client_reference_id=' + encodeURIComponent(mtSrc.session_id)); } catch (_) {} } } break; } el = el.parentNode; } });
  var fnlStarted = false, fnlProSeen = false;
  function fnlStart(){ if (fnlStarted) return; fnlStarted = true; mtrack('tool_started'); }
  function fnlProViewed(){ if (fnlProSeen) return; fnlProSeen = true; mtrack('pro_viewed'); }
  (function(){ var t = document.querySelector('.ticks'); if (t && 'IntersectionObserver' in window) { var o = new IntersectionObserver(function(es){ es.forEach(function(en){ if (en.isIntersecting) { fnlProViewed(); o.disconnect(); } }); }, { threshold: 0.35 }); o.observe(t); } })();

if(!app) return;
let AC=null, buf=null, srcNode=null, fileName='audio';
const isPro=()=>!!localStorage.getItem(window.LS_PREFIX+'_pro_key');
function err(m){const e=$('err'); if(m){e.textContent=m;e.hidden=false}else e.hidden=true}
function status(m){$('status').textContent=m||''}
  /* Completion-moment Pro panel (2026-12-18): shown after the free output is delivered,
     unlocks verbatim from /pro, suppressed for Pro users. */
  var fnlPanel = document.createElement('div');
  fnlPanel.className = 'fnl-panel'; fnlPanel.hidden = true; fnlPanel.setAttribute('role', 'status');
  fnlPanel.innerHTML = '<button type="button" class="fnl-x" aria-label="Close">&times;</button>' +
    '<p class="fnl-title">Your audio export is ready.</p>' +
    '<p class="fnl-sub">Mila Audio Pro adds:</p>' +
    '<ul class="ticks fnl-list"><li>Batch trimming: trim many files in one session and download them as a ZIP</li><li>Precision pack: silence detection and removal, split by silence with segment export</li><li>Saved presets for ringtones, podcast clips and voice memos, plus multi-segment export</li><li>No ads on any page</li></ul>' +
    '<p class="fnl-price">Pro is a one-time $9.</p>' +
    '<div class="fnl-row"><a class="btn primary fnl-buy" href="/buy">Get Pro</a><button type="button" class="btn fnl-again">Make another</button></div>';
  if (app.parentNode) app.parentNode.insertBefore(fnlPanel, app.nextSibling);
  fnlPanel.querySelector('.fnl-x').addEventListener('click', function(){ fnlPanel.hidden = true; });
  fnlPanel.querySelector('.fnl-again').addEventListener('click', function(){ fnlPanel.hidden = true; window.scrollTo({ top: app.offsetTop - 70, behavior: 'smooth' }); var ff = document.getElementById('file'); if (ff) ff.focus(); });
  function fnlComplete(){
    mtrack('tool_completed');
    if (isPro()) return;
    fnlPanel.hidden = false;
    fnlProViewed();
    try { fnlPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
  }

app.addEventListener('input', fnlStart);
app.addEventListener('change', fnlStart);

function ctx(){ if(!AC) AC=new (window.AudioContext||window.webkitAudioContext)(); return AC; }
function draw(){ const cv=$('wave'); if(!cv||!buf) return; const g=cv.getContext('2d'); g.clearRect(0,0,cv.width,cv.height); const d=buf.getChannelData(0), step=Math.max(1,Math.floor(d.length/cv.width)); g.fillStyle='#7dd3fc'; const s=parseFloat($('start').value)||0, e=parseFloat($('end').value)||buf.duration; for(let x=0;x<cv.width;x++){let p=0; for(let i=0;i<step;i++){const a=Math.abs(d[x*step+i]||0); if(a>p)p=a} const t=x/cv.width*buf.duration; g.globalAlpha=(t>=s&&t<=e)?1:0.3; const h=Math.max(1,p*cv.height); g.fillRect(x,(cv.height-h)/2,1,h);} g.globalAlpha=1; }
async function loadFile(f){ if(!f) return; try{ const ab=await f.arrayBuffer(); buf=await ctx().decodeAudioData(ab); fileName=f.name.replace(/\.[^.]+$/,''); $('start').value='0'; $('end').value=buf.duration.toFixed(3); status('Loaded '+f.name+' - '+buf.duration.toFixed(2)+'s, '+buf.sampleRate+' Hz'); draw(); err(''); }catch(e){ err('Could not decode that file in this browser: '+e.message) } }
$('file').addEventListener('change',e=>loadFile(e.target.files[0]));
['start','end'].forEach(id=>$(id).addEventListener('input',draw));
function region(){ const r=clampRegion(parseFloat($('start').value)||0, parseFloat($('end').value)||0, buf?buf.duration:0); return r; }
function renderRegion(r){ return renderBuf(buf, r); }
function renderBuf(buf, r){ const sr=buf.sampleRate, len=Math.max(1,Math.round((r.end-r.start)*sr)); const off=new OfflineAudioContext(buf.numberOfChannels,len,sr); const s=off.createBufferSource(); s.buffer=buf; const g=off.createGain(); const fi=parseFloat($('fadein').value)||0, fo=parseFloat($('fadeout').value)||0, dur=r.end-r.start; const t0=off.currentTime; if(fi>0){g.gain.setValueAtTime(0,t0); g.gain.linearRampToValueAtTime(1,t0+Math.min(fi,dur));} if(fo>0){g.gain.setValueAtTime(1,t0+Math.max(0,dur-fo)); g.gain.linearRampToValueAtTime(0,t0+dur);} s.connect(g); g.connect(off.destination); s.start(0,r.start,dur); return off.startRendering().then(b=>{ if($('norm').checked){ let peak=0; for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c); for(let i=0;i<d.length;i++){const a=Math.abs(d[i]); if(a>peak)peak=a}} if(peak>0){const f=0.89/peak; for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c); for(let i=0;i<d.length;i++)d[i]*=f}} } return b; }); }
function dl(blob,name){ const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); fnlComplete(); }
const CRC_T=(()=>{const t=new Int32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c}return t})();
function crc32(d){let c=0xFFFFFFFF;for(let i=0;i<d.length;i++)c=CRC_T[(c^d[i])&0xFF]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function zipStore(files){ const enc=new TextEncoder(); let off=0; const chunks=[], central=[];
 for(const f of files){ const nb=enc.encode(f.name); const crc=crc32(f.data); const lh=new DataView(new ArrayBuffer(30)); lh.setUint32(0,0x04034b50,true); lh.setUint16(4,20,true); lh.setUint16(6,0x0800,true); lh.setUint32(14,crc,true); lh.setUint32(18,f.data.length,true); lh.setUint32(22,f.data.length,true); lh.setUint16(26,nb.length,true); chunks.push(new Uint8Array(lh.buffer),nb,f.data); const ch=new DataView(new ArrayBuffer(46)); ch.setUint32(0,0x02014b50,true); ch.setUint16(4,20,true); ch.setUint16(6,20,true); ch.setUint16(8,0x0800,true); ch.setUint32(16,crc,true); ch.setUint32(20,f.data.length,true); ch.setUint32(24,f.data.length,true); ch.setUint16(28,nb.length,true); ch.setUint32(42,off,true); central.push(new Uint8Array(ch.buffer),nb); off+=30+nb.length+f.data.length; }
 let csize=0; for(const c of central)csize+=c.length; const end=new DataView(new ArrayBuffer(22)); end.setUint32(0,0x06054b50,true); end.setUint16(8,files.length,true); end.setUint16(10,files.length,true); end.setUint32(12,csize,true); end.setUint32(16,off,true); return new Blob([...chunks,...central,new Uint8Array(end.buffer)],{type:'application/zip'}); }
async function bufToWavBytes(b){ const ch=[]; for(let c=0;c<b.numberOfChannels;c++) ch.push(b.getChannelData(c)); return encodeWAV(ch,b.sampleRate); }
function wavBlob(b){ const ch=[]; for(let c=0;c<b.numberOfChannels;c++) ch.push(b.getChannelData(c)); return new Blob([encodeWAV(ch,b.sampleRate)],{type:'audio/wav'}); }
async function exportFmt(fmt){ if(!buf){err('Open an audio file first.');return} err(''); const b=await renderRegion(region()); if(fmt==='wav'){ dl(wavBlob(b), fileName+'-trimmed.wav'); status('Exported WAV'); return; }
 if(fmt==='mp3'){ try{ if(!(window.lamejs||window.Lamejs)){ await new Promise((res,rej)=>{const s=document.createElement('script'); s.src='https://cdn.jsdelivr.net/npm/@breezystack/lamejs@1.2.7/dist/lamejs.iife.js'; s.onload=res; s.onerror=rej; document.head.appendChild(s);}); }
   const L=(window.lamejs||window.Lamejs); if(!L||!L.Mp3Encoder) throw new Error('MP3 encoder unavailable');
   const enc=new L.Mp3Encoder(Math.min(2,b.numberOfChannels), b.sampleRate, 192); const parts=[]; const Lch=b.getChannelData(0), Rch=b.numberOfChannels>1?b.getChannelData(1):Lch; const to16=d=>{const o=new Int16Array(d.length); for(let i=0;i<d.length;i++){const x=Math.max(-1,Math.min(1,d[i])); o[i]=x<0?x*32768:x*32767} return o}; const li=to16(Lch), ri=to16(Rch); for(let i=0;i<li.length;i+=1152){ const part=enc.encodeBuffer(li.subarray(i,i+1152), ri.subarray(i,i+1152)); if(part.length) parts.push(new Uint8Array(part)); } const end=enc.flush(); if(end.length) parts.push(new Uint8Array(end)); dl(new Blob(parts,{type:'audio/mpeg'}), fileName+'-trimmed.mp3'); status('Exported MP3'); }catch(e){ err('MP3 export failed in this browser ('+e.message+'). WAV export works and is lossless.'); } } }
function gate(){ if(isPro()) return true; err('That is a Pro feature. Pro is a one-time $9 at /pro - no subscription.'); status(''); return false; }
document.querySelectorAll('[data-act]').forEach(btn=>btn.addEventListener('click',async()=>{
 const act=btn.dataset.act; fnlStart();
 if(act==='stop'){ if(srcNode){try{srcNode.stop()}catch(e){} srcNode=null} return; }
 if(!buf && !['preset-load'].includes(act)){ err('Open an audio file first.'); return; }
 if(act==='play'){ const ac=ctx(); if(srcNode){try{srcNode.stop()}catch(e){}} srcNode=ac.createBufferSource(); srcNode.buffer=buf; srcNode.connect(ac.destination); const r=region(); srcNode.start(0,r.start,Math.max(0.01,r.end-r.start)); return; }
 if(act==='wav') return exportFmt('wav');
 if(act==='mp3') return exportFmt('mp3');
 if(act==='silence'){ if(!gate())return; const d=buf.getChannelData(0); const sil=detectSilences(d,buf.sampleRate); $('segments').innerHTML='<p>Silences found: '+sil.length+'</p>'+sil.map(s=>'<p>'+formatTime(s.start)+' - '+formatTime(s.end)+'</p>').join(''); status('Silence detection done'); return; }
 if(act==='split'){ if(!gate())return; const d=buf.getChannelData(0); const sil=detectSilences(d,buf.sampleRate); const segs=splitBySilence(buf.duration,sil); $('segments').innerHTML=segs.map((s,i)=>'<p>Segment '+(i+1)+': '+formatTime(s.start)+' - '+formatTime(s.end)+'</p>').join(''); status('Rendering '+segs.length+' segments...'); const out=[]; for(let i=0;i<segs.length;i++){ const rb=await renderBuf(buf,segs[i]); out.push({name:fileName+'-segment-'+(i+1)+'.wav', data:await bufToWavBytes(rb)}); } if(out.length){ dl(zipStore(out), fileName+'-segments.zip'); status(segs.length+' segments exported in '+fileName+'-segments.zip'); } return; }
 if(act==='batch'){ if(!gate())return; const files=[...$('batchfiles').files]; if(!files.length){err('Choose batch files first (Pro batch input above).');return} err(''); status('Batch: decoding '+files.length+' files...'); const out=[]; const used={};
   for(const f of files){ try{ const ab=await f.arrayBuffer(); const b2=await ctx().decodeAudioData(ab); let r=clampRegion(parseFloat($('start').value)||0, parseFloat($('end').value)||0, b2.duration); if(r.end<=r.start) r={start:0,end:b2.duration}; const rb=await renderBuf(b2,r); let nm=f.name.replace(/\.[^.]+$/,'')+'-trimmed.wav'; if(used[nm]) nm=nm.replace('.wav','-'+Object.keys(used).length+'.wav'); used[nm]=1; out.push({name:nm, data:await bufToWavBytes(rb)}); }catch(e){ err('Batch skipped '+f.name+': '+e.message); } }
   if(out.length){ dl(zipStore(out), 'mila-audio-batch.zip'); status('Batch done: '+out.length+' trimmed WAV files in mila-audio-batch.zip'); } return; }
 if(act==='desilence'){ if(!gate())return; const d=buf.getChannelData(0); const sil=detectSilences(d,buf.sampleRate); if(!sil.length){ err('No silences long enough to remove were found.'); return; } const segs=splitBySilence(buf.duration,sil); const sr=buf.sampleRate; let total=0; const parts=segs.map(s=>{ const a=Math.floor(s.start*sr), b2=Math.min(d.length,Math.ceil(s.end*sr)); total+=Math.max(0,b2-a); return [a,b2]; }); const joined=ctx().createBuffer(buf.numberOfChannels, Math.max(1,total), sr); for(let c=0;c<buf.numberOfChannels;c++){ const src=buf.getChannelData(c), dst=joined.getChannelData(c); let o=0; for(const [a,b2] of parts){ dst.set(src.subarray(a,b2), o); o+=b2-a; } } dl(wavBlob(joined), fileName+'-no-silence.wav'); status('Silence removed: '+buf.duration.toFixed(2)+'s -> '+joined.duration.toFixed(2)+'s, exported WAV'); return; }
 if(act==='preset-save'){ if(!gate())return; const p={start:$('start').value,end:$('end').value,fadein:$('fadein').value,fadeout:$('fadeout').value,norm:$('norm').checked,preset:app.dataset.preset}; localStorage.setItem(window.LS_PREFIX+'_preset_'+app.dataset.preset, JSON.stringify(p)); status('Preset saved'); return; }
 if(act==='preset-load'){ if(!gate())return; const raw=localStorage.getItem(window.LS_PREFIX+'_preset_'+app.dataset.preset); if(!raw){err('No saved preset for this tool yet.');return} const p=JSON.parse(raw); $('start').value=p.start; $('end').value=p.end; $('fadein').value=p.fadein; $('fadeout').value=p.fadeout; $('norm').checked=!!p.norm; draw(); status('Preset loaded'); return; }
}));
if(isPro()){ const bw=$('batchwrap'); if(bw) bw.hidden=false; }
const preset=app.dataset.preset; if(preset==='ringtone'){ $('fadeout').value='1'; } if(preset==='memo'){ $('norm').checked=true; }
})();
