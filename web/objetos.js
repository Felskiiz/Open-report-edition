// Objetos de relatório desenhados de verdade: código de barras, RTF, tabela cruzada e gráfico.
// Sem DOM: devolve dados ou strings HTML/SVG. No navegador vira OBJ; no node, module.exports.
(function(root){
'use strict';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const WIDE=3;
// ---------- código de barras ----------
// módulos '1' (barra) e '0' (espaço) -> faixas [x0,x1] em 0..1
const fromMods=m=>{const n=m.length,bars=[];let i=0;while(i<n){if(m[i]==='1'){let j=i;while(j<n&&m[j]==='1')j++;bars.push([i/n,j/n]);i=j}else i++}return bars};
// 'n'/'w' alternando barra e espaço, começando por barra
const nw=p=>{let s='';for(let i=0;i<p.length;i++)s+=(i%2?'0':'1').repeat(p[i]==='w'?WIDE:1);return s};
const digitsOnly=t=>/^\d+$/.test(t)?t:null;
// Code 39: dígitos base; A-J, K-T e U-* trocam a barra larga da posição 3 por outra
const D39=['nnnwwnwnn','wnnwnnnnw','nnwwnnnnw','wnwwnnnnn','nnnwwnnnw','wnnwwnnnn','nnwwwnnnn','nnnwnnwnw','wnnwnnwnn','nnwwnnwnn'];
const mv39=(p,k)=>{const a=p.split('');a[3]='n';a[k]='w';return a.join('')};
const C39={};
'0123456789'.split('').forEach((c,i)=>{C39[c]=D39[i]});
[['ABCDEFGHIJ',5],['KLMNOPQRST',7],['UVWXYZ-. *',1]].forEach(g=>g[0].split('').forEach((c,i)=>{C39[c]=mv39(D39[(i+1)%10],g[1])}));
Object.assign(C39,{'$':'nwnwnwnnn','/':'nwnwnnnwn','+':'nwnnnwnwn','%':'nnnwnwnwn'});
// Code 39 estendido: ASCII inteiro em pares de caracteres básicos
const ext39=s=>{const o=[];for(const c of s){const k=c.charCodeAt(0);
if(/[0-9A-Z. \-$\/+%]/.test(c))o.push(c);
else if(k===0)o.push('%U');
else if(k<=26)o.push('$'+String.fromCharCode(64+k));
else if(k<=31)o.push('%'+String.fromCharCode(65+k-27));
else if(k===58)o.push('/Z');
else if(k>=33&&k<=47)o.push('/'+String.fromCharCode(65+k-33));
else if(k>=59&&k<=63)o.push('%'+String.fromCharCode(70+k-59));
else if(k===64)o.push('%V');
else if(k>=91&&k<=95)o.push('%'+String.fromCharCode(75+k-91));
else if(k===96)o.push('%W');
else if(k>=97&&k<=122)o.push('+'+c.toUpperCase());
else if(k>=123&&k<=127)o.push('%'+String.fromCharCode(80+k-123));
else return null}
return o};
const m39=toks=>['*',...toks.join('').split(''),'*'].map(c=>nw(C39[c])).join('0');
function code39(t,ext){const toks=ext?ext39(t):t.toUpperCase().split('');if(!toks||toks.some(c=>c.split('').some(x=>!C39[x])))return null;return{m:m39(toks),text:t}}
// Code 93
const S93='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%';
const E93=[0x114,0x148,0x144,0x142,0x128,0x124,0x122,0x150,0x112,0x10A,0x1A8,0x1A4,0x1A2,0x194,0x192,0x18A,0x168,0x164,0x162,0x134,0x11A,0x158,0x14C,0x146,0x12C,0x116,0x1B4,0x1B2,0x1AC,0x1A6,0x196,0x19A,0x16C,0x166,0x136,0x13A,0x12E,0x1D4,0x1D2,0x1CA,0x16E,0x176,0x1AE,0x126,0x1DA,0x1D6,0x132,0x15E].map(v=>v.toString(2).padStart(9,'0'));
function code93(t,ext){let v;
if(ext){const toks=ext39(t);if(!toks)return null;v=[];toks.forEach(x=>{if(x.length===2)v.push(43+'$%/+'.indexOf(x[0]),S93.indexOf(x[1]));else v.push(S93.indexOf(x))})}
else{v=t.toUpperCase().split('').map(c=>S93.indexOf(c));if(v.some(x=>x<0))return null}
const chk=(a,max)=>a.reduce((s,x,i)=>s+x*(((a.length-1-i)%max)+1),0)%47;
v.push(chk(v,20));v.push(chk(v,15));
return{m:E93[47]+v.map(x=>E93[x]).join('')+E93[47]+'1',text:t}}
// Code 128: larguras das 106 combinações + parada
const P128='212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
const wd=p=>p.split('').map((w,i)=>(i%2?'0':'1').repeat(+w)).join('');
function code128(t,set){let v;
if(set==='C'){if(!digitsOnly(t))return null;const d=t.length%2?'0'+t:t;v=[];for(let i=0;i<d.length;i+=2)v.push(+d.slice(i,i+2))}
else{v=[];for(const c of t){const k=c.charCodeAt(0);
if(set==='A'){if(k>95)return null;v.push(k<32?k+64:k-32)}
else{if(k<32||k>127)return null;v.push(k-32)}}}
const start=103+'ABC'.indexOf(set);
const sum=(start+v.reduce((s,x,i)=>s+x*(i+1),0))%103;
return{m:[start,...v,sum,106].map(x=>wd(P128[x])).join(''),text:t}}
// EAN / UPC
const L7=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const R7=L7.map(c=>c.replace(/[01]/g,x=>x==='0'?'1':'0'));
const G7=R7.map(c=>c.split('').reverse().join(''));
const PAR13=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
const PARE=['EEEOOO','EEOEOO','EEOOEO','EEOOOE','EOEEOO','EOOEEO','EOOOEE','EOEOEO','EOEOOE','EOOEOE'];
const eanChk=d=>{let s=0;for(let i=0;i<d.length;i++)s+=+d[d.length-1-i]*(i%2?1:3);return (10-s%10)%10};
// só dígitos; completa com zeros à esquerda e recalcula o dígito verificador
const eanBody=(t,n)=>{const d=digitsOnly(t.trim());if(!d)return null;return (d.length>n?d.slice(0,n):d.padStart(n,'0'))};
const enc=(digs,pars)=>digs.split('').map((c,i)=>({L:L7,G:G7,R:R7}[pars[i]][+c])).join('');
function ean13(t){const b=eanBody(t,12);if(!b)return null;const d=b+eanChk(b),p=PAR13[+d[0]];
return{m:'101'+enc(d.slice(1,7),p)+'01010'+enc(d.slice(7),'RRRRRR')+'101',text:d}}
function ean8(t){const b=eanBody(t,7);if(!b)return null;const d=b+eanChk(b);
return{m:'101'+enc(d.slice(0,4),'LLLL')+'01010'+enc(d.slice(4),'RRRR')+'101',text:d}}
function upca(t){const b=eanBody(t,11);if(!b)return null;const d=b+eanChk(b);
return{m:'101'+enc(d.slice(0,6),'LLLLLL')+'01010'+enc(d.slice(6),'RRRRRR')+'101',text:d}}
function upce(t,sys0){const x=t.trim();if(!digitsOnly(x))return null;let sys=sys0,d;
if(x.length===6)d=x;else if(x.length===7||x.length===8){sys=+x[0];d=x.slice(1,7)}else return null;
if(sys>1)return null;
const [a,b,c,e,f,g]=d.split('').map(Number);
const up=g<3?''+a+b+g+'0000'+c+e+f:g===3?''+a+b+c+'00000'+e+f:g===4?''+a+b+c+e+'00000'+f:''+a+b+c+e+f+'0000'+g;
const chk=eanChk(sys+up);
const par=PARE[chk].split('').map(p=>sys?(p==='E'?'O':'E'):p).map(p=>p==='E'?'G':'L').join('');
return{m:'101'+enc(d,par)+'010101',text:''+sys+d+chk}}
// 2 de 5
const P25=['nnwwn','wnnnw','nwnnw','wwnnn','nnwnw','wnwnn','nwwnn','nnnww','wnnwn','nwnwn'];
const w25=c=>c==='w'?WIDE:1;
function i25(t){let d=digitsOnly(t);if(!d)return null;if(d.length%2)d='0'+d;let m='1010';
for(let i=0;i<d.length;i+=2)for(let k=0;k<5;k++)m+='1'.repeat(w25(P25[+d[i]][k]))+'0'.repeat(w25(P25[+d[i+1]][k]));
return{m:m+'1'.repeat(WIDE)+'01',text:d}}
function ind25(t){const d=digitsOnly(t);if(!d)return null;
return{m:'1'.repeat(WIDE)+'0'+'1'.repeat(WIDE)+'010'+d.split('').map(c=>P25[+c].split('').map(x=>'1'.repeat(w25(x))+'0').join('')).join('')+'1'.repeat(WIDE)+'010'+'1'.repeat(WIDE),text:d}}
// Codabar
const CB={'0':'0000011','1':'0000110','2':'0001001','3':'1100000','4':'0010010','5':'1000010','6':'0100001','7':'0100100','8':'0110000','9':'1001000','-':'0001100','$':'0011000',':':'1000101','/':'1010001','.':'1010100','+':'0010101',A:'0011010',B:'0101001',C:'0001011',D:'0001110'};
function codabar(t){let s=t.toUpperCase();if(!/^[A-D]/.test(s)||!/[A-D]$/.test(s)||s.length<2)s='A'+s+'B';
if(s.split('').some(c=>!CB[c]))return null;
return{m:s.split('').map(c=>CB[c].split('').map((x,i)=>(i%2?'0':'1').repeat(x==='1'?WIDE:1)).join('')).join('0'),text:t}}
// MSI com dígito verificador módulo 10
function msi(t){const d=digitsOnly(t);if(!d)return null;
let o='',s=0;for(let i=d.length-1;i>=0;i-=2)o=d[i]+o;
for(let i=d.length-2;i>=0;i-=2)s+=+d[i];
String(BigInt(o)*2n).split('').forEach(c=>{s+=+c});
const all=d+(10-s%10)%10;
return{m:'110'+all.split('').map(c=>(+c).toString(2).padStart(4,'0').replace(/1/g,'110').replace(/0/g,'100')).join('')+'1001',text:t}}
const ENC={bcCode39:t=>code39(t,false),bcCode39Extended:t=>code39(t,true),bcCode93:t=>code93(t,false),bcCode93Extended:t=>code93(t,true),
bcCode128A:t=>code128(t,'A'),bcCode128B:t=>code128(t,'B'),bcCode128C:t=>code128(t,'C'),
bcCodeEAN13:ean13,bcCodeEAN8:ean8,bcCodeUPC_A:upca,bcCodeUPC_E0:t=>upce(t,0),bcCodeUPC_E1:t=>upce(t,1),
bcCode_2_5_interleaved:i25,bcCode_2_5_industrial:ind25,bcCodeCodabar:codabar,bcCodeMSI:msi};
// { bars: [[x0, x1], ...] em 0..1, text } ou null (tipo não suportado ou texto inválido)
function barcodeBars(type,text){const t=String(text==null?'':text);const f=ENC[type];if(!f||!t)return null;
let r;try{r=f(t)}catch(e){return null}
return r?{bars:fromMods(r.m),text:r.text}:null}
// barras (SVG esticado) mais o texto; null se não der para codificar
function barcodeHtml(type,text,showText){const b=barcodeBars(type,text);if(!b)return null;
return '<div class="bc-svg"><svg viewBox="0 0 1 1" preserveAspectRatio="none" width="100%" height="100%" shape-rendering="crispEdges">'+b.bars.map(x=>'<rect x="'+x[0].toFixed(5)+'" width="'+(x[1]-x[0]).toFixed(5)+'" height="1"/>').join('')+'</svg></div>'+(showText?'<div class="bc-text">'+esc(b.text)+'</div>':'')}
// ---------- RTF ----------
const RTF_SKIP=/^(fonttbl|colortbl|stylesheet|info|pict|generator|header|footer|themedata|colorschememapping|latentstyles|datastore)$/;
const rtfColors=s=>{const m=/\{\\colortbl\s*([^}]*)\}/.exec(s),c=[null];if(!m)return c;
const p=m[1].split(';');p.pop();
return p.map(e=>{const r=/\\red(\d+)/.exec(e),g=/\\green(\d+)/.exec(e),b=/\\blue(\d+)/.exec(e);return r&&g&&b?'#'+[r[1],g[1],b[1]].map(x=>(+x&255).toString(16).padStart(2,'0')).join(''):null})};
function rtfHtml(rtf){const s=String(rtf==null?'':rtf);
if(!/^\s*\{\\rtf/.test(s))return s.split(/\r?\n/).map(l=>'<div>'+(esc(l)||'<br>')+'</div>').join('');
const col=rtfColors(s),AL={qc:'center',qr:'right',qj:'justify',ql:'left'};
let st={b:0,i:0,u:0,k:0,fs:0,cf:0,al:'',skip:0},uc=1,stack=[],paras=[],runs=[],i=0;
const addText=t=>{if(st.skip||!t)return;const key=[st.b,st.i,st.u,st.k,st.fs,st.cf].join();const l=runs[runs.length-1];
if(l&&l.key===key&&!l.br)l.t+=t;else runs.push({key,t,b:st.b,i:st.i,u:st.u,k:st.k,fs:st.fs,cf:st.cf})};
const endPara=()=>{paras.push({al:st.al,runs});runs=[]};
const runHtml=r=>{if(r.br)return '<br>';const css=[];
if(r.b)css.push('font-weight:700');if(r.i)css.push('font-style:italic');
if(r.u||r.k)css.push('text-decoration:'+[r.u?'underline':'',r.k?'line-through':''].filter(Boolean).join(' '));
if(r.fs)css.push('font-size:'+r.fs+'pt');if(r.cf&&col[r.cf])css.push('color:'+col[r.cf]);
return css.length?'<span style="'+css.join(';')+'">'+esc(r.t)+'</span>':esc(r.t)};
while(i<s.length){const c=s[i];
if(c==='{'){stack.push([st,uc]);st=Object.assign({},st);i++}
else if(c==='}'){if(stack.length)[st,uc]=stack.pop();i++}
else if(c==='\\'){const n=s[i+1];
if(n&&/[a-zA-Z]/.test(n)){const m=/^\\([a-zA-Z]+)(-?\d+)?\s?/.exec(s.slice(i,i+40));i+=m[0].length;const w=m[1],p=m[2]===undefined?undefined:+m[2],on=p!==0?1:0;
if(RTF_SKIP.test(w))st.skip=1;
else if(w==='par')endPara();
else if(w==='line'){if(!st.skip)runs.push({br:1})}
else if(w==='tab')addText('\t');
else if(w==='pard')st.al='';
else if(w==='plain'){st.b=st.i=st.u=st.k=st.fs=st.cf=0}
else if(w==='b')st.b=on;else if(w==='i')st.i=on;else if(w==='ul')st.u=on;else if(w==='ulnone')st.u=0;else if(w==='strike')st.k=on;
else if(w==='fs')st.fs=(p||0)/2;else if(w==='cf')st.cf=p||0;
else if(AL[w])st.al=AL[w];
else if(w==='uc')uc=p===undefined?1:p;
else if(w==='u'&&p!==undefined){addText(String.fromCharCode(p<0?p+65536:p));for(let k=0;k<uc;k++){if(s[i]==='\\'&&s[i+1]==="'")i+=4;else i++}}
else if(w==='emdash')addText('\u2014');else if(w==='endash')addText('\u2013');else if(w==='bullet')addText('\u2022')}
else if(n==="'"){addText(String.fromCharCode(parseInt(s.substr(i+2,2),16)||63));i+=4}
else if(n==='*'){st.skip=1;i+=2}
else if(n==='~'){addText('\u00a0');i+=2}
else if(n==='_'){addText('-');i+=2}
else if(n==='\\'||n==='{'||n==='}'){addText(n);i+=2}
else i+=2}
else{let j=i;while(j<s.length&&s[j]!=='{'&&s[j]!=='}'&&s[j]!=='\\')j++;addText(s.slice(i,j).replace(/[\r\n]/g,''));i=j}}
if(runs.length)endPara();
return paras.map(p=>'<div'+(p.al?' style="text-align:'+p.al+'"':'')+'>'+(p.runs.length?p.runs.map(runHtml).join(''):'<br>')+'</div>').join('')}
// ---------- tabela cruzada ----------
const fld=(r,f)=>{if(!r)return '';if(f in r)return r[f];const k=Object.keys(r).find(x=>x.toLowerCase()===String(f).toLowerCase());return k===undefined?'':r[k]};
const fmtNum=v=>String(Math.round(v*100)/100);
// linhas do dataset -> { head, body, foot } em texto. Soma o campo da célula quando é numérico; senão conta.
function crossTable(rows,rf,cf,ce,totalLabel){
const cells=ce.length?ce:[''],tl=totalLabel||'Total';
const key=(r,fs)=>fs.map(f=>String(fld(r,f))).join(' / ');
const rk=new Set(),ck=new Set(),acc=new Map();
const add=(k,v)=>{const e=acc.get(k)||{s:0,n:0,num:false};e.n++;if(v!==''&&v!=null&&isFinite(Number(v))){e.s+=Number(v);e.num=true}acc.set(k,e)};
rows.forEach(r=>{const a=key(r,rf),b=key(r,cf);rk.add(a);ck.add(b);
cells.forEach((c,i)=>{const v=c?fld(r,c):'';add(a+'\0'+b+'\0'+i,v);add(a+'\0*\0'+i,v);add('*\0'+b+'\0'+i,v);add('*\0*\0'+i,v)})});
const sort=a=>[...a].sort((x,y)=>x.localeCompare(y,undefined,{numeric:true}));
const R=sort(rk),C=sort(ck);
const val=(a,b,i)=>{const e=acc.get(a+'\0'+b+'\0'+i);return e?(e.num?fmtNum(e.s):String(e.n)):''};
const head=[rf.join(' / ')],cols=[];
C.forEach(b=>cells.forEach((c,i)=>{cols.push([b,i]);head.push([b,cells.length>1?c:''].filter(Boolean).join(' · ')||c||tl)}));
if(cf.length)cells.forEach((c,i)=>{cols.push(['*',i]);head.push(cells.length>1?tl+' · '+c:tl)});
const body=R.map(a=>[a].concat(cols.map(x=>val(a,x[0],x[1]))));
const foot=[tl].concat(cols.map(x=>val('*',x[0],x[1])));
return{head,body,foot,withFoot:rf.length>0}}
function crossHtml(t){const td=(s,k,i)=>'<'+k+(i?' class="n"':'')+'>'+esc(s)+'</'+k+'>';
return '<table class="cx-tab"><thead><tr>'+t.head.map((s,i)=>td(s,'th',i)).join('')+'</tr></thead><tbody>'+t.body.map(r=>'<tr>'+r.map((s,i)=>td(s,i?'td':'th',i)).join('')+'</tr>').join('')+'</tbody>'+(t.withFoot?'<tfoot><tr>'+t.foot.map((s,i)=>td(s,i?'td':'th',i)).join('')+'</tr></tfoot>':'')+'</table>'}
// ---------- gráfico ----------
const unent=s=>s.replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&#(\d+);/g,(m,n)=>String.fromCharCode(+n)).replace(/&amp;/g,'&');
const srcName=s=>unent(s||'').replace(/[<>\[\]"']/g,'').split('.').pop().trim();
// tipo e séries (DataSet, XSource, YSource) do XML de um TfrxChartView
function chartInfo(xml){const x=String(xml||''),out={type:'bar',series:[]};
const tm=/\b(?:T)?(Pie|HorizBar|Bar|FastLine|Line|Area|Point|Bubble)Series\b/.exec(x)||/\bst(Pie|Bar|Line|Area|HorizBar|Point)\b/.exec(x);
if(tm)out.type={pie:'pie',area:'area',line:'line',fastline:'line'}[tm[1].toLowerCase()]||'bar';
const re=/<(?:TfrxSeriesItem|item)\b([^>]*)>/g;let m;
while((m=re.exec(x))){const a={};String(m[1]).replace(/([\w.]+)="([^"]*)"/g,(z,k,v)=>{a[k]=v});
if(a.XSource||a.YSource||a.DataSet||a.DataSetName)out.series.push({dataset:srcName(a.DataSetName||a.DataSet),x:srcName(a.XSource),y:srcName(a.YSource)})}
return out}
const EXAMPLE=[{x:'A',y:5},{x:'B',y:8},{x:'C',y:3},{x:'D',y:6}];
// pontos por série: rowsOf(dataset) -> linhas; sem dados, exemplo fixo
function chartData(info,rowsOf){const ds=info.series.map(s=>{const rows=(rowsOf&&s.dataset&&rowsOf(s.dataset))||[];
return rows.slice(0,30).map(r=>({x:String(fld(r,s.x)),y:Number(fld(r,s.y))||0}))}).filter(d=>d.length);
return ds.length?ds:[EXAMPLE]}
const PAL=['#3b6ea5','#d9822b','#5a9a5a','#b0413e','#7a5ea8'];
function chartSvg(type,data,w,h){w=Math.max(w,20);h=Math.max(h,20);
const f=n=>Math.round(n*100)/100,open='<svg xmlns="http://www.w3.org/2000/svg" width="'+f(w)+'" height="'+f(h)+'" viewBox="0 0 '+f(w)+' '+f(h)+'" font-family="sans-serif" font-size="9">';
if(type==='pie'){const d=data[0],tot=d.reduce((s,p)=>s+Math.max(p.y,0),0),cx=w/2,cy=h/2,r=Math.max(Math.min(w,h)/2-4,4);let a=-Math.PI/2,o=open;
if(tot<=0)return o+'<circle cx="'+f(cx)+'" cy="'+f(cy)+'" r="'+f(r)+'" fill="#ccc"/></svg>';
d.forEach((p,i)=>{const v=Math.max(p.y,0);if(!v)return;const b=a+v/tot*2*Math.PI;
if(v===tot)o+='<circle cx="'+f(cx)+'" cy="'+f(cy)+'" r="'+f(r)+'" fill="'+PAL[i%5]+'"/>';
else o+='<path d="M'+f(cx)+' '+f(cy)+'L'+f(cx+r*Math.cos(a))+' '+f(cy+r*Math.sin(a))+'A'+f(r)+' '+f(r)+' 0 '+(b-a>Math.PI?1:0)+' 1 '+f(cx+r*Math.cos(b))+' '+f(cy+r*Math.sin(b))+'Z" fill="'+PAL[i%5]+'" stroke="#fff"/>';a=b});
return o+'</svg>'}
const ml=30,mb=14,mt=6,mr=6,pw=Math.max(w-ml-mr,1),ph=Math.max(h-mt-mb,1);
const n=Math.max(...data.map(d=>d.length)),max=Math.max(...data.map(d=>Math.max(...d.map(p=>p.y))),0)||1,min=Math.min(0,...data.map(d=>Math.min(...d.map(p=>p.y))));
const yy=v=>mt+ph-(v-min)/(max-min)*ph,band=pw/n;
let o=open+'<line x1="'+ml+'" y1="'+mt+'" x2="'+ml+'" y2="'+f(mt+ph)+'" stroke="#888"/><line x1="'+ml+'" y1="'+f(yy(0))+'" x2="'+f(ml+pw)+'" y2="'+f(yy(0))+'" stroke="#888"/>';
o+='<text x="'+(ml-3)+'" y="'+(mt+8)+'" text-anchor="end" fill="#555">'+esc(fmtNum(max))+'</text><text x="'+(ml-3)+'" y="'+f(yy(0))+'" text-anchor="end" fill="#555">0</text>';
data[0].forEach((p,i)=>{if(band>14||i%Math.ceil(14/band)===0)o+='<text x="'+f(ml+band*(i+.5))+'" y="'+(h-3)+'" text-anchor="middle" fill="#555">'+esc(p.x.slice(0,Math.max(Math.floor(band/5),2)))+'</text>'});
data.forEach((d,si)=>{const c=PAL[si%5];
if(type==='bar'){const bw=band*.8/data.length;d.forEach((p,i)=>{const y0=yy(0),y1=yy(p.y);o+='<rect x="'+f(ml+band*i+band*.1+bw*si)+'" y="'+f(Math.min(y0,y1))+'" width="'+f(bw)+'" height="'+f(Math.abs(y0-y1))+'" fill="'+c+'"/>'})}
else{const pts=d.map((p,i)=>f(ml+band*(i+.5))+','+f(yy(p.y))).join(' ');
if(type==='area')o+='<polygon points="'+f(ml+band*.5)+','+f(yy(0))+' '+pts+' '+f(ml+band*(d.length-.5))+','+f(yy(0))+'" fill="'+c+'" fill-opacity=".35"/>';
o+='<polyline points="'+pts+'" fill="none" stroke="'+c+'" stroke-width="1.5"/>'}});
return o+'</svg>'}
const api={barcodeBars,barcodeHtml,rtfHtml,crossTable,crossHtml,chartInfo,chartData,chartSvg,esc};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.OBJ=api;
})(typeof globalThis!=='undefined'?globalThis:this);
