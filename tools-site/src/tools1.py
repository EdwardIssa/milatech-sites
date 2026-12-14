
tool(slug='tip-calculator',name='Tip Calculator',cat='Money',short='Work out the tip, total and each person\'s share.',
title='Tip Calculator: Tip, Total and Split per Person | Mila Tools',
desc='Free tip calculator. Enter the bill and tip percentage to see the tip, the total, and what each person owes when you split it. Instant and private.',
lead='Enter your bill, choose a tip percentage, and see the tip, the total and each person\'s share instantly.',
tool='''<div class="tool"><div class="grid"><label>Bill amount<input id="bill" type="number" inputmode="decimal" value="64.50" min="0" step="0.01"></label>
<label>Tip percentage<input id="pct" type="number" inputmode="decimal" value="18" min="0" step="0.5"></label>
<label>Number of people<input id="people" type="number" inputmode="numeric" value="1" min="1" step="1"></label></div>
<div class="chips" id="chips"><button data-v="10">10%</button><button data-v="15">15%</button><button data-v="18">18%</button><button data-v="20">20%</button><button data-v="22">22%</button><button data-v="25">25%</button></div>
<div class="out"><div>Tip<b id="o_tip"></b></div><div>Total<b id="o_total"></b></div><div>Each person pays<b id="o_pp"></b></div><div>Tip per person<b id="o_tpp"></b></div></div></div>''',
js='''var run=function(){var r=MT.tip(n('bill'),n('pct'),n('people'));$('o_tip').textContent=fmt(r.tip);$('o_total').textContent=fmt(r.total);$('o_pp').textContent=fmt(r.perPerson);$('o_tpp').textContent=fmt(r.tipPerPerson);document.querySelectorAll('#chips button').forEach(function(b){b.classList.toggle('on',+b.dataset.v===n('pct'));});};
document.querySelectorAll('#chips button').forEach(function(b){b.onclick=function(){$('pct').value=b.dataset.v;run();};});bind(['bill','pct','people'],run);''',
article='''<h2>How the tip is calculated</h2>
<p>A tip is a percentage of the bill. To find it, multiply the bill by the percentage and divide by 100. On a bill of 64.50 with an 18% tip, the tip is 64.50 &times; 18 &divide; 100 = 11.61, and the total comes to 76.11. If several people are sharing, the calculator divides the total evenly so everyone pays the same amount, and it shows how much of each share is tip.</p>
<p>The quick buttons cover the percentages people use most often, but you can type any value, including decimals like 17.5. The results update as you type, so you can try a few percentages and pick the one that feels right.</p>
<h2>Should you tip on the amount before or after tax?</h2>
<p>Etiquette guides usually suggest tipping on the pre-tax amount, since tax is not part of the service. Many people simply tip on the total because it is easier to read off the receipt. The difference is small either way. If you want to tip on the pre-tax amount, enter the subtotal as the bill. For a bill that includes tax and is being split by a group, the <a href="/split-bill-calculator">split the bill calculator</a> lets you enter tax separately.</p>
<h2>Mental math shortcuts</h2>
<ul><li><strong>10%:</strong> move the decimal point one place to the left. 10% of 64.50 is 6.45.</li>
<li><strong>20%:</strong> double the 10% figure. 20% of 64.50 is 12.90.</li>
<li><strong>15%:</strong> take 10% and add half of it again. 6.45 + 3.23 is about 9.68.</li>
<li><strong>25%:</strong> divide the bill by four.</li></ul>
<p>Customs differ a lot from country to country. In the United States, tipping at sit-down restaurants is expected and the commonly quoted range is roughly 15% to 20%, while in many other countries service is included in the price and tipping is optional or small. When you are travelling, it is worth checking the local custom before you pay.</p>''',
faqs=[('How do I calculate a 20% tip?','Multiply the bill by 0.20. A quick way is to find 10% by moving the decimal point one place left, then double it. For a 50.00 bill, 10% is 5.00, so a 20% tip is 10.00.'),
('How do I split a tip between several people?','Enter the number of people and the calculator divides the total, including the tip, evenly. It also shows each person\'s portion of the tip on its own.'),
('Does this tip calculator store my numbers?','No. Everything is calculated in your browser and nothing you type is sent to a server.'),
('Can I enter a custom tip percentage?','Yes. Type any percentage into the tip field, including decimals such as 12.5 or 17.5.')],
related=['split-bill-calculator','percentage-calculator','loan-calculator','random-name-picker'])

tool(slug='split-bill-calculator',name='Split the Bill Calculator',cat='Money',short='Divide a bill with tax and tip between friends.',
title='Split the Bill Calculator with Tax and Tip | Mila Tools',
desc='Split a restaurant bill fairly. Add tax and tip, choose how many people are paying, and optionally round each share up to a whole number.',
lead='Add the subtotal, tax and tip, and see exactly what each person owes, with an option to round shares up so nobody hunts for coins.',
tool='''<div class="tool"><div class="grid"><label>Subtotal (before tax)<input id="sub" type="number" inputmode="decimal" value="120" min="0" step="0.01"></label>
<label>Tax amount<input id="tax" type="number" inputmode="decimal" value="9.60" min="0" step="0.01"></label>
<label>Tip percentage<input id="tip" type="number" inputmode="decimal" value="18" min="0" step="0.5"></label>
<label>Number of people<input id="people" type="number" inputmode="numeric" value="4" min="1" step="1"></label></div>
<div class="row"><label class="ck"><input id="pre" type="checkbox" checked>Tip on the pre-tax subtotal</label><label class="ck"><input id="round" type="checkbox">Round each share up to a whole number</label></div>
<div class="out"><div>Tip<b id="o_tip"></b></div><div>Bill total<b id="o_total"></b></div><div>Each person pays<b id="o_pp"></b></div><div>Total collected<b id="o_col"></b></div></div></div>''',
js='''var run=function(){var r=MT.split(n('sub'),n('tax'),n('tip'),n('people'),$('pre').checked,$('round').checked);$('o_tip').textContent=fmt(r.tip);$('o_total').textContent=fmt(r.total);$('o_pp').textContent=fmt(r.perPerson);$('o_col').textContent=fmt(r.collected);};bind(['sub','tax','tip','people','pre','round'],run);''',
article='''<h2>How the split works</h2>
<p>The calculator adds three things together: the subtotal, the tax, and the tip. The tip is worked out as a percentage of either the pre-tax subtotal or the subtotal plus tax, depending on the checkbox. The grand total is then divided evenly by the number of people. For example, a 120.00 subtotal with 9.60 tax and an 18% tip on the pre-tax amount gives a tip of 21.60 and a total of 151.20. Split four ways, that is 37.80 each.</p>
<h2>Rounding up</h2>
<p>When everyone is paying in cash or sending money through an app, exact amounts like 37.80 can be awkward. Tick <em>Round each share up</em> and each share becomes the next whole number, here 38.00. The <em>Total collected</em> box shows how much the group will hand over in total, so you can see how much extra goes to the server as a slightly bigger tip.</p>
<h2>When an even split is not fair</h2>
<p>An even split is quick and works well when everyone ordered similar things. If one person had a much more expensive meal, or some people did not drink, an even split can feel unfair. In that case, a simple approach is:</p>
<ol><li>Have each person add up the items they ordered.</li>
<li>Work out each person\'s share of the subtotal as a fraction of the whole.</li>
<li>Apply the same fraction to the tax and tip.</li></ol>
<p>So someone whose food came to a quarter of the subtotal pays a quarter of the tax and tip as well. You can use the <a href="/percentage-calculator">percentage calculator</a> to find each person\'s fraction quickly.</p>
<h2>Where to find the tax amount</h2>
<p>Most receipts list the subtotal, the tax, and the total separately. Enter the tax as an amount rather than a rate, since local tax rates vary and the receipt already shows the exact figure. If your receipt includes a service charge, check whether it is meant as the tip before adding another one.</p>''',
faqs=[('Should the tip be calculated before or after tax?','Etiquette guides commonly suggest tipping on the pre-tax subtotal, which is the default here. Untick the box if you prefer to tip on the amount including tax.'),
('What does "total collected" mean?','It is each person\'s share multiplied by the number of people. It only differs from the bill total when you round shares up, and the difference is extra money left for the server.'),
('Can I split a bill with no tip?','Yes. Set the tip percentage to 0 and the calculator will divide just the subtotal and tax.'),
('Is my information saved?','No. The math runs entirely in your browser.')],
related=['tip-calculator','percentage-calculator','random-name-picker','loan-calculator'])

tool(slug='percentage-calculator',name='Percentage Calculator',cat='Math',short='Percent of a number, percent change and more.',
title='Percentage Calculator: Percent Of, Percent Change, What Percent | Mila Tools',
desc='Three percentage calculators in one: find X% of a number, what percent one number is of another, and the percentage increase or decrease between two values.',
lead='Answer the three most common percentage questions. Each box updates as you type.',
tool='''<div class="tool"><h3 style="margin-top:0">What is X% of Y?</h3><div class="grid"><label>Percent<input id="a1" type="number" inputmode="decimal" value="15"></label><label>Of number<input id="b1" type="number" inputmode="decimal" value="80"></label></div><div class="big" id="r1"></div>
<h3>X is what percent of Y?</h3><div class="grid"><label>Value<input id="a2" type="number" inputmode="decimal" value="30"></label><label>Total<input id="b2" type="number" inputmode="decimal" value="120"></label></div><div class="big" id="r2"></div>
<h3>Percentage change from X to Y</h3><div class="grid"><label>From<input id="a3" type="number" inputmode="decimal" value="50"></label><label>To<input id="b3" type="number" inputmode="decimal" value="65"></label></div><div class="big" id="r3"></div></div>''',
js='''bind(['a1','b1'],function(){$('r1').textContent=fmtN(MT.percentOf(n('a1'),n('b1')));});
bind(['a2','b2'],function(){var v=MT.whatPercent(n('a2'),n('b2'));$('r2').textContent=isFinite(v)?fmtN(v)+'%':'Total cannot be 0';});
bind(['a3','b3'],function(){var v=MT.pctChange(n('a3'),n('b3'));$('r3').textContent=isFinite(v)?(v>0?'+':'')+fmtN(v)+'% '+(v>0?'increase':v<0?'decrease':'(no change)'):'Starting value cannot be 0';});''',
article='''<h2>The three percentage formulas</h2>
<p>"Percent" means "per hundred", so every percentage problem is really a division or multiplication by 100. The calculator above handles the three questions people ask most:</p>
<ul><li><strong>X% of Y</strong> = Y &times; X &divide; 100. For example, 15% of 80 is 80 &times; 15 &divide; 100 = 12. This is how you work out a discount, a tip or a sales tax amount.</li>
<li><strong>X is what percent of Y</strong> = X &divide; Y &times; 100. If you scored 30 out of 120, that is 30 &divide; 120 &times; 100 = 25%.</li>
<li><strong>Percentage change</strong> = (new &minus; old) &divide; |old| &times; 100. Going from 50 to 65 is (65 &minus; 50) &divide; 50 &times; 100 = a 30% increase. A negative result means a decrease.</li></ul>
<h2>Common mistakes</h2>
<p><strong>Percentage change is not symmetric.</strong> A price that rises from 50 to 65 has gone up 30%, but a fall from 65 back to 50 is only about a 23% decrease, because the starting value is different. This is why a 50% loss needs a 100% gain to get back to where you started.</p>
<p><strong>Percent versus percentage points.</strong> If an interest rate moves from 4% to 5%, it has risen by one percentage point, but by 25% in relative terms. Both statements are correct, they just measure different things, so it helps to be clear which one you mean.</p>
<p><strong>Stacked discounts do not add up.</strong> A 20% discount followed by another 10% off is not 30% off. After the first discount you pay 80%, and 10% off that leaves 72% of the original price, a total discount of 28%.</p>
<h2>Everyday uses</h2>
<p>Percentages show up when comparing prices, reading test scores, checking a pay rise, working out tax, and tracking savings or weight changes. For money at restaurants, the <a href="/tip-calculator">tip calculator</a> does the percentage for you, and for borrowing, the <a href="/loan-calculator">loan calculator</a> turns an interest rate into a monthly payment.</p>''',
faqs=[('How do I calculate a percentage of a number?','Multiply the number by the percentage and divide by 100. For example, 25% of 200 is 200 &times; 25 &divide; 100 = 50.'),
('How do I work out a percentage increase?','Subtract the old value from the new one, divide by the old value, and multiply by 100. From 40 to 50 is (50 &minus; 40) &divide; 40 &times; 100 = 25%.'),
('Why can\'t the starting value be zero?','Percentage change divides by the starting value, and dividing by zero is undefined. Any increase from zero is not a meaningful percentage.'),
('How do I reverse a percentage, such as finding the price before tax?','Divide by one plus the rate. If a price including 8% tax is 54, the pre-tax price is 54 &divide; 1.08 = 50.')],
related=['tip-calculator','split-bill-calculator','gpa-calculator','loan-calculator'])

tool(slug='loan-calculator',name='Loan & Mortgage Calculator',cat='Money',short='Monthly payment, total interest and yearly schedule.',
title='Loan & Mortgage Payment Calculator with Amortization | Mila Tools',
desc='Calculate the monthly payment on a loan or mortgage, the total interest you will pay, and a year-by-year amortization schedule. Free and private.',
lead='Enter the amount, interest rate and term to see the monthly payment, total interest, and how the balance falls each year.',
tool='''<div class="tool"><div class="grid"><label>Loan amount<input id="p" type="number" inputmode="decimal" value="250000" min="0" step="100"></label>
<label>Annual interest rate (%)<input id="r" type="number" inputmode="decimal" value="6.5" min="0" step="0.01"></label>
<label>Term (years)<input id="y" type="number" inputmode="decimal" value="30" min="0.5" step="0.5"></label></div>
<div class="out"><div>Monthly payment<b id="o_pay"></b></div><div>Total interest<b id="o_int"></b></div><div>Total of payments<b id="o_tot"></b></div><div>Number of payments<b id="o_n"></b></div></div>
<details style="margin-top:16px"><summary>Year-by-year amortization schedule</summary><div style="overflow-x:auto"><table><thead><tr><th>Year</th><th>Principal paid</th><th>Interest paid</th><th>Balance</th></tr></thead><tbody id="sched"></tbody></table></div></details>
<p class="note">Estimates only. Payments shown are principal and interest; mortgages often also include property tax, insurance and fees.</p></div>''',
js='''var run=function(){var P=n('p'),R=n('r'),Y=n('y');var L=MT.loan(P,R,Y);$('o_pay').textContent=fmt(L.payment);$('o_int').textContent=fmt(L.interest);$('o_tot').textContent=fmt(L.total);$('o_n').textContent=L.n||'—';var rows='';if(L.n&&L.n<=600)MT.amortYears(P,R,Y).forEach(function(x){rows+='<tr><td>'+x.year+'</td><td>'+fmt(x.principal)+'</td><td>'+fmt(x.interest)+'</td><td>'+fmt(x.balance)+'</td></tr>';});$('sched').innerHTML=rows;};bind(['p','r','y'],run);''',
article='''<h2>How the monthly payment is calculated</h2>
<p>Most car loans, personal loans and fixed-rate mortgages are <em>amortizing</em> loans: you pay the same amount every month, and each payment covers that month\'s interest plus a slice of the balance. The standard formula is:</p>
<p style="text-align:center"><strong>Payment = P &times; r &divide; (1 &minus; (1 + r)<sup>&minus;n</sup>)</strong></p>
<p>Here <em>P</em> is the amount borrowed, <em>r</em> is the monthly interest rate (the annual rate divided by 12, as a decimal), and <em>n</em> is the number of monthly payments. For a 250,000 loan at 6.5% over 30 years, r is 0.065 &divide; 12 and n is 360, which gives a payment of about 1,580.17 a month. If the rate is zero, the payment is simply the amount divided by the number of months.</p>
<h2>Why early payments are mostly interest</h2>
<p>Interest each month is charged on the balance that is still owed. At the start the balance is at its highest, so most of the payment goes to interest and only a little reduces the debt. As the balance shrinks, the interest portion falls and more of each payment goes toward principal. Open the amortization schedule above to see this happen year by year.</p>
<h2>Ways to pay less interest</h2>
<ul><li><strong>A shorter term.</strong> A 15-year loan has a higher monthly payment than a 30-year loan, but the total interest is usually far lower. Try changing the term above to compare.</li>
<li><strong>A lower rate.</strong> Even a small difference in rate adds up over many years. Compare offers from several lenders using the annual percentage rate (APR), which includes most fees.</li>
<li><strong>Extra payments.</strong> Paying extra toward principal, if your loan allows it without a penalty, shortens the loan and reduces interest.</li></ul>
<h2>What this calculator does not include</h2>
<p>A mortgage payment often includes property tax, homeowner\'s insurance and sometimes mortgage insurance, held in an escrow account. Those depend on where you live and your lender, so they are not included here. Use the result as an estimate of principal and interest, and rely on your lender\'s official disclosure for the final figures.</p>''',
faqs=[('What is an amortization schedule?','It is a table showing how each payment is divided between interest and principal, and how the balance falls over time. The schedule above summarizes it by year.'),
('Does this work for car loans and personal loans?','Yes. Any fixed-rate loan with equal monthly payments uses the same formula. Enter the term in years, for example 5 for a 60-month car loan.'),
('Is APR the same as the interest rate?','Not quite. The interest rate is the cost of borrowing the principal. APR also includes certain fees, so it is usually a little higher and is better for comparing offers.'),
('Why is my lender\'s payment different?','Lenders may add taxes, insurance or fees to the payment, or use a slightly different rate. This tool shows principal and interest only.')],
related=['percentage-calculator','tip-calculator','date-difference-calculator','split-bill-calculator'])

tool(slug='gpa-calculator',name='GPA Calculator',cat='Math',short='Calculate your grade point average on a 4.0 scale.',
title='GPA Calculator (4.0 Scale) with Credits | Mila Tools',
desc='Calculate your GPA on the standard 4.0 scale. Add your classes, letter grades and credit hours to get a weighted-by-credit grade point average.',
lead='Add each class with its letter grade and credit hours. Your GPA updates as you go.',
tool='''<div class="tool"><table><thead><tr><th>Class (optional)</th><th>Grade</th><th>Credits</th><th></th></tr></thead><tbody id="rows"></tbody></table>
<div class="row"><button id="add" class="ghost" type="button">+ Add class</button></div>
<div class="out"><div>GPA<b id="o_gpa"></b></div><div>Total credits<b id="o_cr"></b></div><div>Quality points<b id="o_pts"></b></div></div></div>''',
js='''var G=Object.keys(MT.GRADES);var calc=function(){var rows=[];document.querySelectorAll('#rows tr').forEach(function(tr){rows.push({grade:tr.querySelector('select').value,credits:parseFloat(tr.querySelector('.cr').value)||0});});var r=MT.gpa(rows);$('o_gpa').textContent=isFinite(r.gpa)?r.gpa.toFixed(2):'—';$('o_cr').textContent=fmtN(r.credits);$('o_pts').textContent=fmt(r.points);};
var add=function(g,c){var tr=document.createElement('tr');tr.innerHTML='<td><input aria-label="Class name" placeholder="e.g. Biology"></td><td><select aria-label="Grade">'+G.map(function(x){return '<option'+(x===g?' selected':'')+'>'+x+'</option>';}).join('')+'</select></td><td><input class="cr" aria-label="Credits" type="number" inputmode="decimal" min="0" step="0.5" value="'+c+'"></td><td><button type="button" class="ghost" aria-label="Remove">&times;</button></td>';tr.querySelector('button').onclick=function(){tr.remove();calc();};tr.addEventListener('input',calc);tr.addEventListener('change',calc);$('rows').appendChild(tr);calc();};
$('add').onclick=function(){add('A',3);};add('A',3);add('B+',4);add('A-',3);add('B',3);''',
article='''<h2>How GPA is calculated</h2>
<p>A grade point average turns letter grades into numbers and averages them, giving more weight to classes with more credit hours. On the common 4.0 scale used by many US high schools and colleges, an A is worth 4.0, a B is 3.0, a C is 2.0, a D is 1.0 and an F is 0. Plus and minus grades usually add or subtract about 0.3, so a B+ is 3.3 and an A&minus; is 3.7.</p>
<p>For each class, multiply the grade points by the credit hours to get <em>quality points</em>. Add up all the quality points and divide by the total credits. For example, an A in a 3-credit class (12 points) and a B+ in a 4-credit class (13.2 points) give 25.2 points over 7 credits, a GPA of 3.60.</p>
<h2>Grade point values used here</h2>
<table><tr><th>Grade</th><th>Points</th><th>Grade</th><th>Points</th></tr>
<tr><td>A+ / A</td><td>4.0</td><td>C</td><td>2.0</td></tr><tr><td>A&minus;</td><td>3.7</td><td>C&minus;</td><td>1.7</td></tr>
<tr><td>B+</td><td>3.3</td><td>D+</td><td>1.3</td></tr><tr><td>B</td><td>3.0</td><td>D</td><td>1.0</td></tr>
<tr><td>B&minus;</td><td>2.7</td><td>D&minus;</td><td>0.7</td></tr><tr><td>C+</td><td>2.3</td><td>F</td><td>0.0</td></tr></table>
<p>Schools do not all use the same scale. Some count an A+ as 4.3, some do not use minus grades, and many high schools give extra points for honors, AP or IB classes (a weighted GPA). Check your school\'s handbook or transcript key if you need an exact match with your official GPA.</p>
<h2>Calculating a cumulative GPA</h2>
<p>To combine semesters, you need total quality points and total credits, not just each semester\'s GPA. If you know a previous GPA and the credits behind it, multiply them to get the previous quality points, add this term\'s points, and divide by the combined credits. You can also enter every class from every term into the table above.</p>
<h2>Tips for raising your GPA</h2>
<p>Because the average is weighted by credits, a strong grade in a 4- or 5-credit course moves your GPA more than the same grade in a 1-credit course. Classes taken pass/fail usually do not count toward GPA at all. For checking test scores as percentages, the <a href="/percentage-calculator">percentage calculator</a> is handy.</p>''',
faqs=[('What is a good GPA?','It depends on your goals and your school. A 3.0 is a B average on the 4.0 scale, and 3.5 or higher is often considered strong for competitive programs.'),
('What is the difference between weighted and unweighted GPA?','An unweighted GPA uses the standard 0 to 4.0 scale for every class. A weighted GPA adds extra points for advanced classes such as honors or AP, so it can go above 4.0.'),
('Do pass/fail classes count?','Usually not. Pass/fail credits generally count toward graduation but are left out of the GPA. Leave them out of the table.'),
('Does an A+ count as 4.0 or 4.3?','Both exist. This calculator uses 4.0, which is the most common choice.')],
related=['percentage-calculator','word-counter','age-calculator','random-number-generator'])
