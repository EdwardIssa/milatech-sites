
tool(slug='tdee-calculator',name='Calorie Calculator (TDEE)',cat='Health',short='Estimate daily calories to maintain, lose or gain weight.',
title='Calorie Calculator: TDEE, BMR and Daily Calorie Needs | Mila Tools',
desc='Estimate your basal metabolic rate (BMR) and total daily energy expenditure (TDEE) with the Mifflin-St Jeor equation, plus calorie targets for losing or gaining weight.',
lead='Enter your details to estimate how many calories you burn in a day and what that means for maintaining, losing or gaining weight.',
tool='''<div class="tool"><div class="chips" id="units"><button type="button" data-u="us" class="on">US units</button><button type="button" data-u="metric">Metric</button></div>
<div class="grid" style="margin-top:12px"><label>Sex<select id="sex"><option value="male">Male</option><option value="female">Female</option></select></label><label>Age (years)<input id="age" type="number" inputmode="numeric" value="30" min="15" max="100" step="1"></label></div>
<div class="grid" id="us" style="margin-top:12px"><label>Height (feet)<input id="ft" type="number" inputmode="numeric" value="5" min="0" step="1"></label><label>Height (inches)<input id="inch" type="number" inputmode="decimal" value="10" min="0" step="0.5"></label><label>Weight (pounds)<input id="lb" type="number" inputmode="decimal" value="170" min="0" step="0.5"></label></div>
<div class="grid" id="metric" style="margin-top:12px;display:none"><label>Height (cm)<input id="cm" type="number" inputmode="decimal" value="178" min="0" step="0.5"></label><label>Weight (kg)<input id="kg" type="number" inputmode="decimal" value="77" min="0" step="0.1"></label></div>
<label style="margin-top:12px">Activity level<select id="act"><option value="sedentary">Sedentary: little or no exercise</option><option value="light">Light: exercise 1 to 3 days a week</option><option value="moderate" selected>Moderate: exercise 3 to 5 days a week</option><option value="very">Very active: hard exercise 6 to 7 days a week</option><option value="extra">Extra active: physical job or twice-daily training</option></select></label>
<div class="out"><div>BMR (at rest)<b id="o_bmr"></b></div><div>Maintain weight<b id="o_tdee"></b></div></div>
<table><thead><tr><th>Goal</th><th>Calories per day</th></tr></thead><tbody id="goals"></tbody></table><p class="note">An estimate for healthy adults, not medical advice.</p></div>''',
js=r'''var u='us';var run=function(){var kg,cm;if(u==='us'){cm=(n('ft')*12+n('inch'))*2.54;kg=n('lb')*0.45359237;}else{cm=n('cm');kg=n('kg');}var r=MT.tdee($('sex').value,kg,cm,n('age'),$('act').value);var ok=kg>0&&cm>0&&n('age')>0;$('o_bmr').textContent=ok?Math.round(r.bmr).toLocaleString()+' kcal':'—';$('o_tdee').textContent=ok?Math.round(r.tdee).toLocaleString()+' kcal':'—';var G=[['Mild weight loss (about 0.25 kg or 0.5 lb a week)',-250],['Weight loss (about 0.5 kg or 1 lb a week)',-500],['Mild weight gain (about 0.25 kg or 0.5 lb a week)',250],['Weight gain (about 0.5 kg or 1 lb a week)',500]];var h='';G.forEach(function(g){h+='<tr><td>'+g[0]+'</td><td><b>'+(ok?Math.round(r.tdee+g[1]).toLocaleString():'—')+'</b></td></tr>';});$('goals').innerHTML=h;};
document.querySelectorAll('#units button').forEach(function(b){b.onclick=function(){u=b.dataset.u;document.querySelectorAll('#units button').forEach(function(x){x.classList.toggle('on',x===b);});$('us').style.display=u==='us'?'':'none';$('metric').style.display=u==='us'?'none':'';run();};});bind(['sex','age','ft','inch','lb','cm','kg','act'],run);''',
article='''<h2>BMR and TDEE in plain language</h2>
<p>Your <strong>basal metabolic rate (BMR)</strong> is the energy your body uses at complete rest to keep you alive: breathing, circulation, temperature control and cell repair. Your <strong>total daily energy expenditure (TDEE)</strong> adds the energy you spend moving, exercising and digesting food. Eating around your TDEE tends to keep your weight steady, eating less leads to gradual loss and eating more leads to gradual gain.</p>
<h2>The equation used</h2>
<p>This calculator uses the Mifflin-St Jeor equation, a widely used formula for estimating BMR in healthy adults:</p>
<p style="text-align:center"><strong>BMR = 10 &times; weight (kg) + 6.25 &times; height (cm) &minus; 5 &times; age + 5</strong> for men, and <strong>&minus; 161</strong> instead of +5 for women.</p>
<p>The result is multiplied by an activity factor: 1.2 for sedentary, 1.375 for light activity, 1.55 for moderate, 1.725 for very active and 1.9 for extra active. A 30-year-old woman who is 165 cm and 65 kg has a BMR of about 1,370 and, with light activity, a TDEE of about 1,884 calories.</p>
<h2>Turning the number into a plan</h2>
<p>A commonly used rule of thumb is that about 7,700 calories (3,500 per pound) correspond to one kilogram of body fat, so a daily gap of around 500 calories leads to roughly half a kilogram, or one pound, a week. It is an approximation: real results vary because the body adapts and water weight fluctuates. Small, steady changes are easier to keep up than severe cuts.</p>
<h2>Limits of any calculator</h2>
<ul><li>It is an estimate. Individual metabolism can differ from the formula by a meaningful amount, so watch your real results over a few weeks and adjust.</li>
<li>Choose the activity level honestly. Most people overestimate it.</li>
<li>It does not apply to children, pregnancy, breastfeeding or people with medical conditions affecting metabolism.</li>
<li>Very low calorie intakes should only be followed under professional supervision.</li></ul>
<p>Talk to a doctor or registered dietitian before making big changes to your diet. You can also check your <a href="/bmi-calculator">body mass index</a> and convert weights with the <a href="/weight-converter">weight converter</a>.</p>''',
faqs=[('What is the difference between BMR and TDEE?','BMR is the calories you burn at rest. TDEE adds your daily activity on top, so it is the figure that matters for maintaining weight.'),
('Is the Mifflin-St Jeor equation accurate?','It is one of the most commonly recommended estimates for healthy adults, but it is still an estimate and individual results vary.'),
('How many calories should I eat to lose weight?','A modest deficit below your TDEE, such as 250 to 500 calories a day, is a common starting point. A professional can give advice that fits you.'),
('Does this calculator work for teenagers?','It is designed for adults. Young people, pregnant women and anyone with a health condition should get personal advice.')],
related=['bmi-calculator','weight-converter','due-date-calculator','percentage-calculator'])

tool(slug='due-date-calculator',name='Pregnancy Due Date Calculator',cat='Health',short='Estimate a due date from your last period or conception date.',
title='Pregnancy Due Date Calculator: From Last Period or Conception | Mila Tools',
desc='Estimate your due date from the first day of your last period or the date of conception, see how many weeks pregnant you are today and find trimester dates.',
lead='Choose how you want to calculate and enter a date to estimate your due date and see where you are in your pregnancy.',
tool='''<div class="tool"><div class="chips" id="mode"><button type="button" data-m="lmp" class="on">First day of last period</button><button type="button" data-m="conc">Conception date</button></div>
<div class="grid" style="margin-top:12px"><label><span id="dl">First day of last period</span><input id="d" type="date"></label><label id="cyc">Average cycle length (days)<input id="cl" type="number" inputmode="numeric" value="28" min="20" max="45" step="1"></label></div>
<div class="big" id="o_due"></div><div class="out"><div>Pregnancy today<b id="o_ga"></b></div><div>Days to go<b id="o_left"></b></div><div>Trimester<b id="o_tri"></b></div></div>
<table><thead><tr><th>Milestone</th><th>Date</th></tr></thead><tbody id="ms"></tbody></table><p class="note">An estimate only. Only a small share of babies arrive on the exact due date, and a healthcare provider will confirm your dates.</p></div>''',
js=r'''var mode='lmp';var iso=function(a){return a.y+'-'+String(a.m).padStart(2,'0')+'-'+String(a.d).padStart(2,'0');};$('d').value=iso(MT.addDays(MT.parseDate(today()),-70));
var run=function(){if(!$('d').value)return;var t=MT.parseDate(today()),dt=MT.parseDate($('d').value),lmp,cyc=Math.min(45,Math.max(20,n('cl')));if(mode==='lmp'){lmp=dt;}else{lmp=MT.addDays(dt,-14);cyc=28;}var r=MT.dueDate(lmp,cyc,t);$('o_due').textContent='Estimated due date: '+MT.fmtDate(r.due);
if(r.gaDays<0){$('o_ga').textContent='Not started';$('o_left').textContent='—';$('o_tri').textContent='—';}else if(r.gaDays>300){$('o_ga').textContent='Past 42 weeks';$('o_left').textContent='—';$('o_tri').textContent='—';}else{$('o_ga').textContent=r.weeks+' weeks, '+r.days+' days';$('o_left').textContent=r.daysLeft>=0?r.daysLeft:'Due date has passed';$('o_tri').textContent=['','First','Second','Third'][r.tri];}
var rows=[['Second trimester begins (14 weeks)',r.t2],['Third trimester begins (28 weeks)',r.t3],['Full term begins (37 weeks)',r.fullTerm],['Estimated due date (40 weeks)',r.due]];$('ms').innerHTML=rows.map(function(x){return '<tr><td>'+x[0]+'</td><td>'+MT.fmtDate(x[1])+'</td></tr>';}).join('');};
document.querySelectorAll('#mode button').forEach(function(b){b.onclick=function(){mode=b.dataset.m;document.querySelectorAll('#mode button').forEach(function(x){x.classList.toggle('on',x===b);});$('dl').textContent=mode==='lmp'?'First day of last period':'Conception date';$('cyc').style.display=mode==='lmp'?'':'none';run();};});bind(['d','cl'],run);''',
article='''<h2>How the due date is estimated</h2>
<p>The most common method is Naegele's rule: take the first day of your last menstrual period and add 280 days, which is 40 weeks. Doctors count pregnancy from that date rather than from conception, because most people know when their period started but not exactly when conception happened. That is why pregnancy is described as lasting 40 weeks, even though conception happens about two weeks after the period begins.</p>
<h2>Adjusting for cycle length</h2>
<p>The rule assumes a 28-day cycle with ovulation around day 14. If your cycles are usually longer or shorter, ovulation happens later or earlier, so the calculator shifts the date by the difference. With a 32-day cycle, for example, the estimated due date moves four days later. If your cycles are very irregular, your provider may use an ultrasound measurement to date the pregnancy more accurately.</p>
<h2>Using the conception date</h2>
<p>If you know the date of conception, for example from fertility tracking or IVF, the estimate is conception plus 266 days, which is 38 weeks. This gives the same result as counting 40 weeks from a 28-day-cycle period that began 14 days earlier.</p>
<h2>The three trimesters</h2>
<ul><li><strong>First trimester:</strong> from the start of pregnancy to the end of week 13.</li>
<li><strong>Second trimester:</strong> weeks 14 to 27.</li>
<li><strong>Third trimester:</strong> week 28 until birth.</li></ul>
<p>A pregnancy is considered full term from 37 weeks. Most babies are born within a couple of weeks either side of the estimated date, and only a small share arrive on the date itself, so think of it as the middle of a window rather than a deadline.</p>
<h2>Please talk to a professional</h2>
<p>This calculator is for general information only. Your doctor or midwife will confirm your due date, often with an early ultrasound, and will advise you on care during pregnancy. If you are worried about your health or your baby's, contact a healthcare provider. To work out the number of days between two dates, use the <a href="/date-difference-calculator">days between dates calculator</a>.</p>''',
faqs=[('How is a due date calculated?','By adding 280 days (40 weeks) to the first day of your last menstrual period, adjusted if your cycle is not 28 days.'),
('How accurate is a due date?','It is an estimate. Only a small share of babies are born on their due date, and many arrive within a couple of weeks before or after.'),
('What if my cycle is irregular?','Your provider may use an early ultrasound to date the pregnancy more accurately than a calendar calculation can.'),
('When does the third trimester start?','At 28 weeks of pregnancy, counted from the first day of the last period.')],
related=['tdee-calculator','date-difference-calculator','age-calculator','bmi-calculator'])

tool(slug='roman-numeral-converter',name='Roman Numeral Converter',cat='Converters',short='Convert numbers to Roman numerals and back.',
title='Roman Numeral Converter: Numbers to Roman Numerals and Back | Mila Tools',
desc='Convert any number from 1 to 3999 into Roman numerals, or turn Roman numerals like MCMXCIV into a number. Includes the rules and a reference chart.',
lead='Type a number to see its Roman numeral, or type a Roman numeral to get the number. Both boxes update each other.',
tool='''<div class="tool"><div class="grid"><label>Number (1 to 3999)<input id="num" type="number" inputmode="numeric" value="2026" min="1" max="3999" step="1"></label><label>Roman numeral<input id="rom" type="text" value="MMXXVI" autocapitalize="characters" spellcheck="false"></label></div>
<div class="big" id="res"></div><p class="note" id="msg"></p></div>''',
js=r'''var from='num';var run=function(){var m=$('msg');m.textContent='';if(from==='num'){var v=$('num').value;var r=/^\d+$/.test(v)?MT.toRoman(+v):null;if(r){$('rom').value=r;$('res').textContent=v+' = '+r;}else{$('res').textContent='';m.textContent='Enter a whole number from 1 to 3999.';}}else{var s=$('rom').value.trim();var n2=MT.fromRoman(s);if(n2){$('num').value=n2;$('res').textContent=s.toUpperCase()+' = '+n2;}else{$('res').textContent='';m.textContent=s?'That is not a valid Roman numeral.':'';}}};
$('num').addEventListener('input',function(){from='num';run();});$('rom').addEventListener('input',function(){from='rom';run();});run();''',
article='''<h2>The seven symbols</h2>
<table><tr><th>Symbol</th><th>I</th><th>V</th><th>X</th><th>L</th><th>C</th><th>D</th><th>M</th></tr><tr><td>Value</td><td>1</td><td>5</td><td>10</td><td>50</td><td>100</td><td>500</td><td>1000</td></tr></table>
<h2>How to read Roman numerals</h2>
<p>Roman numerals are built by adding symbols from the largest to the smallest. XVI is 10 + 5 + 1 = 16, and MDCLXVI is 1000 + 500 + 100 + 50 + 10 + 5 + 1 = 1666. When a smaller symbol comes before a larger one, it is subtracted instead: IV is 5 &minus; 1 = 4, and XC is 100 &minus; 10 = 90. Only certain subtractions are used: I before V or X, X before L or C, and C before D or M.</p>
<h2>Rules for writing them</h2>
<ul><li>A symbol is repeated at most three times in a row, so 3 is III but 4 is IV, not IIII.</li>
<li>V, L and D are never repeated or subtracted.</li>
<li>Work through the number from the thousands down: for 1994, write M (1000), CM (900), XC (90) and IV (4) to get MCMXCIV.</li></ul>
<h2>Why the limit is 3999</h2>
<p>With the standard symbols, the largest number you can write is MMMCMXCIX, which is 3999. Larger values need extra notation, such as a bar over a numeral to multiply it by 1,000, which is not part of the everyday system. The Romans had no symbol for zero either, so this converter starts at 1.</p>
<h2>Where you still see Roman numerals</h2>
<p>You will find them on clock faces, in the names of monarchs and popes (Elizabeth II, Pope John XXIII), in book chapters and film sequels, in outlines, on building cornerstones and in the Super Bowl, whose games are numbered with them. Copyright years on films and older books are often written in numerals too, which is a classic puzzle: the year 2026 is MMXXVI.</p>
<p>This tool is strict, so numerals that break the rules, such as IIII or VX, are rejected rather than guessed at. If you are working with other number systems, the <a href="/number-base-converter">number base converter</a> handles binary, octal and hexadecimal.</p>''',
faqs=[('What is 2026 in Roman numerals?','MMXXVI: MM is 2000, XX is 20 and VI is 6.'),
('Why is 4 written IV and not IIII?','Standard rules avoid repeating a symbol four times, so 4 is written as 5 minus 1. Some old clock faces use IIII, which is a traditional exception.'),
('What is the largest Roman numeral?','With the standard symbols, MMMCMXCIX, which is 3999.'),
('Is there a Roman numeral for zero?','No. The Romans did not use a symbol for zero, so the converter starts at 1.')],
related=['number-base-converter','age-calculator','percentage-calculator','case-converter'])

tool(slug='number-base-converter',name='Binary, Decimal & Hex Converter',cat='Converters',short='Convert between binary, octal, decimal and hexadecimal.',
title='Binary, Decimal, Octal & Hex Converter | Mila Tools',
desc='Convert numbers between binary, octal, decimal and hexadecimal, or any base from 2 to 36. Handles very large numbers and shows all results at once.',
lead='Enter a number, tell the converter which base it is in, and see it in binary, octal, decimal and hexadecimal at once.',
tool='''<div class="tool"><div class="grid"><label>Number<input id="v" type="text" value="255" spellcheck="false" autocapitalize="off"></label><label>Base of the number<select id="b"><option value="10" selected>Decimal (10)</option><option value="2">Binary (2)</option><option value="8">Octal (8)</option><option value="16">Hexadecimal (16)</option><option value="36">Base 36</option></select></label><label>Custom base (2 to 36)<input id="cb" type="number" inputmode="numeric" value="5" min="2" max="36" step="1"></label></div>
<table><tbody id="rows"></tbody></table><p class="note" id="msg"></p></div>''',
js=r'''var run=function(){var from=+$('b').value,v=$('v').value;var cb=Math.min(36,Math.max(2,Math.floor(n('cb'))||2));var T=[['Binary (2)',2],['Octal (8)',8],['Decimal (10)',10],['Hexadecimal (16)',16],['Base '+cb,cb]];var ok=true,h='';T.forEach(function(t){var r=MT.baseConvert(v,from,t[1]);if(r===null)ok=false;h+='<tr><td>'+t[0]+'</td><td style="word-break:break-all"><b>'+(r===null?'—':r.toUpperCase())+'</b></td></tr>';});$('rows').innerHTML=h;$('msg').textContent=ok?'':'That is not a valid base-'+from+' number. Digits allowed: '+'0123456789abcdefghijklmnopqrstuvwxyz'.slice(0,from).toUpperCase()+'.';};bind(['v','b','cb'],run);''',
article='''<h2>What a number base is</h2>
<p>We write everyday numbers in base 10, where each position is worth ten times the one to its right and there are ten digits, 0 to 9. Other bases work the same way with a different multiplier. Computers use <strong>binary (base 2)</strong>, with just 0 and 1, because digital circuits have two states. <strong>Octal (base 8)</strong> and <strong>hexadecimal (base 16)</strong> are compact ways for people to read long binary values.</p>
<h2>Converting by hand</h2>
<p>To turn binary into decimal, add the value of each position that holds a 1. In 1101, the positions are worth 8, 4, 2 and 1 from left to right, so the number is 8 + 4 + 1 = 13. To convert decimal to binary, divide repeatedly by 2 and read the remainders from the last to the first. For hexadecimal, the digits go from 0 to 9 and then A (10) to F (15), so FF is 15 &times; 16 + 15 = 255, which is 11111111 in binary.</p>
<h2>Why hexadecimal is popular</h2>
<p>Every hex digit stands for exactly four binary digits, so a byte (8 bits) is always two hex digits. That is why colors in web design are written like <code>#FF8800</code>, memory addresses are shown in hex and file dumps use it. Converting between binary and hex is easy: split the binary into groups of four from the right and replace each group with its hex digit.</p>
<h2>Using this converter</h2>
<ul><li>Choose the base your number is written in, then type it. Letters can be upper or lower case.</li>
<li>Prefixes such as <code>0x</code> for hex, <code>0b</code> for binary and <code>0o</code> for octal are accepted, and spaces or underscores are ignored, so you can paste grouped values like 1111 0000.</li>
<li>Negative numbers are shown with a minus sign rather than in two's complement.</li>
<li>Very large integers are handled exactly, since the conversion does not use ordinary floating point numbers. Fractions are not supported.</li>
<li>The custom base box lets you see the same value in any base up to 36, which uses all ten digits and the letters A to Z.</li></ul>
<p>For other kinds of conversion, see the <a href="/roman-numeral-converter">Roman numeral converter</a> or the <a href="/scientific-calculator">scientific calculator</a>.</p>''',
faqs=[('How do I convert binary to decimal?','Add the value of each position that holds a 1. Positions from the right are worth 1, 2, 4, 8, 16 and so on.'),
('What does FF mean in hex?','FF is 255 in decimal and 11111111 in binary, the largest value one byte can hold.'),
('Can it convert very large numbers?','Yes. It works with exact whole numbers of any practical size.'),
('Does it handle decimals or fractions?','No, only whole numbers. Negative whole numbers are supported.')],
related=['roman-numeral-converter','scientific-calculator','password-generator','random-number-generator'])

tool(slug='area-volume-calculator',name='Area & Volume Calculator',cat='Math',short='Area, perimeter, volume and surface area of common shapes.',
title='Area and Volume Calculator for Common Shapes | Mila Tools',
desc='Calculate area and perimeter of rectangles, triangles, circles and more, plus volume and surface area of cubes, boxes, cylinders, spheres, cones and pyramids.',
lead='Pick a shape, enter its measurements and choose a unit. The area, perimeter, volume and surface area appear instantly.',
tool='''<div class="tool"><div class="grid"><label>Shape<select id="shape"><optgroup label="Flat shapes (area)"><option value="rectangle">Rectangle</option><option value="square">Square</option><option value="triangle">Triangle</option><option value="circle">Circle</option><option value="trapezoid">Trapezoid</option><option value="parallelogram">Parallelogram</option><option value="ellipse">Ellipse</option></optgroup><optgroup label="Solid shapes (volume)"><option value="box">Box (rectangular prism)</option><option value="cube">Cube</option><option value="cylinder">Cylinder</option><option value="sphere">Sphere</option><option value="cone">Cone</option><option value="pyramid">Pyramid (rectangular base)</option></optgroup></select></label>
<label>Unit<select id="unit"><option value="cm">centimeters</option><option value="m">meters</option><option value="mm">millimeters</option><option value="km">kilometers</option><option value="in">inches</option><option value="ft" selected>feet</option><option value="yd">yards</option><option value="mi">miles</option></select></label></div>
<div class="grid" id="dims" style="margin-top:12px"></div><div class="out" id="out"></div><p class="note" id="nt"></p></div>''',
js=r'''var OPT={triangle:2,trapezoid:2,parallelogram:1};var DEF={rectangle:[10,5],square:[6],triangle:[8,5,0,0],circle:[5],trapezoid:[6,10,4,0,0],parallelogram:[8,5,0],ellipse:[6,4],box:[4,3,2],cube:[3],cylinder:[3,5],sphere:[4],cone:[3,5],pyramid:[4,4,6]};
var build=function(){var s=MT.SHAPES[$('shape').value];$('dims').innerHTML=s.dims.map(function(d,i){var o=OPT[$('shape').value]&&i>=s.dims.length-OPT[$('shape').value];return '<label>'+d.charAt(0).toUpperCase()+d.slice(1)+(o?' (optional, for perimeter)':'')+'<input class="dm" type="number" inputmode="decimal" min="0" step="any" value="'+DEF[$('shape').value][i]+'"></label>';}).join('');document.querySelectorAll('.dm').forEach(function(e){e.addEventListener('input',run);});run();};
var run=function(){var k=$('shape').value,s=MT.SHAPES[k],u=$('unit').value;var v=[].map.call(document.querySelectorAll('.dm'),function(e){return parseFloat(e.value)||0;});var o=OPT[k]||0;var r=s.f.apply(null,v);var cells=[];var f=function(x){return fmtN(+x.toPrecision(10));};
if(s.vol){cells=[['Volume',f(r.volume)+' '+u+'³'],['Surface area',f(r.surface)+' '+u+'²']];}else{cells=[['Area',f(r.area)+' '+u+'²']];var need=v.slice(v.length-o);var okp=o===0||need.every(function(x){return x>0;});cells.push([k==='circle'?'Circumference':'Perimeter',okp?f(r.perimeter)+' '+u:'Enter the optional sides']);if(k==='ellipse')$('nt').textContent='Ellipse perimeter uses Ramanujan\'s approximation.';else $('nt').textContent='';}
if(s.vol)$('nt').textContent=k==='pyramid'?'Surface area assumes a right pyramid, with the apex centered over the base.':'';$('out').innerHTML=cells.map(function(c){return '<div>'+c[0]+'<b>'+c[1]+'</b></div>';}).join('');};
$('shape').onchange=build;$('unit').onchange=run;build();''',
article='''<h2>Area versus volume</h2>
<p><strong>Area</strong> measures a flat surface in square units, such as square feet or square meters. <strong>Volume</strong> measures the space inside a solid in cubic units. Perimeter is the distance around a flat shape, and surface area is the total area of all the faces of a solid. Always use the same unit for every measurement, and remember that the units are squared or cubed in the answer.</p>
<h2>Formulas for flat shapes</h2>
<table><tr><th>Shape</th><th>Area</th><th>Perimeter</th></tr>
<tr><td>Rectangle</td><td>length &times; width</td><td>2 &times; (length + width)</td></tr><tr><td>Square</td><td>side&sup2;</td><td>4 &times; side</td></tr>
<tr><td>Triangle</td><td>&frac12; &times; base &times; height</td><td>sum of the three sides</td></tr><tr><td>Circle</td><td>&pi; &times; radius&sup2;</td><td>2 &times; &pi; &times; radius</td></tr>
<tr><td>Trapezoid</td><td>&frac12; &times; (base A + base B) &times; height</td><td>sum of all four sides</td></tr><tr><td>Parallelogram</td><td>base &times; height</td><td>2 &times; (base + slant side)</td></tr></table>
<h2>Formulas for solids</h2>
<table><tr><th>Solid</th><th>Volume</th></tr><tr><td>Box</td><td>length &times; width &times; height</td></tr><tr><td>Cube</td><td>side&sup3;</td></tr><tr><td>Cylinder</td><td>&pi; &times; radius&sup2; &times; height</td></tr><tr><td>Sphere</td><td>4/3 &times; &pi; &times; radius&sup3;</td></tr><tr><td>Cone</td><td>&frac13; &times; &pi; &times; radius&sup2; &times; height</td></tr><tr><td>Pyramid</td><td>&frac13; &times; base area &times; height</td></tr></table>
<h2>Practical uses</h2>
<ul><li><strong>Home projects:</strong> work out how much paint, flooring or turf you need from the area of a room or lawn, then add 5 to 10 percent for waste and cuts.</li>
<li><strong>Containers:</strong> estimate how much water a tank or a round planter holds from its volume.</li>
<li><strong>School:</strong> check geometry homework answers and see the formulas applied.</li></ul>
<p>The height of a triangle or parallelogram is the straight perpendicular distance to the base, not the length of a slanted side. If you need to convert the result, for example square feet to square meters, convert each length first with the <a href="/length-converter">length converter</a>, or use the <a href="/scientific-calculator">scientific calculator</a> for any extra arithmetic.</p>''',
faqs=[('How do I find the area of a circle?','Multiply pi (about 3.14159) by the radius squared. A circle with a radius of 5 has an area of about 78.54.'),
('What is the difference between area and perimeter?','Area is the space inside a flat shape, in square units. Perimeter is the distance around its edge, in ordinary units.'),
('How do I convert cubic feet to gallons or liters?','Convert the volume to liters using a cubic-unit factor. One cubic foot is about 28.317 liters or 7.48 US gallons.'),
('What is the radius if I only know the diameter?','Divide the diameter by two.')],
related=['length-converter','scientific-calculator','percentage-calculator','cooking-converter'])
