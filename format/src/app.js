// Mila Format UI wiring. All tool operations run locally via window.MilaCore. Zero network calls.
(function () {
  var C = window.MilaCore; if (!C) return;
  var app = document.getElementById('app'); if (!app) return;
  var mode = app.getAttribute('data-mode') || 'json-format';
  var inp = document.getElementById('in'), out = document.getElementById('out'), err = document.getElementById('err');
  var tree = document.getElementById('tree');
  function isPro() { try { return !!localStorage.getItem((window.LS_PREFIX || 'mf') + '_pro_key'); } catch (e) { return false; } }
  function showErr(e) { if (!err) return; if (!e) { err.textContent = ''; err.hidden = true; return; } err.hidden = false; err.textContent = 'Error: ' + (e.message || e) + (e.line ? ' (line ' + e.line + ', column ' + e.col + ')' : ''); }
  function setOut(v) { if (out) out.value = v; }
  function indentVal() { var s = document.getElementById('indent'); if (!s) return 2; return s.value === 'tab' ? 'tab' : Number(s.value); }
  function run(action) {
    if (!inp) return; var text = inp.value; showErr(null);
    try {
      if (mode === 'json-format') {
        if (action === 'minify') setOut(C.minifyJson(text));
        else if (action === 'tree') { setOut(C.formatJson(text, indentVal())); if (tree) { tree.hidden = false; tree.textContent = C.treeText(JSON.parse(text)); } }
        else setOut(C.formatJson(text, indentVal()));
      } else if (mode === 'json-validate') {
        var r = C.validateJson(text);
        if (r.valid) { setOut('Valid JSON'); showErr(null); if (err) { err.hidden = false; err.textContent = 'Valid JSON. No errors found.'; } }
        else { setOut(''); showErr(r.error); }
      } else if (mode === 'json-minify') setOut(C.minifyJson(text));
      else if (mode === 'xml') setOut(action === 'minify' ? C.minifyXml(text) : C.formatXml(text));
      else if (mode === 'sql') setOut(C.formatSql(text));
      else if (mode === 'yaml2json') setOut(C.yamlToJson(text, 2));
      else if (mode === 'json2yaml') setOut(C.jsonToYaml(text));
      else if (mode === 'b64') setOut(action === 'decode' ? C.base64Decode(text) : C.base64Encode(text));
      else if (mode === 'url') setOut(action === 'decode' ? C.urlDecode(text) : C.urlEncode(text));
      else if (mode === 'csv') setOut(C.jsonToCsv(text));
      else if (mode === 'convert') {
        if (!isPro()) { showErr('Pro feature. Activate Pro to use the conversions pack.'); return; }
        var kind = (document.getElementById('conv') || {}).value || 'csv';
        if (kind === 'csv') setOut(C.jsonToCsv(text)); else if (kind === 'yaml') setOut(C.jsonToYaml(text));
        else if (kind === 'ts') setOut(C.jsonToTs(text)); else if (kind === 'sql') setOut(C.jsonToSql(text));
        else if (kind === 'schema') setOut(C.jsonSchema(text));
      }
    } catch (e) { showErr(e); }
  }
  app.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]'); if (!b) return;
    var act = b.getAttribute('data-act');
    if (act === 'copy') { if (out) { out.select(); if (navigator.clipboard) navigator.clipboard.writeText(out.value); else document.execCommand('copy'); } return; }
    if (act === 'download') { var blob = new Blob([out ? out.value : ''], { type: 'text/plain' }); var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mila-format-output.txt'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 500); return; }
    if (act === 'clear') { if (inp) inp.value = ''; setOut(''); showErr(null); return; }
    if (act === 'batch') {
      if (!isPro()) { showErr('Batch files are a Pro feature. Activate Pro to process multiple files at once.'); return; }
      var f = document.getElementById('files'); if (f && f.files && f.files.length) { var done = 0, results = []; Array.prototype.forEach.call(f.files, function (file) { file.text().then(function (t) { try { results.push('--- ' + file.name + ' ---\n' + C.formatJson(t, indentVal())); } catch (e) { results.push('--- ' + file.name + ' ---\nError: ' + e.message); } if (++done === f.files.length) setOut(results.join('\n')); }); }); }
      return;
    }
    run(act);
  });
  var proTag = document.getElementById('pro-state'); if (proTag) proTag.textContent = isPro() ? 'Pro is active in this browser.' : 'Free mode. Pro unlocks batch files, the conversions pack, schema generation and large files.';
})();
