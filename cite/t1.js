const fs=require('fs');const CSL=require('citeproc');const E=require('./src/engine.js');
const loc=fs.readFileSync('styles/locales-en-US.xml','utf8');
const sty=n=>fs.readFileSync('styles/'+n+'.csl','utf8');
const it={id:'a',type:'article-journal',title:'Emotions in storybooks: A comparison of storybooks that represent ethnic and racial groups in the United States',author:[{family:'Grady',given:'J. S.'},{family:'Her',given:'M.'},{family:'Moreno',given:'G.'},{family:'Perez',given:'C.'},{family:'Yelinek',given:'J.'}],issued:{'date-parts':[[2019]]},'container-title':'Psychology of Popular Media Culture',volume:'8',issue:'3',page:'207-217',DOI:'10.1037/ppm0000185'};
for (const s of ['apa','modern-language-association','chicago-notes-bibliography','chicago-author-date']){const r=E.bibliography(CSL,sty(s),loc,[it]);console.log(s,JSON.stringify(r.entries));}
