// Interpretador do PascalScript do FastReport 3 (FastScript) para a prévia.
// O relatório guarda e exporta o script em Pascal; aqui ele só é executado.
// Objetos do host falam o protocolo $get(nome)/$set(nome, v)/$has/$is, com nome em minúsculas.
(function(root){
'use strict';
const KW=new Set('and array as begin case const div do downto else end except finally for function if in is mod not of or procedure program raise record repeat set shl shr then to try type until uses var while with xor'.split(' '));
const DEC=',',THOU='.';
const MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const DIAS=['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];
class PascalError extends Error{constructor(msg,line){super(msg);this.line=line}}
class Raise{constructor(obj){this.obj=obj}}
const EXIT={},BRK={},CONT={};
// propriedade indexada (Values['x'], Strings[i])
class IProp{constructor(get,set){this.get=get;this.set=set||(()=>{throw new PascalError('propriedade só de leitura')})}}
class PArr{constructor(lo,a){this.lo=lo;this.a=a}}
class Exc{constructor(msg,cls){this.message=msg;this.cls=cls||'exception'}$get(n){return n==='message'?this.message:n==='classname'?this.cls:undefined}$set(n,v){if(n!=='message')return false;this.message=str(v);return true}$is(c){return c==='exception'||c==='tobject'||c===this.cls}}
// ---------- léxico ----------
function lex(src){
const out=[],n=src.length;let i=0,line=1;
const push=(t,v)=>out.push({t,v,line});
const nls=(a,b)=>{for(let k=a;k<b;k++)if(src[k]==='\n')line++};
while(i<n){
const c=src[i];
if(c==='\n'){line++;i++;continue}
if(c<=' '){i++;continue}
if(c==='/'&&src[i+1]==='/'){while(i<n&&src[i]!=='\n')i++;continue}
if(c==='{'){const j=src.indexOf('}',i),e=j<0?n:j+1;nls(i,e);i=e;continue}
if(c==='('&&src[i+1]==='*'){const j=src.indexOf('*)',i+2),e=j<0?n:j+2;nls(i,e);i=e;continue}
if(/[A-Za-z_]/.test(c)){let j=i+1;while(j<n&&/\w/.test(src[j]))j++;const w=src.slice(i,j),l=w.toLowerCase();if(KW.has(l))push('kw',l);else push('id',w);i=j;continue}
if(/\d/.test(c)){const m=/^\d+(\.\d+)?([eE][+-]?\d+)?/.exec(src.slice(i,i+64));push('num',parseFloat(m[0]));i+=m[0].length;continue}
if(c==='$'){const m=/^\$[0-9A-Fa-f]+/.exec(src.slice(i,i+20));if(!m)throw new PascalError('número hexadecimal inválido',line);push('num',parseInt(m[0].slice(1),16));i+=m[0].length;continue}
if(c==="'"||c==='#'){
let s='';
while(i<n&&(src[i]==="'"||src[i]==='#')){
if(src[i]==="'"){let j=i+1;for(;;){if(j>=n)throw new PascalError('texto sem aspas de fechamento',line);if(src[j]==="'"){if(src[j+1]==="'"){s+="'";j+=2;continue}break}if(src[j]==='\n')line++;s+=src[j++]}i=j+1}
else{const m=/^#(\$[0-9A-Fa-f]+|\d+)/.exec(src.slice(i,i+12));if(!m)throw new PascalError('caractere # inválido',line);s+=String.fromCharCode(m[1][0]==='$'?parseInt(m[1].slice(1),16):+m[1]);i+=m[0].length}
}
push('str',s);continue}
// <Dataset."Campo"> e <Variavel>, como no FastReport
if(c==='<'){const m=/^<\s*([A-Za-z_][\w#]*(?:\s*\.\s*"[^"]*")?)\s*>/.exec(src.slice(i,i+300));if(m){push('angle',m[1]);i+=m[0].length;continue}}
const two=src.substr(i,2);
if(two===':='||two==='<>'||two==='<='||two==='>='||two==='..'){push('op',two);i+=2;continue}
if('+-*/=<>()[],;:.^@'.includes(c)){push('op',c);i++;continue}
throw new PascalError('caractere inesperado: '+c,line)}
push('eof',null);
return out}
// ---------- sintaxe ----------
function parser(T){
let p=0;
const is=(t,v)=>T[p].t===t&&(v===undefined||T[p].v===v);
const isop=v=>is('op',v),iskw=v=>is('kw',v),isid=v=>is('id')&&T[p].v.toLowerCase()===v;
const nx=()=>T[p++];
const show=k=>k.t==='eof'?'fim do texto':k.t==='str'?"'"+k.v+"'":k.t==='angle'?'<'+k.v+'>':String(k.v);
const err=m=>{throw new PascalError(m,T[p].line)};
const eat=(t,v)=>{if(!is(t,v))err('esperado '+(v||t)+', veio '+show(T[p]));return T[p++]};
const ident=()=>eat('id').v;
const idlist=()=>{const a=[ident()];while(isop(',')){nx();a.push(ident())}return a};
const stEnd=()=>isop(';')||iskw('end')||iskw('else')||iskw('until')||iskw('except')||iskw('finally')||is('eof');
function program(){
const g={name:'',isFn:false,params:[],vars:[],consts:[],types:new Map(),routines:new Map(),body:null,up:null};
if(iskw('program')){nx();ident();eat('op',';')}
if(iskw('uses')){while(!isop(';')&&!is('eof'))nx();nx()}
decls(g);
if(iskw('begin')){g.body=block();if(isop('.'))nx()}
if(!is('eof'))err('esperado fim do script, veio '+show(T[p]));
return g}
function decls(sc){
for(;;){
if(iskw('var')){nx();while(is('id')){const line=T[p].line,ns=idlist();eat('op',':');const t=typ();let init=null;if(isop('=')){nx();init=expr()}eat('op',';');sc.vars.push({ns,t,init,line})}}
else if(iskw('const')){nx();while(is('id')){const nm=ident();if(isop(':')){nx();typ()}eat('op','=');sc.consts.push({n:nm.toLowerCase(),e:expr()});eat('op',';')}}
else if(iskw('type')){nx();while(is('id')&&T[p+1].t==='op'&&T[p+1].v==='='){const nm=ident();nx();const t=typ();if(t.k==='enum')t.names.forEach((x,k)=>sc.consts.push({n:x.toLowerCase(),e:{k:'lit',v:k}}));(sc.types||(sc.types=new Map())).set(nm.toLowerCase(),t);eat('op',';')}}
else if(iskw('procedure')||iskw('function'))routine(sc);
else return}}
function typ(){
if(iskw('array')){nx();let dims=null;if(isop('[')){nx();dims=[];do{const lo=expr();eat('op','..');dims.push([lo,expr()])}while(isop(',')&&nx());eat('op',']')}eat('kw','of');if(iskw('const')){nx();return{k:'array',dims,el:{k:'var'}}}return{k:'array',dims,el:typ()}}
if(iskw('record')){nx();const fields=[];while(!iskw('end')){const ns=idlist();eat('op',':');fields.push([ns,typ()]);if(isop(';'))nx()}nx();return{k:'record',fields}}
if(iskw('set')){nx();eat('kw','of');typ();return{k:'set'}}
if(isop('(')){nx();const names=idlist();eat('op',')');return{k:'enum',names}}
let nm=ident();while(isop('.')){nx();nm+='.'+ident()}
if(isop('[')){nx();expr();eat('op',']')}
return{k:'name',name:nm.toLowerCase()}}
function routine(sc){
const line=T[p].line,isFn=nx().v==='function';
let nm=ident();if(isop('.')){nx();nm=ident()}
const params=[];
if(isop('(')){nx();while(!isop(')')){let ref=false;if(iskw('var')){nx();ref=true}else if(iskw('const'))nx();else if(isid('out')&&T[p+1].t==='id'){nx();ref=true}const ns=idlist();let t={k:'var'},def=null;if(isop(':')){nx();t=typ()}if(isop('=')){nx();def=expr()}ns.forEach(x=>params.push({n:x.toLowerCase(),ref,t,def}));if(isop(';'))nx();else break}eat('op',')')}
let rt=null;if(isFn&&isop(':')){nx();rt=typ()}
eat('op',';');
if(isid('forward')){nx();eat('op',';');return}
const r={name:nm.toLowerCase(),disp:nm,isFn,params,rt,vars:[],consts:[],types:null,routines:new Map(),body:null,up:sc,line};
decls(r);r.body=block();eat('op',';');
sc.routines.set(r.name,r)}
function block(){const line=T[p].line;eat('kw','begin');const s=stmts();eat('kw','end');return{k:'block',s,line}}
function stmts(){const out=[];for(;;){if(isop(';')){nx();continue}if(stEnd())return out;out.push(stmt());if(!isop(';'))return out;nx()}}
function opt(){return stEnd()?{k:'empty'}:stmt()}
function stmt(){const line=T[p].line,s=stmt0();s.line=line;return s}
function stmt0(){
if(iskw('begin'))return block();
if(iskw('if')){nx();const c=expr();eat('kw','then');const a=opt();let b=null;if(iskw('else')){nx();b=opt()}return{k:'if',c,a,b}}
if(iskw('while')){nx();const c=expr();eat('kw','do');return{k:'while',c,b:opt()}}
if(iskw('repeat')){nx();const s=stmts();eat('kw','until');return{k:'repeat',s,c:expr()}}
if(iskw('for')){nx();const v=ident();eat('op',':=');const a=expr();const down=iskw('downto');if(down)nx();else eat('kw','to');const b=expr();eat('kw','do');return{k:'for',v:v.toLowerCase(),disp:v,a,b,down,body:opt()}}
if(iskw('case')){nx();const e=expr();eat('kw','of');const arms=[];let els=null;
while(!iskw('end')&&!iskw('else')){const labels=[];do{const lo=expr();if(isop('..')){nx();labels.push([lo,expr()])}else labels.push([lo])}while(isop(',')&&nx());eat('op',':');arms.push({labels,s:opt()});if(isop(';'))nx();else break}
if(iskw('else')){nx();els=stmts()}eat('kw','end');return{k:'case',e,arms,els}}
if(iskw('with')){nx();const objs=[expr()];while(isop(',')){nx();objs.push(expr())}eat('kw','do');return{k:'with',objs,body:opt()}}
if(iskw('try')){nx();const s=stmts();
if(iskw('finally')){nx();const f=stmts();eat('kw','end');return{k:'tryf',s,f}}
eat('kw','except');let hs=null,els=null,body=null;
if(isid('on')){hs=[];while(isid('on')){nx();let v=null,cls=ident();if(isop(':')){nx();v=cls.toLowerCase();cls=ident()}eat('kw','do');hs.push({v,cls:cls.toLowerCase(),s:opt()});if(isop(';'))nx()}if(iskw('else')){nx();els=stmts()}}
else body=stmts();
eat('kw','end');return{k:'trye',s,hs,els,body}}
if(iskw('raise')){nx();return{k:'raise',e:stEnd()?null:expr()}}
if(stEnd())return{k:'empty'};
const e=expr();
if(isop(':=')){nx();return{k:'assign',t:e,v:expr()}}
return{k:'call',e}}
const REL=['=','<>','<','>','<=','>='];
function expr(){let a=simple();for(;;){if(is('op')&&REL.includes(T[p].v)){const o=nx().v;a={k:'bin',o,a,b:simple()}}else if(iskw('in')){nx();a={k:'bin',o:'in',a,b:simple()}}else if(iskw('is')){nx();a={k:'is',a,cls:ident().toLowerCase()}}else return a}}
function simple(){let a=term();for(;;){if(isop('+')||isop('-')||iskw('or')||iskw('xor')){const o=nx().v;a={k:'bin',o,a,b:term()}}else return a}}
function term(){let a=factor();for(;;){if(isop('*')||isop('/')||iskw('div')||iskw('mod')||iskw('and')||iskw('shl')||iskw('shr')){const o=nx().v;a={k:'bin',o,a,b:factor()}}else if(iskw('as')){nx();ident()}else return a}}
function factor(){
const k=T[p],line=k.line;
if(isop('-')||isop('+')){nx();return{k:'neg',o:k.v,e:factor()}}
if(iskw('not')){nx();return{k:'not',e:factor()}}
if(isop('@')){nx();return factor()}
let e;
if(k.t==='num'||k.t==='str'){nx();e={k:'lit',v:k.v}}
else if(k.t==='angle'){nx();e={k:'angle',v:k.v}}
else if(isop('(')){nx();e={k:'paren',e:expr()};eat('op',')')}
else if(isop('[')){nx();const items=[];while(!isop(']')){const a=expr();if(isop('..')){nx();items.push([a,expr()])}else items.push([a]);if(isop(','))nx();else break}eat('op',']');e={k:'set',items}}
else if(k.t==='id'){nx();e={k:'id',name:k.v.toLowerCase(),disp:k.v}}
else err('expressão esperada, veio '+show(k));
for(;;){
if(isop('.')){nx();const t=T[p];if(t.t!=='id'&&t.t!=='kw')err('nome esperado depois do ponto');nx();e={k:'mem',o:e,name:t.v.toLowerCase(),disp:t.v}}
else if(isop('(')&&e.k!=='lit'){nx();const args=[];while(!isop(')')){args.push(expr());if(isop(','))nx();else break}eat('op',')');e={k:'call',f:e,args}}
else if(isop('[')&&e.k!=='lit'){nx();const args=[];do{args.push(expr())}while(isop(',')&&nx());eat('op',']');e={k:'idx',o:e,args}}
else if(isop('^'))nx();
else break}
e.line=line;
return e}
return{program,expr:()=>{const e=expr();if(!is('eof'))err('sobrou '+show(T[p])+' na expressão');return e}}}
function compile(src){return parser(lex(String(src||''))).program()}
// ---------- valores ----------
function parseNum(s){s=String(s).trim();if(/^[-+]?\d+$/.test(s))return parseInt(s,10);if(/^[-+]?(\d+([.,]\d*)?|[.,]\d+)([eE][-+]?\d+)?$/.test(s))return parseFloat(s.replace(',','.'));if(/^\$[0-9a-f]+$/i.test(s))return parseInt(s.slice(1),16);return NaN}
function fmtG(x){if(!isFinite(x))return x>0?'INF':x<0?'-INF':'NAN';if(Number.isInteger(x))return String(x);return String(parseFloat(x.toPrecision(15))).replace('.',DEC)}
function str(v){if(v==null)return'';if(typeof v==='number')return fmtG(v);if(typeof v==='boolean')return v?'True':'False';if(v instanceof PStrings)return v.text;return String(v)}
function num(v){if(typeof v==='number')return v;if(v==null||v==='')return 0;if(typeof v==='boolean')return v?1:0;if(v instanceof Date)return fromJs(v);const x=parseNum(v);if(isNaN(x))throw new PascalError("'"+v+"' não é um número");return x}
function truthy(v){if(typeof v==='boolean')return v;if(typeof v==='number')return v!==0;if(v==null||v==='')return false;if(typeof v==='string')return/^true$/i.test(v)||(!isNaN(parseNum(v))&&parseNum(v)!==0);return true}
function numish(v){return typeof v==='number'||typeof v==='boolean'||(typeof v==='string'&&v.trim()!==''&&!isNaN(parseNum(v)))}
function eq(a,b){if(a==null||b==null)return(a==null)===(b==null)&&(a==null||a==='')===(b==null||b==='');if(typeof a==='number'||typeof b==='number')return numish(a)&&numish(b)&&num(a)===num(b);if(typeof a==='boolean'||typeof b==='boolean')return truthy(a)===truthy(b);if(typeof a==='string'&&typeof b==='string')return a===b;return a===b}
function cmp(a,b){if((typeof a==='number'||typeof b==='number')&&numish(a===null?0:a)&&numish(b===null?0:b)){const x=num(a),y=num(b);return x<y?-1:x>y?1:0}const x=str(a),y=str(b);return x<y?-1:x>y?1:0}
// ---------- datas: TDateTime = dias desde 30/12/1899 ----------
const EPOCH=Date.UTC(1899,11,30);
function fromJs(d){return(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate(),d.getHours(),d.getMinutes(),d.getSeconds(),d.getMilliseconds())-EPOCH)/864e5}
function toJs(f){const u=new Date(EPOCH+Math.round(f*864e5));return new Date(u.getUTCFullYear(),u.getUTCMonth(),u.getUTCDate(),u.getUTCHours(),u.getUTCMinutes(),u.getUTCSeconds(),u.getUTCMilliseconds())}
function parseDate(s){
s=String(s).trim();let m=/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(s),y,mo,d;
if(m){d=+m[1];mo=+m[2];y=+m[3];if(y<100)y+=y<50?2000:1900}
else if((m=/^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(s))){y=+m[1];mo=+m[2];d=+m[3]}
else if((m=/^()()()(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(s)))return((+m[4])*3600+(+m[5])*60+(+(m[6]||0)))/86400;
else return null;
const dt=new Date(y,mo-1,d,+(m[4]||0),+(m[5]||0),+(m[6]||0));
if(dt.getMonth()!==mo-1||dt.getDate()!==d)return null;
return fromJs(dt)}
function dateArg(v){if(v instanceof Date)return v;if(typeof v==='number')return toJs(v);const f=parseDate(v);if(f==null){if(numish(v))return toJs(num(v));throw new PascalError("'"+v+"' não é uma data válida")}return toJs(f)}
const p2=n=>String(n).padStart(2,'0');
function fmtDateTime(fmt,v){
const d=dateArg(v);let out='',i=0,lastH=false;fmt=String(fmt);
while(i<fmt.length){
const rest=fmt.slice(i),low=rest.toLowerCase();
let m;
if(rest[0]==='"'||rest[0]==="'"){const j=fmt.indexOf(rest[0],i+1),e=j<0?fmt.length:j;out+=fmt.slice(i+1,e);i=e+1;continue}
if((m=/^(yyyy|yy|y)/.exec(low))){out+=m[1].length>2?String(d.getFullYear()):p2(d.getFullYear()%100);i+=m[1].length;continue}
if((m=/^(dddddd|ddddd|dddd|ddd|dd|d)/.exec(low))){const k=m[1].length;out+=k===1?d.getDate():k===2?p2(d.getDate()):k===3?DIAS[d.getDay()].slice(0,3):k===4?DIAS[d.getDay()]:k===5?fmtDateTime('dd/mm/yyyy',d):fmtDateTime('dddd, d "de" mmmm "de" yyyy',d);i+=k;continue}
if((m=/^(mmmm|mmm|mm|m)/.exec(low))){const k=m[1].length;if(lastH&&k<=2)out+=k===2?p2(d.getMinutes()):d.getMinutes();else out+=k===1?d.getMonth()+1:k===2?p2(d.getMonth()+1):k===3?MESES[d.getMonth()].slice(0,3):MESES[d.getMonth()];i+=k;lastH=false;continue}
if((m=/^(hh|h)/.exec(low))){out+=m[1].length===2?p2(d.getHours()):d.getHours();i+=m[1].length;lastH=true;continue}
if((m=/^(nn|n)/.exec(low))){out+=m[1].length===2?p2(d.getMinutes()):d.getMinutes();i+=m[1].length;continue}
if((m=/^(ss|s)/.exec(low))){out+=m[1].length===2?p2(d.getSeconds()):d.getSeconds();i+=m[1].length;continue}
if((m=/^(zzz|z)/.exec(low))){out+=m[1].length===3?String(d.getMilliseconds()).padStart(3,'0'):d.getMilliseconds();i+=m[1].length;continue}
if(low.startsWith('am/pm')){out+=d.getHours()<12?'am':'pm';i+=5;continue}
if(low.startsWith('a/p')){out+=d.getHours()<12?'a':'p';i+=3;continue}
if(low[0]==='c'){out+=fmtDateTime('dd/mm/yyyy',d)+(d.getHours()||d.getMinutes()||d.getSeconds()?' '+fmtDateTime('hh:nn:ss',d):'');i++;continue}
if(low[0]==='t'){const k=low[1]==='t'?2:1;out+=fmtDateTime(k===2?'hh:nn:ss':'hh:nn',d);i+=k;continue}
out+=rest[0];if(!/\s/.test(rest[0]))lastH=lastH&&rest[0]===':';i++}
return out}
// ---------- números ----------
function groupInt(s){return s.replace(/\B(?=(\d{3})+(?!\d))/g,THOU)}
function bankRound(x){const r=Math.round(x);return Math.abs(x%1)===0.5&&r%2!==0?r-1:r}
function fmtFloat(mask,x){
x=num(x);mask=String(mask);
const secs=[];let cur='',q=null;
for(const ch of mask){if(q){cur+=ch;if(ch===q)q=null;continue}if(ch==='"'||ch==="'"){q=ch;cur+=ch;continue}if(ch===';'){secs.push(cur);cur='';continue}cur+=ch}
secs.push(cur);
let sec=secs[0],neg=x<0;
if(x<0&&secs.length>1&&secs[1]!==''){sec=secs[1];neg=false}else if(x===0&&secs.length>2&&secs[2]!=='')sec=secs[2];
const re=/[#0][#0,]*(?:\.[#0]*)?|\.[#0]+/;
const unq=s=>s.replace(/"([^"]*)"|'([^']*)'/g,(a,b,c)=>b!=null?b:c);
const m=re.exec(sec.replace(/"[^"]*"|'[^']*'/g,z=>'\u0001'.repeat(z.length)));
if(!m)return unq(sec);
const pat=m[0],dot=pat.indexOf('.'),ip=dot<0?pat:pat.slice(0,dot),dp=dot<0?'':pat.slice(dot+1);
const minD=(dp.match(/0/g)||[]).length,maxD=dp.length,minI=(ip.match(/0/g)||[]).length,thou=ip.includes(',');
let s=Math.abs(x).toFixed(maxD);
if(maxD>minD)s=s.replace(new RegExp('0{1,'+(maxD-minD)+'}$'),'').replace(/\.$/,'');
let [a,b]=s.split('.');
if(a==='0'&&minI===0)a='';
a=a.padStart(minI,'0');
if(thou)a=groupInt(a);
const body=(neg&&Math.abs(x)>=Math.pow(10,-maxD)/2?'-':'')+a+(b?DEC+b:'');
return unq(sec.slice(0,m.index))+body+unq(sec.slice(m.index+pat.length))}
function fmtDelphi(fmt,args){
args=Array.isArray(args)?args:[args];let k=0;
return String(fmt).replace(/%(?:(\d+):)?(-)?(\d+|\*)?(?:\.(\d+|\*))?([dusefgnmxp%])/gi,(all,idx,left,w,prec,t)=>{
if(t==='%')return'%';
if(idx!=null)k=+idx;
if(w==='*')w=args[k++];if(prec==='*')prec=args[k++];
const v=args[k++];const T=t.toLowerCase();let s;
const pr=prec==null?null:+prec;
if(T==='d'||T==='u'){const n=Math.trunc(num(v));s=String(Math.abs(n));if(pr!=null)s=s.padStart(pr,'0');if(n<0)s='-'+s}
else if(T==='s'){s=str(v);if(pr!=null)s=s.slice(0,pr)}
else if(T==='f')s=num(v).toFixed(pr==null?2:pr).replace('.',DEC);
else if(T==='n'||T==='m'){const n=num(v),d=pr==null?2:pr;const[a,b]=Math.abs(n).toFixed(d).split('.');s=(n<0?'-':'')+(T==='m'?'R$ ':'')+groupInt(a)+(b?DEC+b:'')}
else if(T==='e')s=num(v).toExponential(pr==null?14:Math.max(0,pr-1)).replace('.',DEC).replace(/e([+-])(\d+)$/,(z,sg,d)=>'E'+sg+d.padStart(3,'0'));
else if(T==='g')s=pr==null?fmtG(num(v)):String(parseFloat(num(v).toPrecision(pr))).replace('.',DEC);
else if(T==='x'){s=(Math.trunc(num(v))>>>0).toString(16).toUpperCase();if(pr!=null)s=s.padStart(pr,'0')}
else s=str(v);
if(w!=null){w=+w;s=left?s.padEnd(w):s.padStart(w)}
return s})}
function fmtMask(mask,v){
const parts=String(mask).split(';'),m=parts[0],keep=parts[1]==='1',blank=parts[2]!=null&&parts[2]!==''?parts[2][0]:' ';
const s=str(v);let i=0,out='',lit=false;
for(let k=0;k<m.length;k++){
const c=m[k];
if(lit){out+=c;lit=false;if(keep&&s[i]===c)i++;continue}
if(c==='\\'){lit=true;continue}
if(c==='!'||c==='>'||c==='<')continue;
if('09#LlAaCc'.includes(c)){out+=i<s.length?s[i++]:blank;continue}
out+=c;if(keep&&s[i]===c)i++}
return out}
function splitLines(s){s=str(s);if(s==='')return[];const a=s.split(/\r\n|\n|\r/);if(a[a.length-1]==='')a.pop();return a}
// ---------- TStringList ----------
class PStrings{
constructor(items,onChange){this.items=items||[];this.onChange=onChange||null;this.sorted=false;this.delim=',';this.cs=false;this.objs=[]}
ch(){if(this.sorted)this.items.sort((a,b)=>this.cs?(a<b?-1:a>b?1:0):a.toLowerCase().localeCompare(b.toLowerCase()));if(this.onChange)this.onChange(this.items)}
get text(){return this.items.map(x=>x+'\r\n').join('')}
set text(s){this.items.splice(0,this.items.length,...splitLines(s));this.ch()}
key(s){return this.cs?s:s.toLowerCase()}
nameAt(i){const s=this.items[i],k=s.indexOf('=');return k<0?'':s.slice(0,k)}
valAt(i){const s=this.items[i],k=s.indexOf('=');return k<0?'':s.slice(k+1)}
byName(n){n=this.key(str(n));return this.items.findIndex(s=>{const k=s.indexOf('=');return k>=0&&this.key(s.slice(0,k))===n})}
at(i){i=num(i);if(i<0||i>=this.items.length)throw new PascalError('índice fora da lista ('+i+')');return i}
comma(){return this.items.map(s=>/[\s,"]/.test(s)||s===''?'"'+s.replace(/"/g,'""')+'"':s).join(this.delim)}
setComma(t){const out=[];const re=new RegExp('\\s*(?:"((?:[^"]|"")*)"|([^'+this.delim.replace(/[\\\]^-]/g,'\\$&')+']*?))\\s*(?:'+this.delim.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'|$)','y');let m,s=str(t);re.lastIndex=0;while(re.lastIndex<s.length&&(m=re.exec(s))){out.push(m[1]!=null?m[1].replace(/""/g,'"'):m[2]);if(m[0]==='')break}this.items.splice(0,this.items.length,...out);this.ch()}
$get(n){
const me=this;
switch(n){
case'text':return this.text;
case'count':return this.items.length;
case'commatext':case'delimitedtext':return this.comma();
case'delimiter':return this.delim;
case'sorted':return this.sorted;
case'casesensitive':return this.cs;
case'duplicates':return 0;
case'strings':return new IProp(i=>me.items[me.at(i)],(i,v)=>{me.items[me.at(i)]=str(v);me.ch()});
case'objects':return new IProp(i=>me.objs[me.at(i)]??null,(i,v)=>{me.objs[me.at(i)]=v});
case'names':return new IProp(i=>me.nameAt(me.at(i)));
case'valuefromindex':return new IProp(i=>me.valAt(me.at(i)),(i,v)=>{i=me.at(i);me.items[i]=me.nameAt(i)+'='+str(v);me.ch()});
case'values':return new IProp(k=>{const i=me.byName(k);return i<0?'':me.valAt(i)},(k,v)=>{const i=me.byName(k);v=str(v);if(v===''){if(i>=0)me.items.splice(i,1)}else if(i<0)me.items.push(str(k)+'='+v);else me.items[i]=me.nameAt(i)+'='+v;me.ch()});
case'add':return s=>{me.items.push(str(s));me.ch();return me.items.indexOf(str(s))};
case'addobject':return(s,o)=>{me.items.push(str(s));me.objs[me.items.length-1]=o;me.ch();return me.items.length-1};
case'append':return s=>{me.items.push(str(s));me.ch()};
case'addstrings':return o=>{me.items.push(...(o instanceof PStrings?o.items:splitLines(o)));me.ch()};
case'assign':return o=>{me.items.splice(0,me.items.length,...(o instanceof PStrings?o.items:splitLines(o)));me.ch()};
case'clear':return()=>{me.items.length=0;me.objs=[];me.ch()};
case'delete':return i=>{me.items.splice(me.at(i),1);me.objs.splice(i,1);me.ch()};
case'insert':return(i,s)=>{me.items.splice(num(i),0,str(s));me.ch()};
case'exchange':return(a,b)=>{a=me.at(a);b=me.at(b);[me.items[a],me.items[b]]=[me.items[b],me.items[a]];me.ch()};
case'move':return(a,b)=>{a=me.at(a);const[x]=me.items.splice(a,1);me.items.splice(num(b),0,x);me.ch()};
case'indexof':return s=>{s=me.key(str(s));return me.items.findIndex(x=>me.key(x)===s)};
case'indexofname':return s=>me.byName(s);
case'indexofobject':return o=>me.objs.indexOf(o);
case'sort':return()=>{me.items.sort((a,b)=>a.toLowerCase().localeCompare(b.toLowerCase()));me.ch()};
case'free':case'destroy':case'beginupdate':case'endupdate':case'loadfromfile':case'savetofile':case'loadfromstream':case'savetostream':return()=>{};
case'classname':return'TStringList'}
return undefined}
$set(n,v){
switch(n){
case'text':this.text=v;return true;
case'commatext':case'delimitedtext':this.setComma(v);return true;
case'delimiter':this.delim=str(v)[0]||',';return true;
case'sorted':this.sorted=truthy(v);this.ch();return true;
case'casesensitive':this.cs=truthy(v);return true;
case'duplicates':return true}
return false}
$item(i){return this.items[this.at(i)]}
$setItem(i,v){this.items[this.at(i)]=str(v);this.ch()}
$is(c){return c==='tstringlist'||c==='tstrings'||c==='tobject'||c==='tpersistent'}}
// ---------- TList ----------
class PList{
constructor(){this.items=[]}
at(i){i=num(i);if(i<0||i>=this.items.length)throw new PascalError('índice fora da lista ('+i+')');return i}
$get(n){
const me=this;
switch(n){
case'count':case'capacity':return this.items.length;
case'items':case'list':return new IProp(i=>me.items[me.at(i)]??null,(i,v)=>{me.items[me.at(i)]=v});
case'first':return()=>me.items[me.at(0)]??null;
case'last':return()=>me.items[me.at(me.items.length-1)]??null;
case'add':return v=>{me.items.push(v);return me.items.length-1};
case'clear':return()=>{me.items.length=0};
case'delete':return i=>{me.items.splice(me.at(i),1)};
case'insert':return(i,v)=>{me.items.splice(num(i),0,v)};
case'remove':return v=>{const i=me.items.findIndex(x=>x===v||eq(x,v));if(i>=0)me.items.splice(i,1);return i};
case'indexof':return v=>me.items.findIndex(x=>x===v||eq(x,v));
case'exchange':return(a,b)=>{a=me.at(a);b=me.at(b);[me.items[a],me.items[b]]=[me.items[b],me.items[a]]};
case'move':return(a,b)=>{a=me.at(a);const[x]=me.items.splice(a,1);me.items.splice(num(b),0,x)};
case'free':case'destroy':return()=>{};
case'classname':return'TList'}
return undefined}
$set(n,v){return n==='capacity'}
$item(i){return this.items[this.at(i)]??null}
$setItem(i,v){this.items[this.at(i)]=v}
$is(c){return c==='tlist'||c==='tobject'}}
// objeto do host a partir de {props: {Nome: [get, set]}, methods: {Nome: fn}, cls: [...], bag: Map}
function obj(spec){
const P={},M={};
Object.keys(spec.props||{}).forEach(k=>{P[k.toLowerCase()]=spec.props[k]});
Object.keys(spec.methods||{}).forEach(k=>{M[k.toLowerCase()]=spec.methods[k]});
const cls=(spec.cls||[]).map(x=>x.toLowerCase()),bag=spec.bag||null;
return{
$name:spec.name||'',
$get(n){const p=P[n];if(p)return p[0]?p[0]():undefined;if(M[n])return M[n];if(n==='name')return spec.name;if(n==='classname')return spec.cls?spec.cls[0]:'TObject';if(bag)return bag.has(n)?bag.get(n):'';return undefined},
$set(n,v){const p=P[n];if(p&&p[1]){p[1](v);return true}if(bag&&!M[n]){bag.set(n,v);return true}return false},
$has(n){return n in P||n in M||n==='name'||!!(bag&&bag.has(n))},
$is(c){return cls.includes(c)||c==='tobject'||c==='tfrxcomponent'||c==='tpersistent'}}}
// ---------- biblioteca ----------
const INTS=new Set('integer byte word cardinal longint longword int64 smallint shortint uint64 nativeint'.split(' '));
const FLOATS=new Set('real double extended single currency tdatetime tdate ttime comp'.split(' '));
const STRS=new Set('string char widestring ansistring shortstring unicodestring widechar ansichar'.split(' '));
const C={true:true,false:false,nil:null,null:null,unassigned:null,maxint:2147483647,slinebreak:'\r\n',pi:Math.PI,
mrnone:0,mrok:1,mrcancel:2,mrabort:3,mrretry:4,mrignore:5,mryes:6,mrno:7,mrall:8,mrnotoall:9,mryestoall:10,mrclose:11,
clblack:0,clmaroon:0x80,clgreen:0x8000,clolive:0x8080,clnavy:0x800000,clpurple:0x800080,clteal:0x808000,clgray:0x808080,clgrey:0x808080,clsilver:0xC0C0C0,clred:0xFF,cllime:0xFF00,clyellow:0xFFFF,clblue:0xFF0000,clfuchsia:0xFF00FF,claqua:0xFFFF00,clwhite:0xFFFFFF,clltgray:0xC0C0C0,cldkgray:0x808080,clmoneygreen:0xC0DCC0,clskyblue:0xF0CAA6,clcream:0xF0FBFF,clmedgray:0xA4A0A0,clnone:0x1FFFFFFF,cldefault:0x20000000,clwindow:0xFFFFFF,clwindowtext:0,clbtnface:0xF0F0F0,clbtntext:0,clhighlight:0xD77800,clhighlighttext:0xFFFFFF,clinfobk:0xE1FFFF,clgraytext:0x6D6D6D,
vk_back:8,vk_tab:9,vk_return:13,vk_shift:16,vk_control:17,vk_escape:27,vk_space:32,vk_prior:33,vk_next:34,vk_end:35,vk_home:36,vk_left:37,vk_up:38,vk_right:39,vk_down:40,vk_insert:45,vk_delete:46,vk_f1:112,vk_f2:113,vk_f3:114,vk_f4:115,vk_f5:116,vk_f6:117,vk_f7:118,vk_f8:119,vk_f9:120,vk_f10:121,vk_f11:122,vk_f12:123};
// enumerações viram o próprio nome: [fsBold], haCenter, mbYes…
'fsBold fsItalic fsUnderline fsStrikeOut haLeft haRight haCenter haBlock vaTop vaBottom vaCenter ftLeft ftRight ftTop ftBottom mbYes mbNo mbOK mbCancel mbAbort mbRetry mbIgnore mbAll mbNoToAll mbYesToAll mbHelp mbClose mtWarning mtError mtInformation mtConfirmation mtCustom mbLeft mbRight mbMiddle ssShift ssAlt ssCtrl ssLeft ssRight ssMiddle ssDouble rfReplaceAll rfIgnoreCase fsSolid fsDash fsDot fsDashDot fsDashDotDot fsDouble ptRunning ptPrinting ptExporting taLeftJustify taRightJustify taCenter bsSolid bsClear'.split(' ').forEach(x=>{C[x.toLowerCase()]=x});
const intErr=v=>new Raise(new Exc("'"+str(v)+"' não é um valor inteiro válido",'econverterror'));
const fltErr=v=>new Raise(new Exc("'"+str(v)+"' não é um valor de ponto flutuante válido",'econverterror'));
const toInt=v=>{const s=str(v).trim();if(/^[-+]?\d+$/.test(s))return parseInt(s,10);if(/^[-+]?\$[0-9a-f]+$/i.test(s))return(s[0]==='-'?-1:1)*parseInt(s.replace(/^[-+]?\$/,''),16);return null};
const toFlt=v=>{if(typeof v==='number')return v;const x=parseNum(str(v).replace(/^\s*([-+]?)(\d{1,3}(\.\d{3})+),/,(a,s,b)=>s+b.replace(/\./g,'')+','));return isNaN(x)?null:x};
const today=()=>Math.floor(fromJs(new Date()));
const ymd=f=>{const d=toJs(num(f));return[d.getFullYear(),d.getMonth()+1,d.getDate()]};
const dim=(y,m)=>new Date(y,m,0).getDate();
const encDate=(y,m,d)=>{y=num(y);m=num(m);d=num(d);if(m<1||m>12||d<1||d>dim(y,m))throw new Raise(new Exc('data inválida','econverterror'));return fromJs(new Date(y,m-1,d))};
const incMonth=(f,n)=>{f=num(f);const[y,m,d]=ymd(f),t=f-Math.floor(f);let mm=m-1+num(n==null?1:n),yy=y+Math.floor(mm/12);mm=((mm%12)+12)%12;return fromJs(new Date(yy,mm,Math.min(d,dim(yy,mm+1))))+t};
// funções puras: fn(...args)
const F={
length:v=>v instanceof PArr?v.a.length:Array.isArray(v)?v.length:str(v).length,
copy:(s,i,n)=>{s=str(s);i=Math.max(1,num(i));return s.substr(i-1,n==null?s.length:Math.max(0,num(n)))},
pos:(a,s)=>str(s).indexOf(str(a))+1,ansipos:(a,s)=>str(s).indexOf(str(a))+1,
posex:(a,s,o)=>str(s).indexOf(str(a),num(o==null?1:o)-1)+1,
trim:s=>str(s).replace(/^[\x00-\x20]+|[\x00-\x20]+$/g,''),trimleft:s=>str(s).replace(/^[\x00-\x20]+/,''),trimright:s=>str(s).replace(/[\x00-\x20]+$/,''),
uppercase:s=>str(s).toUpperCase(),lowercase:s=>str(s).toLowerCase(),ansiuppercase:s=>str(s).toUpperCase(),ansilowercase:s=>str(s).toLowerCase(),
namecase:s=>str(s).toLowerCase().replace(/(^|[^\p{L}\d])(\p{L})/gu,(a,b,c)=>b+c.toUpperCase()),
inttostr:v=>String(Math.trunc(num(v))),floattostr:v=>fmtG(num(v)),currtostr:v=>fmtG(num(v)),booltostr:(v,u)=>truthy(v)?(u&&truthy(u)?'True':'-1'):(u&&truthy(u)?'False':'0'),
strtoint:v=>{const x=toInt(v);if(x==null)throw intErr(v);return x},strtointdef:(v,d)=>{const x=toInt(v);return x==null?d:x},strtoint64:v=>{const x=toInt(v);if(x==null)throw intErr(v);return x},
strtofloat:v=>{const x=toFlt(v);if(x==null)throw fltErr(v);return x},strtofloatdef:(v,d)=>{const x=toFlt(v);return x==null?d:x},strtocurr:v=>{const x=toFlt(v);if(x==null)throw fltErr(v);return x},strtocurrdef:(v,d)=>{const x=toFlt(v);return x==null?d:x},
strtobool:v=>{const s=str(v).trim().toLowerCase();if(s==='true'||s==='1'||s==='-1')return true;if(s==='false'||s==='0')return false;throw new Raise(new Exc("'"+str(v)+"' não é um booleano válido",'econverterror'))},
formatfloat:(m,x)=>fmtFloat(m,x),format:(f,a)=>fmtDelphi(f,a),formatdatetime:(f,d)=>fmtDateTime(f,d),formatmasktext:(m,s)=>fmtMask(m,s),
formatcurr:(m,x)=>fmtFloat(m,x),
datetostr:d=>fmtDateTime('dd/mm/yyyy',d),timetostr:d=>fmtDateTime('hh:nn:ss',d),datetimetostr:d=>fmtDateTime('c',d),
strtodate:s=>{const f=parseDate(s);if(f==null)throw new Raise(new Exc("'"+str(s)+"' não é uma data válida",'econverterror'));return Math.floor(f)},
strtodatedef:(s,d)=>{const f=parseDate(s);return f==null?d:Math.floor(f)},
strtotime:s=>{const f=parseDate(s);if(f==null)throw new Raise(new Exc("'"+str(s)+"' não é uma hora válida",'econverterror'));return f-Math.floor(f)},
strtodatetime:s=>{const f=parseDate(s);if(f==null)throw new Raise(new Exc("'"+str(s)+"' não é uma data válida",'econverterror'));return f},
date:()=>today(),time:()=>{const f=fromJs(new Date());return f-Math.floor(f)},now:()=>fromJs(new Date()),
dayof:d=>ymd(d)[2],monthof:d=>ymd(d)[1],yearof:d=>ymd(d)[0],dayofweek:d=>toJs(num(d)).getDay()+1,dayoftheweek:d=>(toJs(num(d)).getDay()+6)%7+1,
hourof:d=>toJs(num(d)).getHours(),minuteof:d=>toJs(num(d)).getMinutes(),secondof:d=>toJs(num(d)).getSeconds(),
incmonth:incMonth,incyear:(d,n)=>incMonth(d,12*num(n==null?1:n)),incday:(d,n)=>num(d)+num(n==null?1:n),incweek:(d,n)=>num(d)+7*num(n==null?1:n),
isleapyear:y=>{y=num(y);return y%4===0&&(y%100!==0||y%400===0)},daysinmonth:(y,m)=>dim(num(y),num(m)),daysinamonth:(y,m)=>dim(num(y),num(m)),
encodedate:encDate,encodetime:(h,n,s,ms)=>(num(h)*3600+num(n)*60+num(s)+num(ms||0)/1000)/86400,
daysbetween:(a,b)=>Math.trunc(Math.abs(num(a)-num(b))),dayspan:(a,b)=>Math.abs(num(a)-num(b)),
startofthemonth:d=>{const[y,m]=ymd(d);return encDate(y,m,1)},endofthemonth:d=>{const[y,m]=ymd(d);return encDate(y,m,dim(y,m))},
round:x=>bankRound(num(x)),trunc:x=>Math.trunc(num(x)),int:x=>Math.trunc(num(x)),frac:x=>{x=num(x);return x-Math.trunc(x)},
abs:x=>Math.abs(num(x)),sqrt:x=>Math.sqrt(num(x)),sqr:x=>num(x)*num(x),sin:x=>Math.sin(num(x)),cos:x=>Math.cos(num(x)),tan:x=>Math.tan(num(x)),arctan:x=>Math.atan(num(x)),
exp:x=>Math.exp(num(x)),ln:x=>Math.log(num(x)),log10:x=>Math.log10(num(x)),power:(a,b)=>Math.pow(num(a),num(b)),intpower:(a,b)=>Math.pow(num(a),num(b)),
ceil:x=>Math.ceil(num(x)),floor:x=>Math.floor(num(x)),max:(a,b)=>cmp(a,b)>=0?a:b,min:(a,b)=>cmp(a,b)<=0?a:b,odd:x=>Math.abs(Math.trunc(num(x)))%2===1,
roundto:(x,d)=>{const k=Math.pow(10,-num(d));return bankRound(num(x)*k)/k},simpleroundto:(x,d)=>{const k=Math.pow(10,-num(d==null?-2:d));return Math.round(num(x)*k)/k},
random:n=>n==null?Math.random():Math.floor(Math.random()*num(n)),randomize:()=>{},
iif:(c,a,b)=>truthy(c)?a:b,chr:n=>String.fromCharCode(num(n)),ord:c=>typeof c==='boolean'?(c?1:0):typeof c==='number'?c:str(c).charCodeAt(0)||0,
succ:x=>num(x)+1,pred:x=>num(x)-1,
validint:s=>toInt(s)!=null,validfloat:s=>toFlt(s)!=null,validdate:s=>parseDate(s)!=null,
quotedstr:s=>"'"+str(s).replace(/'/g,"''")+"'",
stringreplace:(s,a,b,fl)=>{fl=Array.isArray(fl)?fl.map(x=>String(x).toLowerCase()):[];a=str(a);if(!a)return str(s);const re=new RegExp(a.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),(fl.includes('rfreplaceall')?'g':'')+(fl.includes('rfignorecase')?'i':''));return str(s).replace(re,()=>str(b))},
comparetext:(a,b)=>{a=str(a).toLowerCase();b=str(b).toLowerCase();return a<b?-1:a>b?1:0},ansicomparetext:(a,b)=>{a=str(a).toLowerCase();b=str(b).toLowerCase();return a<b?-1:a>b?1:0},
comparestr:(a,b)=>{a=str(a);b=str(b);return a<b?-1:a>b?1:0},ansicomparestr:(a,b)=>{a=str(a);b=str(b);return a<b?-1:a>b?1:0},
sametext:(a,b)=>str(a).toLowerCase()===str(b).toLowerCase(),
stringofchar:(c,n)=>str(c).slice(0,1).repeat(Math.max(0,num(n))),dupestring:(s,n)=>str(s).repeat(Math.max(0,num(n))),
leftstr:(s,n)=>str(s).slice(0,Math.max(0,num(n))),rightstr:(s,n)=>{s=str(s);n=Math.max(0,num(n));return n?s.slice(-n):''},midstr:(s,i,n)=>str(s).substr(Math.max(1,num(i))-1,num(n)),
inttohex:(n,d)=>(Math.trunc(num(n))>>>0).toString(16).toUpperCase().padStart(num(d||0),'0'),
vartostr:v=>str(v),varisnull:v=>v==null,varisempty:v=>v==null,varisclear:v=>v==null,vartostrdef:(v,d)=>v==null?d:str(v),
assigned:v=>v!=null,isnumeric:s=>toFlt(s)!=null,
sleep:()=>{},beep:()=>{},processmessages:()=>{},
};
// ---------- interpretador ----------
const EXC_CLASSES=new Set(['exception','econverterror','eabort','ezerodivide','erangeerror','einvalidop']);
class Interp{
constructor(prog,host){this.prog=prog;this.host=host||{};this.steps=0;this.maxSteps=5e6;this.depth=0;this.line=0;this.exprs=new Map();this.globals=null}
err(m){return new PascalError(m,this.line)}
start(){
const g=this.prog;this.globals={vars:new Map(),rt:g,up:null,caller:null,withs:[]};
this.initScope(g,this.globals);
if(g.body)this.runBody(g.body,this.globals)}
initScope(r,f){
r.consts.forEach(c=>f.vars.set(c.n,{v:this.ev(c.e,f)}));
r.vars.forEach(v=>{this.line=v.line;v.ns.forEach(n=>f.vars.set(n.toLowerCase(),{v:v.init?this.ev(v.init,f):this.defVal(v.t,f)}))})}
runBody(b,f){try{this.exec(b,f)}catch(x){if(x!==EXIT)throw x}}
has(n){return this.prog.routines.has(String(n).toLowerCase())}
// chama a procedure do evento; args: valores ou {$ref, get, set} para parâmetro var
call(n,args){const r=this.prog.routines.get(String(n).toLowerCase());if(!r)throw new PascalError('procedure '+n+' não existe no script');this.steps=0;return this.invoke(r,null,this.globals,args||[])}
evalExpr(src){let e=this.exprs.get(src);if(!e){e=parser(lex(src)).expr();this.exprs.set(src,e)}return this.ev(e,this.globals)}
typeOf(name,f){for(let x=f;x;x=x.up){const t=x.rt.types&&x.rt.types.get(name);if(t)return t}return null}
defVal(t,f){
if(!t)return null;
if(t.k==='array'){if(!t.dims)return new PArr(0,[]);const mk=k=>{const lo=num(this.ev(t.dims[k][0],f)),hi=num(this.ev(t.dims[k][1],f)),a=[];for(let i=lo;i<=hi;i++)a.push(k+1<t.dims.length?mk(k+1):this.defVal(t.el,f));return new PArr(lo,a)};return mk(0)}
if(t.k==='record'){const o={};t.fields.forEach(([ns,ft])=>ns.forEach(n=>{o[n.toLowerCase()]=this.defVal(ft,f)}));return o}
if(t.k==='set')return[];
if(t.k==='enum')return 0;
if(t.k==='name'){const u=this.typeOf(t.name,f);if(u)return this.defVal(u,f);if(INTS.has(t.name)||FLOATS.has(t.name))return 0;if(STRS.has(t.name))return'';if(t.name==='boolean'||t.name==='bytebool'||t.name==='wordbool'||t.name==='longbool')return false}
return null}
lookup(n,f){for(let x=f;x;x=x.up){const c=x.vars.get(n);if(c)return c}return null}
routine(n,f){for(let x=f;x;x=x.up){const r=x.rt.routines.get(n);if(r)return r}return null}
withObj(n,f){for(let i=f.withs.length-1;i>=0;i--){const o=f.withs[i];if(this.hasProp(o,n))return o}return undefined}
hasProp(o,n){if(o==null||typeof o!=='object')return false;if(o.$has)return o.$has(n);if(o.$get)return o.$get(n)!==undefined;return!(o instanceof PArr)&&!Array.isArray(o)&&Object.prototype.hasOwnProperty.call(o,n)}
getProp(o,n,disp){
if(o==null)throw this.err('objeto nulo ao ler '+(disp||n));
if(o.$get){const v=o.$get(n);if(v===undefined)throw this.err('propriedade desconhecida: '+(disp||n));return v}
if(o instanceof PArr&&n==='length')return o.a.length;
if(typeof o==='object'&&Object.prototype.hasOwnProperty.call(o,n))return o[n];
throw this.err('propriedade desconhecida: '+(disp||n))}
setProp(o,n,v,disp){
if(o==null)throw this.err('objeto nulo ao gravar '+(disp||n));
if(o.$set){if(!o.$set(n,v))throw this.err('propriedade desconhecida ou só de leitura: '+(disp||n));return}
if(typeof o==='object'&&!Array.isArray(o)){o[n]=v;return}
throw this.err('não dá para gravar '+(disp||n))}
invoke(r,args,f,pre){
if(++this.depth>256){this.depth=0;throw this.err('recursão profunda demais em '+r.disp)}
try{
let up=this.globals;if(r.up!==this.prog){for(let x=f;x;x=x.caller)if(x.rt===r.up){up=x;break}}
const fr={vars:new Map(),rt:r,up,caller:f,withs:[]};
r.params.forEach((pm,i)=>{
let cell;
if(pm.ref){
if(pre){const a=pre[i];cell=a&&a.$ref?{get v(){return a.get()},set v(x){a.set(x)}}:{v:a}}
else{const rf=i<args.length?this.ref(args[i],f):null;cell=rf?{get v(){return rf.get()},set v(x){rf.set(x)}}:{v:this.defVal(pm.t,f)}}}
else{let v;const have=pre?i<pre.length:i<args.length;if(have){v=pre?pre[i]:this.ev(args[i],f);if(v&&v.$ref)v=v.get()}else v=pm.def?this.ev(pm.def,f):this.defVal(pm.t,f);cell={v}}
fr.vars.set(pm.n,cell)});
if(r.isFn)fr.vars.set('result',{v:this.defVal(r.rt,fr)});
this.initScope(r,fr);
this.runBody(r.body,fr);
return r.isFn?fr.vars.get('result').v:undefined}
finally{this.depth--}}
builtin(n,args,f){
const ev=i=>this.ev(args[i],f),rf=i=>this.ref(args[i],f);
switch(n){
case'exit':if(args.length&&f.vars.has('result'))f.vars.get('result').v=ev(0);throw EXIT;
case'break':throw BRK;
case'continue':throw CONT;
case'inc':case'dec':{const r=rf(0),d=args.length>1?num(ev(1)):1;r.set(num(r.get())+(n==='inc'?d:-d));return}
case'setlength':{const r=rf(0),k=num(ev(1)),v=r.get();if(typeof v==='string'||v==null&&false)r.set(v.slice(0,k).padEnd(k,' '));else{const a=v instanceof PArr?v:new PArr(0,[]);a.a.length=k;for(let i=0;i<k;i++)if(a.a[i]===undefined)a.a[i]=null;r.set(a)}return}
case'delete':{const r=rf(0),s=str(r.get()),i=num(ev(1)),k=num(ev(2));if(i>=1)r.set(s.slice(0,i-1)+s.slice(i-1+k));return}
case'insert':{const r=rf(1),s=str(r.get()),i=Math.max(1,num(ev(2)));r.set(s.slice(0,i-1)+str(ev(0))+s.slice(i-1));return}
case'include':case'exclude':{const r=rf(0),v=ev(1),a=(r.get()||[]).filter(x=>!eq(x,v));if(n==='include')a.push(v);r.set(a);return}
case'freeandnil':{const r=rf(0),v=r.get();if(v&&v.$get){const fr=v.$get('free');if(typeof fr==='function')fr()}r.set(null);return}
case'decodedate':{const[y,m,d]=ymd(ev(0));rf(1).set(y);rf(2).set(m);rf(3).set(d);return}
case'decodetime':{const d=toJs(num(ev(0)));rf(1).set(d.getHours());rf(2).set(d.getMinutes());rf(3).set(d.getSeconds());if(args.length>4)rf(4).set(d.getMilliseconds());return}
case'decodedatetime':{const d=toJs(num(ev(0)));[d.getFullYear(),d.getMonth()+1,d.getDate(),d.getHours(),d.getMinutes(),d.getSeconds(),d.getMilliseconds()].forEach((x,i)=>{if(args.length>i+1)rf(i+1).set(x)});return}
case'val':{const s=str(ev(0)),x=toFlt(s);rf(1).set(x==null?0:x);rf(2).set(x==null?1:0);return}
case'str':{rf(1).set(str(ev(0)));return}
case'high':{const v=ev(0);return v instanceof PArr?v.lo+v.a.length-1:typeof v==='string'?v.length:0}
case'low':{const v=ev(0);return v instanceof PArr?v.lo:typeof v==='string'?1:0}
case'showmessage':{const m=str(ev(0));if(this.host.message)this.host.message(m);return}
case'messagedlg':{const m=str(ev(0)),b=args.length>2?ev(2):[];const bs=(Array.isArray(b)?b:[b]).map(x=>String(x).toLowerCase());if(bs.includes('mbyes')||bs.includes('mbcancel')&&bs.includes('mbok')){const yes=this.host.confirm?this.host.confirm(m):true;return bs.includes('mbyes')?(yes?6:7):(yes?1:2)}if(this.host.message)this.host.message(m);return 1}
case'inputbox':{const d=args.length>2?str(ev(2)):'';return this.host.prompt?this.host.prompt(str(ev(1)),d):d}
case'inputquery':{const r=rf(2),v=this.host.prompt?this.host.prompt(str(ev(1)),str(r.get())):null;if(v==null)return false;r.set(v);return true}
}
return undefined}
// identificador nu: variável, membro de with, procedure sem parênteses, constante, objeto do host
idVal(e,f){
const n=e.name;
const w=this.withObj(n,f);if(w!==undefined){const v=this.getProp(w,n,e.disp);return typeof v==='function'?v():v}
const c=this.lookup(n,f);if(c)return c.v;
const r=this.routine(n,f);if(r)return this.invoke(r,[],f);
if(Object.prototype.hasOwnProperty.call(C,n))return C[n];
if(BUILTIN_REF.has(n))return this.builtin(n,[],f);
if(Object.prototype.hasOwnProperty.call(F,n))return F[n]();
const h=this.host.ident?this.host.ident(n,e.disp):undefined;if(h!==undefined)return h;
const cl=this.cls(n);if(cl)return cl;
const hf=this.host.func&&this.host.func(n);if(hf)return hf.lazy?hf([],x=>this.ev(x,f)):hf();
if(this.host.unknown){this.unk=(this.unk|0)+1;return this.host.unknown(e.disp,[])}
throw this.err('identificador desconhecido: '+e.disp)}
cls(n){
if(n==='tstringlist'||n==='tstrings')return obj({name:'TStringList',methods:{Create:()=>new PStrings()}});
if(n==='tlist'||n==='tobjectlist')return obj({name:'TList',methods:{Create:()=>new PList()}});
if(EXC_CLASSES.has(n))return obj({name:n,methods:{Create:m=>new Exc(str(m),n),CreateFmt:(m,a)=>new Exc(fmtDelphi(m,a),n)}});
return null}
callExpr(e,f){
const fe=e.f;
if(fe.k==='id'){
const n=fe.name;
const w=this.withObj(n,f);if(w!==undefined){const m=this.getProp(w,n,fe.disp);const a=e.args.map(x=>this.ev(x,f));if(typeof m==='function')return m(...a);if(m instanceof IProp)return m.get(...a);throw this.err(fe.disp+' não é método')}
if(!this.lookup(n,f)){
const r=this.routine(n,f);if(r)return this.invoke(r,e.args,f);
const hf=this.host.func&&this.host.func(n);if(hf)return hf.lazy?hf(e.args,x=>this.ev(x,f)):hf(...e.args.map(x=>this.ev(x,f)));
if(BUILTIN_REF.has(n))return this.builtin(n,e.args,f);
if(Object.prototype.hasOwnProperty.call(F,n))return F[n](...e.args.map(x=>this.ev(x,f)));
// conversão de tipo: Integer(x), String(x), TfrxMemoView(Sender)
if(e.args.length===1){const v=this.ev(e.args[0],f);if(INTS.has(n))return typeof v==='boolean'?(v?1:0):Math.trunc(num(v));if(FLOATS.has(n))return num(v);if(n==='string')return str(v);if(n==='char'||n==='widechar'||n==='ansichar')return typeof v==='number'?String.fromCharCode(v):str(v);if(n==='boolean')return truthy(v);if(n==='variant')return v;if(/^t[a-z]/.test(n)&&this.host.ident?.(n,fe.disp)===undefined&&(/^tfrx/.test(n)||!this.host.user?.()))return v}
if(this.host.unknown){const a=e.args.map(x=>this.ev(x,f));this.unk=(this.unk|0)+1;return this.host.unknown(fe.disp,a)}
throw this.err('função desconhecida: '+fe.disp)}}
if(fe.k==='mem'){
const o=this.ev(fe.o,f),m=this.getProp(o,fe.name,fe.disp),a=e.args.map(x=>this.ev(x,f));
if(typeof m==='function')return m(...a);
if(m instanceof IProp)return m.get(...a);
throw this.err(fe.disp+' não é método')}
const v=this.ev(fe,f);
if(typeof v==='function')return v(...e.args.map(x=>this.ev(x,f)));
throw this.err('chamada inválida')}
ref(e,f){
if(e.k==='paren')return this.ref(e.e,f);
if(e.k==='id'){
const n=e.name;
if(f.rt.isFn&&n===f.rt.name)return cellRef(f.vars.get('result'));
const w=this.withObj(n,f);if(w!==undefined)return{get:()=>this.getProp(w,n,e.disp),set:v=>this.setProp(w,n,v,e.disp)};
const c=this.lookup(n,f);if(c)return cellRef(c);
if(this.host.assign){const h=this.host.assign(n,e.disp);if(h)return h}
throw this.err('variável desconhecida: '+e.disp)}
if(e.k==='mem'){const o=this.ev(e.o,f);return{get:()=>{const v=this.getProp(o,e.name,e.disp);return typeof v==='function'?v():v},set:v=>this.setProp(o,e.name,v,e.disp)}}
if(e.k==='idx'){
const ks=e.args.map(a=>this.ev(a,f));
let base,bref=null;
if(e.o.k==='mem'){const o=this.ev(e.o.o,f);base=this.getProp(o,e.o.name,e.o.disp);if(typeof base==='function')base=base();bref={get:()=>this.getProp(o,e.o.name,e.o.disp),set:v=>this.setProp(o,e.o.name,v,e.o.disp)}}
else if(e.o.k==='id'&&(this.lookup(e.o.name,f)||(f.rt.isFn&&e.o.name===f.rt.name))){bref=this.ref(e.o,f);base=bref.get()}
else base=this.ev(e.o,f);
if(base instanceof IProp)return{get:()=>base.get(...ks),set:v=>base.set(...ks,v)};
if(base instanceof PArr){let a=base;for(let i=0;i<ks.length-1;i++)a=a.a[num(ks[i])-a.lo];const k=num(ks[ks.length-1]),arr=a;const chk=()=>{if(k<arr.lo||k>=arr.lo+arr.a.length)throw this.err('índice fora do vetor ('+k+')')};return{get:()=>{chk();return arr.a[k-arr.lo]},set:v=>{chk();arr.a[k-arr.lo]=v}}}
if(Array.isArray(base)){const k=num(ks[0]);return{get:()=>base[k],set:v=>{base[k]=v}}}
if(typeof base==='string'){const i=num(ks[0]);return{get:()=>{if(i<1||i>base.length)throw this.err('índice fora do texto ('+i+')');return base.charAt(i-1)},set:v=>{if(!bref)throw this.err('texto não gravável');const s=str(bref.get());bref.set(s.slice(0,i-1)+str(v)+s.slice(i))}}}
if(base&&base.$item)return{get:()=>base.$item(...ks),set:v=>base.$setItem(...ks,v)};
throw this.err('índice inválido')}
if(e.k==='call'){const v=this.callExpr(e,f);return{get:()=>v,set:()=>{throw this.err('atribuição inválida')}}}
throw this.err('atribuição inválida')}
ev(e,f){
switch(e.k){
case'lit':return e.v;
case'paren':return this.ev(e.e,f);
case'angle':{if(!this.host.angle)throw this.err('<'+e.v+'> sem dados');return this.host.angle(e.v)}
case'set':{const out=[];e.items.forEach(([a,b])=>{const x=this.ev(a,f);if(b){const y=this.ev(b,f),s=typeof x==='string';for(let i=s?x.charCodeAt(0):num(x),j=s?str(y).charCodeAt(0):num(y);i<=j;i++)out.push(s?String.fromCharCode(i):i)}else out.push(x)});return out}
case'neg':{const v=num(this.ev(e.e,f));return e.o==='-'?-v:v}
case'not':{const v=this.ev(e.e,f);return typeof v==='number'?~v:!truthy(v)}
case'bin':return this.bin(e,f);
case'is':{const v=this.ev(e.a,f);return!!(v&&v.$is&&v.$is(e.cls))}
case'id':return this.idVal(e,f);
case'mem':{const o=this.ev(e.o,f),v=this.getProp(o,e.name,e.disp);return typeof v==='function'?v():v}
case'idx':return this.ref(e,f).get();
case'call':return this.callExpr(e,f)}
throw this.err('expressão inválida')}
bin(e,f){
const o=e.o;
if(o==='and'||o==='or'){const a=this.ev(e.a,f);if(typeof a!=='number'){const t=truthy(a);if(o==='and'?!t:t)return t;return truthy(this.ev(e.b,f))}const b=this.ev(e.b,f);return o==='and'?(a&num(b)):(a|num(b))}
const a=this.ev(e.a,f),b=this.ev(e.b,f);
switch(o){
case'+':if(typeof a==='number'&&typeof b==='number')return a+b;if(Array.isArray(a)&&Array.isArray(b))return a.concat(b.filter(x=>!a.some(y=>eq(x,y))));if(typeof a==='string'&&typeof b==='string')return a+b;if(a==null&&typeof b==='string'||typeof a==='string'&&b==null)return str(a)+str(b);if(numish(a)&&numish(b))return num(a)+num(b);return str(a)+str(b);
case'-':if(Array.isArray(a)&&Array.isArray(b))return a.filter(x=>!b.some(y=>eq(x,y)));return num(a)-num(b);
case'*':if(Array.isArray(a)&&Array.isArray(b))return a.filter(x=>b.some(y=>eq(x,y)));return num(a)*num(b);
case'/':{const d=num(b);if(d===0)throw new Raise(new Exc('divisão por zero','ezerodivide'));return num(a)/d}
case'div':case'mod':{const d=Math.trunc(num(b));if(d===0)throw new Raise(new Exc('divisão por zero','ezerodivide'));const x=Math.trunc(num(a));return o==='div'?Math.trunc(x/d):x%d}
case'xor':return typeof a==='boolean'?a!==truthy(b):num(a)^num(b);
case'shl':return num(a)<<num(b);
case'shr':return num(a)>>>num(b);
case'=':return eq(a,b);
case'<>':return!eq(a,b);
case'<':return cmp(a,b)<0;
case'>':return cmp(a,b)>0;
case'<=':return cmp(a,b)<=0;
case'>=':return cmp(a,b)>=0;
case'in':return Array.isArray(b)&&b.some(x=>eq(x,a))}
throw this.err('operador inválido '+o)}
exec(s,f){
if(++this.steps>this.maxSteps){const x=this.err('execução longa demais (laço sem fim?)');x.fatal=true;throw x}
if(s.line)this.line=s.line;
switch(s.k){
case'block':for(const x of s.s){try{this.exec(x,f)}catch(e){if(!this.unk||e===EXIT||e===BRK||e===CONT||e&&e.fatal||!(e instanceof Raise||e instanceof PascalError))throw e;if(this.host.skipped)this.host.skipped(e)}}return;
case'empty':return;
case'assign':{const r=this.ref(s.t,f);r.set(this.ev(s.v,f));return}
case'call':if(s.e.k==='id'&&BUILTIN_REF.has(s.e.name)&&!this.lookup(s.e.name,f)&&!this.routine(s.e.name,f))this.builtin(s.e.name,[],f);else this.ev(s.e,f);return;
case'if':if(truthy(this.ev(s.c,f)))this.exec(s.a,f);else if(s.b)this.exec(s.b,f);return;
case'while':while(truthy(this.ev(s.c,f))){try{this.exec(s.b,f)}catch(x){if(x===BRK)break;if(x!==CONT)throw x}}return;
case'repeat':for(;;){let stop=false;try{for(const x of s.s)this.exec(x,f)}catch(x){if(x===BRK)stop=true;else if(x!==CONT)throw x}if(stop||truthy(this.ev(s.c,f)))return}
case'for':{const r=this.ref({k:'id',name:s.v,disp:s.disp},f),a=num(this.ev(s.a,f)),b=num(this.ev(s.b,f));for(let i=a;s.down?i>=b:i<=b;s.down?i--:i++){r.set(i);try{this.exec(s.body,f)}catch(x){if(x===BRK)break;if(x!==CONT)throw x}}return}
case'case':{const v=this.ev(s.e,f);for(const arm of s.arms)if(arm.labels.some(([lo,hi])=>hi?cmp(v,this.ev(lo,f))>=0&&cmp(v,this.ev(hi,f))<=0:eq(v,this.ev(lo,f)))){this.exec(arm.s,f);return}if(s.els)for(const x of s.els)this.exec(x,f);return}
case'with':{const objs=s.objs.map(o=>this.ev(o,f));f.withs.push(...objs);try{this.exec(s.body,f)}finally{f.withs.length-=objs.length}return}
case'tryf':try{for(const x of s.s)this.exec(x,f)}finally{for(const x of s.f)this.exec(x,f)}return;
case'trye':try{for(const x of s.s)this.exec(x,f)}catch(x){
if(x===EXIT||x===BRK||x===CONT||x&&x.fatal||!(x instanceof Raise||x instanceof PascalError))throw x;
const ex=x instanceof Raise?x.obj:new Exc(x.message,'exception');
const prev=this.cur;this.cur=ex;
try{
if(s.body){for(const y of s.body)this.exec(y,f);return}
for(const h of s.hs){if(ex&&ex.$is&&ex.$is(h.cls)){const old=h.v?f.vars.get(h.v):null;if(h.v)f.vars.set(h.v,{v:ex});try{this.exec(h.s,f)}finally{if(h.v){if(old)f.vars.set(h.v,old);else f.vars.delete(h.v)}}return}}
if(s.els){for(const y of s.els)this.exec(y,f);return}
throw x}finally{this.cur=prev}}
return;
case'raise':{if(!s.e){if(this.cur)throw new Raise(this.cur);throw this.err('raise fora de except')}throw new Raise(this.ev(s.e,f))}}
throw this.err('comando inválido')}}
const BUILTIN_REF=new Set(['exit','break','continue','inc','dec','setlength','delete','insert','include','exclude','freeandnil','decodedate','decodetime','decodedatetime','val','str','high','low','showmessage','messagedlg','inputbox','inputquery']);
function cellRef(c){return{get:()=>c.v,set:v=>{c.v=v}}}
// mensagem de erro de execução, com a linha do script
function errText(x){if(x instanceof Raise)return x.obj&&x.obj.message!=null?str(x.obj.message):str(x.obj);if(x instanceof PascalError)return x.message;return x&&x.message?x.message:String(x)}
function errLine(x){return x instanceof PascalError?x.line:null}
const api={compile,Interp,PascalError,Raise,Exc,IProp,PArr,PStrings,PList,obj,str,num,truthy,eq,fromJs,toJs,parseDate,fmtDateTime,fmtFloat,fmtDelphi,fmtMask,errText,errLine,FUNCS:F,CONSTS:C};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Pascal=api;
})(typeof window!=='undefined'?window:globalThis);
