
tool(slug='age-calculator',name='Age Calculator',cat='Dates & Time',short='Exact age in years, months and days.',
title='Age Calculator: Exact Age in Years, Months and Days | Mila Tools',
desc='Find your exact age in years, months and days, the total number of days you have been alive, and how many days remain until your next birthday.',
lead='Enter a date of birth to get an exact age, total days lived, and a countdown to the next birthday.',
tool='''<div class="tool"><div class="grid"><label>Date of birth<input id="dob" type="date" value="2000-01-01"></label><label>Age on this date<input id="on" type="date"></label></div>
<div class="big" id="o_age"></div><div class="out"><div>Total days<b id="o_days"></b></div><div>Total weeks<b id="o_weeks"></b></div><div>Total months<b id="o_months"></b></div><div>Next birthday in<b id="o_next"></b></div></div></div>''',
js='''$('on').value=today();var run=function(){if(!$('dob').value||!$('on').value)return;var b=MT.parseDate($('dob').value),o=MT.parseDate($('on').value);if(MT.daysBetween(b,o)<0){$('o_age').textContent='The birth date is after the second date.';return;}var r=MT.age(b,o);$('o_age').textContent=r.years+' years, '+r.months+' months, '+r.days+' days';$('o_days').textContent=r.totalDays.toLocaleString();$('o_weeks').textContent=Math.floor(r.totalDays/7).toLocaleString()+' wk '+(r.totalDays%7)+' d';$('o_months').textContent=(r.years*12+r.months).toLocaleString();$('o_next').textContent=r.daysToBirthday===0?'Today! 🎉':r.daysToBirthday+' days';};bind(['dob','on'],run);''',
article='''<h2>How exact age is calculated</h2>
<p>Counting age in whole years is easy, but an exact age in years, months and days needs a little care because months have different lengths. This calculator counts the number of complete months from the birth date to the target date, then counts the remaining days. Twelve complete months make a year. For example, someone born on 31 January has their one-month mark on the last day of February, since February has no 31st.</p>
<p>The total days figure is the actual number of calendar days between the two dates, which accounts for leap years automatically. Weeks and months are derived from the same dates.</p>
<h2>Leap-year birthdays</h2>
<p>People born on 29 February only have a calendar birthday every four years or so. In other years, this calculator treats 28 February as the birthday, which is a common convention. Some people prefer to celebrate on 1 March instead, and legal rules for when someone reaches a certain age can vary between places.</p>
<h2>Uses for an age calculator</h2>
<ul><li>Checking eligibility for school enrolment, sports age groups or age-restricted services, using a specific cut-off date in the second field.</li>
<li>Working out how old someone was on a past date, or will be on a future one.</li>
<li>Finding milestone days, such as your 10,000th day alive.</li>
<li>Filling in forms that ask for age in years and months.</li></ul>
<p>To count the days between any two dates, not just from a birthday, use the <a href="/date-difference-calculator">date difference calculator</a>, which also counts weekdays.</p>
<h2>Different ways cultures count age</h2>
<p>This tool uses the international convention: you are zero at birth and gain a year on each birthday. Some traditional systems count differently. In the traditional East Asian method, for example, a baby is considered one year old at birth. If you need age for an official document, the international method is almost always the one required.</p>''',
faqs=[('How old am I in days?','Enter your date of birth and the calculator shows the total number of days from your birth date to today, including leap days.'),
('How does the calculator handle 29 February birthdays?','In non-leap years it treats 28 February as the birthday for the next-birthday countdown and month counting.'),
('Can I calculate age on a past or future date?','Yes. Change the second date to any day and the age is calculated as of that day.'),
('Is my birth date stored?','No. The calculation happens in your browser and nothing is sent or saved.')],
related=['date-difference-calculator','time-zone-converter','gpa-calculator','bmi-calculator'])

tool(slug='date-difference-calculator',name='Days Between Dates',cat='Dates & Time',short='Days, weeks and weekdays between two dates.',
title='Days Between Dates Calculator & Days Until Countdown | Mila Tools',
desc='Count the days between two dates, or how many days until an event. See the total in days, weeks, months and years, plus the number of weekdays.',
lead='Pick two dates to count the days between them, or set the end date to an upcoming event to see how many days are left.',
tool='''<div class="tool"><div class="grid"><label>Start date<input id="a" type="date"></label><label>End date<input id="b" type="date"></label></div>
<div class="row"><label class="ck"><input id="inc" type="checkbox">Include the end date (add 1 day)</label></div>
<div class="chips"><button type="button" id="t_new">Days until New Year</button><button type="button" id="t_xmas">Days until Christmas</button><button type="button" id="t_100">Today + 100 days</button></div>
<div class="big" id="o_days"></div><div class="out"><div>Weeks<b id="o_w"></b></div><div>Years, months, days<b id="o_ymd"></b></div><div>Weekdays (Mon–Fri)<b id="o_wd"></b></div><div>Weekend days<b id="o_we"></b></div></div></div>''',
js='''var iso=function(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};var now=new Date();$('a').value=today();
var nextDate=function(m,d){var y=now.getFullYear();var t=new Date(y,m-1,d);if(iso(t)<=today())t=new Date(y+1,m-1,d);return iso(t);};$('b').value=nextDate(1,1);
var run=function(){if(!$('a').value||!$('b').value)return;var A=MT.parseDate($('a').value),B=MT.parseDate($('b').value);var d=MT.daysBetween(A,B),inc=$('inc').checked;var sign=d<0?-1:1;var abs=Math.abs(d)+(inc?1:0);var wd=Math.abs(MT.weekdays(A,B));if(inc){var e=d<0?A:B;var w=new Date(Date.UTC(e.y,e.m-1,e.d)).getUTCDay();if(w!==0&&w!==6)wd++;}
$('o_days').textContent=(sign<0?'−':'')+abs.toLocaleString()+' day'+(abs===1?'':'s')+(sign<0?' (end is before start)':'');$('o_w').textContent=Math.floor(abs/7)+' wk '+(abs%7)+' d';var r=MT.ymdDiff(A,B);$('o_ymd').textContent=r.years+'y '+r.months+'m '+r.days+'d';$('o_wd').textContent=wd.toLocaleString();$('o_we').textContent=(abs-wd).toLocaleString();};
$('t_new').onclick=function(){$('a').value=today();$('b').value=nextDate(1,1);run();};$('t_xmas').onclick=function(){$('a').value=today();$('b').value=nextDate(12,25);run();};$('t_100').onclick=function(){$('a').value=today();var t=new Date();t.setDate(t.getDate()+100);$('b').value=iso(t);run();};bind(['a','b','inc'],run);''',
article='''<h2>How the days are counted</h2>
<p>The calculator counts calendar days from the start date to the end date. By default the start date is counted and the end date is not, which is the usual way to measure an interval: from Monday to Tuesday is one day. If you are counting something like the number of days of a trip or an event that runs from one date to another inclusive, tick <em>Include the end date</em> and one day is added.</p>
<p>Leap years are handled automatically, and the count is not affected by daylight saving time changes, because it works with whole calendar dates rather than hours.</p>
<h2>Weekdays and weekends</h2>
<p>The weekday count is the number of Mondays through Fridays in the range. It is a quick way to estimate working days for a project or a notice period. It does not remove public holidays, since those differ by country, region and employer, so subtract any holidays that fall in your range yourself.</p>
<h2>Countdowns to upcoming events</h2>
<p>Set the start date to today and the end date to your event to see how many days are left. The shortcut buttons fill in New Year\'s Day, Christmas, or the date 100 days from now. Countdowns are useful for weddings, exams, holidays, due dates and launch days, and can make a long wait feel more manageable when you watch the number shrink.</p>
<h2>Years, months and days</h2>
<p>The "years, months, days" box breaks the gap into calendar units, counting whole months first and then the days left over. Because months vary from 28 to 31 days, this is more meaningful for describing a span ("2 years, 3 months and 5 days") than dividing total days by 30 or 365. To see someone\'s exact age this way, use the <a href="/age-calculator">age calculator</a>.</p>
<h2>Examples</h2>
<ul><li>A 90-day return window starting on 1 March ends on 30 May.</li>
<li>From 1 January to 31 December of a non-leap year is 364 days, or 365 with the end date included.</li></ul>''',
faqs=[('Does the count include the start and end dates?','By default it counts the start date but not the end date. Tick "Include the end date" to count both.'),
('Are public holidays excluded from the weekday count?','No. Holidays vary by location, so only Saturdays and Sundays are excluded. Subtract any holidays yourself.'),
('Can I count backwards to a past date?','Yes. If the end date is before the start date, the result is shown as a negative number of days.'),
('How many days until Christmas?','Tap "Days until Christmas" and the calculator counts from today to the next 25 December.')],
related=['age-calculator','time-zone-converter','loan-calculator','word-counter'])

tool(slug='time-zone-converter',name='Time Zone Converter',cat='Dates & Time',short='Convert a time between any two time zones.',
title='Time Zone Converter: Convert Times Between Cities | Mila Tools',
desc='Convert a date and time from one time zone to another, with daylight saving time handled automatically. Also shows the current time in major cities.',
lead='Choose a time and two time zones. Daylight saving time is applied automatically for the date you pick.',
tool='''<div class="tool"><div class="grid"><label>Date and time<input id="dt" type="datetime-local"></label><label>From time zone<select id="fz"></select></label><label>To time zone<select id="tz"></select></label></div>
<div class="row"><button type="button" id="swap" class="ghost">⇄ Swap zones</button><button type="button" id="nowb" class="ghost">Use current time</button></div>
<div class="big" id="res"></div><p class="note" id="diff"></p>
<h3>Current time around the world</h3><table><tbody id="world"></tbody></table></div>''',
js='''var Z=[['Pacific/Honolulu','Honolulu'],['America/Anchorage','Anchorage'],['America/Los_Angeles','Los Angeles, Vancouver'],['America/Denver','Denver'],['America/Phoenix','Phoenix'],['America/Chicago','Chicago, Dallas'],['America/New_York','New York, Toronto, Detroit'],['America/Halifax','Halifax'],['America/Sao_Paulo','São Paulo'],['UTC','UTC'],['Europe/London','London, Dublin'],['Europe/Paris','Paris, Berlin, Madrid, Rome'],['Europe/Athens','Athens, Helsinki'],['Europe/Istanbul','Istanbul'],['Europe/Moscow','Moscow'],['Asia/Dubai','Dubai'],['Asia/Karachi','Karachi'],['Asia/Kolkata','India'],['Asia/Dhaka','Dhaka'],['Asia/Bangkok','Bangkok, Jakarta'],['Asia/Shanghai','Beijing, Shanghai'],['Asia/Singapore','Singapore'],['Asia/Manila','Manila'],['Asia/Tokyo','Tokyo'],['Asia/Seoul','Seoul'],['Australia/Perth','Perth'],['Australia/Sydney','Sydney, Melbourne'],['Pacific/Auckland','Auckland'],['Africa/Lagos','Lagos'],['Africa/Johannesburg','Johannesburg'],['Africa/Nairobi','Nairobi']];
var local='UTC';try{local=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';}catch(e){}if(!Z.some(function(z){return z[0]===local;}))Z.unshift([local,'Your time zone ('+local+')']);
var off=function(tz,d){var m=MT.tzOffset(d,tz);var s=m<0?'−':'+';m=Math.abs(m);return 'UTC'+s+Math.floor(m/60)+(m%60?':'+String(m%60).padStart(2,'0'):'');};
Z.forEach(function(z){$('fz').add(new Option(z[1],z[0]));$('tz').add(new Option(z[1],z[0]));});$('fz').value=local;$('tz').value=local==='Europe/London'?'America/New_York':'Europe/London';
var setNow=function(){var d=new Date(Date.now()-new Date().getTimezoneOffset()*60000);$('dt').value=d.toISOString().slice(0,16);};setNow();
var run=function(){var v=$('dt').value;if(!v)return;var p=v.split(/[-T:]/).map(Number);var u=MT.zonedToUtc(p[0],p[1],p[2],p[3],p[4],$('fz').value);$('res').textContent=MT.fmtInZone(u,$('tz').value);var h=(MT.tzOffset(u,$('tz').value)-MT.tzOffset(u,$('fz').value))/60;$('diff').textContent=$('tz').selectedOptions[0].text+' is '+(h===0?'the same time as':Math.abs(h)+' hour'+(Math.abs(h)===1?'':'s')+(h>0?' ahead of ':' behind '))+' '+$('fz').selectedOptions[0].text+' on this date ('+off($('fz').value,u)+' → '+off($('tz').value,u)+').';};
var world=function(){var d=new Date(),r='';Z.forEach(function(z){r+='<tr><td>'+z[1]+'</td><td>'+new Intl.DateTimeFormat('en-US',{timeZone:z[0],weekday:'short',hour:'numeric',minute:'2-digit'}).format(d)+'</td><td class="note">'+off(z[0],d)+'</td></tr>';});$('world').innerHTML=r;};
$('swap').onclick=function(){var t=$('fz').value;$('fz').value=$('tz').value;$('tz').value=t;run();};$('nowb').onclick=function(){setNow();run();};bind(['dt','fz','tz'],run);world();setInterval(world,30000);''',
article='''<h2>How the conversion works</h2>
<p>Every time zone is defined as an offset from Coordinated Universal Time (UTC), for example UTC&minus;5 for New York in winter or UTC+9 for Tokyo. To convert a time, the tool first works out which exact moment your chosen time represents in the "from" zone, then shows that same moment as a local time in the "to" zone. It uses the time zone database built into your browser, which is the same data your phone and computer use to keep their clocks right.</p>
<h2>Daylight saving time</h2>
<p>Many regions move their clocks forward in spring and back in autumn, and they do not all change on the same date. The United States and Europe, for instance, switch on different weekends, so for a few weeks each year the gap between New York and London is four hours instead of the usual five. Southern Hemisphere countries such as Australia change in the opposite season, and many places, including most of Arizona, Japan, India and China, do not use daylight saving time at all. Because the converter checks the rules for the specific date you enter, the result is correct even around these changeover weeks.</p>
<h2>Tips for scheduling across time zones</h2>
<ul><li>When sending a meeting time, include the time zone or city, for example "3:00 PM New York time".</li>
<li>Check the converted date as well as the time. A late-evening call in the Americas is often the next morning in Asia or Australia.</li>
<li>Some zones use half-hour or 45-minute offsets, such as India (UTC+5:30), so the gap is not always a whole number of hours.</li>
<li>UTC never changes for daylight saving, which makes it a good neutral reference for international teams.</li></ul>
<h2>Picking the right zone</h2>
<p>Zones are listed by major city because the city determines both the offset and the daylight saving rules. If your city is not listed, choose a nearby city in the same country or region that shares its clock. Your own device\'s time zone is detected automatically and selected as the starting zone.</p>''',
faqs=[('Does this account for daylight saving time?','Yes. The offset is looked up for the exact date and time you choose, so seasonal clock changes are included.'),
('What is the difference between UTC and GMT?','For everyday purposes they show the same time. GMT is also the name of the UK\'s winter time zone, while UTC is the international time standard.'),
('Why is the time difference sometimes different from usual?','Countries switch daylight saving time on different dates, so the gap between two places can change for a few weeks each year.'),
('Why does India show a half-hour offset?','India Standard Time is UTC+5:30. A few other regions also use 30- or 45-minute offsets.')],
related=['date-difference-calculator','age-calculator','temperature-converter','length-converter'])
