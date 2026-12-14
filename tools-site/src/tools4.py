
tool(slug='word-counter',name='Word Counter',cat='Text',short='Count words, characters, sentences and reading time.',
title='Word Counter & Character Counter with Reading Time | Mila Tools',
desc='Count words, characters (with and without spaces), sentences and paragraphs as you type, plus estimated reading and speaking time. Private and instant.',
lead='Paste or type your text. Counts update live and your text never leaves your device.',
tool='''<div class="tool"><label>Your text<textarea id="txt" placeholder="Start typing or paste text here..."></textarea></label>
<div class="out"><div>Words<b id="o_w">0</b></div><div>Characters<b id="o_c">0</b></div><div>Without spaces<b id="o_cs">0</b></div><div>Sentences<b id="o_s">0</b></div><div>Paragraphs<b id="o_p">0</b></div><div>Reading time<b id="o_r">0 min</b></div><div>Speaking time<b id="o_sp">0 min</b></div></div>
<div class="row"><button type="button" class="ghost" id="clr">Clear</button><button type="button" class="ghost" id="cp">Copy</button></div></div>''',
js='''var t=function(m){return m<1?Math.ceil(m*60)+' sec':Math.round(m)+' min';};var run=function(){var r=MT.words($('txt').value);$('o_w').textContent=r.words.toLocaleString();$('o_c').textContent=r.chars.toLocaleString();$('o_cs').textContent=r.charsNoSpaces.toLocaleString();$('o_s').textContent=r.sentences.toLocaleString();$('o_p').textContent=r.paragraphs.toLocaleString();$('o_r').textContent=t(r.readMin);$('o_sp').textContent=t(r.speakMin);};$('clr').onclick=function(){$('txt').value='';run();};$('cp').onclick=function(){copyText('txt',this);};bind(['txt'],run);''',
article='''<h2>What gets counted</h2>
<ul><li><strong>Words</strong> are groups of characters separated by spaces or line breaks. Hyphenated words such as "well-known" count as one word, and numbers count as words, which matches how most word processors count.</li>
<li><strong>Characters</strong> include every letter, number, punctuation mark, space and line break. <strong>Without spaces</strong> leaves out spaces, tabs and line breaks.</li>
<li><strong>Sentences</strong> are counted by ending punctuation (a full stop, question mark or exclamation mark). Abbreviations like "e.g." can make the count slightly high.</li>
<li><strong>Paragraphs</strong> are blocks of text separated by a blank line.</li></ul>
<h2>Reading and speaking time</h2>
<p>Reading time is estimated at 200 words per minute and speaking time at 130 words per minute. These are common round figures for an average adult reading ordinary prose silently and for someone speaking at a comfortable presentation pace. Real speeds vary a lot with the reader and the material, so treat the numbers as a guide. They are useful for planning a speech, a video script or a blog post.</p>
<h2>Common length limits</h2>
<p>Many places cap text by words or characters. Essays and school assignments usually have a word count, while social media posts, meta descriptions, text messages and form fields usually limit characters. Limits change over time and differ between platforms, so check the current rule for the place you are posting. Pasting your draft here first makes it easy to trim to size before you submit.</p>
<h2>Tips for cutting words</h2>
<ul><li>Remove filler words such as "really", "very" and "just".</li>
<li>Replace phrases with single words: "in order to" becomes "to", "due to the fact that" becomes "because".</li>
<li>Prefer active verbs: "the team made the decision" becomes "the team decided".</li></ul>
<h2>Privacy</h2>
<p>Your text is processed entirely in your browser. Nothing is uploaded, saved or logged, so it is safe to check drafts, private notes or work documents. To change capitalization, try the <a href="/case-converter">case converter</a>.</p><h2>Counting for social posts and forms</h2><p>If a form or post has a limit, watch the character figure, since spaces and punctuation count towards it. Emoji and some symbols may count as more than one character on certain platforms, so leave yourself a little room.</p>''',
faqs=[('Does this count hyphenated words as one word?','Yes. Words are split on spaces and line breaks, so "state-of-the-art" counts as one word.'),
('Do spaces count as characters?','In the main Characters count, yes. The "Without spaces" count excludes spaces, tabs and line breaks.'),
('How is reading time calculated?','The word count is divided by 200 words per minute. Speaking time uses 130 words per minute.'),
('Is my text uploaded anywhere?','No. All counting happens in your browser.')],
related=['case-converter','password-generator','random-name-picker','gpa-calculator'])

tool(slug='case-converter',name='Case Converter',cat='Text',short='UPPER, lower, Title, Sentence, camelCase and more.',
title='Case Converter: Uppercase, Lowercase, Title Case, camelCase | Mila Tools',
desc='Change text to UPPERCASE, lowercase, Title Case, Sentence case, camelCase, PascalCase, snake_case, kebab-case or CONSTANT_CASE in one click.',
lead='Paste text, then tap a style. Copy the result with one tap.',
tool='''<div class="tool"><label>Text<textarea id="txt" placeholder="Paste or type text here...">the quick brown fox jumps over the lazy dog. it was a sunny day.</textarea></label>
<div class="chips" id="modes"><button data-m="upper">UPPERCASE</button><button data-m="lower">lowercase</button><button data-m="title">Title Case</button><button data-m="sentence">Sentence case</button><button data-m="camel">camelCase</button><button data-m="pascal">PascalCase</button><button data-m="snake">snake_case</button><button data-m="kebab">kebab-case</button><button data-m="constant">CONSTANT_CASE</button><button data-m="alternating">aLtErNaTiNg</button></div>
<div class="row"><button type="button" id="cp">Copy</button><button type="button" class="ghost" id="clr">Clear</button></div></div>''',
js='''document.querySelectorAll('#modes button').forEach(function(b){b.onclick=function(){$('txt').value=MT.caseConvert($('txt').value,b.dataset.m);document.querySelectorAll('#modes button').forEach(function(x){x.classList.toggle('on',x===b);});};});$('cp').onclick=function(){copyText('txt',this);};$('clr').onclick=function(){$('txt').value='';};''',
article='''<h2>The case styles explained</h2>
<table><tr><th>Style</th><th>Example</th><th>Typical use</th></tr>
<tr><td>UPPERCASE</td><td>MEETING AT NOON</td><td>Headings, labels, emphasis</td></tr>
<tr><td>lowercase</td><td>meeting at noon</td><td>Usernames, tags, casual text</td></tr>
<tr><td>Title Case</td><td>Meeting At Noon</td><td>Headlines, titles, names</td></tr>
<tr><td>Sentence case</td><td>Meeting at noon. See you.</td><td>Normal writing, UI text</td></tr>
<tr><td>camelCase</td><td>meetingAtNoon</td><td>Variables in JavaScript and Java</td></tr>
<tr><td>PascalCase</td><td>MeetingAtNoon</td><td>Class and component names</td></tr>
<tr><td>snake_case</td><td>meeting_at_noon</td><td>Python, database columns</td></tr>
<tr><td>kebab-case</td><td>meeting-at-noon</td><td>URLs, CSS classes, file names</td></tr>
<tr><td>CONSTANT_CASE</td><td>MEETING_AT_NOON</td><td>Constants, environment variables</td></tr></table>
<h2>Fixing text typed with Caps Lock on</h2>
<p>If you have typed a paragraph with Caps Lock on by accident, paste it here and choose <em>Sentence case</em>. It lowercases everything and capitalizes the first letter after each full stop, question mark or exclamation mark. You may need to re-capitalize names and the word "I" afterwards, since the tool cannot tell which words are proper nouns.</p>
<h2>A note on Title Case</h2>
<p>This tool capitalizes the first letter of every word, which is simple and predictable. Formal style guides for publishing often leave short words such as "a", "and", "of" and "the" in lowercase unless they come first, and the exact rules differ between guides. For an article or book title, review the result against the guide you follow.</p>
<h2>Programming cases</h2>
<p>The camel, Pascal, snake, kebab and constant styles first split your text into words, treating spaces, punctuation and existing capital letters as word boundaries, then join them in the chosen style. That means you can convert directly between them, for example from <code>userFirstName</code> to <code>user_first_name</code>.</p>
<p>Need to check how long your text is? The <a href="/word-counter">word counter</a> counts words and characters live.</p>''',
faqs=[('How do I change uppercase text to normal text?','Paste it in and choose Sentence case. Then fix any names or acronyms that should stay capitalized.'),
('What is the difference between camelCase and PascalCase?','camelCase starts with a lowercase letter (myVariable), while PascalCase capitalizes the first letter too (MyVariable).'),
('Does the converter keep my line breaks?','Yes for the text styles (upper, lower, title, sentence). The programming styles join words into a single identifier.'),
('Is my text stored?','No. The conversion runs in your browser.')],
related=['word-counter','password-generator','random-name-picker','percentage-calculator'])

tool(slug='password-generator',name='Password Generator',cat='Security',short='Strong random passwords made on your device.',
title='Strong Password Generator (Random, Private, Offline) | Mila Tools',
desc='Generate strong, random passwords in your browser using secure randomness. Choose length and character types. Nothing is sent or stored.',
lead='Create a strong random password. It is generated on your device with your browser\'s secure random number generator and never sent anywhere.',
tool='''<div class="tool"><div class="big" id="pw" style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:22px;background:#f3f4fd;border-radius:12px;padding:14px;margin-top:0"></div>
<div class="row"><button type="button" id="gen">Generate new</button><button type="button" class="ghost" id="cp">Copy</button></div>
<label style="margin-top:16px">Length: <span id="lv">16</span><input id="len" type="range" min="8" max="64" value="16"></label>
<div class="grid" style="margin-top:8px"><label class="ck"><input id="upper" type="checkbox" checked>Uppercase A–Z</label><label class="ck"><input id="lower" type="checkbox" checked>Lowercase a–z</label><label class="ck"><input id="digits" type="checkbox" checked>Numbers 0–9</label><label class="ck"><input id="symbols" type="checkbox" checked>Symbols !@#$</label><label class="ck"><input id="similar" type="checkbox">Avoid look-alikes (I l 1 O 0)</label></div>
<p class="note" id="str"></p></div>''',
js='''var gen=function(){var o={upper:$('upper').checked,lower:$('lower').checked,digits:$('digits').checked,symbols:$('symbols').checked,noSimilar:$('similar').checked};var L=+$('len').value;$('lv').textContent=L;var p=MT.password(L,o);$('pw').textContent=p||'Select at least one character type.';var b=MT.entropy(L,o);$('str').textContent=p?'Strength: about '+Math.round(b)+' bits of entropy, '+(b<50?'weak, make it longer.':b<75?'fair for low-value accounts.':b<100?'strong.':'very strong.'):'';};$('gen').onclick=gen;$('cp').onclick=function(){copyText('pw',this);};bind(['len','upper','lower','digits','symbols','similar'],gen);''',
article='''<h2>Is this password generator safe?</h2>
<p>The password is created entirely in your browser using the Web Crypto API (<code>crypto.getRandomValues</code>), which is designed for security-sensitive randomness. Nothing you generate is sent to a server, logged or stored, and the page works the same even if you go offline after loading it. Each character is chosen without bias from the character set you select, and the generator makes sure at least one character from every selected type appears.</p>
<h2>What makes a password strong</h2>
<p>Strength comes mostly from length and unpredictability. The strength figure above is measured in bits of entropy: the length multiplied by log<sub>2</sub> of the number of possible characters. Each extra bit doubles the number of guesses an attacker would need. Adding characters increases strength faster than adding symbol types, which is why a long password beats a short complex one.</p>
<ul><li>Use at least 12 to 16 characters for everyday accounts, and longer for email, banking and password-manager master passwords.</li>
<li>Never reuse a password. If one site is breached, reused passwords let attackers into your other accounts.</li>
<li>Avoid personal details such as names, birthdays and pet names, which are easy to guess.</li></ul>
<h2>How to remember random passwords</h2>
<p>You do not need to. A password manager can store a unique random password for every site, fill it in for you, and sync across devices, so you only remember one strong master password. Many browsers and phones include one built in. Combine it with two-factor authentication for important accounts for much better protection than any single password.</p>
<h2>When to avoid look-alike characters</h2>
<p>If you will need to read a password aloud or type it from paper, such as a Wi-Fi password on a card, tick <em>Avoid look-alikes</em>. It removes characters that are easy to confuse, like capital I, lowercase l, the number 1, the letter O and zero. This slightly reduces the character set, so consider adding a couple of extra characters to compensate.</p>''',
faqs=[('Are the passwords stored or sent anywhere?','No. They are generated in your browser and disappear when you leave or generate a new one.'),
('How long should my password be?','At least 12 to 16 characters for most accounts. Longer is better, especially for email and banking.'),
('Is a random password better than a passphrase?','Both can be strong. A long passphrase of several random words is easier to type and remember, while a random character password packs more strength into fewer characters.'),
('Why does the generator include every selected character type?','Some sites require at least one of each type, so the generator guarantees that while keeping every character random.')],
related=['random-number-generator','word-counter','case-converter','random-name-picker'])

tool(slug='random-number-generator',name='Random Number Generator',cat='Random',short='Random numbers in any range, with or without repeats.',
title='Random Number Generator: Pick Numbers in Any Range | Mila Tools',
desc='Generate one or many random numbers between any minimum and maximum, with or without duplicates. Uses secure, unbiased randomness in your browser.',
lead='Set a range and how many numbers you need. Every number in the range has an equal chance.',
tool='''<div class="tool"><div class="grid"><label>Minimum<input id="min" type="number" inputmode="numeric" value="1" step="1"></label><label>Maximum<input id="max" type="number" inputmode="numeric" value="100" step="1"></label><label>How many<input id="cnt" type="number" inputmode="numeric" value="1" min="1" max="1000" step="1"></label></div>
<div class="row"><label class="ck"><input id="uniq" type="checkbox" checked>No duplicates</label><label class="ck"><input id="sort" type="checkbox">Sort results</label></div>
<div class="row"><button type="button" id="go">Generate</button><button type="button" class="ghost" id="cp">Copy</button></div><div class="pick" id="res">–</div></div>''',
js='''var go=function(){var c=Math.min(1000,Math.max(1,Math.floor(n('cnt'))));var r=MT.randomNumbers(n('min'),n('max'),c,$('uniq').checked);if(!r){$('res').textContent='The range is too small for that many unique numbers.';return;}if($('sort').checked)r.sort(function(a,b){return a-b;});$('res').textContent=r.join(', ');$('res').style.fontSize=r.length>12?'18px':r.length>3?'24px':'44px';};$('go').onclick=go;$('cp').onclick=function(){copyText('res',this);};go();''',
article='''<h2>How the numbers are picked</h2>
<p>This generator uses your browser\'s cryptographically secure random number generator rather than the basic <code>Math.random</code> function. It also uses a technique called rejection sampling, which throws away the small number of raw values that would make some results slightly more likely than others. The result is that every whole number between your minimum and maximum, including both ends, has exactly the same chance of being chosen.</p>
<h2>With or without duplicates</h2>
<p>With <em>No duplicates</em> ticked, each number can appear only once, like drawing numbered balls from a bag without putting them back. This is what you want for raffles, picking several winners, or choosing a random sample. Untick it to allow repeats, like rolling a die several times, where getting the same number twice is perfectly normal.</p>
<h2>Everyday uses</h2>
<ul><li><strong>Raffles and giveaways:</strong> number the entries and draw the winning numbers. For a list of names, the <a href="/random-name-picker">random name picker</a> is quicker.</li>
<li><strong>Games:</strong> set 1 to 6 for a die, 1 to 20 for a 20-sided die, or 1 to 2 as a coin toss.</li>
<li><strong>Decisions:</strong> number your options and let chance decide.</li>
<li><strong>Classrooms:</strong> call on students by number or split a class into random groups.</li>
<li><strong>Sampling:</strong> choose random rows, pages or items to check.</li></ul>
<h2>Is random really random?</h2>
<p>Computers generate numbers using algorithms, but the secure generator in modern browsers is seeded from unpredictable sources in your device and is the same kind used to create encryption keys. For games, giveaways and everyday choices it is effectively unpredictable. Keep in mind that random results often look less random than people expect: streaks and repeated numbers happen naturally and are not a sign that anything is wrong.</p>
<p>Lottery draws and official contests often have their own legal rules about how winners must be chosen, so check those rules if the stakes are real.</p>''',
faqs=[('Are the minimum and maximum included?','Yes. Both ends of the range can be picked.'),
('How do I roll a die?','Set the minimum to 1 and the maximum to 6, allow duplicates, and generate as many rolls as you need.'),
('Can I generate negative numbers?','Yes. Enter a negative minimum, for example &minus;10 to 10.'),
('Is this fair enough for a giveaway?','It uses secure, unbiased randomness, which suits informal giveaways. Official contests may have extra legal requirements.')],
related=['random-name-picker','password-generator','percentage-calculator','gpa-calculator'])

tool(slug='random-name-picker',name='Random Name Picker',cat='Random',short='Pick a winner or decide for you from any list.',
title='Random Name Picker: Pick a Winner from a List | Mila Tools',
desc='Paste a list of names or options and pick one or more at random. Great for giveaways, classrooms, teams and "what should we eat" decisions.',
lead='Enter one name or option per line, then tap Pick. Choose several winners at once or remove each winner after it is picked.',
tool='''<div class="tool"><label>Names or options (one per line)<textarea id="list">Pizza
Tacos
Sushi
Burgers
Thai
Pasta</textarea></label>
<div class="grid" style="margin-top:12px"><label>How many to pick<input id="cnt" type="number" inputmode="numeric" value="1" min="1" step="1"></label></div>
<div class="row"><label class="ck"><input id="rm" type="checkbox">Remove picked names from the list</label></div>
<div class="row"><button type="button" id="go">Pick</button><button type="button" class="ghost" id="shuf">Shuffle list</button></div><div class="pick" id="res">?</div><p class="note" id="info"></p></div>''',
js='''var items=function(){return $('list').value.split('\\n').map(function(s){return s.trim();}).filter(Boolean);};var info=function(){$('info').textContent=items().length+' entries';};
$('go').onclick=function(){var L=items();if(!L.length){$('res').textContent='Add some names first';return;}var c=Math.min(L.length,Math.max(1,Math.floor(n('cnt'))));var win=MT.shuffle(L).slice(0,c);var k=0,btn=this;btn.disabled=true;var iv=setInterval(function(){$('res').textContent=L[MT.randInt(0,L.length-1)];if(++k>14){clearInterval(iv);$('res').textContent=win.join(', ');btn.disabled=false;if($('rm').checked){var left=L.slice();win.forEach(function(w){left.splice(left.indexOf(w),1);});$('list').value=left.join('\\n');info();}}},60);};
$('shuf').onclick=function(){$('list').value=MT.shuffle(items()).join('\\n');};$('list').addEventListener('input',info);info();''',
article='''<h2>How it works</h2>
<p>Each line in the box is one entry. When you tap <em>Pick</em>, the list is shuffled using secure, unbiased randomness from your browser, and the first entries become the winners, so every entry has an equal chance. If you pick more than one, nobody can be picked twice in the same draw. The short animation is just for fun; the result is decided the moment you tap.</p>
<h2>Giving someone more chances</h2>
<p>Every line counts as one entry. To give someone extra chances, for example a person who entered a giveaway twice, add their name on two lines. Blank lines and extra spaces are ignored. If you do not want accidental duplicates, check your list before you pick.</p>
<h2>Ideas for using it</h2>
<ul><li><strong>Giveaways and raffles:</strong> paste the entrants and pick one or more winners.</li>
<li><strong>Classrooms:</strong> call on a student, choose who presents first, or set the order of a whole class with <em>Shuffle list</em>.</li>
<li><strong>Teams:</strong> shuffle the list, then split it into groups from the top.</li>
<li><strong>Chores and turns:</strong> decide who does the dishes or who goes first in a game.</li>
<li><strong>Hard decisions:</strong> where to eat, what film to watch, or which task to tackle first.</li></ul>
<h2>Removing winners as you go</h2>
<p>For a series of draws, such as first, second and third prize, tick <em>Remove picked names from the list</em>. Each winner is taken off the list after being picked, so the next draw only includes the people who are left.</p>
<h2>When the group can\'t agree</h2>
<p>Random picking is great when the options are equally fine. When people actually disagree about what is best, it can be more satisfying to put it to a vote. Our <a href="https://apps.apple.com/us/app/id6831794707" rel="noopener">MILA app</a> lets you ask a question and see how other people vote. For drawing numbers instead of names, use the <a href="/random-number-generator">random number generator</a>.</p>''',
faqs=[('Is the random name picker fair?','Yes. The list is shuffled with secure, unbiased randomness, so every line has the same chance of being picked.'),
('Can I pick multiple winners?','Yes. Set "How many to pick" and the winners are drawn without repeats.'),
('Is my list saved?','No. The list stays in your browser and is cleared when you leave the page.'),
('How do I give someone two entries?','Put their name on two separate lines.')],
related=['random-number-generator','split-bill-calculator','password-generator','word-counter'])

tool(slug='bmi-calculator',name='BMI Calculator',cat='Health',short='Body mass index in metric or US units.',
title='BMI Calculator for Adults (Metric & US Units) | Mila Tools',
desc='Calculate body mass index (BMI) from height and weight in pounds and feet or kilograms and centimeters, with the standard adult BMI categories explained.',
lead='Enter your height and weight in US or metric units to calculate your adult BMI.',
tool='''<div class="tool"><div class="chips" id="units"><button type="button" data-u="us" class="on">US units</button><button type="button" data-u="metric">Metric</button></div>
<div class="grid" id="us" style="margin-top:12px"><label>Height (feet)<input id="ft" type="number" inputmode="numeric" value="5" min="0" step="1"></label><label>Height (inches)<input id="inch" type="number" inputmode="decimal" value="9" min="0" step="0.5"></label><label>Weight (pounds)<input id="lb" type="number" inputmode="decimal" value="160" min="0" step="0.5"></label></div>
<div class="grid" id="metric" style="margin-top:12px;display:none"><label>Height (cm)<input id="cm" type="number" inputmode="decimal" value="175" min="0" step="0.5"></label><label>Weight (kg)<input id="kg" type="number" inputmode="decimal" value="72" min="0" step="0.1"></label></div>
<div class="out"><div>Your BMI<b id="o_bmi"></b></div><div>Category<b id="o_cat"></b></div><div>Healthy-weight range for your height<b id="o_rng"></b></div></div>
<p class="note">For adults 20 and older. BMI is a screening measure, not a diagnosis. Talk to a healthcare professional about your health.</p></div>''',
js='''var u='us';var run=function(){var m,kg;if(u==='us'){m=(n('ft')*12+n('inch'))*0.0254;kg=n('lb')*0.45359237;}else{m=n('cm')/100;kg=n('kg');}var b=MT.bmi(kg,m);$('o_bmi').textContent=isFinite(b)&&b>0?b.toFixed(1):'—';$('o_cat').textContent=MT.bmiCat(b)||'—';var lo=18.5*m*m,hi=24.9*m*m;$('o_rng').textContent=m>0?(u==='us'?Math.ceil(lo/0.45359237)+'–'+Math.floor(hi/0.45359237)+' lb':lo.toFixed(1)+'–'+hi.toFixed(1)+' kg'):'—';};
document.querySelectorAll('#units button').forEach(function(b){b.onclick=function(){u=b.dataset.u;document.querySelectorAll('#units button').forEach(function(x){x.classList.toggle('on',x===b);});$('us').style.display=u==='us'?'':'none';$('metric').style.display=u==='us'?'none':'';run();};});bind(['ft','inch','lb','cm','kg'],run);''',
article='''<h2>How BMI is calculated</h2>
<p>Body mass index is your weight in kilograms divided by the square of your height in meters: <strong>BMI = kg &divide; m&sup2;</strong>. For US units the calculator first converts pounds to kilograms and feet and inches to meters, which gives the same result as the US formula of 703 &times; pounds &divide; inches&sup2;. For example, a person who is 5 ft 9 in tall and weighs 160 lb has a BMI of about 23.6.</p>
<h2>Adult BMI categories</h2>
<table><tr><th>BMI</th><th>Category</th></tr><tr><td>Below 18.5</td><td>Underweight</td></tr><tr><td>18.5 to 24.9</td><td>Healthy weight</td></tr><tr><td>25.0 to 29.9</td><td>Overweight</td></tr><tr><td>30.0 and above</td><td>Obesity</td></tr></table>
<p>These are the standard categories used by the World Health Organization and the US Centers for Disease Control and Prevention for adults. The healthy-weight range shown in the calculator is simply the weight that would put someone of your height between a BMI of 18.5 and 24.9.</p>
<h2>What BMI does and does not tell you</h2>
<p>BMI is popular because it is quick, free and only needs height and weight, which makes it useful for spotting trends across large groups of people. It is a rough screening measure, though, not a measure of body fat or health. It cannot tell muscle from fat, so very muscular people can have a high BMI without excess fat. It also does not show where fat is carried, and the relationship between BMI and health risk can differ with age, sex and ethnic background.</p>
<p>A doctor may look at BMI together with other things, such as waist measurement, blood pressure, blood tests, activity level and family history, before drawing any conclusions.</p>
<h2>Children and teens</h2>
<p>For people under 20, BMI is interpreted differently, using growth charts that compare a child with others of the same age and sex. The adult categories above should not be used for children. A pediatrician can explain where a child falls on those charts.</p>
<p>Need to convert your height or weight first? Try the <a href="/length-converter">length converter</a> or the <a href="/weight-converter">weight converter</a>.</p>''',
faqs=[('What is a healthy BMI?','For adults, a BMI from 18.5 to 24.9 is classed as a healthy weight.'),
('Is BMI accurate for athletes?','Not always. Because BMI cannot tell muscle from fat, muscular people can be classed as overweight while having little body fat.'),
('Can children use this BMI calculator?','No. Children and teens need age- and sex-specific growth charts. These categories are for adults 20 and older.'),
('Is my data saved?','No. The calculation happens in your browser.')],
related=['weight-converter','length-converter','age-calculator','percentage-calculator'])
