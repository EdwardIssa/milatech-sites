(function(root){
var M={};
var C=(typeof crypto!=='undefined')?crypto:(root.crypto);
M.tip=function(bill,pct,people){people=Math.max(1,Math.floor(people||1));var tip=bill*pct/100,total=bill+tip;return{tip:tip,total:total,perPerson:total/people,tipPerPerson:tip/people};};
M.split=function(sub,tax,tipPct,people,tipOnPreTax,roundUp){people=Math.max(1,Math.floor(people||1));var base=tipOnPreTax?sub:sub+tax;var tip=base*tipPct/100;var total=sub+tax+tip;var pp=total/people;if(roundUp)pp=Math.ceil(pp);return{tip:tip,total:total,perPerson:pp,collected:pp*people};};
M.percentOf=function(p,x){return p/100*x;};
M.whatPercent=function(a,b){return b===0?NaN:a/b*100;};
M.pctChange=function(a,b){return a===0?NaN:(b-a)/Math.abs(a)*100;};
M.parseDate=function(s){var p=String(s).split('-').map(Number);return{y:p[0],m:p[1],d:p[2]};};
M.daysBetween=function(a,b){return Math.round((Date.UTC(b.y,b.m-1,b.d)-Date.UTC(a.y,a.m-1,a.d))/864e5);};
M.addMonths=function(a,k){var t=a.y*12+(a.m-1)+k;var y=Math.floor(t/12),m=((t%12)+12)%12+1;var dim=new Date(Date.UTC(y,m,0)).getUTCDate();return{y:y,m:m,d:Math.min(a.d,dim)};};
M.ymdDiff=function(a,b){if(M.daysBetween(a,b)<0){var t=a;a=b;b=t;}var months=(b.y-a.y)*12+(b.m-a.m);if(months>0&&M.daysBetween(M.addMonths(a,months),b)<0)months--;if(months<0)months=0;var mid=M.addMonths(a,months);return{years:Math.floor(months/12),months:months%12,days:M.daysBetween(mid,b)};};
M.age=function(birth,on){var r=M.ymdDiff(birth,on);var next=M.addMonths(birth,12*(r.years+1));if(r.months===0&&r.days===0)next=on;r.totalDays=M.daysBetween(birth,on);r.daysToBirthday=M.daysBetween(on,next);return r;};
M.weekdays=function(a,b){var days=M.daysBetween(a,b),sign=1;if(days<0){var t=a;a=b;b=t;days=-days;sign=-1;}var s=new Date(Date.UTC(a.y,a.m-1,a.d)).getUTCDay();var c=Math.floor(days/7)*5;for(var i=0;i<days%7;i++){var w=(s+i)%7;if(w!==0&&w!==6)c++;}return c*sign;};
M.LENGTH={mm:0.001,cm:0.01,m:1,km:1000,'in':0.0254,ft:0.3048,yd:0.9144,mi:1609.344,nmi:1852};
M.WEIGHT={mg:0.001,g:1,kg:1000,t:1000000,oz:28.349523125,lb:453.59237,st:6350.29318,ton:907184.74};
M.COOK={tsp:4.92892159375,tbsp:14.78676478125,floz:29.5735295625,cup:236.5882365,pt:473.176473,qt:946.352946,gal:3785.411784,ml:1,l:1000,mcup:250};
M.convert=function(v,from,to,table){return v*table[from]/table[to];};
M.temp=function(v,from,to){var c=from==='C'?v:from==='F'?(v-32)*5/9:v-273.15;return to==='C'?c:to==='F'?c*9/5+32:c+273.15;};
M.words=function(text){var t=String(text);var w=t.trim()?t.trim().split(/\s+/).length:0;var s=(t.match(/[^.!?\s][^.!?]*(?:[.!?]+|$)/g)||[]).length;var p=t.split(/\n\s*\n/).filter(function(x){return x.trim();}).length;return{words:w,chars:t.length,charsNoSpaces:t.replace(/\s/g,'').length,sentences:s,paragraphs:p,readMin:w/200,speakMin:w/130};};
M.randInt=function(min,max){min=Math.ceil(min);max=Math.floor(max);if(max<min){var t=min;min=max;max=t;}var range=max-min+1;if(range>4294967296)throw new Error('range');var lim=Math.floor(4294967296/range)*range;var a=new Uint32Array(1),x;do{C.getRandomValues(a);x=a[0];}while(x>=lim);return min+(x%range);};
M.randomNumbers=function(min,max,count,unique){min=Math.ceil(min);max=Math.floor(max);if(max<min){var t=min;min=max;max=t;}count=Math.max(1,Math.floor(count));if(unique&&count>max-min+1)return null;var out=[],seen=new Set();while(out.length<count){var x=M.randInt(min,max);if(unique){if(seen.has(x))continue;seen.add(x);}out.push(x);}return out;};
M.shuffle=function(arr){var a=arr.slice();for(var i=a.length-1;i>0;i--){var j=M.randInt(0,i);var t=a[i];a[i]=a[j];a[j]=t;}return a;};
M.SETS={lower:'abcdefghijklmnopqrstuvwxyz',upper:'ABCDEFGHIJKLMNOPQRSTUVWXYZ',digits:'0123456789',symbols:'!@#$%^&*()-_=+[]{};:,.?/~'};
M.password=function(len,opts){var sets=[];['lower','upper','digits','symbols'].forEach(function(k){if(opts[k]){var s=M.SETS[k];if(opts.noSimilar)s=s.replace(/[Il1O0o|]/g,'');sets.push(s);}});if(!sets.length)return'';len=Math.max(sets.length,Math.min(128,Math.floor(len)));var pool=sets.join('');for(var tries=0;tries<100;tries++){var p='';for(var i=0;i<len;i++)p+=pool[M.randInt(0,pool.length-1)];if(sets.every(function(s){for(var i=0;i<p.length;i++)if(s.indexOf(p[i])>=0)return true;return false;}))return p;}return p;};
M.entropy=function(len,opts){var n=0;['lower','upper','digits','symbols'].forEach(function(k){if(opts[k]){var s=M.SETS[k];if(opts.noSimilar)s=s.replace(/[Il1O0o|]/g,'');n+=s.length;}});return n?len*Math.log2(n):0;};
M.bmi=function(kg,m){return m>0?kg/(m*m):NaN;};
M.bmiCat=function(b){return !isFinite(b)?'':b<18.5?'Underweight':b<25?'Healthy weight':b<30?'Overweight':'Obesity';};
M.loan=function(P,rate,years){var n=Math.round(years*12),r=rate/100/12;if(n<=0)return{payment:NaN,total:NaN,interest:NaN,n:0};var pay=r===0?P/n:P*r/(1-Math.pow(1+r,-n));return{payment:pay,total:pay*n,interest:pay*n-P,n:n};};
M.amortYears=function(P,rate,years){var L=M.loan(P,rate,years),r=rate/100/12,bal=P,rows=[];for(var y=1;y*12<=L.n+11&&bal>0.005;y++){var ip=0,pp=0;for(var k=0;k<12&&bal>0.005;k++){var i=bal*r,pr=Math.min(L.payment-i,bal);ip+=i;pp+=pr;bal-=pr;}rows.push({year:y,interest:ip,principal:pp,balance:Math.max(0,bal)});}return rows;};
M.GRADES={'A+':4,'A':4,'A-':3.7,'B+':3.3,'B':3,'B-':2.7,'C+':2.3,'C':2,'C-':1.7,'D+':1.3,'D':1,'D-':0.7,'F':0};
M.gpa=function(rows){var pts=0,cr=0;rows.forEach(function(r){if(r.credits>0&&r.grade in M.GRADES){pts+=M.GRADES[r.grade]*r.credits;cr+=r.credits;}});return{gpa:cr?pts/cr:NaN,credits:cr,points:pts};};
M.wordsOf=function(s){return String(s).replace(/([a-z0-9])([A-Z])/g,'$1 $2').split(/[^A-Za-z0-9']+/).filter(Boolean);};
M.caseConvert=function(s,mode){s=String(s);switch(mode){case'upper':return s.toUpperCase();case'lower':return s.toLowerCase();
case'title':return s.toLowerCase().replace(/(^|[\s\-("'])([a-z])/g,function(m,a,b){return a+b.toUpperCase();});
case'sentence':return s.toLowerCase().replace(/(^\s*|[.!?]\s+)([a-z])/g,function(m,a,b){return a+b.toUpperCase();});
case'camel':return M.wordsOf(s).map(function(w,i){w=w.toLowerCase();return i?w.charAt(0).toUpperCase()+w.slice(1):w;}).join('');
case'pascal':return M.wordsOf(s).map(function(w){w=w.toLowerCase();return w.charAt(0).toUpperCase()+w.slice(1);}).join('');
case'snake':return M.wordsOf(s).map(function(w){return w.toLowerCase();}).join('_');
case'kebab':return M.wordsOf(s).map(function(w){return w.toLowerCase();}).join('-');
case'constant':return M.wordsOf(s).map(function(w){return w.toUpperCase();}).join('_');
case'alternating':var i=0;return s.replace(/[a-z]/gi,function(c){return (i++%2)?c.toUpperCase():c.toLowerCase();});}return s;};
M.tzOffset=function(date,tz){var f=new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'});var o={};f.formatToParts(date).forEach(function(p){o[p.type]=p.value;});var asUTC=Date.UTC(+o.year,+o.month-1,+o.day,+o.hour%24,+o.minute,+o.second);return Math.round((asUTC-Math.floor(date.getTime()/1000)*1000)/60000);};
M.zonedToUtc=function(y,mo,d,h,mi,tz){var guess=Date.UTC(y,mo-1,d,h,mi);var off=M.tzOffset(new Date(guess),tz);var t=guess-off*60000;var off2=M.tzOffset(new Date(t),tz);if(off2!==off)t=guess-off2*60000;return new Date(t);};
M.fmtInZone=function(date,tz){return new Intl.DateTimeFormat('en-US',{timeZone:tz,weekday:'short',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'}).format(date);};
M.hms=function(sec){sec=Math.max(0,Math.ceil(sec));var h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;return (h?h+':'+String(m).padStart(2,'0'):String(m))+':'+String(s).padStart(2,'0');};
M.addDays=function(a,k){var d=new Date(Date.UTC(a.y,a.m-1,a.d+k));return{y:d.getUTCFullYear(),m:d.getUTCMonth()+1,d:d.getUTCDate()};};
M.fmtDate=function(a){return new Intl.DateTimeFormat('en-US',{timeZone:'UTC',weekday:'long',month:'long',day:'numeric',year:'numeric'}).format(new Date(Date.UTC(a.y,a.m-1,a.d)));};
M.compound=function(P,rate,years,nPer,contrib){var rm=Math.pow(1+rate/100/nPer,nPer/12)-1,months=Math.round(years*12),bal=P,paid=P,rows=[];for(var m=1;m<=months;m++){bal=bal*(1+rm)+contrib;paid+=contrib;if(m%12===0||m===months)rows.push({year:Math.ceil(m/12),contrib:paid,interest:bal-paid,balance:bal});}return{balance:bal,contributed:paid,interest:bal-paid,rows:rows};};
M.wage=function(amount,unit,hpw,dpw,wpy){var annual=unit==='hour'?amount*hpw*wpy:unit==='day'?amount*dpw*wpy:unit==='week'?amount*wpy:unit==='biweek'?amount*wpy/2:unit==='month'?amount*12:amount;var hours=hpw*wpy;return{hour:annual/hours,day:annual/(dpw*wpy),week:annual/wpy,biweek:annual/wpy*2,month:annual/12,year:annual};};
M.taxAdd=function(p,r){var t=p*r/100;return{tax:t,total:p+t};};
M.taxRemove=function(total,r){var pre=total/(1+r/100);return{pre:pre,tax:total-pre};};
M.discount=function(orig,d1,d2,taxPct){var after=orig*(1-d1/100)*(1-(d2||0)/100);var tax=after*(taxPct||0)/100;return{sale:after,saved:orig-after,effective:orig?(1-after/orig)*100:0,tax:tax,total:after+tax};};
M.discountFrom=function(orig,sale){return orig?(orig-sale)/orig*100:NaN;};
M.ACT={sedentary:1.2,light:1.375,moderate:1.55,very:1.725,extra:1.9};
M.bmr=function(sex,kg,cm,age){return 10*kg+6.25*cm-5*age+(sex==='male'?5:-161);};
M.tdee=function(sex,kg,cm,age,act){var b=M.bmr(sex,kg,cm,age);return{bmr:b,tdee:b*M.ACT[act]};};
M.dueDate=function(lmp,cycle,today){var due=M.addDays(lmp,280+((cycle||28)-28));var ga=M.daysBetween(lmp,today)-((cycle||28)-28);var out={due:due,gaDays:ga,weeks:Math.floor(ga/7),days:((ga%7)+7)%7,daysLeft:M.daysBetween(today,due)};out.tri=ga<0?0:ga<98?1:ga<196?2:3;out.t2=M.addDays(due,-280+98);out.t3=M.addDays(due,-280+196);out.fullTerm=M.addDays(due,-21);return out;};
M.dueFromConception=function(c){return M.addDays(c,266);};
M.toRoman=function(n){n=Math.floor(n);if(!(n>=1&&n<=3999))return null;var v=[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']],o='';v.forEach(function(p){while(n>=p[0]){o+=p[1];n-=p[0];}});return o;};
M.fromRoman=function(s){s=String(s).toUpperCase().replace(/\s+/g,'');if(!s||!/^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/.test(s))return null;var map={I:1,V:5,X:10,L:50,C:100,D:500,M:1000},t=0;for(var i=0;i<s.length;i++){var a=map[s[i]],b=map[s[i+1]]||0;t+=a<b?-a:a;}return t;};
M.rollDice=function(count,sides,mod){var rolls=[];for(var i=0;i<count;i++)rolls.push(M.randInt(1,sides));var sum=rolls.reduce(function(a,b){return a+b;},0);return{rolls:rolls,sum:sum,total:sum+(mod||0)};};
M.parseDice=function(s){var m=/^\s*(\d{1,3})?\s*[dD]\s*(\d{1,4})\s*(?:([+-])\s*(\d{1,5}))?\s*$/.exec(String(s));if(!m)return null;var c=m[1]?+m[1]:1,sd=+m[2];if(c<1||c>100||sd<2)return null;return{count:c,sides:sd,mod:m[3]?(m[3]==='-'?-1:1)*(+m[4]):0};};
M.fuel=function(dist,eff,price,metric,round){var d=round?dist*2:dist;var used=metric?d*eff/100:d/eff;return{distance:d,fuel:used,cost:used*price,perDist:d?used*price/d:0};};
M.baseConvert=function(str,from,to){str=String(str).trim().toLowerCase().replace(/[\s_]/g,'');var neg=false;if(str[0]==='-'){neg=true;str=str.slice(1);}if(from===16)str=str.replace(/^0x/,'');if(from===2)str=str.replace(/^0b/,'');if(from===8)str=str.replace(/^0o/,'');if(!str)return null;var D='0123456789abcdefghijklmnopqrstuvwxyz',v=0n,B=BigInt(from);for(var i=0;i<str.length;i++){var k=D.indexOf(str[i]);if(k<0||k>=from)return null;v=v*B+BigInt(k);}if(v===0n)return '0';var out='',T=BigInt(to);while(v>0n){out=D[Number(v%T)]+out;v=v/T;}return (neg?'-':'')+out;};
M.SHAPES={rectangle:{dims:['length','width'],f:function(a,b){return{area:a*b,perimeter:2*(a+b)};}},square:{dims:['side'],f:function(a){return{area:a*a,perimeter:4*a};}},triangle:{dims:['base','height','side A','side B'],f:function(b,h,s1,s2){return{area:b*h/2,perimeter:b+s1+s2};}},circle:{dims:['radius'],f:function(r){return{area:Math.PI*r*r,perimeter:2*Math.PI*r};}},trapezoid:{dims:['base A','base B','height','leg A','leg B'],f:function(a,b,h,l1,l2){return{area:(a+b)/2*h,perimeter:a+b+l1+l2};}},parallelogram:{dims:['base','height','slant side'],f:function(b,h,s){return{area:b*h,perimeter:2*(b+s)};}},ellipse:{dims:['semi-axis a','semi-axis b'],f:function(a,b){return{area:Math.PI*a*b,perimeter:Math.PI*(3*(a+b)-Math.sqrt((3*a+b)*(a+3*b)))};}},
cube:{vol:1,dims:['side'],f:function(a){return{volume:a*a*a,surface:6*a*a};}},box:{vol:1,dims:['length','width','height'],f:function(l,w,h){return{volume:l*w*h,surface:2*(l*w+l*h+w*h)};}},cylinder:{vol:1,dims:['radius','height'],f:function(r,h){return{volume:Math.PI*r*r*h,surface:2*Math.PI*r*(r+h)};}},sphere:{vol:1,dims:['radius'],f:function(r){return{volume:4/3*Math.PI*r*r*r,surface:4*Math.PI*r*r};}},cone:{vol:1,dims:['radius','height'],f:function(r,h){var s=Math.sqrt(r*r+h*h);return{volume:Math.PI*r*r*h/3,surface:Math.PI*r*(r+s)};}},pyramid:{vol:1,dims:['base length','base width','height'],f:function(l,w,h){var s1=Math.sqrt(h*h+w*w/4),s2=Math.sqrt(h*h+l*l/4);return{volume:l*w*h/3,surface:l*w+l*s1+w*s2};}}};
M.calc=function(src,deg){var s=String(src).replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/π/g,'pi').replace(/√/g,'sqrt').toLowerCase();var toks=[],re=/\s*(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|[a-z]+|[-+*\/^%!(),])/gy,m,pos=0;while(pos<s.length){re.lastIndex=pos;m=re.exec(s);if(!m){if(/^\s*$/.test(s.slice(pos)))break;throw new Error('Unexpected character');}toks.push(m[1]);pos=re.lastIndex;}
var i=0,peek=function(){return toks[i];},next=function(){return toks[i++];};
var ang=function(x){return deg?x*Math.PI/180:x;},inv=function(x){return deg?x*180/Math.PI:x;};
var F={sin:function(x){return Math.sin(ang(x));},cos:function(x){return Math.cos(ang(x));},tan:function(x){return Math.tan(ang(x));},asin:function(x){return inv(Math.asin(x));},acos:function(x){return inv(Math.acos(x));},atan:function(x){return inv(Math.atan(x));},ln:Math.log,log:Math.log10,sqrt:Math.sqrt,cbrt:Math.cbrt,abs:Math.abs,exp:Math.exp,floor:Math.floor,ceil:Math.ceil,round:Math.round};
var fact=function(x){if(x<0||x!==Math.floor(x)||x>170)throw new Error('Factorial needs a whole number from 0 to 170');var r=1;for(var k=2;k<=x;k++)r*=k;return r;};
var isNum=function(t){return t!==undefined&&/^[\d.]/.test(t);},isId=function(t){return t!==undefined&&/^[a-z]/.test(t);};
function expr(){var v=term();while(peek()==='+'||peek()==='-'){var o=next(),r=term();v=o==='+'?v+r:v-r;}return v;}
function term(){var v=unary();for(;;){var t=peek();if(t==='*'||t==='/'){next();var r=unary();v=t==='*'?v*r:v/r;}else if(t==='('||isNum(t)||isId(t)){v=v*unary();}else break;}return v;}
function unary(){if(peek()==='-'){next();return -unary();}if(peek()==='+'){next();return unary();}return power();}
function power(){var b=post();if(peek()==='^'){next();var e=unary();return Math.pow(b,e);}return b;}
function post(){var v=primary();for(;;){if(peek()==='!'){next();v=fact(v);}else if(peek()==='%'){next();v=v/100;}else break;}return v;}
function primary(){var t=next();if(t===undefined)throw new Error('Incomplete expression');if(isNum(t)){var n=parseFloat(t);if(isNaN(n))throw new Error('Bad number');return n;}
if(t==='('){var v=expr();if(next()!==')')throw new Error('Missing closing bracket');return v;}
if(t==='pi')return Math.PI;if(t==='e')return Math.E;
if(isId(t)&&F[t]){if(peek()==='('){next();var a=expr();if(next()!==')')throw new Error('Missing closing bracket');return F[t](a);}return F[t](unary());}
throw new Error('Unexpected "'+t+'"');}
var out=expr();if(i<toks.length)throw new Error('Unexpected "'+toks[i]+'"');return out;};
M.clean=function(x){if(!isFinite(x))return x;return parseFloat(x.toPrecision(12));};
if(typeof module!=='undefined'&&module.exports){module.exports=M;}else{root.MT=M;}
})(typeof window!=='undefined'?window:globalThis);
if(typeof document!=='undefined'){
var $=function(id){return document.getElementById(id);};
var n=function(id){var v=parseFloat($(id).value);return isFinite(v)?v:0;};
var fmt=function(x,d){d=d==null?2:d;return isFinite(x)?Number(x).toLocaleString(undefined,{minimumFractionDigits:d,maximumFractionDigits:d}):'—';};
var fmtN=function(x){return isFinite(x)?Number(+x.toPrecision(10)).toLocaleString(undefined,{maximumFractionDigits:6}):'—';};
var bind=function(ids,fn){ids.forEach(function(i){var e=$(i);if(e){e.addEventListener('input',fn);e.addEventListener('change',fn);}});fn();};
var today=function(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
var setupConverter=function(table,labels,from,to){var fs=$('from'),ts=$('to');Object.keys(table).forEach(function(k){fs.add(new Option(labels[k],k));ts.add(new Option(labels[k],k));});fs.value=from;ts.value=to;
var run=function(){var v=n('val');$('result').textContent=fmtN(MT.convert(v,fs.value,ts.value,table))+' '+labels[ts.value];var rows='';Object.keys(table).forEach(function(k){rows+='<tr><td>'+labels[k]+'</td><td>'+fmtN(MT.convert(v,fs.value,k,table))+'</td></tr>';});$('all').innerHTML=rows;};
$('swap').onclick=function(){var t=fs.value;fs.value=ts.value;ts.value=t;run();};bind(['val','from','to'],run);};
var copyText=function(id,btn){var e=$(id);var t=e.value!==undefined?e.value:e.textContent;(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){btn.textContent='Copied!';setTimeout(function(){btn.textContent='Copy';},1200);},function(){if(e.select){e.select();document.execCommand('copy');}});};
}
