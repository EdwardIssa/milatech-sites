
tool(slug='length-converter',name='Length Converter',cat='Converters',short='Inches, feet, meters, miles and more.',
title='Length Converter: Inches, Feet, cm, Meters, Miles, km | Mila Tools',
desc='Convert between millimeters, centimeters, meters, kilometers, inches, feet, yards, miles and nautical miles. See every unit at once.',
lead='Type a value and pick units. The table shows the same length in every unit.',
tool='''<div class="tool"><div class="grid"><label>Value<input id="val" type="number" inputmode="decimal" value="1" step="any"></label><label>From<select id="from"></select></label><label>To<select id="to"></select></label></div>
<div class="row"><button type="button" id="swap" class="ghost">⇄ Swap units</button></div><div class="big" id="result"></div>
<table><thead><tr><th>Unit</th><th>Value</th></tr></thead><tbody id="all"></tbody></table></div>''',
js='''setupConverter(MT.LENGTH,{mm:'millimeters',cm:'centimeters',m:'meters',km:'kilometers','in':'inches',ft:'feet',yd:'yards',mi:'miles',nmi:'nautical miles'},'in','cm');''',
article='''<h2>Exact conversion factors</h2>
<p>Since an international agreement in 1959, the inch has been defined as exactly 2.54 centimeters. Every other imperial length is built from it, so these conversions are exact rather than approximate:</p>
<table><tr><th>Unit</th><th>In meters</th></tr><tr><td>1 inch</td><td>0.0254</td></tr><tr><td>1 foot (12 in)</td><td>0.3048</td></tr><tr><td>1 yard (3 ft)</td><td>0.9144</td></tr><tr><td>1 mile (5,280 ft)</td><td>1,609.344</td></tr><tr><td>1 nautical mile</td><td>1,852</td></tr></table>
<p>The converter changes your value into meters and then into the unit you want, which keeps every result consistent. Results are shown to up to six decimal places, with long tails trimmed.</p>
<h2>Handy reference points</h2>
<ul><li>1 centimeter is about 0.39 inches, so a 30 cm ruler is just under 12 inches.</li>
<li>1 meter is about 3.28 feet, or a little over a yard.</li>
<li>1 kilometer is about 0.62 miles, so a 5K run is about 3.1 miles and a 10K about 6.2 miles.</li>
<li>A marathon is 42.195 km, or about 26.2 miles.</li></ul>
<h2>Converting height in feet and inches</h2>
<p>Height is often given as feet plus inches, such as 5 ft 9 in. To convert it, first turn it into inches (5 &times; 12 + 9 = 69 inches), then convert: 69 inches is 175.26 cm. Going the other way, divide centimeters by 2.54 to get inches, then divide by 12; the whole number is feet and the remainder is inches.</p>
<h2>Nautical miles</h2>
<p>A nautical mile is used at sea and in aviation. It was originally based on one minute of latitude, which is why it is longer than a standard mile, and it is now defined as exactly 1,852 meters. Speeds in knots are nautical miles per hour.</p>
<h2>Metric prefixes</h2><p>The metric system is built on powers of ten: a kilometer is 1,000 meters, a centimeter is one hundredth of a meter and a millimeter is one thousandth. That makes metric conversions a matter of moving the decimal point, while imperial units need the factors above.</p><p>For weights and temperatures, see the <a href="/weight-converter">weight converter</a> and <a href="/temperature-converter">temperature converter</a>.</p>''',
faqs=[('How many centimeters are in an inch?','Exactly 2.54 centimeters.'),
('How many feet are in a meter?','About 3.28084 feet. One foot is exactly 0.3048 meters.'),
('How many kilometers are in a mile?','A mile is exactly 1.609344 kilometers, and a kilometer is about 0.621 miles.'),
('Is a nautical mile the same as a mile?','No. A nautical mile is 1,852 meters, about 1.15 standard miles.')],
related=['weight-converter','temperature-converter','cooking-converter','bmi-calculator'])

tool(slug='weight-converter',name='Weight Converter',cat='Converters',short='Pounds, kilograms, ounces, grams and stone.',
title='Weight Converter: lb to kg, oz to Grams, Stone | Mila Tools',
desc='Convert weight and mass between pounds, kilograms, ounces, grams, milligrams, stone, metric tonnes and US tons. Exact factors, every unit at once.',
lead='Type a weight and choose units. The table shows the result in every unit at once.',
tool='''<div class="tool"><div class="grid"><label>Value<input id="val" type="number" inputmode="decimal" value="1" step="any"></label><label>From<select id="from"></select></label><label>To<select id="to"></select></label></div>
<div class="row"><button type="button" id="swap" class="ghost">⇄ Swap units</button></div><div class="big" id="result"></div>
<table><thead><tr><th>Unit</th><th>Value</th></tr></thead><tbody id="all"></tbody></table></div>''',
js='''setupConverter(MT.WEIGHT,{mg:'milligrams',g:'grams',kg:'kilograms',t:'metric tonnes',oz:'ounces',lb:'pounds',st:'stone',ton:'US tons'},'lb','kg');''',
article='''<h2>The exact definitions</h2>
<p>The international avoirdupois pound, used in the United States and the United Kingdom, is defined as exactly 0.45359237 kilograms. The other imperial units follow from it:</p>
<table><tr><th>Unit</th><th>Definition</th></tr><tr><td>1 ounce</td><td>1/16 pound = 28.349523125 g</td></tr><tr><td>1 pound</td><td>16 ounces = 453.59237 g</td></tr><tr><td>1 stone</td><td>14 pounds &asymp; 6.35 kg</td></tr><tr><td>1 US (short) ton</td><td>2,000 pounds &asymp; 907.18 kg</td></tr><tr><td>1 metric tonne</td><td>1,000 kg</td></tr></table>
<h2>Quick rules of thumb</h2>
<ul><li>To turn kilograms into pounds, multiply by about 2.2. 70 kg is roughly 154 lb.</li>
<li>To turn pounds into kilograms, divide by about 2.2, or multiply by 0.4536 for a precise answer.</li>
<li>An ounce is a little over 28 grams, so 100 grams is about 3.5 ounces.</li></ul>
<h2>Stone</h2>
<p>In the UK and Ireland, body weight is often given in stone and pounds, such as 11 st 4 lb. To convert, multiply the stone by 14 and add the pounds (11 &times; 14 + 4 = 158 lb), then convert to kilograms: about 71.7 kg.</p>
<h2>Tons and tonnes</h2>
<p>"Ton" can mean different things. The US short ton is 2,000 pounds, the British long ton is 2,240 pounds, and the metric tonne is 1,000 kilograms (about 2,204.6 pounds). This converter uses the US short ton and the metric tonne. When reading shipping or vehicle specs, check which one is meant.</p>
<h2>Everyday examples</h2><p>A standard paperback weighs roughly 200 to 400 grams, a liter of water weighs one kilogram, and a loaf of bread is typically around 800 grams. Airlines often set checked bags limits in kilograms or pounds, so converting before you pack can save an excess baggage fee.</p><h2>Weight or mass?</h2>
<p>Strictly speaking, kilograms and pounds measure mass, while weight is the force of gravity on that mass. In everyday use the words are interchangeable, and on Earth a kitchen or bathroom scale shows the same number either way. Fluid ounces are a different unit altogether, measuring volume, so for recipes use the <a href="/cooking-converter">cooking converter</a>.</p>''',
faqs=[('How many pounds are in a kilogram?','About 2.20462 pounds. One pound is exactly 0.45359237 kilograms.'),
('How many grams are in an ounce?','About 28.35 grams.'),
('How many pounds are in a stone?','Exactly 14 pounds.'),
('Is an ounce the same as a fluid ounce?','No. An ounce measures weight, while a fluid ounce measures volume. They only match for water, approximately.')],
related=['length-converter','cooking-converter','bmi-calculator','temperature-converter'])

tool(slug='temperature-converter',name='Temperature Converter',cat='Converters',short='Fahrenheit, Celsius and Kelvin.',
title='Temperature Converter: Fahrenheit to Celsius and Kelvin | Mila Tools',
desc='Convert temperatures between Fahrenheit, Celsius and Kelvin instantly, with the formulas explained and a table of common reference temperatures.',
lead='Type a temperature in any box and the other two update instantly.',
tool='''<div class="tool"><div class="grid"><label>Fahrenheit (°F)<input id="F" type="number" inputmode="decimal" step="any" value="72"></label><label>Celsius (°C)<input id="C" type="number" inputmode="decimal" step="any"></label><label>Kelvin (K)<input id="K" type="number" inputmode="decimal" step="any"></label></div><p class="note" id="feel"></p></div>''',
js='''var r=function(x){return Math.round(x*100)/100;};var upd=function(src){var v=parseFloat($(src).value);if(!isFinite(v)){return;}['F','C','K'].forEach(function(u){if(u!==src)$(u).value=r(MT.temp(v,src,u));});var c=MT.temp(v,src,'C');$('feel').textContent=c<0?'Below freezing.':c<10?'Cold.':c<18?'Cool.':c<25?'Comfortable room temperature range.':c<32?'Warm.':c<100?'Hot.':'At or above the boiling point of water at sea level.';if(MT.temp(v,src,'K')<0)$('feel').textContent='Below absolute zero, which is physically impossible.';};['F','C','K'].forEach(function(u){$(u).addEventListener('input',function(){upd(u);});});upd('F');''',
article='''<h2>The formulas</h2>
<ul><li><strong>Fahrenheit to Celsius:</strong> &deg;C = (&deg;F &minus; 32) &times; 5/9</li>
<li><strong>Celsius to Fahrenheit:</strong> &deg;F = &deg;C &times; 9/5 + 32</li>
<li><strong>Celsius to Kelvin:</strong> K = &deg;C + 273.15</li></ul>
<p>The two scales differ in both their zero point and the size of a degree. Water freezes at 32 &deg;F or 0 &deg;C and boils at 212 &deg;F or 100 &deg;C at sea level, so 180 Fahrenheit degrees cover the same range as 100 Celsius degrees. That is where the 9/5 ratio comes from.</p>
<h2>Common reference temperatures</h2>
<table><tr><th>What</th><th>&deg;F</th><th>&deg;C</th></tr>
<tr><td>Water freezes</td><td>32</td><td>0</td></tr><tr><td>Typical room temperature</td><td>68&ndash;72</td><td>20&ndash;22</td></tr>
<tr><td>Typical body temperature</td><td>about 98.6</td><td>about 37</td></tr><tr><td>Water boils (sea level)</td><td>212</td><td>100</td></tr>
<tr><td>Moderate oven</td><td>350</td><td>about 177</td></tr><tr><td>Both scales are equal</td><td>&minus;40</td><td>&minus;40</td></tr></table>
<h2>A quick mental estimate</h2>
<p>To roughly convert Celsius to Fahrenheit, double the number and add 30. For 20 &deg;C, that gives 70 &deg;F, close to the exact 68 &deg;F. To go the other way, subtract 30 and halve. The shortcut is handy for weather but drifts further off at very high temperatures, so use the exact values for cooking or science.</p>
<h2>What is Kelvin?</h2>
<p>Kelvin is the temperature scale used in science. It starts at absolute zero, the lowest possible temperature, so it has no negative values and is written without a degree sign. One kelvin is the same size as one Celsius degree, which makes converting between them a simple addition or subtraction of 273.15.</p>
<h2>Oven temperatures</h2>
<p>Recipes from different countries often use different scales. A recipe asking for 180 &deg;C is close to 350 &deg;F, and 200 &deg;C is close to 400 &deg;F. Fan or convection ovens usually run hotter, so some recipes suggest reducing the temperature a little. For measuring ingredients, try the <a href="/cooking-converter">cooking measurement converter</a>.</p>''',
faqs=[('How do I convert Fahrenheit to Celsius?','Subtract 32, then multiply by 5/9. For example, 72 &deg;F is (72 &minus; 32) &times; 5/9 &asymp; 22.2 &deg;C.'),
('At what temperature are Fahrenheit and Celsius the same?','At &minus;40 degrees, both scales read the same.'),
('What is 180 C in Fahrenheit?','180 &deg;C is 356 &deg;F. Recipes usually round it to 350 &deg;F.'),
('Can Kelvin be negative?','No. Zero kelvin is absolute zero, the lowest temperature possible.')],
related=['cooking-converter','weight-converter','length-converter','time-zone-converter'])

tool(slug='cooking-converter',name='Cooking Measurement Converter',cat='Converters',short='Cups, tablespoons, teaspoons, ml and more.',
title='Cooking Converter: Cups, Tablespoons, Teaspoons, mL | Mila Tools',
desc='Convert recipe measurements between cups, tablespoons, teaspoons, fluid ounces, pints, quarts, gallons, milliliters and liters. US and metric cups.',
lead='Convert recipe volumes in one step. The table shows your amount in every unit.',
tool='''<div class="tool"><div class="grid"><label>Value<input id="val" type="number" inputmode="decimal" value="1" step="any"></label><label>From<select id="from"></select></label><label>To<select id="to"></select></label></div>
<div class="row"><button type="button" id="swap" class="ghost">⇄ Swap units</button></div><div class="big" id="result"></div>
<table><thead><tr><th>Unit</th><th>Value</th></tr></thead><tbody id="all"></tbody></table></div>''',
js='''setupConverter(MT.COOK,{tsp:'teaspoons (US)',tbsp:'tablespoons (US)',floz:'fluid ounces (US)',cup:'cups (US)',mcup:'cups (metric, 250 mL)',pt:'pints (US)',qt:'quarts (US)',gal:'gallons (US)',ml:'milliliters',l:'liters'},'cup','ml');''',
article='''<h2>US kitchen measurements</h2>
<p>US recipes measure most ingredients by volume, and the units fit together neatly:</p>
<table><tr><th>Unit</th><th>Equals</th><th>Milliliters</th></tr>
<tr><td>1 teaspoon</td><td>&mdash;</td><td>about 4.93</td></tr><tr><td>1 tablespoon</td><td>3 teaspoons</td><td>about 14.79</td></tr>
<tr><td>1 fluid ounce</td><td>2 tablespoons</td><td>about 29.57</td></tr><tr><td>1 cup</td><td>16 tablespoons or 8 fl oz</td><td>about 236.6</td></tr>
<tr><td>1 pint</td><td>2 cups</td><td>about 473.2</td></tr><tr><td>1 quart</td><td>2 pints</td><td>about 946.4</td></tr><tr><td>1 gallon</td><td>4 quarts</td><td>about 3,785</td></tr></table>
<p>So &frac14; cup is 4 tablespoons, &frac13; cup is 5 tablespoons plus 1 teaspoon, and &frac12; cup is 8 tablespoons.</p>
<h2>US cups versus metric cups</h2>
<p>A US customary cup is about 236.6 mL. Australia, New Zealand, Canada and some other countries often use a metric cup of 250 mL. The difference is small for one cup but adds up in larger quantities, so it is worth knowing where a recipe comes from. Both are included in the converter. British recipes usually give metric weights, and an Imperial pint (about 568 mL) is larger than a US pint.</p>
<h2>Volume is not weight</h2>
<p>This tool converts volume to volume. Converting cups to grams depends on the ingredient: a cup of flour weighs much less than a cup of sugar or honey, and how you fill the cup changes the result. For baking, where precision matters, a kitchen scale and a recipe written in grams give the most consistent results. Water is the one easy case: 1 mL of water weighs about 1 gram.</p>
<h2>Scaling a recipe</h2>
<p>To halve or double a recipe, convert awkward amounts into a smaller unit first. Half of &frac13; cup is easier to measure as 2 tablespoons plus 2 teaspoons than as &frac16; cup. For oven settings in recipes from abroad, use the <a href="/temperature-converter">temperature converter</a>.</p>''',
faqs=[('How many tablespoons are in a cup?','16 US tablespoons make one US cup.'),
('How many teaspoons are in a tablespoon?','3 teaspoons equal 1 tablespoon.'),
('How many mL are in a cup?','A US cup is about 236.6 mL. A metric cup is 250 mL.'),
('Can I convert cups of flour to grams here?','No. Cups measure volume, and the weight of a cup depends on the ingredient. Use a recipe that lists grams, or weigh a cup of the ingredient yourself.')],
related=['temperature-converter','weight-converter','length-converter','percentage-calculator'])
