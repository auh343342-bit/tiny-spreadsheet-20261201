import*as f from'fs'
let{MAKEFUN_INPUT_DIR:I='/input',MAKEFUN_OUTPUT_DIR:O='/output'}=process.env,
E=i=>{throw{E:'#'+'VALUE! NUM! DIV/0! N/A REF! NAME? CIRC!'.split(' ')[i]}},
y=v=>(typeof v)[0],
Z={n:0,s:'',b:!1},
K=s=>s.charCodeAt()-65+s.slice(1)*32,
R=(a,b=a,o=[])=>{
let x=a&31,X=b&31,r=a>>5,Y=b>>5
if(x>X)[x,X]=[X,x]
if(r>Y)[r,Y]=[Y,r]
for(;r<=Y;r++)for(let j=x;j<=X;j++)o.push(r*32+j)
o.w=X-x+1;return o},
OPS=[/^[=<>]/,/^&/,/^[+-]/,/^[*/]/,/^\^/],
CM=(a,b)=>{
a??=Z[y(b)];b??=Z[y(a)]
let d='nsb'.indexOf(y(a))-'nsb'.indexOf(y(b))
return d||(y(a)=='s'&&(a=a.toLowerCase(),b=b.toLowerCase()),a<b?-1:+(a>b))},
A=(a,m,x=m)=>(a.length<m||a.length>x)&&E(0)
for(let d of f.readdirSync(I).sort()){
let V={},F={},L=[],D={}
for(let l of f.readFileSync(I+'/'+d+'/workbook.txt','utf8').split('\n'))if(l){
let[n,s]=l.split('\t'),k=K(n)
s[0]=='='?(F[k]=s.slice(1),L.push([n,k])):V[k]=s[0]=="'"?s.slice(1):s=='TRUE'?!0:s=='FALSE'?!1:/^-?\d+(\.\d+)?$/.test(s)?+s:s}
let G=k=>{
if(k in V){if(V[k]?.E)throw V[k];return V[k]}
if(F[k])try{return V[k]=U(F[k]())}catch(e){throw V[k]=e}},
U=v=>v?.w?v.length>1?E(0):G(v[0]):v,
N=v=>{
if(y(v=U(v))!='s')return+(v??0)
let m=/^\s*([+-]?(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?)(%?)\s*$/i.exec(v)
if(!m)E(0)
let n=m[1]/(m[5]?100:1)
return isFinite(n)?n:E(1)},
J=v=>Math.trunc(N(v)),
S=v=>(v=U(v),y(v)=='s'?v:v==null?'':y(v)=='b'?v?'TRUE':'FALSE':''+(v?+v.toPrecision(15):0)),
B=v=>y(v=U(v))=='s'?(v=v.toUpperCase(),v=='TRUE'?!0:v=='FALSE'?!1:E(0)):!!v,
BO=(o,a,b)=>{
if(o=='&')return S(a)+S(b)
if(OPS[0].test(o))return o.includes('<=>'[CM(a,b)+1])
a=N(a);b=N(b)
if(o=='/'&&!b)E(2)
if(o=='^')!a&&b<0?E(2):(!a&&!b||a<0&&b%1)&&E(1)
let r=o=='+'?a+b:o=='-'?a-b:o=='*'?a*b:o=='/'?a/b:a**b
return isFinite(r)?r||0:E(1)},
NA=a=>{
A(a,1,9e9);let r=[]
for(let t of a){let x=t();if(x?.w)for(let c of x){let v=G(c);y(v)=='n'&&r.push(v)}else r.push(N(x))}
return r},
SM=n=>{let s=0;for(let v of n)isFinite(s+=v)||E(1);return s||0},
LK=(v,r,p)=>{
let b=-1
for(let i=0;i<r.length;i++){
let x;try{x=G(r[i])}catch{continue}
if(x!=null&&y(x)==y(v)){let c=CM(x,v);if(!p){if(!c)return i}else if(c*p>0)break;else b=i}}
return b<0?E(3):b},
LR=(a,r)=>{A(a,1,2);let s=S(a[0]()),n=a[1]?J(a[1]()):1;return n<0?E(0):r?n?s.slice(-n):'':s.slice(0,n)},
DT=(a,k)=>{A(a,1);let s=Math.floor(N(a[0]()));return s>=61&&s<=2958465?+new Date((s-25569)*864e5).toISOString().split(/\D/)[k]:E(1)},
FN={
SUM:a=>SM(NA(a)),
AVERAGE:a=>{let n=NA(a);return n.length?SM(n)/n.length||0:E(2)},
MIN:a=>{let n=NA(a);return n.length?Math.min(...n)||0:0},
MAX:a=>{let n=NA(a);return n.length?Math.max(...n)||0:0},
COUNT:a=>{A(a,1,9e9);let c=0;for(let t of a)try{let x=t();if(x?.w)for(let k of x)try{y(G(k))=='n'&&c++}catch{}else if(x!=null)N(x),c++}catch{}return c},
IF:a=>(A(a,2,3),B(a[0]())?U(a[1]()):a[2]?U(a[2]()):!1),
VLOOKUP:a=>{A(a,3,4);let v=U(a[0]()),t=(v==null&&E(3),a[1]()),k=t?.w?J(a[2]()):E(0),p=a[3]?B(a[3]()):1;return k<1?E(0):k>t.w?E(4):G(t[LK(v,t.filter((_,j)=>!(j%t.w)),+p)*t.w+k-1])},
INDEX:a=>{A(a,2,3);let t=a[0](),r=t?.w?J(a[1]()):E(0),c=a[2]?J(a[2]()):1;if(!a[2]&&t.length==t.w&&t.w>1)[r,c]=[1,r];return r<1||c<1?E(0):r>t.length/t.w||c>t.w?E(4):G(t[(r-1)*t.w+c-1])},
MATCH:a=>{A(a,2,3);let v=U(a[0]()),t=(v==null&&E(3),a[1]()),p=t?.w?a[2]?Math.sign(J(a[2]())):1:E(0);return t.w>1&&t.length>t.w?E(3):LK(v,t,p)+1},
CONCAT:a=>{A(a,1,9e9);let s='';for(let t of a){let x=t();if(x?.w)for(let c of x)s+=S(G(c));else s+=S(x)}return s},
LEFT:a=>LR(a,0),RIGHT:a=>LR(a,1),LEN:a=>(A(a,1),S(a[0]()).length),
DATE:a=>{A(a,3);let[Y,M,q]=a.map(x=>J(x())),s=Y<1900||Y>9999?0:Date.UTC(Y,M-1,q)/864e5+25569;return s>=61&&s<=2958465?s:E(1)},
YEAR:a=>DT(a,0),MONTH:a=>DT(a,1),DAY:a=>DT(a,2)}
for(let[,k]of L){
let T=F[k].match(/"([^"]|"")*"|<>|<=|>=|\d+(\.\d+)?|\$?[A-Za-z_][\w$]*|\S/g)||[],p=0,dp=new Set,
pe=(l=0)=>{let a=l<5?pe(l+1):pp();while(OPS[l]?.test(T[p])){let o=T[p++],b=l<5?pe(l+1):pp(),x=a;a=()=>BO(o,U(x()),U(b()))}return a},
pp=()=>{let a=ps();while(T[p]=='%'){p++;let x=a;a=()=>N(x())/100}return a},
ps=()=>{let t=T[p];if(t=='+'||t=='-'){p++;let x=ps();return t=='+'?()=>U(x()):()=>-N(x())||0}return pa()},
pa=()=>{
let t=T[p++]
if(t=='('){let a=pe();p++;return a}
if(t[0]=='"'){let s=t.slice(1,-1).replace(/""/g,'"');return()=>s}
if(t[0]<'A'&&t[0]!='$')return()=>+t
let u=t.toUpperCase()
if(T[p]=='('){p++;let a=[];if(T[p]!=')'){a.push(pe());while(T[p]==',')p++,a.push(pe())}p++;return()=>FN[u]?FN[u](a):E(5)}
if(u=='TRUE'||u=='FALSE')return()=>u=='TRUE'
if(/^\$?[A-Z]\$?[1-9]\d{0,2}$/.test(u)){let q=K(u.replace(/\$/g,'')),r=T[p]==':'?(p++,R(q,K(T[p++].toUpperCase().replace(/\$/g,'')))):R(q);for(let c of r)c in F&&dp.add(c);return()=>r}
return()=>E(5)}
F[k]=pe();D[k]=[...dp]}
for(let[,k]of L){let s=new Set,st=[...D[k]];while(st.length){let c=st.pop();if(c==k){V[k]={E:'#CIRC!'};break}s.has(c)||(s.add(c),st.push(...D[c]))}}
let o=''
for(let[n,k]of L){let v;try{let x=G(k);v=x==null?'0':y(x)=='n'?''+(x||0):y(x)=='s'?JSON.stringify(x):x?'TRUE':'FALSE'}catch(e){v=e.E}o+=n+'\t'+v+'\n'}
f.mkdirSync(O+'/'+d,{recursive:!0});f.writeFileSync(O+'/'+d+'/values.txt',o)}
