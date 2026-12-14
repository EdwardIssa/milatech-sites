
tool(slug='scientific-calculator',name='Scientific Calculator',cat='Math',short='Online calculator with brackets, powers, roots, trig and logs.',
title='Scientific Calculator Online: Trig, Logs, Powers, Roots | Mila Tools',
desc='Free online scientific calculator with brackets, powers, square roots, logarithms, trigonometry in degrees or radians, factorials and percentages. Type or tap.',
lead='Type an expression or tap the keys. The answer previews as you go, and brackets and order of operations are handled for you.',
tool='''<div class="tool"><input id="ex" type="text" value="2(3+4)^2 - sqrt(16)" spellcheck="false" autocomplete="off" aria-label="Expression" style="font-size:22px;font-family:ui-monospace,Menlo,Consolas,monospace">
<div class="big" id="res" style="margin-top:10px;min-height:38px"></div>
<div class="row"><div class="chips" id="angle" style="margin:0"><button type="button" data-d="1" class="on">Degrees</button><button type="button" data-d="0">Radians</button></div></div>
<div class="keys" id="keys"></div><details style="margin-top:14px"><summary>History</summary><div id="hist" class="note" style="margin-top:8px">Nothing yet.</div></details></div>''',
js=r'''var deg=true,ex=$('ex'),hist=[];var K=[['AC','AC','fn'],['(','(',''],[')',')',''],['÷','/','op'],['sin','sin(','fn'],['7','7',''],['8','8',''],['9','9',''],['×','*','op'],['cos','cos(','fn'],['4','4',''],['5','5',''],['6','6',''],['−','-','op'],['tan','tan(','fn'],['1','1',''],['2','2',''],['3','3',''],['+','+','op'],['ln','ln(','fn'],['0','0',''],['.','.',''],['⌫','BS','fn'],['^','^','op'],['log','log(','fn'],['π','pi','fn'],['e','e','fn'],['√','sqrt(','fn'],['!','!','op'],['%','%','op'],['Ans','ANS','fn'],['=','EQ','eq']];
var fmtR=function(x){if(!isFinite(x))return 'Error';x=MT.clean(x);if(x!==0&&(Math.abs(x)>=1e15||Math.abs(x)<1e-9))return x.toExponential(8).replace(/\.?0+e/,'e');return String(x);};
var ev=function(){var s=ex.value;if(!s.trim())return {t:''};try{var v=MT.calc(s,deg);if(!isFinite(v))return {t:'Math error',err:1};return {t:fmtR(v),v:v};}catch(e){return {t:e.message,err:1};}};
var prev=function(){var r=ev();$('res').textContent=r.t;$('res').style.color=r.err?'#b45309':'#1c1f26';$('res').style.fontSize=r.err?'16px':'';};
var ins=function(t){var a=ex.selectionStart==null?ex.value.length:ex.selectionStart,b=ex.selectionEnd==null?a:ex.selectionEnd;ex.value=ex.value.slice(0,a)+t+ex.value.slice(b);var p=a+t.length;ex.setSelectionRange(p,p);prev();};
var last='';var commit=function(){var r=ev();if(r.err||r.t==='')return;hist.unshift(ex.value+' = '+r.t);hist=hist.slice(0,8);$('hist').innerHTML=hist.map(function(h){return '<div>'+h.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</div>';}).join('');last=r.t;ex.value=r.t;ex.setSelectionRange(r.t.length,r.t.length);prev();};
var kb=$('keys');K.forEach(function(k){var b=document.createElement('button');b.type='button';b.textContent=k[0];b.className=k[2]==='eq'?'':'ghost';if(k[2]==='eq')b.style.background='#4f46e5';b.onclick=function(){var v=k[1];if(v==='AC'){ex.value='';prev();}else if(v==='BS'){var a=ex.selectionStart==null?ex.value.length:ex.selectionStart;if(a>0){ex.value=ex.value.slice(0,a-1)+ex.value.slice(ex.selectionEnd==null?a:ex.selectionEnd);ex.setSelectionRange(a-1,a-1);}prev();}else if(v==='EQ'){commit();}else if(v==='ANS'){if(last)ins(last);}else ins(v);};kb.appendChild(b);});
ex.addEventListener('input',prev);ex.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();commit();}});
document.querySelectorAll('#angle button').forEach(function(b){b.onclick=function(){deg=b.dataset.d==='1';document.querySelectorAll('#angle button').forEach(function(x){x.classList.toggle('on',x===b);});prev();};});prev();''',
article='''<h2>What this calculator can do</h2>
<p>Type an expression the way you would write it on paper, or tap the keys. The result previews as you type, and pressing <strong>=</strong> or Enter saves it to the history and puts it in the box so you can keep calculating with it. It supports addition, subtraction, multiplication and division, powers with ^, square roots, natural logs (ln) and base-10 logs (log), factorials with !, the constants &pi; and e, and sine, cosine, tangent and their inverses.</p>
<h2>Order of operations</h2>
<p>Calculations follow the standard order: brackets first, then exponents, then multiplication and division from left to right, then addition and subtraction. So 2 + 3 &times; 4 gives 14, not 20, and 2^3^2 is read as 2^(3^2) = 512, because powers are evaluated from the right. A leading minus applies after the power, so &minus;2^2 is &minus;4, which matches how most scientific calculators behave. Implicit multiplication works too: 2(3+4) is 14.</p>
<h2>Degrees and radians</h2>
<p>Trigonometric functions need to know which angle unit you are using. In <em>Degrees</em> mode, sin(30) is 0.5. In <em>Radians</em> mode, the same angle is written as pi/6. If a sine, cosine or tangent answer looks wrong, check this setting first. Inverse functions such as asin return their answer in the selected unit.</p>
<h2>Percent and factorial</h2>
<p>A percent sign divides the number before it by 100, so 50% is 0.5 and 200 &times; 15% is 30. A factorial multiplies all whole numbers up to the number: 5! is 5 &times; 4 &times; 3 &times; 2 &times; 1 = 120. Factorials work for whole numbers from 0 to 170, because larger results exceed what a computer can store in a normal number.</p>
<h2>About rounding</h2>
<p>Computers store most decimals as binary approximations, which is why a simple sum can produce a result like 0.30000000000000004. This calculator rounds answers to 12 significant digits so you see 0.3 instead. Very large and very small numbers are shown in scientific notation, such as 1.5e20. Everything runs in your browser, and nothing you enter is sent anywhere.</p>
<p>Need a particular conversion? Try the <a href="/length-converter">length converter</a>, the <a href="/percentage-calculator">percentage calculator</a> or the <a href="/area-volume-calculator">area and volume calculator</a>.</p>''',
faqs=[('How do I calculate a square root?','Tap the root key and put the number in brackets, for example sqrt(81) gives 9. You can also raise a number to the power 0.5.'),
('Why does sin(90) show 1 in degrees mode but a different number in radians?','In radians mode, 90 means 90 radians, not 90 degrees. Switch to degrees for angles in degrees.'),
('Can I type on my keyboard instead of tapping?','Yes. Type directly into the box, use * and / for multiply and divide, and press Enter to calculate.'),
('What does "Math error" mean?','The result is not a real number, for example dividing by zero or taking the square root of a negative number.')],
related=['percentage-calculator','area-volume-calculator','number-base-converter','length-converter'])

tool(slug='qr-code-generator',name='QR Code Generator',cat='Utilities',short='Make QR codes for links, text and Wi-Fi. No sign-up.',
title='Free QR Code Generator: URL, Text and Wi-Fi (No Sign-Up) | Mila Tools',
desc='Create a QR code for a link, text or Wi-Fi network instantly in your browser. Download as PNG or SVG. Free, no watermark, nothing is uploaded or tracked.',
lead='Type a link or some text and the QR code appears instantly. Download it as a crisp PNG or SVG. It is generated on your device and never uploaded.',
extra='/qr.js',
tool='''<div class="tool"><div class="chips" id="type"><button type="button" data-t="text" class="on">Link or text</button><button type="button" data-t="wifi">Wi-Fi</button></div>
<div id="p_text" style="margin-top:12px"><label>Link or text<textarea id="txt" style="min-height:90px" placeholder="https://example.com">https://tools.milatech.tech</textarea></label></div>
<div id="p_wifi" style="margin-top:12px;display:none"><div class="grid"><label>Network name (SSID)<input id="ssid" type="text" autocomplete="off"></label><label>Password<input id="pass" type="text" autocomplete="off"></label><label>Security<select id="sec"><option value="WPA" selected>WPA/WPA2/WPA3</option><option value="WEP">WEP</option><option value="nopass">None</option></select></label></div></div>
<div class="grid" style="margin-top:12px"><label>Error correction<select id="ecc"><option value="L">Low (smallest code)</option><option value="M" selected>Medium</option><option value="Q">Quartile</option><option value="H">High (most durable)</option></select></label><label>Code color<input id="fg" type="color" value="#000000" style="height:44px;padding:4px"></label><label>Background<input id="bg" type="color" value="#ffffff" style="height:44px;padding:4px"></label></div>
<div id="qr" style="margin:18px auto 0;max-width:300px;background:#fff;border-radius:12px;line-height:0"></div><p class="note" id="info" style="text-align:center"></p>
<div class="row" style="justify-content:center"><button type="button" id="png">Download PNG</button><button type="button" class="ghost" id="svg">Download SVG</button></div></div>''',
js=r'''var type='text',cur=null;var esc=function(s){return s.replace(/([\\;,:"])/g,'\\$1');};
var payload=function(){if(type==='text')return $('txt').value;var s=$('ssid').value;if(!s)return '';var sec=$('sec').value;return 'WIFI:T:'+sec+';S:'+esc(s)+';'+(sec==='nopass'?'':'P:'+esc($('pass').value)+';')+';';};
var run=function(){var p=payload(),box=$('qr');if(!p){box.innerHTML='';cur=null;$('info').textContent=type==='wifi'?'Enter the network name to make a code.':'Type something to make a code.';return;}var q=QR.encode(p,$('ecc').value);if(!q){box.innerHTML='';cur=null;$('info').textContent='That is too long for a QR code. Shorten it or use lower error correction.';return;}cur=q;box.innerHTML=QR.toSvg(q,$('fg').value,$('bg').value,4).replace(/width="\d+" height="\d+"/,'width="100%" height="100%"');$('info').textContent=q.size+' × '+q.size+' modules, version '+q.version;};
var dl=function(name,blob){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},500);};
$('svg').onclick=function(){if(cur)dl('qr-code.svg',new Blob([QR.toSvg(cur,$('fg').value,$('bg').value,4)],{type:'image/svg+xml'}));};
$('png').onclick=function(){if(!cur)return;var s=Math.max(4,Math.floor(1024/(cur.size+8))),N=(cur.size+8)*s,c=document.createElement('canvas');c.width=c.height=N;var g=c.getContext('2d');g.fillStyle=$('bg').value;g.fillRect(0,0,N,N);g.fillStyle=$('fg').value;for(var r=0;r<cur.size;r++)for(var k=0;k<cur.size;k++)if(cur.modules[r][k])g.fillRect((k+4)*s,(r+4)*s,s,s);c.toBlob(function(b){dl('qr-code.png',b);});};
document.querySelectorAll('#type button').forEach(function(b){b.onclick=function(){type=b.dataset.t;document.querySelectorAll('#type button').forEach(function(x){x.classList.toggle('on',x===b);});$('p_text').style.display=type==='text'?'':'none';$('p_wifi').style.display=type==='wifi'?'':'none';run();};});
bind(['txt','ssid','pass','sec','ecc','fg','bg'],run);''',
article='''<h2>How to make a QR code</h2>
<p>Choose <em>Link or text</em>, type or paste what you want, and the code appears straight away. Scan it with your phone camera to check that it opens the right page, then download it as a PNG for sharing or printing, or as an SVG, which stays sharp at any size. The code is drawn on your device and nothing you enter is sent to a server. The codes have no watermark and never expire.</p>
<h2>Wi-Fi QR codes</h2>
<p>Switch to the <em>Wi-Fi</em> tab, enter your network name and password, and pick the security type. Guests can scan the code with their phone camera to join the network without typing the password. Because the password is stored in the code, only share it with people you would be happy to give the password to.</p>
<h2>Choosing error correction</h2>
<p>QR codes include built-in redundancy so they can still be read if part is dirty or damaged. Higher error correction levels add more redundancy, which makes a denser code. <em>Medium</em> is a good default. Use <em>High</em> if the code will be printed on something that may get scuffed, and <em>Low</em> for long text on a screen where you want the simplest pattern.</p>
<h2>Tips for codes that scan reliably</h2>
<ul><li><strong>Keep strong contrast.</strong> Dark code on a light background works best. Inverted colors and low-contrast pairs can fail on some scanners.</li>
<li><strong>Leave the blank border.</strong> The empty margin around the code, called the quiet zone, helps scanners find it. Do not crop it.</li>
<li><strong>Make it big enough.</strong> A common guide for print is at least 2 cm (about 0.8 inch) wide, and larger if people will scan from a distance.</li>
<li><strong>Shorter is easier.</strong> A short link makes a simpler code that scans faster than a long one.</li>
</ul>
<h2>What can go in a QR code?</h2>
<p>Web links are the most common use, but any text works: a phone number, a short note or a contact. Capacity is limited, and very long text produces a dense code that is harder to scan. QR is a registered trademark of Denso Wave Incorporated. To tidy up the text you put in a code first, try the <a href="/case-converter">case converter</a> or the <a href="/word-counter">word counter</a>.</p>''',
faqs=[('Is this QR code generator really free?','Yes. There is no sign-up, no watermark and no limit, and the codes do not expire.'),
('Is my link or Wi-Fi password sent anywhere?','No. The code is created entirely in your browser.'),
('PNG or SVG: which should I download?','PNG is simplest for sharing and documents. SVG is a vector format that stays sharp at any size, so it is the better choice for printing.'),
('Why will my QR code not scan?','Low contrast, a cropped border, a very small print size or too much text are the usual causes. Try higher contrast, a bigger size or shorter content.')],
related=['password-generator','word-counter','case-converter','random-number-generator'])

tool(slug='stopwatch-timer',name='Stopwatch & Countdown Timer',cat='Dates & Time',short='Online stopwatch with laps and a countdown timer with alarm.',
title='Online Stopwatch and Countdown Timer with Laps | Mila Tools',
desc='Free online stopwatch with lap times and a countdown timer with a sound alarm. Works on phone and desktop. Keeps accurate time even if you switch tabs.',
lead='Use the stopwatch to time anything with lap splits, or set the countdown timer and get an alert when time is up.',
tool='''<div class="tool"><div class="chips" id="tabs"><button type="button" data-t="sw" class="on">Stopwatch</button><button type="button" data-t="tm">Timer</button></div>
<div id="sw"><div class="big" id="swd" style="text-align:center;font-size:44px;font-variant-numeric:tabular-nums">00:00.00</div><div class="row" style="justify-content:center"><button type="button" id="swgo">Start</button><button type="button" class="ghost" id="swlap">Lap</button><button type="button" class="ghost" id="swrs">Reset</button></div><table id="laps" style="display:none"><thead><tr><th>Lap</th><th>Lap time</th><th>Total</th></tr></thead><tbody id="lapb"></tbody></table></div>
<div id="tm" style="display:none"><div class="big" id="tmd" style="text-align:center;font-size:44px;font-variant-numeric:tabular-nums">5:00</div>
<div class="grid" style="margin-top:12px"><label>Hours<input id="th" type="number" inputmode="numeric" min="0" max="99" value="0"></label><label>Minutes<input id="tmi" type="number" inputmode="numeric" min="0" max="59" value="5"></label><label>Seconds<input id="ts" type="number" inputmode="numeric" min="0" max="59" value="0"></label></div>
<div class="chips" id="pre"><button type="button" data-s="60">1 min</button><button type="button" data-s="300">5 min</button><button type="button" data-s="600">10 min</button><button type="button" data-s="900">15 min</button><button type="button" data-s="1800">30 min</button><button type="button" data-s="3600">1 hour</button></div>
<div class="row" style="justify-content:center"><button type="button" id="tmgo">Start</button><button type="button" class="ghost" id="tmrs">Reset</button></div><p class="note" id="tmmsg" style="text-align:center"></p></div></div>''',
js=r'''var pad=function(x,n){return String(x).padStart(n||2,'0');};
var swFmt=function(ms){var t=Math.floor(ms/10),cs=t%100,s=Math.floor(t/100)%60,m=Math.floor(t/6000)%60,h=Math.floor(t/360000);return (h?h+':':'')+pad(m)+':'+pad(s)+'.'+pad(cs);};
var sw={run:false,base:0,start:0,laps:[]};var swNow=function(){return sw.base+(sw.run?Date.now()-sw.start:0);};var swPaint=function(){$('swd').textContent=swFmt(swNow());};
var tickSw=setInterval(function(){if(sw.run)swPaint();},33);
$('swgo').onclick=function(){if(sw.run){sw.base=swNow();sw.run=false;this.textContent='Resume';}else{sw.start=Date.now();sw.run=true;this.textContent='Stop';}swPaint();};
$('swlap').onclick=function(){if(!sw.run&&!sw.base)return;var t=swNow(),prev=sw.laps.length?sw.laps[sw.laps.length-1]:0;sw.laps.push(t);var tr=document.createElement('tr');tr.innerHTML='<td>'+sw.laps.length+'</td><td>'+swFmt(t-prev)+'</td><td>'+swFmt(t)+'</td>';$('lapb').insertBefore(tr,$('lapb').firstChild);$('laps').style.display='';};
$('swrs').onclick=function(){sw={run:false,base:0,start:0,laps:[]};$('swgo').textContent='Start';$('lapb').innerHTML='';$('laps').style.display='none';swPaint();};
var tm={run:false,end:0,left:0};var tmFmt=function(s){s=Math.max(0,Math.ceil(s));var h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?h+':'+pad(m)+':'+pad(x):m+':'+pad(x);};
var setFromInputs=function(){tm.left=Math.max(0,Math.floor(n('th'))*3600+Math.floor(n('tmi'))*60+Math.floor(n('ts')));$('tmd').textContent=tmFmt(tm.left);};
var beep=function(){try{var C=window.AudioContext||window.webkitAudioContext,a=new C(),t=0;for(var i=0;i<4;i++){var o=a.createOscillator(),g=a.createGain();o.frequency.value=880;o.connect(g);g.connect(a.destination);g.gain.setValueAtTime(0.2,a.currentTime+t);g.gain.setValueAtTime(0,a.currentTime+t+0.25);o.start(a.currentTime+t);o.stop(a.currentTime+t+0.3);t+=0.45;}}catch(e){}};
var oldTitle=document.title;var tickTm=setInterval(function(){if(!tm.run)return;var left=(tm.end-Date.now())/1000;$('tmd').textContent=tmFmt(left);document.title=tmFmt(left)+' · Timer';if(left<=0){tm.run=false;tm.left=0;$('tmd').textContent='0:00';$('tmmsg').textContent="Time's up!";$('tmgo').textContent='Start';document.title="Time's up! · Mila Tools";beep();}},100);
$('tmgo').onclick=function(){if(tm.run){tm.left=(tm.end-Date.now())/1000;tm.run=false;this.textContent='Resume';return;}if(this.textContent==='Start')setFromInputs();if(tm.left<=0)return;tm.end=Date.now()+tm.left*1000;tm.run=true;$('tmmsg').textContent='';this.textContent='Pause';};
$('tmrs').onclick=function(){tm.run=false;$('tmgo').textContent='Start';$('tmmsg').textContent='';document.title=oldTitle;setFromInputs();};
document.querySelectorAll('#pre button').forEach(function(b){b.onclick=function(){var s=+b.dataset.s;$('th').value=Math.floor(s/3600);$('tmi').value=Math.floor(s%3600/60);$('ts').value=s%60;tm.run=false;$('tmgo').textContent='Start';$('tmmsg').textContent='';setFromInputs();};});
['th','tmi','ts'].forEach(function(i){$(i).addEventListener('input',function(){if(!tm.run&&$('tmgo').textContent!=='Resume')setFromInputs();});});
document.querySelectorAll('#tabs button').forEach(function(b){b.onclick=function(){document.querySelectorAll('#tabs button').forEach(function(x){x.classList.toggle('on',x===b);});$('sw').style.display=b.dataset.t==='sw'?'':'none';$('tm').style.display=b.dataset.t==='tm'?'':'none';};});setFromInputs();''',
article='''<h2>Using the stopwatch</h2>
<p>Press <strong>Start</strong> to begin timing and <strong>Stop</strong> to pause. Press <strong>Resume</strong> to carry on from where you left off, and <strong>Reset</strong> to return to zero. The display shows minutes, seconds and hundredths of a second, and hours appear when you pass 60 minutes. Tap <strong>Lap</strong> while it is running to record a split: the table shows each lap time on its own and the running total, with the newest lap at the top.</p>
<h2>Using the countdown timer</h2>
<p>Set hours, minutes and seconds, or tap a preset such as 5 or 10 minutes, then press <strong>Start</strong>. The countdown is shown in the page title, so you can see how much time is left from another tab. When it reaches zero, the page shows a message and plays a short beep. Your browser may keep the sound muted until you have interacted with the page, and some phones silence web audio when the screen is locked, so for important deadlines it is wise to also use your phone's built-in alarm.</p>
<h2>Accurate even in the background</h2>
<p>Both tools measure time by comparing the clock at the start with the clock now, instead of counting ticks. That means they stay accurate even when your browser slows down a tab you are not looking at. The display may update less often in a background tab, but when you return it shows the correct time.</p>
<h2>Ideas for using them</h2>
<ul><li><strong>Studying:</strong> work in focused blocks, such as 25 minutes on and 5 minutes off, with the timer.</li>
<li><strong>Cooking:</strong> time boiling eggs, steeping tea or resting a roast. The <a href="/cooking-converter">cooking converter</a> helps with measurements.</li>
<li><strong>Exercise:</strong> time intervals and rest periods, and use laps for running splits.</li>
<li><strong>Presentations:</strong> practice a talk against the clock.</li>
<li><strong>Games and classrooms:</strong> run a fair countdown for a round.</li></ul>
<p>Keep the page open while timing. Closing or reloading it clears the stopwatch and timer. To count days rather than seconds, try the <a href="/date-difference-calculator">days between dates calculator</a>.</p>''',
faqs=[('How accurate is the online stopwatch?','It compares your device clock at start and stop, so it is accurate to a few hundredths of a second, which is plenty for everyday use.'),
('Does the timer work if I switch tabs?','Yes. It keeps the correct time in the background and plays the alarm when it ends, although some browsers limit sound in background tabs.'),
('Can I record lap times?','Yes. Tap Lap while the stopwatch is running to add a lap with its split time and total.'),
('Why was there no alarm sound?','Browsers can block audio until you have interacted with the page, and your device may be muted. Check your volume and try again.')],
related=['date-difference-calculator','time-zone-converter','random-number-generator','cooking-converter'])

tool(slug='dice-roller',name='Dice Roller',cat='Random',short='Roll d4, d6, d20 and more, with modifiers and dice notation.',
title='Online Dice Roller: d6, d20, d100 and Custom Dice | Mila Tools',
desc='Roll one or many dice online: d4, d6, d8, d10, d12, d20, d100 or any number of sides. Add modifiers, type dice notation like 2d6+3 and see each result.',
lead='Pick how many dice to roll and how many sides they have, or type dice notation such as 2d6+3. Every roll is fair and independent.',
tool='''<div class="tool"><div class="chips" id="pre"><button type="button" data-s="4">d4</button><button type="button" data-s="6" class="on">d6</button><button type="button" data-s="8">d8</button><button type="button" data-s="10">d10</button><button type="button" data-s="12">d12</button><button type="button" data-s="20">d20</button><button type="button" data-s="100">d100</button></div>
<div class="grid" style="margin-top:12px"><label>Number of dice<input id="cnt" type="number" inputmode="numeric" value="2" min="1" max="100" step="1"></label><label>Sides per die<input id="sides" type="number" inputmode="numeric" value="6" min="2" max="1000" step="1"></label><label>Modifier (+/-)<input id="mod" type="number" inputmode="numeric" value="0" step="1"></label><label>Dice notation<input id="not" type="text" value="2d6" spellcheck="false" autocomplete="off"></label></div>
<div class="row"><button type="button" id="roll">Roll the dice</button></div><div class="dice" id="dice"></div><div class="out"><div>Total<b id="o_tot">–</b></div><div>Dice sum<b id="o_sum">–</b></div><div>Highest / lowest<b id="o_hl">–</b></div></div>
<h3>Recent rolls</h3><div class="note" id="hist">No rolls yet.</div></div>''',
js=r'''var hist=[];var sync=function(){var c=Math.min(100,Math.max(1,Math.floor(n('cnt'))||1)),s=Math.min(1000,Math.max(2,Math.floor(n('sides'))||2)),m=Math.floor(n('mod'))||0;$('not').value=c+'d'+s+(m?(m>0?'+':'-')+Math.abs(m):'');document.querySelectorAll('#pre button').forEach(function(b){b.classList.toggle('on',+b.dataset.s===s);});return {c:c,s:s,m:m};};
document.querySelectorAll('#pre button').forEach(function(b){b.onclick=function(){$('sides').value=b.dataset.s;sync();};});['cnt','sides','mod'].forEach(function(i){$(i).addEventListener('input',sync);});
$('not').addEventListener('input',function(){var p=MT.parseDice($('not').value);if(p){$('cnt').value=p.count;$('sides').value=p.sides;$('mod').value=p.mod;document.querySelectorAll('#pre button').forEach(function(b){b.classList.toggle('on',+b.dataset.s===p.sides);});}});
$('roll').onclick=function(){var p=MT.parseDice($('not').value)||sync();var c=p.count||p.c,s=p.sides||p.s,m=p.mod!==undefined?p.mod:p.m;var r=MT.rollDice(c,s,m);$('dice').innerHTML=r.rolls.slice(0,100).map(function(x){return '<span class="die">'+x+'</span>';}).join('');$('o_tot').textContent=r.total;$('o_sum').textContent=r.sum+(m?(m>0?' + ':' − ')+Math.abs(m):'');$('o_hl').textContent=Math.max.apply(null,r.rolls)+' / '+Math.min.apply(null,r.rolls);hist.unshift(c+'d'+s+(m?(m>0?'+':'-')+Math.abs(m):'')+' → '+r.total+(c>1?' ('+r.rolls.join(', ')+')':''));hist=hist.slice(0,8);$('hist').innerHTML=hist.map(function(h){return '<div>'+h+'</div>';}).join('');};sync();''',
article='''<h2>How to use the dice roller</h2>
<p>Choose a common die from the buttons, set how many to roll, and tap <strong>Roll the dice</strong>. Each die is rolled separately and shown as a tile, with the total underneath. You can add a modifier to the total, which is how many tabletop games add skill bonuses. The notation box and the fields stay in sync, so you can use whichever you prefer.</p>
<h2>Dice notation</h2>
<p>Dice notation is a short way to describe a roll, used in role-playing games. It has the form <strong>NdS+M</strong>: N is the number of dice, S is the number of sides and M is an optional modifier. So <code>d20</code> is one twenty-sided die, <code>2d6</code> is two six-sided dice added together, and <code>3d8-1</code> is three eight-sided dice with 1 subtracted from the total.</p>
<h2>The usual dice</h2>
<ul><li><strong>d6:</strong> the standard cube, used in most board games. Two d6 give totals from 2 to 12, and 7 is the most common total because it can be made in six different ways.</li>
<li><strong>d20:</strong> the main die in many role-playing games, used for checks and attacks. Each number from 1 to 20 is equally likely.</li>
<li><strong>d4, d8, d10, d12:</strong> used for damage and other values in role-playing games.</li>
<li><strong>d100:</strong> percentile dice, for results from 1 to 100.</li></ul>
<h2>Is the roller fair?</h2>
<p>Yes. Each die uses your browser's secure random number generator and an unbiased method, so every face has exactly the same chance and earlier rolls do not influence later ones. If you roll three sixes in a row, the next roll still has the same one-in-six chance of being a six. Streaks look suspicious, but they are a normal part of randomness.</p>
<h2>More random tools</h2>
<p>For a simple two-way decision, use the <a href="/coin-flip">coin flip</a>. To pick a number from any range, try the <a href="/random-number-generator">random number generator</a>, and to choose between named options, the <a href="/random-name-picker">random name picker</a>.</p>''',
faqs=[('What does 2d6+3 mean?','Roll two six-sided dice, add them together, then add 3.'),
('Can I roll a die with a custom number of sides?','Yes. Type any number from 2 to 1000 in the sides box.'),
('Are the dice rolls truly random?','They use your browser\'s secure random generator, so each face is equally likely and every roll is independent.'),
('What is the most likely total with two six-sided dice?','Seven, since six of the 36 equally likely combinations add up to it.')],
related=['coin-flip','random-number-generator','random-name-picker','password-generator'])

tool(slug='coin-flip',name='Coin Flip',cat='Random',short='Flip a virtual coin: heads or tails, once or many times.',
title='Coin Flip: Heads or Tails Online | Mila Tools',
desc='Flip a virtual coin to get heads or tails, or flip many coins at once and see the totals. Fair, instant and free. Great for quick decisions.',
lead='Tap the coin to flip it. Each flip is fair and independent, and the tally keeps track of your results.',
tool='''<div class="tool"><div style="text-align:center"><div class="coinwrap"><div class="coin" id="coin"><div class="face fh">H</div><div class="face ft">T</div></div></div><div class="big" id="res" style="text-align:center;word-break:normal">Tap to flip</div><div class="row" style="justify-content:center"><button type="button" id="flip">Flip the coin</button><button type="button" class="ghost" id="clear">Reset tally</button></div></div>
<div class="out"><div>Heads<b id="o_h">0</b></div><div>Tails<b id="o_t">0</b></div><div>Total flips<b id="o_n">0</b></div></div>
<h3>Flip many coins at once</h3><div class="grid"><label>Number of coins<input id="many" type="number" inputmode="numeric" value="100" min="1" max="100000" step="1"></label></div><div class="row"><button type="button" class="ghost" id="flipmany">Flip them all</button></div><div class="note" id="manyres"></div></div>''',
js=r'''var H=0,T=0,busy=false,deg=0;var upd=function(){$('o_h').textContent=H;$('o_t').textContent=T;$('o_n').textContent=H+T;};
var flip=function(){if(busy)return;busy=true;var heads=MT.randInt(0,1)===0;var atH=(deg%360===0);deg+=1080+((heads===atH)?0:180);$('coin').style.transform='rotateY('+deg+'deg)';$('res').textContent='Flipping...';setTimeout(function(){$('res').textContent=heads?'Heads!':'Tails!';if(heads)H++;else T++;upd();busy=false;},950);};
$('coin').onclick=flip;$('flip').onclick=flip;
$('clear').onclick=function(){H=T=0;upd();$('res').textContent='Tap to flip';$('manyres').textContent='';};
$('flipmany').onclick=function(){var c=Math.min(100000,Math.max(1,Math.floor(n('many'))||1)),h=0;for(var i=0;i<c;i++)h+=MT.randInt(0,1)===0?1:0;var t=c-h;$('manyres').textContent=c.toLocaleString()+' flips: '+h.toLocaleString()+' heads ('+(h/c*100).toFixed(1)+'%) and '+t.toLocaleString()+' tails ('+(t/c*100).toFixed(1)+'%).';};''',
article='''<h2>A fair coin, every time</h2>
<p>Each flip uses your browser's secure random number generator, which gives heads or tails with exactly equal probability. Past flips have no influence on the next one: after five heads in a row, the next flip is still a fifty-fifty chance. That idea is easy to forget, and it is known as the gambler's fallacy, the false belief that a coin is "due" for tails.</p>
<h2>Using a coin flip to decide</h2>
<p>Flipping a coin is a classic way to settle a close choice: who goes first, who pays, which film to watch. It has a useful side effect as well. While the coin is in the air, many people discover which side they were hoping for, and that is often the answer to follow. If the result disappoints you, that reaction tells you something about what you really wanted.</p>
<h2>Flipping many coins at once</h2>
<p>The <em>Flip many coins</em> section simulates large numbers of flips in an instant and reports the totals. With a small number of flips, results can be far from half and half. With thousands, the share of heads settles very close to 50%, which is the law of large numbers at work. Try 10 flips a few times and then 10,000, and compare how much the percentages move.</p>
<h2>Some coin facts</h2>
<ul><li>Heads is the side with the portrait, and tails is typically the reverse. In the United States, a real coin flip is considered close to fair, though extremely careful experiments suggest a tiny bias towards the side that started facing up.</li>
<li>A standard coin landing on its edge is very rare, so this tool only has two outcomes.</li>
<li>In many sports, a coin toss decides who starts or which end to defend.</li></ul>
<p>For more than two options, use the <a href="/random-name-picker">random name picker</a>. To roll dice instead, try the <a href="/dice-roller">dice roller</a>, and for numbers in a range the <a href="/random-number-generator">random number generator</a>.</p>''',
faqs=[('Is the online coin flip fair?','Yes. Heads and tails each have a 50% chance, using your browser\'s secure random generator.'),
('If I get heads five times, is tails more likely next?','No. Each flip is independent, so the chance stays at 50% every time.'),
('Can I flip more than one coin?','Yes. Use the flip many coins box to flip up to 100,000 coins at once and see the totals.'),
('Is the result stored anywhere?','No. The tally lives only on your page and resets when you leave.')],
related=['dice-roller','random-number-generator','random-name-picker','password-generator'])
