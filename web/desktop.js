// Ponte do executável (Servo embutido): a API recebe o corpo puxando-o daqui
// via __ofrTake; download vira diálogo nativo; <select> e cor são desenhados aqui.
(function(){
const corpos=new Map();let seq=0;
const b64=buf=>{const u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
window.__ofrTake=k=>{const v=corpos.get(k);corpos.delete(k);return v==null?'':v};
const fetch0=window.fetch.bind(window);
window.fetch=(url,opt={})=>{
if(typeof url!=='string'||!url.startsWith('/api/'))return fetch0(url,opt);
const k=String(++seq);const b=opt.body;
corpos.set(k,b instanceof ArrayBuffer?b64(b):ArrayBuffer.isView(b)?b64(b.buffer):b==null?'':String(b));
return fetch0(url+(url.includes('?')?'&':'?')+'k='+k,{method:'POST'});
};
const blobs=new Map();
const createURL=URL.createObjectURL.bind(URL);
URL.createObjectURL=o=>{const u=createURL(o);if(o instanceof Blob)blobs.set(u,o);return u};
const click0=HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click=function(){
const blob=this.hasAttribute('download')&&blobs.get(this.href);
if(!blob)return click0.call(this);
const name=this.getAttribute('download')||'relatorio';
blob.text().then(t=>fetch('/api/save?name='+encodeURIComponent(name),{body:t}));
};
const css=document.createElement('style');
css.textContent=`.ofr-pop{position:fixed;z-index:99999;background:var(--surface,#fff);color:var(--text,#111);border:1px solid var(--border,#ccc);border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.25);font:13px system-ui,sans-serif;overflow:auto;padding:4px}
.ofr-opt{padding:5px 10px;border-radius:5px;white-space:nowrap;cursor:default}
.ofr-opt:hover,.ofr-opt.ativo{background:var(--hover,var(--tint,#e8eefc))}
.ofr-opt.sel{background:var(--accent,#3366ff);color:var(--accent-text,#fff)}
.ofr-opt.off{color:var(--muted,#888)}
.ofr-grp{padding:5px 10px 2px;color:var(--muted,#888);font-size:11px}
.ofr-cores{display:grid;grid-template-columns:repeat(8,22px);gap:4px;padding:4px}
.ofr-cor{width:22px;height:22px;border-radius:4px;border:1px solid var(--border,#ccc);cursor:default}
.ofr-hex{display:flex;gap:6px;padding:6px 4px 2px}
.ofr-hex input{flex:1;min-width:0;background:var(--input,#fff);color:var(--text,#111);border:1px solid var(--border,#ccc);border-radius:5px;padding:3px 6px;font:12px ui-monospace,monospace}`;
document.head.appendChild(css);
let pop=null;
const fechar=()=>{if(pop){pop.remove();pop=null}};
const abrir=(el,box)=>{
fechar();pop=box;document.body.appendChild(box);
const r=el.getBoundingClientRect();
const baixo=innerHeight-r.bottom-8,cima=r.top-8;
box.style.minWidth=r.width+'px';
box.style.left=Math.max(4,Math.min(r.left,innerWidth-box.offsetWidth-4))+'px';
if(box.offsetHeight<=baixo||baixo>=cima){box.style.top=r.bottom+2+'px';box.style.maxHeight=baixo+'px'}
else{box.style.maxHeight=cima+'px';box.style.top=Math.max(4,r.top-2-Math.min(box.offsetHeight,cima))+'px'}
};
const disparar=el=>{el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))};
const abrirSelect=sel=>{
const box=document.createElement('div');box.className='ofr-pop';
const linha=o=>{const d=document.createElement('div');d.className='ofr-opt'+(o.selected?' sel':'')+(o.disabled?' off':'');d.textContent=o.label||o.text;
if(!o.disabled)d.onmousedown=ev=>{ev.preventDefault();ev.stopPropagation();fechar();if(sel.value!==o.value||sel.selectedIndex!==o.index){sel.selectedIndex=o.index;disparar(sel)}};
return d};
for(const c of sel.children){
if(c.tagName==='OPTGROUP'){const g=document.createElement('div');g.className='ofr-grp';g.textContent=c.label;box.appendChild(g);for(const o of c.children)box.appendChild(linha(o))}
else if(c.tagName==='OPTION')box.appendChild(linha(c));
}
abrir(sel,box);
const s=box.querySelector('.sel');if(s)s.scrollIntoView({block:'nearest'});
};
const paleta=['#000000','#434343','#666666','#999999','#b7b7b7','#d9d9d9','#efefef','#ffffff','#980000','#ff0000','#ff9900','#ffff00','#00ff00','#00ffff','#4a86e8','#0000ff','#9900ff','#ff00ff','#e6b8af','#f4cccc','#fce5cd','#fff2cc','#d9ead3','#d0e0e3','#c9daf8','#cfe2f3','#d9d2e9','#ead1dc','#cc4125','#e06666','#f6b26b','#ffd966','#93c47d','#76a5af','#6d9eeb','#6fa8dc','#8e7cc3','#c27ba0','#85200c','#990000','#b45f06','#bf9000','#38761d','#134f5c','#1155cc','#0b5394','#351c75','#741b47'];
const abrirCor=inp=>{
const box=document.createElement('div');box.className='ofr-pop';
const grade=document.createElement('div');grade.className='ofr-cores';
const pôr=v=>{fechar();if(inp.value!==v){inp.value=v;disparar(inp)}};
for(const c of paleta){const d=document.createElement('div');d.className='ofr-cor';d.style.background=c;d.title=c;d.onmousedown=ev=>{ev.preventDefault();pôr(c)};grade.appendChild(d)}
const hex=document.createElement('div');hex.className='ofr-hex';
const t=document.createElement('input');t.value=inp.value;t.spellcheck=false;
const ok=()=>{let v=t.value.trim();if(!v.startsWith('#'))v='#'+v;if(/^#[0-9a-f]{3}$/i.test(v))v='#'+[...v.slice(1)].map(x=>x+x).join('');if(/^#[0-9a-f]{6}$/i.test(v))pôr(v.toLowerCase())};
t.onkeydown=ev=>{ev.stopPropagation();if(ev.key==='Enter')ok();if(ev.key==='Escape')fechar()};
hex.appendChild(t);box.append(grade,hex);abrir(inp,box);t.focus();t.select();
};
document.addEventListener('mousedown',ev=>{
if(pop&&pop.contains(ev.target))return;
const sel=ev.target.closest&&ev.target.closest('select');
if(sel&&!sel.disabled&&!sel.multiple&&sel.size<=1&&ev.button===0){ev.preventDefault();sel.focus();if(pop&&pop.__dono===sel)return fechar();abrirSelect(sel);pop.__dono=sel;return}
fechar();
},true);
document.addEventListener('click',ev=>{
const inp=ev.target.closest&&ev.target.closest('input[type=color]');
if(!inp)return;ev.preventDefault();if(inp.disabled)return;
if(pop&&pop.__dono===inp)return fechar();abrirCor(inp);pop.__dono=inp;
},true);
document.addEventListener('keydown',ev=>{if(pop&&ev.key==='Escape'){ev.preventDefault();fechar()}},true);
addEventListener('scroll',ev=>{if(pop&&!pop.contains(ev.target))fechar()},true);
addEventListener('resize',fechar);
})();
