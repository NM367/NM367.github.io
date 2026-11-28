const $=s=>document.querySelector(s),img=$('#img'),pg=$('#page'),warn=$('#warn');
const COL=['#e07a8a','#5f9fc9','#e0a53a','#6fa35a','#a47cc8','#e58f65','#4fa8a0','#c9788f','#7f8ca3'];
const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const ver='?v='+new Date().toISOString().slice(0,10);
let groups=[],all=[],list=[],sel=new Set(),i=0,busy=false,z={s:1,x:0,y:0};
const url=r=>encodeURI(r.file);
const msg=t=>{warn.textContent=t;warn.hidden=!t};

async function load(){
  try{
    const res=await fetch('recipes.json'+ver);if(!res.ok)throw Error('recipes.json');
    const d=await res.json();
    groups=Object.entries(d.tags).map(([g,tags])=>({g,tags}));
    all=d.recipes.map(x=>({...x,tags:x.tags||[],title:x.title||x.file.split('/').pop().replace(/\.[^.]+$/,'')}));
    const known=new Set(groups.flatMap(g=>g.tags));
    const bad=[...new Set(all.flatMap(x=>x.tags).filter(t=>!known.has(t)))];
    if(bad.length)msg('タグの一覧にないタグがあります: '+bad.join('、'));
    drawTags();sync();
  }catch(e){msg('読み込めませんでした。recipes.json の書き方を確認してください。('+e.message+')')}
}
function drawTags(){
  const box=$('#tags');box.innerHTML='';
  groups.forEach((g,k)=>{
    const d=document.createElement('div');d.className='grp';d.style.setProperty('--c',COL[k%COL.length]);
    const h=document.createElement('button');h.className='gh';h.textContent='☐ '+g.g;
    h.onclick=()=>{const on=g.tags.every(t=>sel.has(t));g.tags.forEach(t=>on?sel.delete(t):sel.add(t));sync()};
    const c=document.createElement('div');c.className='chips';d.append(h,c);
    g.tags.forEach(t=>{const b=document.createElement('button');b.className='chip';b.textContent=t;b.dataset.t=t;
      b.onclick=()=>{sel.has(t)?sel.delete(t):sel.add(t);sync()};c.append(b)});
    box.append(d);
  });
}
function sync(){
  document.querySelectorAll('.chip').forEach(b=>b.classList.toggle('on',sel.has(b.dataset.t)));
  document.querySelectorAll('.gh').forEach((b,k)=>{const on=groups[k].tags.every(t=>sel.has(t));b.classList.toggle('on',on);b.textContent=(on?'☑ ':'☐ ')+groups[k].g});
  list=sel.size?all.filter(r=>r.tags.some(t=>sel.has(t))):all;
  i=0;view();
}
function view(){
  const r=list[i];
  pg.hidden=!r;$('#empty').hidden=!!r;$('#cap').textContent=r?r.title:'';
  $('#pos').textContent=list.length?`${i+1} / ${list.length}`:'0 / 0';
  resetZ();if(!r)return;
  img.alt=r.title;img.src=url(r);
  [i-1,i+1].forEach(k=>list[k]&&(new Image().src=url(list[k])));
}
img.onerror=()=>msg('写真を読み込めません: '+(list[i]?list[i].file:''));
img.onload=()=>{if(warn.textContent.startsWith('写真'))msg('')};

function flip(d){
  const n=i+d;if(busy||z.s>1||!list[n])return;busy=true;
  const o=document.createElement('img');o.className='ov';o.src=url(list[d>0?i:n]);pg.append(o);
  let k=rm?[{opacity:1},{opacity:0}]:[{transform:'rotateY(0)',opacity:1},{transform:'rotateY(-100deg)',opacity:0}];
  if(d>0){i=n;view()}else k.reverse();
  o.animate(k,{duration:rm?200:600,easing:'ease-in-out'}).finished.then(()=>{if(d<0){i=n;view()}o.remove();busy=false});
}
function apply(){img.style.transform=`translate(${z.x}px,${z.y}px) scale(${z.s})`}
function zoom(s){z.s=Math.min(4,Math.max(1,s));if(z.s==1)z.x=z.y=0;apply()}
function resetZ(){z={s:1,x:0,y:0};apply()}

const P=new Map();let d0=0,s0=1,mv=0,sx=0,multi=false;
const dist=()=>{const[a,b]=[...P.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};
pg.onpointerdown=e=>{
  pg.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);
  if(P.size==1){mv=0;sx=e.clientX}
  if(P.size==2){multi=true;d0=dist();s0=z.s}
};
pg.onpointermove=e=>{
  const p=P.get(e.pointerId);if(!p)return;
  const dx=e.clientX-p[0],dy=e.clientY-p[1];mv+=Math.abs(dx)+Math.abs(dy);
  P.set(e.pointerId,[e.clientX,e.clientY]);
  if(P.size==2)zoom(s0*dist()/d0);
  else if(z.s>1){z.x+=dx;z.y+=dy;apply()}
};
pg.onpointerup=pg.onpointercancel=e=>{
  if(!P.delete(e.pointerId)||P.size)return;
  if(multi){multi=false;if(z.s<1.05)resetZ();return}
  if(z.s>1||e.type=='pointercancel')return;
  const dx=e.clientX-sx;
  if(Math.abs(dx)>50)flip(dx<0?1:-1);
  else if(mv<10){const r=pg.getBoundingClientRect(),f=(e.clientX-r.left)/r.width;
    if(f>.7)flip(1);else if(f<.3)flip(-1)}
};
pg.ondblclick=()=>z.s>1?resetZ():zoom(2.5);
pg.addEventListener('wheel',e=>{e.preventDefault();zoom(z.s*(e.deltaY<0?1.15:.87))},{passive:false});
addEventListener('keydown',e=>{if(e.key=='ArrowRight')flip(1);if(e.key=='ArrowLeft')flip(-1)});
$('#nx').onclick=()=>flip(1);$('#pv').onclick=()=>flip(-1);
$('#clr').onclick=()=>{sel.clear();sync()};
const tg=()=>{$('#tgl').textContent=document.body.classList.contains('open')?'タグ ▴':'タグ ▾'};
$('#tgl').onclick=()=>{document.body.classList.toggle('open');tg()};
if(innerWidth>=900)document.body.classList.add('open');
tg();
load();
