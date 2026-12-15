import core from '../src/core.js';
let n=0; const ok=(c,m)=>{ if(!c) throw new Error('FAIL '+m); n++; };
ok(core.clampRegion(5,2,10).start===2,'clamp swap');
ok(core.fadeGain(0,10,2,0)===0,'fadein start');
ok(core.fadeGain(1,10,2,0)===0.5,'fadein mid');
ok(Math.abs(core.normalizeFactor(new Float32Array([0.5,-0.25]))-1.78)<1e-9,'normalize');
const sr=1000, d=new Float32Array(sr*3); for(let i=0;i<sr;i++) d[i]=0.5; // 1s tone, 2s silence
const sil=core.detectSilences(d,sr,0.02,0.4); ok(sil.length===1 && Math.abs(sil[0].start-1)<0.01,'silence detect '+JSON.stringify(sil));
const segs=core.splitBySilence(3,sil); ok(segs.length===1 && segs[0].start===0,'split');
const wav=core.encodeWAV([new Float32Array([0,0.5,-0.5])],8000); ok(wav.length===44+6 && String.fromCharCode(...wav.slice(0,4))==='RIFF','wav header');
ok(core.formatTime(65.5)==='1:05.500','formatTime');
console.log('core OK:',n,'checks');
