// Mila Cite formatting engine: thin wrapper over citeproc-js (CPAL-1.0 / AGPL-3.0, Frank Bennett)
// with the official CSL styles (CC BY-SA 3.0, citation-style-language/styles) and en-US locale.
// Works in Node (tests) and the browser (build inlines it).
(function (root) {
  function makeEngine(CSL, styleXml, localeXml, items) {
    var sys = {
      retrieveLocale: function () { return localeXml; },
      retrieveItem: function (id) { return items[id]; }
    };
    return new CSL.Engine(sys, styleXml, 'en-US');
  }
  // format = 'html' (default) | 'text'
  function bibliography(CSL, styleXml, localeXml, list, opts) {
    opts = opts || {};
    var items = {}; list.forEach(function (it, i) { it = Object.assign({}, it); it.id = it.id || ('i' + i); items[it.id] = it; });
    var eng = makeEngine(CSL, styleXml, localeXml, items);
    eng.setOutputFormat(opts.format || 'html');
    eng.updateItems(Object.keys(items));
    var res = eng.makeBibliography();
    return { params: res[0], entries: res[1] };
  }
  var api = { makeEngine: makeEngine, bibliography: bibliography };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MilaEngine = api;
})(typeof self !== 'undefined' ? self : this);
