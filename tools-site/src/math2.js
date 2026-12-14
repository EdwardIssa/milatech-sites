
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
