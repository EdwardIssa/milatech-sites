const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const path=require('path');
const S=path.join(__dirname,'..','site');const app=fs.readFileSync(path.join(S,'app.js'),'utf8');
const qrsrc=fs.readFileSync(path.join(S,'qr.js'),'utf8');const wait=ms=>new Promise(r=>setTimeout(r,ms));let fails=0;
async function load(slug){let h=fs.readFileSync(path.join(S,slug+'.html'),'utf8');h=h.replace(/<script async src="https:\/\/pagead2[^>]*><\/script>/,'').replace(/<script src="\/app\.js\?v=\w+"><\/script>/,'<script>'+app+'<\/script>').replace(/<script src="\/qr\.js\?v=\w+"><\/script>/,'<script>'+qrsrc+'<\/script>');
const errs=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>errs.push(e.message));vc.on('error',e=>errs.push(String(e)));
const dom=new JSDOM(h,{runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,url:'https://tools.milatech.tech/'+slug,beforeParse(w){w.crypto.getRandomValues=a=>require('crypto').getRandomValues(a);w.TextEncoder=TextEncoder;w.navigator.clipboard={writeText:()=>Promise.resolve()};}});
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
'bmi-calculator':(d)=>[tx(d,'o_bmi')==='23.6',tx(d,'o_cat')==='Healthy weight',tx(d,'o_rng')==='126–168 lb'],

'compound-interest-calculator':(d)=>[tx(d,'o_bal')==='47,526.55',tx(d,'o_in')==='34,000.00',d.querySelectorAll('#rows tr').length===10],
'hourly-wage-calculator':(d)=>[tx(d,'rows').includes('52,000.00'),tx(d,'rows').includes('4,333.33'),tx(d,'rows').includes('2,000.00')],
'sales-tax-calculator':(d,w)=>{const a=[tx(d,'o1')==='6.00',tx(d,'o2')==='86.00'];d.querySelector('[data-m=remove]').click();set(w,d,'price','107');set(w,d,'rate','7');a.push(tx(d,'o2')==='100.00',tx(d,'o1')==='7.00');return a;},
'discount-calculator':(d,w)=>{const a=[tx(d,'o_sale')==='60.00',tx(d,'o_save')==='20.00'];set(w,d,'d2','10');a.push(tx(d,'o_sale')==='54.00',tx(d,'o_eff')==='32.5%',tx(d,'o_pct')==='25% off');set(w,d,'tax','10');a.push(tx(d,'o_tot')==='59.40');return a;},
'fuel-cost-calculator':(d,w)=>{const a=[tx(d,'o_cost')==='35.00',tx(d,'o_fuel')==='10.0 gal'];d.querySelector('[data-u=metric]').click();a.push(tx(d,'o_cost')==='63.00',tx(d,'o_fuel')==='35.0 L');set(w,d,'rt',true);a.push(tx(d,'o_cost')==='126.00');set(w,d,'ppl','4');a.push(tx(d,'o_pp')==='31.50');return a;},
'tdee-calculator':(d,w)=>{const M=w.MT;const e=M.tdee('male',(5*12+10)*2.54*0+170*0.45359237,(5*12+10)*2.54,30,'moderate');set(w,d,'sex','female');set(w,d,'act','light');const e2=M.tdee('female',170*0.45359237,(5*12+10)*2.54,30,'light');return [tx(d,'o_tdee')===Math.round(e2.tdee).toLocaleString()+' kcal',tx(d,'o_bmr')===Math.round(e2.bmr).toLocaleString()+' kcal',d.querySelectorAll('#goals tr').length===4,e.tdee>e2.tdee];},
'due-date-calculator':(d,w)=>{set(w,d,'d','2026-03-01');const a=[tx(d,'o_due').includes('Sunday, December 6, 2026')];set(w,d,'cl','32');a.push(tx(d,'o_due').includes('December 10, 2026'));set(w,d,'cl','28');d.querySelector('[data-m=conc]').click();set(w,d,'d','2026-03-15');a.push(tx(d,'o_due').includes('December 6, 2026'),d.querySelectorAll('#ms tr').length===4);return a;},
'roman-numeral-converter':(d,w)=>{const a=[d.getElementById('rom').value==='MMXXVI'];set(w,d,'rom','MCMXCIV');a.push(d.getElementById('num').value==='1994');set(w,d,'num','4000');a.push(tx(d,'msg').includes('1 to 3999'));set(w,d,'rom','IIII');a.push(tx(d,'msg').includes('not a valid'));return a;},
'number-base-converter':(d,w)=>{const a=[tx(d,'rows').includes('11111111'),tx(d,'rows').includes('FF'),tx(d,'rows').includes('2010')];set(w,d,'b','16');set(w,d,'v','0xFF');a.push(tx(d,'rows').includes('255'));set(w,d,'v','xyz');a.push(tx(d,'msg').includes('not a valid'));return a;},
'area-volume-calculator':(d,w)=>{const a=[tx(d,'out').includes('50 ft²')];const sh=d.getElementById('shape');sh.value='circle';sh.dispatchEvent(new w.Event('change'));a.push(tx(d,'out').includes('78.539816'),tx(d,'out').includes('31.415927'));sh.value='sphere';sh.dispatchEvent(new w.Event('change'));a.push(tx(d,'out').includes('268.082573'));sh.value='cone';sh.dispatchEvent(new w.Event('change'));a.push(tx(d,'out').includes('47.12389'));return a;},
'scientific-calculator':(d,w)=>{const a=[tx(d,'res')==='94'];const ex=d.getElementById('ex');ex.value='0.1+0.2';ex.dispatchEvent(new w.Event('input'));a.push(tx(d,'res')==='0.3');ex.value='sin(30)';ex.dispatchEvent(new w.Event('input'));a.push(tx(d,'res')==='0.5');d.querySelector('[data-d="0"]').click();a.push(tx(d,'res')==='-0.988031624093');d.querySelector('[data-d="1"]').click();ex.value='1/0';ex.dispatchEvent(new w.Event('input'));a.push(tx(d,'res')==='Math error');ex.value='5!+';ex.dispatchEvent(new w.Event('input'));a.push(tx(d,'res').length>0&&tx(d,'res')!=='125');ex.value='12*12';ex.dispatchEvent(new w.Event('input'));ex.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter'}));a.push(ex.value==='144',tx(d,'hist').includes('12*12 = 144'));return a;},
'qr-code-generator':(d,w)=>{const a=[d.querySelectorAll('#qr svg').length===1,tx(d,'info').includes('version')];const q=w.QR.encode('https://tools.milatech.tech','M');a.push(q.version===3,d.querySelector('#qr path').getAttribute('d').length>100);d.querySelector('[data-t=wifi]').click();set(w,d,'ssid','Home Net');a.push(d.querySelectorAll('#qr svg').length===1);set(w,d,'txt','x'.repeat(5000));d.querySelector('[data-t=text]').click();a.push(tx(d,'info').includes('too long'));return a;},
'stopwatch-timer':async(d,w)=>{const a=[];d.getElementById('swgo').click();await wait(350);a.push(tx(d,'swd')!=='00:00.00');d.getElementById('swlap').click();d.getElementById('swgo').click();a.push(d.getElementById('swgo').textContent==='Resume',d.querySelectorAll('#lapb tr').length===1);d.getElementById('swrs').click();a.push(tx(d,'swd')==='00:00.00');set(w,d,'tmi','0');set(w,d,'ts','1');a.push(tx(d,'tmd')==='0:01');d.getElementById('tmgo').click();await wait(1500);a.push(tx(d,'tmmsg').includes('up'));return a;},
'dice-roller':(d,w)=>{const a=[];d.getElementById('roll').click();const k=d.querySelectorAll('#dice .die');a.push(k.length===2);const t=+tx(d,'o_tot');a.push(t>=2&&t<=12);set(w,d,'not','3d8+2');a.push(d.getElementById('cnt').value==='3',d.getElementById('sides').value==='8',d.getElementById('mod').value==='2');d.getElementById('roll').click();const t2=+tx(d,'o_tot');a.push(d.querySelectorAll('#dice .die').length===3,t2>=5&&t2<=26);return a;},
'coin-flip':async(d,w)=>{d.getElementById('flip').click();await wait(1100);const r=tx(d,'res');const a=[r==='Heads!'||r==='Tails!',tx(d,'o_n')==='1'];d.getElementById('flipmany').click();a.push(tx(d,'manyres').includes('100 flips'));return a;},
};
(async()=>{for(const s of Object.keys(checks)){const {d,w,errs}=await load(s);let r;try{r=await checks[s](d,w);}catch(e){r=[false];errs.push(e.message)}
const ok=r.every(Boolean)&&!errs.length;if(!ok)fails++;console.log((ok?'PASS ':'FAIL ')+s+(ok?'':' '+JSON.stringify(r)+' '+errs.join(' | ')));w.close();}
for(const s of ['index','about','privacy','contact','404']){const {errs,w}=await load(s);if(errs.length){fails++;console.log('FAIL',s,errs)}w.close();}
console.log(fails?fails+' FAILURES':'ALL DOM TESTS PASSED');process.exit(0)})();