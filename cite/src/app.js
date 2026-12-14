// Mila Cite app: builds CSL items from a form, DOI (Crossref) and ISBN (Open Library) lookup, renders with citeproc.
(function(){
var $=function(id){return document.getElementById(id)};
var styles={apa:'APA 7th',mla:'MLA 9th',chicagoNb:'Chicago 18th (Notes & Bibliography)',chicagoAd:'Chicago 18th (Author-Date)'};
var items=[]; try{items=JSON.parse(localStorage.getItem('mc_items')||'[]')}catch(e){items=[]}
var proKey=null; try{proKey=JSON.parse(localStorage.getItem('mc_pro_key')||'null')}catch(e){}
var pro=!!proKey;
if(proKey){fetch('/api/license?key='+encodeURIComponent(proKey)).then(function(r){return r.json()}).then(function(j){if(j&&j.valid===false){localStorage.removeItem('mc_pro_key');location.reload()}}).catch(function(){})}
function save(){localStorage.setItem('mc_items',JSON.stringify(items))}
function authorsParse(t){return t.split('\n').map(function(l){l=l.trim();if(!l)return null;var p=l.split(',');return p.length>1?{family:p[0].trim(),given:p.slice(1).join(',').trim()}:{family:l}}).filter(Boolean)}
function authorsText(a){return (a||[]).map(function(x){return x.family+(x.given?', '+x.given:'')}).join('\n')}
function curStyle(){return $('style').value}
function render(){
  var box=$('bib'); if(!items.length){box.innerHTML='<p class="muted">No sources yet. Add one above and your bibliography appears here, formatted exactly.</p>';$('count').textContent='';return}
  $('count').textContent=items.length+' source'+(items.length>1?'s':'')+(pro?' (Pro)':' (free, up to 10)');
  try{var r=window.MilaEngine.bibliography(window.CSL,window.CITE_STYLES[curStyle()],window.CITE_LOCALE,items);box.innerHTML=r.entries.join('\n')}
  catch(e){box.innerHTML='<p>Formatting error: '+e.message+'</p>'}
}
function fill(it){
  $('type').value=it.type||'article-journal';$('authors').value=authorsText(it.author);$('title').value=it.title||'';
  $('container').value=it['container-title']||'';$('year').value=(it.issued&&it.issued['date-parts']&&it.issued['date-parts'][0][0])||'';
  $('volume').value=it.volume||'';$('issue').value=it.issue||'';$('pages').value=it.page||'';
  $('publisher').value=it.publisher||'';$('doi').value=it.DOI||'';$('url').value=it.URL||'';
}
function readForm(){
  var it={type:$('type').value,title:$('title').value.trim(),author:authorsParse($('authors').value)};
  var c=$('container').value.trim(); if(c)it['container-title']=c;
  var y=parseInt($('year').value,10); if(y)it.issued={'date-parts':[[y]]};
  if($('volume').value.trim())it.volume=$('volume').value.trim();
  if($('issue').value.trim())it.issue=$('issue').value.trim();
  if($('pages').value.trim())it.page=$('pages').value.trim();
  if($('publisher').value.trim())it.publisher=$('publisher').value.trim();
  if($('doi').value.trim())it.DOI=$('doi').value.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//,'');
  if($('url').value.trim())it.URL=$('url').value.trim();
  return it;
}
function msg(t){$('msg').textContent=t}
document.addEventListener('DOMContentLoaded',function(){
  if(window.CITE_PRESET&&styles[window.CITE_PRESET])$('style').value=window.CITE_PRESET;
  render();
  $('style').addEventListener('change',render);
  $('add').addEventListener('click',function(){
    var it=readForm(); if(!it.title){msg('Give the source a title first.');return}
    if(!pro&&items.length>=10){msg('Free lists hold 10 sources. Pro removes the limit and adds export. See /pro');return}
    items.push(it);save();render();msg('Added.');});
  $('clear').addEventListener('click',function(){items=[];save();render();msg('List cleared.')});
  $('copy').addEventListener('click',function(){
    var r=window.MilaEngine.bibliography(window.CSL,window.CITE_STYLES[curStyle()],window.CITE_LOCALE,items,{format:'text'});
    navigator.clipboard.writeText(r.entries.join('\n')).then(function(){msg('Bibliography copied as plain text.')});});
  $('export').addEventListener('click',function(){
    if(!pro){msg('Export is a Pro feature. See /pro');return}
    var r=window.MilaEngine.bibliography(window.CSL,window.CITE_STYLES[curStyle()],window.CITE_LOCALE,items,{format:'text'});
    var b=new Blob([r.entries.join('\n')],{type:'text/plain'});var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='bibliography-'+curStyle()+'.txt';a.click();msg('Exported bibliography-'+curStyle()+'.txt');});
  $('lookup').addEventListener('click',function(){
    var doi=$('doi').value.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//,''); if(!doi){msg('Paste a DOI first, then Lookup.');return}
    msg('Looking up on Crossref...');
    fetch('https://api.crossref.org/works/'+encodeURIComponent(doi)).then(function(r){if(!r.ok)throw new Error('Crossref returned '+r.status);return r.json()}).then(function(j){
      var m=j.message;var it={type:m.type==='book'?'book':'article-journal',title:(m.title||[])[0]||'',author:(m.author||[]).map(function(a){return{family:a.family||'',given:a.given||''}}),'container-title':(m['container-title']||[])[0]||'',volume:m.volume||'',issue:m.issue||'',page:m.page||'',publisher:m.publisher||'',DOI:m.DOI||doi,URL:m.URL||''};
      var dp=(m.issued&&m.issued['date-parts']&&m.issued['date-parts'][0])||[]; if(dp[0])it.issued={'date-parts':[[dp[0]]]};
      fill(it);msg('Found it on Crossref. Check the fields, then Add source.');}).catch(function(e){msg('DOI lookup failed: '+e.message)});});
  $('isbnlookup').addEventListener('click',function(){
    var isbn=$('isbn').value.trim().replace(/[-\s]/g,''); if(!isbn){msg('Paste an ISBN first, then Lookup ISBN.');return}
    msg('Looking up on Open Library...');
    fetch('https://openlibrary.org/isbn/'+encodeURIComponent(isbn)+'.json').then(function(r){if(!r.ok)throw new Error('Open Library returned '+r.status);return r.json()}).then(function(j){
      var it={type:'book',title:j.title||'',publisher:(j.publishers||[])[0]||''};var y=parseInt((j.publish_date||'').match(/\d{4}/)?.[0],10); if(y)it.issued={'date-parts':[[y]]};
      var keys=(j.authors||[]).map(function(a){return a.key}); 
      Promise.all(keys.map(function(k){return fetch('https://openlibrary.org'+k+'.json').then(function(r){return r.json()}).catch(function(){return{}})})).then(function(as){
        it.author=as.map(function(a){var n=(a.name||'').split(' ');return{family:n.length>1?n[n.length-1]:a.name||'',given:n.slice(0,-1).join(' ')}});fill(it);msg('Found it on Open Library. Check the fields, then Add source.');});}).catch(function(e){msg('ISBN lookup failed: '+e.message)});});
});
})();
