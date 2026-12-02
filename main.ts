import*as f from'fs'
let{MAKEFUN_INPUT_DIR:I='/input',MAKEFUN_OUTPUT_DIR:O='/output'}=process.env,
E=i=>{throw'#'+'VALUE! NUM! DIV/0! N/A REF! NAME? CIRC!'.split` `[i]},
y=v=>(typeof v)[0],Z={n:0,s:'',b:!1},
FNS='SUM AVERAGE MIN MAX COUNT CONCAT IF VLOOKUP INDEX MATCH LEFT RIGHT LEN DATE YEAR MONTH DAY'.split` `,
R=(a,b=a,o=[])=>{let[x,r,X,Y]=(a+b).match(/[A-Z]|\d+/gi);x=x.toUpperCase().charCodeAt();X=X.toUpperCase().charCodeAt();r=+r;Y=+Y;if(x>X)[x,X]=[X,x];if(r>Y)[r,Y]=[Y,r];for(o.w=X-x+1,o.h=Y-r+1;r<=Y;r++)for(let j=x;j<=X;j++)o.push(String.fromCharCode(j)+r);return o},
CM=(a,b,t,u)=>(a??=Z[y(b)],b??=Z[y(a)],t=y(a),u=y(b),t!=u?t=='b'?1:u=='b'?-1:t<u?-1:1:(t=='s'&&(a=a.toLowerCase(),b=b.toLowerCase()),a<b?-1:+(a>b)))
for(let d of f.readdirSync(I)){
let V={},Q={},F={},D={}
for(let l of(''+f.readFileSync(I+'/'+d+'/workbook.txt')).split('\n'))if(l){
let[k,s]=l.split('\t')
s[0]=='='?F[k]=s.slice(1).match(/"([^"]|"")*"|<>|<=|>=|\d+(\.\d+)?|\$?[A-Z]\$?\d+|[A-Z]\w*|\S/gi):V[k]=s[0]=="'"?s.slice(1):s=='TRUE'?!0:s=='FALSE'?!1:/^-?\d+(\.\d+)?$/.test(s)?+s:s}
for(let k in F){
let T=F[k],dp=D[k]=[]
for(let i=0;i<T.length;i++)if(/^\$?[A-Z]\$?[1-9]\d{0,2}$/i.test(T[i])&&T[i+1]!='(')for(let c of R(T[i],T[i+1]==':'?T[i+=2]:T[i]))c in F&&dp.push(c)}
let cy=(k,s,v=new Set)=>D[k]?.some(x=>x==s||!v.has(x)&&(v.add(x),cy(x,s,v)))
for(let k in F)if(cy(k,k))Q[k]='#CIRC!'
let G=k=>{if(k in Q)throw Q[k];if(k in V)return V[k];if(F[k])try{return V[k]=U(ev(F[k]))}catch(x){throw Q[k]=x}},
U=v=>v?.w?v[1]?E(0):G(v[0]):v,
N=v=>y(v=U(v))!='s'?+(v??0):(v=/^\s*([+-]?(\d+\.?|\.\d)\d*(e[+-]?\d+)?)(%?)\s*$/i.exec(v))?isFinite(v=v[1]/(v[4]?100:1))?v:E(1):E(0),
S=v=>(v=U(v),y(v)=='s'?v:v==null?'':y(v)=='b'?(''+v).toUpperCase():''+(v?+v.toPrecision(15):0)),
B=v=>y(v=U(v))=='s'?(v=v.toUpperCase(),v=='TRUE'?!0:v=='FALSE'?!1:E(0)):!!v,
LK=(v,r,p,st=1)=>{let b=-1;for(let i=0;i*st<r.length;i++){let x;try{x=G(r[i*st])}catch{continue}if(x!=null&&y(x)==y(v)){let c=CM(x,v);if(!p){if(!c)return i}else if(c*p>0)break;else b=i}}return b<0?E(3):b},
FN=(u,a)=>{
let i=FNS.indexOf(u),l=a.length,j=k=>Math.trunc(N(a[k]()))
if(i<0)E(5)
if(l<'11111123221113111'[i]||l>'aaaaaa34332213111'[i])E(0)
if(i<6){
let n=[],s='',k=i==4,q=i==5
for(let t of a)try{let x=t();if(x?.w)for(let z of x)try{let v=G(z);q?s+=S(v):y(v)=='n'&&n.push(v)}catch(e){if(!k)throw e}else q?s+=S(x):(!k||x!=null)&&n.push(N(x))}catch(e){if(!k)throw e}
let r=0;if(i<2)for(let v of n)isFinite(r+=v)||E(1)
return q?s:k?n.length:!i?r||0:i<2?n.length?r/n.length||0:E(2):n.length?Math[i<3?'min':'max'](...n)||0:0}
if(i==6)return B(a[0]())?U(a[1]()):l>2?U(a[2]()):!1
if(i==7||i==9){let m=i>8,v=U(a[0]()),t=(v==null&&E(3),a[1]());t?.w||E(0);let k=m?1:j(2),p=m?l>2?Math.sign(j(2)):1:l>3?+B(a[3]()):1;if(!m&&(k<1?E(0):k>t.w&&E(4))||m&&t.w>1&&t.h>1)E(3);let r=LK(v,t,p,m?1:t.w);return m?r+1:G(t[r*t.w+k-1])}
if(i==8){let t=a[0](),r=t?.w?j(1):E(0),c=l>2?j(2):1;if(l<3&&t.h==1&&t.w>1)[r,c]=[1,r];return r<1||c<1?E(0):r>t.h||c>t.w?E(4):G(t[(r-1)*t.w+c-1])}
if(i<13){let s=S(a[0]());if(i>11)return s.length;let n=l>1?j(1):1;return n<0?E(0):i<11?s.slice(0,n):n?s.slice(-n):''}
let s=i<14?(Y=j(0),M=j(1),q=j(2),Y<1900||Y>9999?0:Date.UTC(Y,M-1,q)/864e5+25569):Math.floor(N(a[0]()))
return s>=61&&s<=2958465?i<14?s:+new Date((s-25569)*864e5).toISOString().split(/\D/)[i-14]:E(1)},
OPS=[/^[=<>]/,/^&/,/^[+-]/,/^[*/]/,/^\^/],
ev=(T,p=0)=>{
let pe=(l=0)=>{
if(l<5){let a=pe(l+1);for(;OPS[l].test(T[p]);){let o=T[p++];a=U(a);let b=U(pe(l+1));a=l?l<2?S(a)+S(b):((a=N(a),b=N(b)),o=='/'&&!b||o=='^'&&!a&&b<0?E(2):o=='^'&&!a&&!b?E(1):isFinite(o=o=='+'?a+b:o=='-'?a-b:o=='*'?a*b:o=='/'?a/b:a**b)?o||0:E(1)):o.includes('<=>'[CM(a,b)+1])}return a}
if(l<6){let a=pe(6);for(;T[p]=='%';p++)a=N(a)/100;return a}
let t=T[p++]
if(t=='+'||t=='-')return t=='+'?U(pe(6)):-N(pe(6))||0
if(t=='(')return t=pe(),p++,t
if(t[0]=='"')return t.slice(1,-1).replace(/""/g,'"')
if(t[0]<'@'&&t[0]!='$')return+t
t=t.toUpperCase()
if(T[p]=='('){let a=[];if(T[++p]!=')')for(;;){a.push(p);for(let d=0;T[p]&&(d||T[p]!=','&&T[p]!=')');p++)d+=(T[p]=='(')-(T[p]==')');if(T[p++]!=',')break}else p++;return FN(t,a.map(q=>()=>ev(T,q)))}
if(t=='TRUE'|t=='FALSE')return t=='TRUE'
if(/^\$?[A-Z]\$?[1-9]\d{0,2}$/.test(t))return T[p]==':'?(p++,R(t,T[p++])):R(t)
E(5)}
return pe()},
Y,M,q
f.mkdirSync(O+'/'+d,{recursive:!0})
f.writeFileSync(O+'/'+d+'/values.txt',Object.keys(F).map(k=>{try{let x=G(k);return k+'\t'+(y(x)=='b'?(''+x).toUpperCase():JSON.stringify(x??0))}catch(x){return k+'\t'+x}}).join('\n')+'\n')}
