const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const path=require('path');
const S=path.join(__dirname,'..','site');const app=fs.readFileSync(path.join(S,'app.js'),'utf8');
const wait=ms=>new Promise(r=>setTimeout(r,ms));let fails=0;
async function load(slug){let h=fs.readFileSync(path.join(S,slug+'.html'),'utf8');h=h.replace(/<script async src="https:\/\/pagead2[^>]*><\/script>/,'').replace('<script src="/app.js"><\/script>','<script>'+app+'<\/script>');
const errs=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>errs.push(e.message));vc.on('error',e=>errs.push(String(e)));
const dom=new JSDOM(h,{runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,url:'https://tools.milatech.tech/'+slug,beforeParse(w){w.crypto.getRandomValues=a=>require('crypto').getRandomValues(a);w.navigator.clipboard={writeText:()=>Promise.resolve()};}});
await wait(50);return {d:dom.window.document,w:dom.window,errs};}
const tx=(d,id)=>d.getElementById(id).textContent;
function set(w,d,id,v){const e=d.getElementById(id);if(e.type==='checkbox')e.checked=v;else e.value=v;e.dispatchEvent(new w.Event('input'));e.dispatchEvent(new w.Event('change'));}
const checks={
'tip-calculator':(d,w)=>[tx(d,'o_tip')==='11.61',tx(d,'o_total')==='76.11'],
'split-bill-calculator':(d,w)=>[tx(d,'o_pp')==='37.80',(set(w,d,'round',true),tx(d,'o_pp')==='38.00')],
'percentage-calculator':(d)=>[tx(d,'r1')==='12',tx(d,'r2')==='25%',tx(d,'r3').startsWith('+30%')],
'loan-calculator':(d)=>[tx(d,'o_pay')==='1,580.17',d.querySelectorAll('#sched tr').length===30],
'gpa-calculator':(d)=>[/^\d\.\d\d$/.test(tx(d,'o_gpa')),tx(d,'o_cr')==='13'],
'age-calculator':(d,w)=>{set(w,d,'on','2026-12-14');return [tx(d,'o_age')==='26 years, 11 months, 13 days',tx(d,'o_next')==='18 days']},
'date-difference-calculator':(d,w)=>{set(w,d,'a','2026-12-14');set(w,d,'b','2026-12-21');return [tx(d,'o_days')==='7 days',tx(d,'o_wd')==='5']},
'time-zone-converter':(d,w)=>{set(w,d,'fz','America/New_York');set(w,d,'tz','Europe/London');set(w,d,'dt','2026-07-01T09:00');return [tx(d,'res').includes('2:00 PM'),tx(d,'diff').includes('5 hours ahead'),d.querySelectorAll('#world tr').length>25]},
'length-converter':(d)=>[tx(d,'result')==='2.54 centimeters',d.querySelectorAll('#all tr').length===9],
'weight-converter':(d)=>[tx(d,'result').startsWith('0.453592')],
'temperature-converter':(d)=>[d.getElementById('C').value==='22.22',d.getElementById('K').value==='295.37'],
'cooking-converter':(d)=>[tx(d,'result').startsWith('236.588')],
'word-counter':(d,w)=>{set(w,d,'txt','Hello world. How are you?');return [tx(d,'o_w')==='5',tx(d,'o_s')==='2']},
'case-converter':(d,w)=>{d.querySelector('[data-m=upper]').click();return [d.getElementById('txt').value.startsWith('THE QUICK')]},
'password-generator':(d,w)=>[tx(d,'pw').length===16,tx(d,'str').includes('bits')],
'random-number-generator':(d)=>{const v=+tx(d,'res');return [v>=1&&v<=100]},
'random-name-picker':async(d,w)=>{d.getElementById('go').click();await wait(1200);return [['Pizza','Tacos','Sushi','Burgers','Thai','Pasta'].includes(tx(d,'res'))]},
'bmi-calculator':(d)=>[tx(d,'o_bmi')==='23.6',tx(d,'o_cat')==='Healthy weight',tx(d,'o_rng')==='125–168 lb'],
};
(async()=>{for(const s of Object.keys(checks)){const {d,w,errs}=await load(s);let r;try{r=await checks[s](d,w);}catch(e){r=[false];errs.push(e.message)}
const ok=r.every(Boolean)&&!errs.length;if(!ok)fails++;console.log((ok?'PASS ':'FAIL ')+s+(ok?'':' '+JSON.stringify(r)+' '+errs.join(' | ')));w.close();}
for(const s of ['index','about','privacy','contact','404']){const {errs,w}=await load(s);if(errs.length){fails++;console.log('FAIL',s,errs)}w.close();}
console.log(fails?fails+' FAILURES':'ALL DOM TESTS PASSED');process.exit(0)})();