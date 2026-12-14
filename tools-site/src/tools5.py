
tool(slug='compound-interest-calculator',name='Compound Interest Calculator',cat='Money',short='See how savings grow with interest and monthly deposits.',
title='Compound Interest Calculator with Monthly Contributions | Mila Tools',
desc='Calculate how much your savings or investment could grow with compound interest. Add monthly deposits, choose the compounding frequency and see a year-by-year table.',
lead='Enter a starting balance, a regular deposit and an interest rate to see what your money could be worth over time.',
tool='''<div class="tool"><div class="grid"><label>Starting balance<input id="p" type="number" inputmode="decimal" value="10000" min="0" step="100"></label>
<label>Monthly deposit<input id="c" type="number" inputmode="decimal" value="200" min="0" step="10"></label>
<label>Annual interest rate (%)<input id="r" type="number" inputmode="decimal" value="5" step="0.1"></label>
<label>Years<input id="y" type="number" inputmode="decimal" value="10" min="1" max="80" step="1"></label>
<label>Compounded<select id="n"><option value="1">Annually</option><option value="2">Semiannually</option><option value="4">Quarterly</option><option value="12" selected>Monthly</option><option value="365">Daily</option></select></label></div>
<div class="out"><div>Future balance<b id="o_bal"></b></div><div>Total you put in<b id="o_in"></b></div><div>Interest earned<b id="o_int"></b></div></div>
<details style="margin-top:16px"><summary>Year-by-year growth</summary><div style="overflow-x:auto"><table><thead><tr><th>Year</th><th>Total deposited</th><th>Interest so far</th><th>Balance</th></tr></thead><tbody id="rows"></tbody></table></div></details>
<p class="note">An illustration of a fixed rate. Real investments rise and fall, and savings rates change.</p></div>''',
js=r'''var run=function(){var y=Math.min(80,Math.max(1,n('y')));var r=MT.compound(n('p'),n('r'),y,+$('n').value,n('c'));$('o_bal').textContent=fmt(r.balance);$('o_in').textContent=fmt(r.contributed);$('o_int').textContent=fmt(r.interest);var h='';r.rows.forEach(function(x){h+='<tr><td>'+x.year+'</td><td>'+fmt(x.contrib)+'</td><td>'+fmt(x.interest)+'</td><td>'+fmt(x.balance)+'</td></tr>';});$('rows').innerHTML=h;};bind(['p','c','r','y','n'],run);''',
article='''<h2>What compound interest means</h2>
<p>Simple interest is paid only on the amount you started with. Compound interest is paid on the starting amount <em>and</em> on the interest it has already earned, so growth builds on itself. Left alone for long enough, the interest portion can become larger than the money you put in.</p>
<h2>How this calculator works</h2>
<p>For a starting balance with no deposits, the formula is <strong>A = P &times; (1 + r/n)<sup>nt</sup></strong>, where P is the starting balance, r is the annual rate as a decimal, n is how many times a year interest is compounded and t is the number of years. Ten thousand at 5% compounded monthly for 10 years grows to about 16,470.09, so the interest earned is about 6,470.09.</p>
<p>When you add a monthly deposit, the calculator works month by month. It converts the annual rate into an equivalent monthly rate for the compounding option you chose, adds a month of interest to the balance, and then adds your deposit at the end of the month. With a 200 deposit every month on top of the same 10,000, the balance after 10 years is about 47,526.55, of which 34,000 is money you contributed and about 13,526.55 is interest.</p>
<h2>Why time matters more than you expect</h2>
<p>The longer money compounds, the faster it grows, because each year earns interest on a bigger base. Starting earlier with smaller deposits can beat starting later with larger ones.</p>
<h2>The rule of 72</h2>
<p>A handy mental shortcut: divide 72 by the annual interest rate to estimate how many years it takes to double your money. At 6%, that is about 12 years. It is an approximation and works best for rates between about 4% and 12%.</p>
<h2>Compounding frequency</h2>
<p>More frequent compounding gives slightly more interest at the same stated rate, but the difference between monthly and daily is small. When you compare savings accounts, look at the annual percentage yield (APY), which already includes the effect of compounding.</p>
<p>This calculator ignores taxes, fees and inflation, all of which reduce real returns. To work out what borrowing costs, use the <a href="/loan-calculator">loan calculator</a>.</p>''',
faqs=[('What is the compound interest formula?','A = P(1 + r/n)^(nt), where P is the starting amount, r the annual rate as a decimal, n the compounding periods per year and t the years.'),
('Are deposits added at the start or end of each month?','At the end of each month, after that month\'s interest has been added.'),
('Does this guarantee my investment will grow like this?','No. It assumes one fixed rate for the whole period. Stock market returns vary from year to year and can be negative, so treat the result as an illustration, not a forecast.'),
('What is the difference between APR and APY?','APR is the stated yearly rate without compounding. APY includes the effect of compounding, so it is slightly higher when interest is added more than once a year.')],
related=['loan-calculator','percentage-calculator','hourly-wage-calculator','discount-calculator'])

tool(slug='hourly-wage-calculator',name='Hourly to Salary Calculator',cat='Money',short='Convert hourly pay to yearly, monthly and weekly pay.',
title='Hourly to Salary Calculator: Hourly, Weekly, Monthly, Yearly Pay | Mila Tools',
desc='Convert hourly wage to annual salary or salary to hourly pay. See daily, weekly, biweekly, monthly and yearly gross pay using your own hours and weeks worked.',
lead='Enter what you earn in any pay period and see it converted to every other one. Adjust your hours and weeks to match your job.',
tool='''<div class="tool"><div class="grid"><label>I earn<input id="amt" type="number" inputmode="decimal" value="25" min="0" step="0.01"></label>
<label>Per<select id="unit"><option value="hour" selected>Hour</option><option value="day">Day</option><option value="week">Week</option><option value="biweek">2 weeks</option><option value="month">Month</option><option value="year">Year</option></select></label></div>
<div class="grid" style="margin-top:12px"><label>Hours per week<input id="hpw" type="number" inputmode="decimal" value="40" min="1" step="0.5"></label><label>Days per week<input id="dpw" type="number" inputmode="decimal" value="5" min="1" max="7" step="1"></label><label>Weeks per year<input id="wpy" type="number" inputmode="decimal" value="52" min="1" max="52" step="1"></label></div>
<table><thead><tr><th>Pay period</th><th>Gross pay</th></tr></thead><tbody id="rows"></tbody></table><p class="note">Gross pay, before taxes and deductions.</p></div>''',
js=r'''var L={hour:'Hourly',day:'Daily',week:'Weekly',biweek:'Every 2 weeks',month:'Monthly',year:'Yearly'};var run=function(){var w=MT.wage(n('amt'),$('unit').value,Math.max(1,n('hpw')),Math.max(1,n('dpw')),Math.max(1,n('wpy')));var h='';Object.keys(L).forEach(function(k){h+='<tr><td>'+L[k]+'</td><td><b>'+fmt(w[k])+'</b></td></tr>';});$('rows').innerHTML=h;};bind(['amt','unit','hpw','dpw','wpy'],run);''',
article='''<h2>How hourly pay becomes a salary</h2>
<p>The standard conversion is <strong>annual pay = hourly rate &times; hours per week &times; weeks per year</strong>. At 25 an hour for 40 hours a week over 52 weeks, that is 25 &times; 40 &times; 52 = 52,000 a year. Divide by 12 for monthly pay (about 4,333.33), by 26 for pay every two weeks (2,000.00) and by 52 for weekly pay (1,000.00).</p>
<p>To go the other way, divide a salary by the number of hours worked in the year. A 52,000 salary over 2,080 hours (40 &times; 52) is 25 per hour.</p>
<h2>Adjust the numbers to match your job</h2>
<ul><li><strong>Part-time work:</strong> change hours per week to the hours you actually work.</li>
<li><strong>Unpaid time off:</strong> if you take unpaid weeks, lower the weeks per year, for example to 50.</li>
<li><strong>Four-day weeks:</strong> set days per week to 4 and hours to 32 or 40, depending on the schedule.</li>
<li><strong>Salaried to hourly:</strong> choose Year as the pay period, enter your salary and read the hourly row.</li></ul>
<h2>What is not included</h2>
<p>These figures are gross pay, meaning before income tax, social security and medicare contributions, health insurance and retirement deductions. Your take-home pay will be lower, and the difference depends on where you live and your personal situation. Overtime premiums, bonuses and tips are not included either.</p>
<h2>Comparing a salary with an hourly job</h2>
<p>A salary can look bigger than an hourly offer until you count the hours. If a salaried job regularly takes 50 hours a week, its real hourly rate is lower than a 40-hour calculation suggests. Enter your true weekly hours to compare fairly. Also consider benefits such as paid leave, insurance and retirement matching, which have real value but are not part of the pay rate.</p>
<p>To see how a raise or a discount changes a number, use the <a href="/percentage-calculator">percentage calculator</a>. To see how saving part of your pay could grow, try the <a href="/compound-interest-calculator">compound interest calculator</a>.</p>''',
faqs=[('How much is 20 an hour per year?','At 40 hours a week for 52 weeks, 20 an hour is 41,600 a year before taxes.'),
('How many working hours are in a year?','A full-time schedule of 40 hours for 52 weeks is 2,080 hours. The exact figure depends on your schedule and unpaid time off.'),
('Is this before or after tax?','Before. The calculator shows gross pay only.'),
('How do I convert a salary to hourly pay?','Pick "Year" as the pay period, enter your salary, and read the hourly row. It divides by your hours per week times weeks per year.')],
related=['compound-interest-calculator','percentage-calculator','loan-calculator','tip-calculator'])

tool(slug='sales-tax-calculator',name='Sales Tax Calculator',cat='Money',short='Add sales tax to a price, or remove it from a total.',
title='Sales Tax Calculator: Add or Remove Tax from a Price | Mila Tools',
desc='Add sales tax to a price to see the total, or work backwards from a tax-inclusive total to find the pre-tax price and the tax paid. Works with any tax rate.',
lead='Choose whether to add tax to a price or take it out of a total, enter your local rate and get the answer instantly.',
tool='''<div class="tool"><div class="chips" id="mode"><button type="button" data-m="add" class="on">Add tax to a price</button><button type="button" data-m="remove">Remove tax from a total</button></div>
<div class="grid" style="margin-top:12px"><label><span id="plabel">Price before tax</span><input id="price" type="number" inputmode="decimal" value="80" min="0" step="0.01"></label><label>Sales tax rate (%)<input id="rate" type="number" inputmode="decimal" value="7.5" min="0" step="0.01"></label></div>
<div class="out"><div id="l1">Sales tax<b id="o1"></b></div><div id="l2">Total price<b id="o2"></b></div></div></div>''',
js=r'''var mode='add';var run=function(){var p=n('price'),r=n('rate');if(mode==='add'){var a=MT.taxAdd(p,r);$('l1').firstChild.nodeValue='Sales tax';$('l2').firstChild.nodeValue='Total price';$('o1').textContent=fmt(a.tax);$('o2').textContent=fmt(a.total);}else{var b=MT.taxRemove(p,r);$('l1').firstChild.nodeValue='Tax included';$('l2').firstChild.nodeValue='Price before tax';$('o1').textContent=fmt(b.tax);$('o2').textContent=fmt(b.pre);}};
document.querySelectorAll('#mode button').forEach(function(b){b.onclick=function(){mode=b.dataset.m;document.querySelectorAll('#mode button').forEach(function(x){x.classList.toggle('on',x===b);});$('plabel').textContent=mode==='add'?'Price before tax':'Total price including tax';run();};});bind(['price','rate'],run);''',
article='''<h2>Adding sales tax</h2>
<p>Sales tax is a percentage added to the price at the register. Multiply the price by the rate and divide by 100 to get the tax, then add it to the price. An 80.00 item at a 7.5% rate has tax of 80 &times; 7.5 &divide; 100 = 6.00, so you pay 86.00. A shortcut is to multiply the price by 1 plus the rate as a decimal: 80 &times; 1.075 = 86.00.</p>
<h2>Removing sales tax from a total</h2>
<p>If you only know the final price, the pre-tax price is the total divided by 1 plus the rate. A 107.00 total with 7% tax included came from a 100.00 price, because 107 &divide; 1.07 = 100, and the tax was 7.00. A common mistake is to subtract the percentage from the total directly. Taking 7% off 107.00 gives 99.51, which is wrong, because the tax was calculated on the smaller original price, not on the total.</p>
<h2>Finding your rate</h2>
<p>In the United States there is no single sales tax rate. States set their own rates, and many cities and counties add more on top, so the total can differ even between neighbouring towns. A handful of states, including Oregon, Montana, New Hampshire and Delaware, do not charge a general state sales tax. Some items, such as groceries or clothing, are taxed at a lower rate or not at all in certain places. Your receipt shows exactly what was charged, and your state revenue department publishes official rates.</p>
<p>Other countries use value-added tax (VAT) or goods and services tax (GST), which work the same way for this calculation: the displayed price in many countries already includes tax, so use <em>Remove tax from a total</em> to see the net amount.</p>
<h2>Useful for business owners too</h2>
<p>Sellers often need to split a tax-inclusive sale into net revenue and tax collected. Enter the total and the rate to see both figures. This tool is for quick estimates and is not tax advice. Check your local rules for exact reporting and rounding requirements.</p>
<p>If the item is on sale, work out the sale price first with the <a href="/discount-calculator">discount calculator</a>, then add tax. Tax is normally charged on the discounted price.</p>''',
faqs=[('How do I calculate sales tax?','Multiply the price by the tax rate as a decimal. For a 7.5% rate, multiply by 0.075 and add the result to the price.'),
('How do I find the price before tax?','Divide the total by 1 plus the tax rate as a decimal. For a 7% rate, divide by 1.07.'),
('Is tax calculated before or after a discount?','Usually after. Tax is normally charged on the price you actually pay, though rules differ for some coupons, so check your receipt.'),
('Does this work for VAT or GST?','Yes. They are percentage-based taxes, so the same formulas apply.')],
related=['discount-calculator','tip-calculator','percentage-calculator','split-bill-calculator'])

tool(slug='discount-calculator',name='Discount Calculator',cat='Money',short='Sale price, savings and percent off, with stacked discounts.',
title='Discount Calculator: Sale Price, Percent Off and Savings | Mila Tools',
desc='Find the sale price after a percentage discount, see how much you save, combine two discounts, add sales tax, or work out the percent off from two prices.',
lead='Enter the original price and the discount to see the sale price and your savings. Add a second discount or tax if you need to.',
tool='''<div class="tool"><div class="grid"><label>Original price<input id="orig" type="number" inputmode="decimal" value="80" min="0" step="0.01"></label><label>Discount (%)<input id="d1" type="number" inputmode="decimal" value="25" min="0" max="100" step="0.5"></label>
<label>Extra discount (%) optional<input id="d2" type="number" inputmode="decimal" value="0" min="0" max="100" step="0.5"></label><label>Sales tax (%) optional<input id="tax" type="number" inputmode="decimal" value="0" min="0" step="0.01"></label></div>
<div class="chips" id="chips"><button data-v="10">10% off</button><button data-v="20">20% off</button><button data-v="25">25% off</button><button data-v="30">30% off</button><button data-v="50">50% off</button><button data-v="70">70% off</button></div>
<div class="out"><div>Sale price<b id="o_sale"></b></div><div>You save<b id="o_save"></b></div><div>Total discount<b id="o_eff"></b></div><div>Total with tax<b id="o_tot"></b></div></div>
<h3>Find the percent off</h3><div class="grid"><label>Original price<input id="a" type="number" inputmode="decimal" value="120" step="0.01"></label><label>Sale price<input id="b" type="number" inputmode="decimal" value="90" step="0.01"></label></div><div class="big" id="o_pct"></div></div>''',
js=r'''var run=function(){var r=MT.discount(n('orig'),n('d1'),n('d2'),n('tax'));$('o_sale').textContent=fmt(r.sale);$('o_save').textContent=fmt(r.saved);$('o_eff').textContent=fmtN(+r.effective.toFixed(2))+'%';$('o_tot').textContent=fmt(r.total);};
document.querySelectorAll('#chips button').forEach(function(b){b.onclick=function(){$('d1').value=b.dataset.v;run();};});bind(['orig','d1','d2','tax'],run);
bind(['a','b'],function(){var v=MT.discountFrom(n('a'),n('b'));$('o_pct').textContent=isFinite(v)?(v>=0?fmtN(+v.toFixed(2))+'% off':fmtN(+(-v).toFixed(2))+'% more expensive'):'Original price cannot be 0';});''',
article='''<h2>How a discount is calculated</h2>
<p>To find the sale price, multiply the original price by one minus the discount as a decimal. A 25% discount on 80.00 is 80 &times; (1 &minus; 0.25) = 60.00, so you save 20.00. Another way to think about it is that you pay 75% of the original price.</p>
<h2>Stacked discounts are not added together</h2>
<p>When a store offers 25% off and then an extra 10% off at checkout, the two do not add up to 35%. The second discount applies to the price that is already reduced. On 80.00, the first discount leaves 60.00, and 10% off that is 54.00. The total saving is 26.00, or 32.5%. That is why this calculator has a separate box for the extra discount.</p>
<h2>Working out the percent off</h2>
<p>If you only see the old and new prices, use the lower box. The percent off is (original &minus; sale) &divide; original &times; 100. A jacket reduced from 120.00 to 90.00 is 30.00 off, which is 25%. If the new price is higher, the result tells you how much more expensive it has become.</p>
<h2>Is the deal actually good?</h2>
<ul><li><strong>Check the starting price.</strong> A big percentage off a price that was inflated beforehand is not a bargain. Compare with other stores.</li>
<li><strong>Do you need it?</strong> A 50% saving on something you will not use is still money spent.</li>
<li><strong>Look for conditions.</strong> Coupons may exclude some items, require a minimum spend or not combine with other offers.</li>
<li><strong>Add tax and shipping.</strong> The tax box shows the total at the register. Free shipping thresholds can change the real cost.</li></ul>
<p>Sales tax is normally charged on the discounted price, so enter your local rate to see the final amount, or use the <a href="/sales-tax-calculator">sales tax calculator</a> on its own. For other percentage questions, see the <a href="/percentage-calculator">percentage calculator</a>.</p>''',
faqs=[('How do I calculate 30% off?','Multiply the price by 0.70. For a 50.00 item, 50 &times; 0.70 = 35.00, so you save 15.00.'),
('Do two discounts add up?','No. The second discount applies to the already reduced price. 20% off and then 10% off is 28% off in total, not 30%.'),
('How do I find the original price from a sale price?','Divide the sale price by one minus the discount. If an item costs 60.00 after 25% off, the original was 60 &divide; 0.75 = 80.00.'),
('Is sales tax added before or after the discount?','Normally after. Tax is charged on the price you pay.')],
related=['sales-tax-calculator','percentage-calculator','tip-calculator','hourly-wage-calculator'])

tool(slug='fuel-cost-calculator',name='Fuel Cost & Trip Calculator',cat='Money',short='Estimate gas cost for a trip and split it between riders.',
title='Fuel Cost Calculator: Gas Cost for a Trip (mpg or L/100km) | Mila Tools',
desc='Estimate the fuel cost of a road trip from distance, fuel economy and fuel price. Works in miles and mpg or kilometers and L/100km, with a per-person split.',
lead='Enter your trip distance, your vehicle\'s fuel economy and the price of fuel to see the cost, then split it between passengers.',
tool='''<div class="tool"><div class="chips" id="units"><button type="button" data-u="us" class="on">Miles / mpg / per gallon</button><button type="button" data-u="metric">Kilometers / L per 100 km / per liter</button></div>
<div class="grid" style="margin-top:12px"><label><span id="ldist">Distance (miles)</span><input id="dist" type="number" inputmode="decimal" value="300" min="0" step="1"></label><label><span id="leff">Fuel economy (mpg)</span><input id="eff" type="number" inputmode="decimal" value="30" min="0.1" step="0.1"></label><label><span id="lprice">Fuel price (per gallon)</span><input id="price" type="number" inputmode="decimal" value="3.50" min="0" step="0.01"></label><label>People sharing<input id="ppl" type="number" inputmode="numeric" value="1" min="1" step="1"></label></div>
<div class="row"><label class="ck"><input id="rt" type="checkbox">Round trip (double the distance)</label></div>
<div class="out"><div>Fuel needed<b id="o_fuel"></b></div><div>Trip cost<b id="o_cost"></b></div><div>Cost per person<b id="o_pp"></b></div><div>Cost per <span id="ud">mile</span><b id="o_pd"></b></div></div></div>''',
js=r'''var metric=false;var run=function(){var e=Math.max(0.1,n('eff'));var r=MT.fuel(n('dist'),e,n('price'),metric,$('rt').checked);var p=Math.max(1,Math.floor(n('ppl')));$('o_fuel').textContent=fmt(r.fuel,1)+(metric?' L':' gal');$('o_cost').textContent=fmt(r.cost);$('o_pp').textContent=fmt(r.cost/p);$('o_pd').textContent=fmt(r.perDist,3);};
document.querySelectorAll('#units button').forEach(function(b){b.onclick=function(){metric=b.dataset.u==='metric';document.querySelectorAll('#units button').forEach(function(x){x.classList.toggle('on',x===b);});$('ldist').textContent=metric?'Distance (km)':'Distance (miles)';$('leff').textContent=metric?'Fuel economy (L per 100 km)':'Fuel economy (mpg)';$('lprice').textContent=metric?'Fuel price (per liter)':'Fuel price (per gallon)';$('ud').textContent=metric?'km':'mile';$('dist').value=metric?500:300;$('eff').value=metric?7:30;$('price').value=metric?'1.80':'3.50';run();};});bind(['dist','eff','price','ppl','rt'],run);''',
article='''<h2>How the trip cost is worked out</h2>
<p>The calculation has two steps. First, the fuel needed: in US units that is distance divided by miles per gallon, and in metric units it is distance &times; liters per 100 km &divide; 100. Then the cost is fuel needed multiplied by the price of fuel. A 300-mile trip at 30 mpg uses 10 gallons, and at 3.50 a gallon that costs 35.00. In metric, 500 km at 7 L/100 km uses 35 liters, and at 1.80 a liter costs 63.00.</p>
<h2>Finding your fuel economy</h2>
<p>The most accurate number is your own. Fill the tank, reset the trip meter, drive normally, then refill. Divide the miles driven by the gallons added to get miles per gallon, or divide the liters added by the distance in hundreds of kilometers. Manufacturer figures are measured in standard conditions and are often better than real-world results.</p>
<h2>What changes your actual cost</h2>
<ul><li><strong>Speed:</strong> most vehicles use more fuel at high highway speeds because of air resistance.</li>
<li><strong>Load and roof racks:</strong> extra weight and drag increase consumption.</li>
<li><strong>Traffic and terrain:</strong> stop-and-go driving and steep hills use more fuel than steady cruising.</li>
<li><strong>Tire pressure and weather:</strong> under-inflated tires and cold weather can both lower efficiency.</li>
<li><strong>Air conditioning:</strong> running it costs some fuel, especially at low speeds.</li></ul>
<h2>Splitting costs with passengers</h2>
<p>Enter the number of people sharing and the calculator divides the fuel cost evenly. For longer trips, remember to account for tolls, parking and wear on the vehicle, which are not included here. For an electric vehicle, you can still use the idea: divide distance by miles per kWh, then multiply by your price per kWh, though this tool is set up for liquid fuel.</p>
<p>To divide other shared costs such as dinner on the way, use the <a href="/split-bill-calculator">split the bill calculator</a>. Need to switch units? The <a href="/length-converter">length converter</a> turns miles into kilometers.</p>''',
faqs=[('How do I calculate gas cost for a trip?','Divide the distance by your miles per gallon to get gallons needed, then multiply by the price per gallon.'),
('How do I convert mpg to L/100 km?','Divide 235.215 by the mpg figure for US gallons. For example, 30 mpg is about 7.8 L/100 km.'),
('Does the calculator include tolls?','No. Only fuel is included, so add tolls, parking and other costs separately.'),
('Why is my real fuel use higher than the calculator says?','Speed, traffic, load, weather and tire pressure all change fuel use. Use your own measured economy for the best estimate.')],
related=['split-bill-calculator','length-converter','percentage-calculator','discount-calculator'])
