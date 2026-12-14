(function(root){
var T=__TABLES__;var EXP=new Array(512),LOG=new Array(256);
(function(){var x=1;for(var i=0;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&256)x^=285;}for(i=255;i<512;i++)EXP[i]=EXP[i-255];})();
function mul(a,b){return a&&b?EXP[LOG[a]+LOG[b]]:0;}
function rsGen(n){var p=[1];for(var i=0;i<n;i++){var q=new Array(p.length+1).fill(0);for(var j=0;j<p.length;j++){q[j]^=p[j];q[j+1]^=mul(p[j],EXP[i]);}p=q;}return p;}
function rsRem(data,n){var g=rsGen(n),r=new Array(n).fill(0);data.forEach(function(d){var f=d^r[0];r.shift();r.push(0);if(f)for(var i=0;i<n;i++)r[i]^=mul(g[i+1],f);});return r;}
var LV={L:0,M:1,Q:2,H:3},FB={L:1,M:0,Q:3,H:2};
function blocks(v,l){var e=T.rs[v-1][l],o=[];for(var i=0;i<e.length;i+=3)for(var k=0;k<e[i];k++)o.push({total:e[i+1],data:e[i+2]});return o;}
function dataCap(v,l){return blocks(v,l).reduce(function(s,b){return s+b.data;},0);}
function utf8(s){return Array.prototype.slice.call(new TextEncoder().encode(s));}
function encode(text,level){level=level||'M';var l=LV[level],bytes=utf8(text),v=0;
for(var i=1;i<=40;i++){var cc=i<10?8:16;if(4+cc+8*bytes.length<=dataCap(i,l)*8){v=i;break;}}if(!v)return null;
var bits=[];var put=function(val,n){for(var i=n-1;i>=0;i--)bits.push((val>>>i)&1);};
put(4,4);put(bytes.length,v<10?8:16);bytes.forEach(function(b){put(b,8);});var cap=dataCap(v,l)*8;
put(0,Math.min(4,cap-bits.length));while(bits.length%8)bits.push(0);var cw=[];for(i=0;i<bits.length;i+=8){var x=0;for(var j=0;j<8;j++)x=x*2+bits[i+j];cw.push(x);}
for(var pad=0;cw.length<dataCap(v,l);pad++)cw.push(pad%2?17:236);
var bl=blocks(v,l),off=0,dB=[],eB=[];bl.forEach(function(b){var d=cw.slice(off,off+b.data);off+=b.data;dB.push(d);eB.push(rsRem(d,b.total-b.data));});
var fin=[],maxD=Math.max.apply(null,dB.map(function(d){return d.length;}));for(i=0;i<maxD;i++)dB.forEach(function(d){if(i<d.length)fin.push(d[i]);});
for(i=0;i<eB[0].length;i++)eB.forEach(function(e){fin.push(e[i]);});
var n=17+4*v,M=[],F=[];for(i=0;i<n;i++){M.push(new Array(n).fill(0));F.push(new Array(n).fill(false));}
var setF=function(r,c,val){if(r<0||c<0||r>=n||c>=n)return;M[r][c]=val?1:0;F[r][c]=true;};
var finder=function(r,c){for(var dr=-1;dr<=7;dr++)for(var dc=-1;dc<=7;dc++){var on=dr>=0&&dr<=6&&dc>=0&&dc<=6&&(dr===0||dr===6||dc===0||dc===6||(dr>=2&&dr<=4&&dc>=2&&dc<=4));setF(r+dr,c+dc,on);}};
finder(0,0);finder(0,n-7);finder(n-7,0);
for(i=8;i<n-8;i++){setF(6,i,i%2===0);setF(i,6,i%2===0);}
var ap=T.al[v-1];var last=ap[ap.length-1];ap.forEach(function(r){ap.forEach(function(c){if((r===6&&c===6)||(r===6&&c===last)||(r===last&&c===6))return;for(var dr=-2;dr<=2;dr++)for(var dc=-2;dc<=2;dc++)setF(r+dr,c+dc,Math.max(Math.abs(dr),Math.abs(dc))!==1);});});
setF(n-8,8,1);
var fmtPos=function(mask){var d=(FB[level]<<3)|mask,r=d<<10;for(var i=14;i>=10;i--)if((r>>>i)&1)r^=0x537<<(i-10);var f=((d<<10)|r)^0x5412;
for(i=0;i<15;i++){var bit=(f>>>i)&1;var a=i<6?[i,8]:i<8?[i+1,8]:i===8?[8,7]:[8,14-i];setF(a[0],a[1],bit);var b=i<8?[8,n-1-i]:[n-15+i,8];setF(b[0],b[1],bit);}setF(n-8,8,1);};
fmtPos(0);
if(v>=7){var r=v<<12;for(i=17;i>=12;i--)if((r>>>i)&1)r^=0x1F25<<(i-12);var vi=(v<<12)|r;for(i=0;i<18;i++){var bt=(vi>>>i)&1,a1=Math.floor(i/3),b1=i%3+n-11;setF(a1,b1,bt);setF(b1,a1,bt);}}
var dbits=[];fin.forEach(function(b){for(var i=7;i>=0;i--)dbits.push((b>>>i)&1);});
var coords=[],up=true,k=0;for(var c=n-1;c>0;c-=2){if(c===6)c--;for(var t=0;t<n;t++){var rr=up?n-1-t:t;for(var cc2=0;cc2<2;cc2++){var col=c-cc2;if(!F[rr][col])coords.push([rr,col]);}}up=!up;}
coords.forEach(function(p,idx){M[p[0]][p[1]]=idx<dbits.length?dbits[idx]:0;});
var masks=[function(r,c){return (r+c)%2===0;},function(r){return r%2===0;},function(r,c){return c%3===0;},function(r,c){return (r+c)%3===0;},function(r,c){return (Math.floor(r/2)+Math.floor(c/3))%2===0;},function(r,c){return (r*c)%2+(r*c)%3===0;},function(r,c){return ((r*c)%2+(r*c)%3)%2===0;},function(r,c){return ((r+c)%2+(r*c)%3)%2===0;}];
var best=null,bestS=1e9,bestM=0;
for(var m=0;m<8;m++){var Q=M.map(function(row){return row.slice();});coords.forEach(function(p){if(masks[m](p[0],p[1]))Q[p[0]][p[1]]^=1;});
var save=M;M=Q;fmtPos(m);var s=penalty(Q,n);M=save;if(s<bestS){bestS=s;best=Q.map(function(row){return row.slice();});bestM=m;}}
return {size:n,version:v,mask:bestM,modules:best};}
function penalty(Q,n){var s=0,i,j;for(i=0;i<n;i++){var rr=1,cr=1;for(j=1;j<n;j++){if(Q[i][j]===Q[i][j-1]){rr++;}else{if(rr>=5)s+=rr-2;rr=1;}if(Q[j][i]===Q[j-1][i]){cr++;}else{if(cr>=5)s+=cr-2;cr=1;}}if(rr>=5)s+=rr-2;if(cr>=5)s+=cr-2;}
for(i=0;i<n-1;i++)for(j=0;j<n-1;j++){var a=Q[i][j];if(a===Q[i][j+1]&&a===Q[i+1][j]&&a===Q[i+1][j+1])s+=3;}
var pat=[1,0,1,1,1,0,1,0,0,0,0],pat2=pat.slice().reverse();
for(i=0;i<n;i++)for(j=0;j<=n-11;j++){var h=true,h2=true,v=true,v2=true;for(var k=0;k<11;k++){if(Q[i][j+k]!==pat[k])h=false;if(Q[i][j+k]!==pat2[k])h2=false;if(Q[j+k][i]!==pat[k])v=false;if(Q[j+k][i]!==pat2[k])v2=false;}if(h)s+=40;if(h2)s+=40;if(v)s+=40;if(v2)s+=40;}
var dark=0;for(i=0;i<n;i++)for(j=0;j<n;j++)dark+=Q[i][j];s+=Math.floor(Math.abs(dark*100/(n*n)-50)/5)*10;return s;}
function toSvg(q,fg,bg,quiet){quiet=quiet==null?4:quiet;fg=fg||'#000';bg=bg||'#fff';var n=q.size+quiet*2,d='';for(var r=0;r<q.size;r++){var c=0;while(c<q.size){if(q.modules[r][c]){var s=c;while(c<q.size&&q.modules[r][c])c++;d+='M'+(s+quiet)+' '+(r+quiet)+'h'+(c-s)+'v1h-'+(c-s)+'z';}else c++;}}
return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+n+' '+n+'" shape-rendering="crispEdges" width="'+n*8+'" height="'+n*8+'"><rect width="'+n+'" height="'+n+'" fill="'+bg+'"/><path d="'+d+'" fill="'+fg+'"/></svg>';}
var API={encode:encode,toSvg:toSvg};if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.QR=API;
})(typeof window!=='undefined'?window:globalThis);
