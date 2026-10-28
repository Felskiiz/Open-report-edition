// Barras de rolagem próprias: o Servo não desenha nenhuma, e o navegador desenha a
// dele fora do tema. Cada área rolável ganha trilho e polegar sobrepostos, numa
// camada fixa que segue o diálogo modal aberto para ficar acima dele.
(function(){
const ALVOS='.panel,.view,#canvas,.data-list,.data-detail,.expr-cols>div,.qb-fields,#prev-area,.wiz-body,.dbtest-grid,.pv-dlg-wrap,.ofr-pop,textarea';
const LARG=12,MIN=24;
const camada=document.createElement('div');camada.className='sb-camada';
const barras=new Map(),alvos=new Set();let agendado=false,arraste=null;
const rolavel=(v,eixo)=>{const o=getComputedStyle(v)[eixo];return o==='auto'||o==='scroll'};
function barra(el,vert){
const t=document.createElement('div');t.className='sb '+(vert?'sb-v':'sb-h');
const p=document.createElement('div');p.className='sb-pol';t.appendChild(p);
t.addEventListener('mousedown',e=>{
if(e.button!==0)return;e.preventDefault();e.stopPropagation();
const r=t.getBoundingClientRect(),pr=p.getBoundingClientRect();
if(e.target!==p){const antes=vert?e.clientY<pr.top:e.clientX<pr.left;const pag=vert?el.clientHeight:el.clientWidth;if(vert)el.scrollTop+=antes?-pag:pag;else el.scrollLeft+=antes?-pag:pag;return}
arraste={el,vert,t,ini:vert?e.clientY:e.clientX,pos:vert?el.scrollTop:el.scrollLeft,fator:vert?(el.scrollHeight-el.clientHeight)/Math.max(1,r.height-pr.height):(el.scrollWidth-el.clientWidth)/Math.max(1,r.width-pr.width)};
t.classList.add('ativo');document.body.classList.add('sb-arrastando');
});
t.addEventListener('wheel',e=>{e.preventDefault();const k=e.deltaMode===1?16:e.deltaMode===2?el.clientHeight:1;el.scrollTop+=e.deltaY*k;el.scrollLeft+=e.deltaX*k},{passive:false});
camada.appendChild(t);return{t,p};
}
function medir(el){
let b=barras.get(el);
if(!el.isConnected){if(b){b.v.t.remove();b.h.t.remove();barras.delete(el)}return}
if(!b){b={v:barra(el,true),h:barra(el,false)};barras.set(el,b)}
const r=el.getBoundingClientRect(),cs=getComputedStyle(el);
const temV=r.width>0&&el.scrollHeight>el.clientHeight+1&&(cs.overflowY==='auto'||cs.overflowY==='scroll');
const temH=r.width>0&&el.scrollWidth>el.clientWidth+1&&(cs.overflowX==='auto'||cs.overflowX==='scroll');
const x0=r.left+el.clientLeft,y0=r.top+el.clientTop,w=el.clientWidth,h=el.clientHeight;
let visivel=temV||temH;
if(visivel){const a=document.elementFromPoint(temV?x0+w-LARG/2:x0+w/2,temV?y0+h/2:y0+h-LARG/2);visivel=!!a&&(a===el||el.contains(a))}
pos(b.v,visivel&&temV,true,x0+w-LARG,y0,h-(temH?LARG:0),el.scrollTop,el.scrollHeight,h);
pos(b.h,visivel&&temH,false,x0,y0+h-LARG,w-(temV?LARG:0),el.scrollLeft,el.scrollWidth,w);
}
function pos(b,mostra,vert,x,y,trilho,rol,total,vista){
b.t.hidden=!mostra;if(!mostra)return;
const tam=Math.max(MIN,trilho*vista/total),desl=(trilho-tam)*rol/Math.max(1,total-vista);
const s=b.t.style;s.left=x+'px';s.top=y+'px';s[vert?'height':'width']=trilho+'px';
b.p.style[vert?'top':'left']=desl+'px';b.p.style[vert?'height':'width']=tam+'px';
}
function atualizar(){
agendado=false;
const dlg=[...document.querySelectorAll('dialog[open]')].pop()||document.body;
if(camada.parentNode!==dlg)dlg.appendChild(camada);
document.querySelectorAll(ALVOS).forEach(el=>alvos.add(el));
// a camada sai do caminho do teste de oclusão enquanto mede
camada.style.visibility='hidden';
alvos.forEach(el=>{if(!el.isConnected)alvos.delete(el);medir(el)});
camada.style.visibility='';
}
function agendar(){if(!agendado){agendado=true;requestAnimationFrame(atualizar)}}
window.addEventListener('mousemove',e=>{
if(!arraste)return;const d=((arraste.vert?e.clientY:e.clientX)-arraste.ini)*arraste.fator;
if(arraste.vert)arraste.el.scrollTop=arraste.pos+d;else arraste.el.scrollLeft=arraste.pos+d;
});
window.addEventListener('mouseup',()=>{if(!arraste)return;arraste.t.classList.remove('ativo');document.body.classList.remove('sb-arrastando');arraste=null});
document.addEventListener('scroll',e=>{const el=e.target;if(el instanceof Element)alvos.add(el);agendar()},true);
window.addEventListener('resize',agendar);
new MutationObserver(rs=>{if(rs.some(r=>!camada.contains(r.target)&&![...r.addedNodes,...r.removedNodes].includes(camada)))agendar()}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,characterData:true});
document.addEventListener('input',agendar,true);
document.addEventListener('toggle',agendar,true);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',agendar);else agendar();
})();
