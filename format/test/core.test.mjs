// node test/core.test.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = path.join(R, 'test', '_core.mjs');
fs.writeFileSync(tmp, fs.readFileSync(path.join(R, 'src', 'core.js')));
const C = await import(pathToFileURL(tmp).href); fs.unlinkSync(tmp);
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('PASS', name); };
// JSON format indents
ok('json format 2', () => assert.equal(C.formatJson('{"a":1}', 2), '{\n  "a": 1\n}'));
ok('json format 4', () => assert.equal(C.formatJson('{"a":1}', 4), '{\n    "a": 1\n}'));
ok('json format tab', () => assert.equal(C.formatJson('{"a":1}', 'tab'), '{\n\t"a": 1\n}'));
ok('json validate valid', () => assert.equal(C.validateJson('{"a":[1,2]}').valid, true));
ok('json validate error line/col', () => { const r = C.validateJson('{\n  "a": 1,\n  bad\n}'); assert.equal(r.valid, false); assert.ok(r.error.line >= 2, 'line ' + r.error.line); assert.ok(r.error.col >= 1); });
ok('json parse error line/col single line', () => { const r = C.parseJson('{bad}'); assert.equal(r.ok, false); assert.equal(r.error.line, 1); assert.ok(r.error.col >= 1); });
ok('json minify round-trip', () => { const src = '{"a": 1, "b": [1, 2]}'; assert.equal(C.minifyJson(src), '{"a":1,"b":[1,2]}'); assert.equal(C.formatJson(C.minifyJson(src)), C.formatJson(src)); });
ok('json format throws with line', () => { try { C.formatJson('{oops'); assert.fail('should throw'); } catch (e) { assert.ok('line' in e); } });
ok('json tree data', () => { const t = C.jsonTree({ a: [1, 2], b: 'x' }); assert.equal(t.type, 'object'); assert.equal(t.children.length, 2); assert.equal(t.children[0].type, 'array'); assert.match(C.treeText({ a: 1 }), /a : number/); });
// XML
ok('xml format', () => { const out = C.formatXml('<root><a>1</a><b><c>2</c></b></root>'); assert.match(out, /<root>\n {2}<a>1<\/a>/); assert.match(out, /\n {4}<c>2<\/c>/); });
ok('xml minify round-trip', () => { const pretty = C.formatXml('<root><a>1</a></root>'); assert.equal(C.minifyXml(pretty), '<root><a>1</a></root>'); });
ok('xml self-closing', () => assert.match(C.formatXml('<root><br/></root>'), /<br\/>/));
// SQL
ok('sql format keywords+clauses', () => { const out = C.formatSql('select id, name from users where age > 21 order by name limit 10'); assert.match(out, /^SELECT /); assert.match(out, /\nFROM users/); assert.match(out, /\nWHERE /); assert.match(out, /\nORDER BY name/); assert.match(out, /\nLIMIT 10/); });
ok('sql join', () => assert.match(C.formatSql('select * from a left join b on a.id=b.id'), /LEFT JOIN b/));
// YAML
ok('yaml to json', () => { const v = C.parseYaml('name: Ada\nage: 36\ntags:\n  - math\n  - code\naddress:\n  city: London\n  zip: "123"\nactive: true\n'); assert.equal(v.name, 'Ada'); assert.equal(v.age, 36); assert.deepEqual(v.tags, ['math', 'code']); assert.equal(v.address.city, 'London'); assert.equal(v.active, true); });
ok('json to yaml', () => { const y = C.jsonToYaml('{"name":"Ada","age":36,"tags":["math","code"]}'); assert.match(y, /name: Ada/); assert.match(y, /- math/); });
ok('yaml round-trip', () => { const obj = { name: 'Ada', age: 36, ok: true, tags: ['a', 'b'], nested: { x: 1, y: 'two' }, items: [{ id: 1 }, { id: 2 }] }; const back = C.parseYaml(C.stringifyYaml(obj)); assert.deepEqual(back, obj); });
ok('yaml list of maps round-trip', () => { const obj = { items: [{ id: 1, label: 'one' }, { id: 2, label: 'two' }] }; assert.deepEqual(C.parseYaml(C.stringifyYaml(obj)), obj); });
// Base64
ok('base64 ascii', () => { assert.equal(C.base64Encode('hello'), 'aGVsbG8='); assert.equal(C.base64Decode('aGVsbG8='), 'hello'); });
ok('base64 utf8 round-trip', () => { const s = 'Grüße ✓ — café'; assert.equal(C.base64Decode(C.base64Encode(s)), s); });
ok('base64 invalid throws', () => assert.throws(() => C.base64Decode('!!!')));
// URL
ok('url round-trip', () => { const s = 'a b&c=d?e/f'; assert.equal(C.urlDecode(C.urlEncode(s)), s); assert.equal(C.urlEncode('a b'), 'a%20b'); });
// CSV
ok('json to csv', () => { const csv = C.jsonToCsv('[{"name":"Ada","age":36},{"name":"Bo, Jo","age":4}]'); assert.equal(csv.split('\n')[0], 'name,age'); assert.match(csv, /"Bo, Jo",4/); });
ok('json to csv single object', () => assert.equal(C.jsonToCsv('{"a":1}'), 'a\n1'));
// Pro helpers
ok('json schema', () => { const s = JSON.parse(C.jsonSchema('{"a":1}')); assert.equal(s.properties.a.type, 'integer'); });
ok('json to ts', () => assert.match(C.jsonToTs('{"a":1}'), /a: number/));
ok('json to sql', () => assert.match(C.jsonToSql('[{"id":1,"name":"Ada"}]'), /INSERT INTO records \(id, name\) VALUES \(1, 'Ada'\);/));
console.log('core OK: ' + n + ' checks');
