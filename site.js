const $ = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const hero = $(".hero");
const heroPhoto = $(".hero-photo");
const overlay = $(".dive-overlay");
const tracks = [
  {title:"Competitions",copy:"Design, prototype and test your ideas in robotics and engineering challenges.",label:"Browse competitions",href:"https://techfest.org/competitions",image:"compete",alt:"Wheeled engineering competition robot on a blue-lit floor"},
  {title:"Workshops",copy:"Learn by building. Explore sessions in robotics, electronics, AI and software.",label:"Browse workshops",href:"https://techfest.org/workshops",image:"learn",alt:"Students working on electronics beside an oscilloscope"},
  {title:"Exhibitions and talks",copy:"See prototypes and installations, and hear how researchers and engineers approach their work.",label:"View the official programme",href:"https://techfest.org/",image:"explore",alt:"Visitors at an illuminated science exhibition"}
];

hero.addEventListener("pointermove",event => {
  if (reduced.matches || event.pointerType !== "mouse") return;
  const bounds=hero.getBoundingClientRect();
  heroPhoto.style.setProperty("--dx",((event.clientX-bounds.left)/bounds.width-.5)*19+"px");
  heroPhoto.style.setProperty("--dy",((event.clientY-bounds.top)/bounds.height-.5)*14+"px");
},{passive:true});
hero.addEventListener("pointerleave",()=>{
  heroPhoto.style.removeProperty("--dx");
  heroPhoto.style.removeProperty("--dy");
});

let diving=false;
async function enterProgramme(){
  if(diving)return;
  diving=true;
  if(!reduced.matches){
    overlay.classList.add("running");
    const cover=$("div",overlay);
    await cover.animate([
      {clipPath:"circle(0% at 71% 71%)",opacity:.75},
      {clipPath:"circle(115% at 71% 71%)",opacity:1}
    ],{duration:470,easing:"cubic-bezier(.48,.02,.26,1)",fill:"both"}).finished.catch(()=>{});
  }
  history.replaceState(null,"","#programme");
  $("#programme").scrollIntoView({behavior:"instant"});
  if(!reduced.matches){
    await overlay.animate([{opacity:1},{opacity:0}],{duration:280,easing:"ease-out"}).finished.catch(()=>{});
    overlay.classList.remove("running");
  }
  $(".tabs [aria-selected=true]").focus({preventScroll:true});
  diving=false;
}
$("#enter-programme").addEventListener("click",enterProgramme);
$("#enter-screen").addEventListener("click",enterProgramme);

let active=0;
const tabs=all(".tabs [role=tab]");
function choose(index,focus=false){
  const next=(index+tracks.length)%tracks.length;
  const changed=next!==active;
  active=next;
  const track=tracks[active];
  tabs.forEach((tab,i)=>{
    tab.setAttribute("aria-selected",String(i===active));
    tab.tabIndex=i===active?0:-1;
  });
  const detail=$("#programme-detail");
  detail.setAttribute("aria-labelledby",tabs[active].id);
  const image=$("#track-image");
  image.src="./assets/"+track.image+".webp";
  image.alt=track.alt;
  $("#track-title").textContent=track.title;
  $("#track-summary").textContent=track.copy;
  const link=$("#track-url");
  link.href=track.href;
  link.firstChild.textContent=track.label+" ";
  $("#track-count").textContent="0"+(active+1)+" / 03";
  if(changed&&!reduced.matches)detail.animate([
    {opacity:.32,transform:"translateX(10px)"},{opacity:1,transform:"none"}
  ],{duration:310,easing:"ease-out"});
  if(focus)tabs[active].focus();
}
tabs.forEach((tab,i)=>tab.addEventListener("click",()=>choose(i)));
$(".tabs").addEventListener("keydown",event=>{
  const indexes={ArrowLeft:active-1,ArrowRight:active+1,Home:0,End:tracks.length-1};
  if(!(event.key in indexes))return;
  event.preventDefault();
  choose(indexes[event.key],true);
});
$("#track-prev").addEventListener("click",()=>choose(active-1));
$("#track-next").addEventListener("click",()=>choose(active+1));

const field=$("#signal-screen");
const canvas=$("#glyphs");
const ctx=canvas.getContext("2d");
const modeButtons=all("[data-mode]");
const chars="⋅+*01210=+⋅";
const colors=["#4560a0","#738add","#a9bfff","#d3fa6e","#75e0e0"];
const count=410;
const glyphs=Array.from({length:count},(_,i)=>({
  u:((i*73)%count)/count,v:((i*113+19)%count)/count,
  phase:i*2.39996,x:0,y:0,dx:0,dy:0,
  ch:chars[i%chars.length],color:colors[(i*19+Math.floor(i/13))%colors.length]
}));
let mode="wave",visible=true,width=0,height=0,frame=0,last=0;
function resize(){
  const {width:w,height:h}=field.getBoundingClientRect();
  width=w;height=h;
  const dpr=Math.min(devicePixelRatio,1.7);
  canvas.width=Math.round(w*dpr);
  canvas.height=Math.round(h*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.font=`${w<480?10:12}px monospace`;
  render(performance.now());
}
function position(g,t){
  if(mode==="orbit"){
    const a=g.u*Math.PI*2+t*.27;
    const lane=.35+(Math.floor(g.v*8)/8)*.65;
    return [width*.5+Math.cos(a)*width*.43*lane,height*.54+Math.sin(a)*height*.33*lane+Math.sin(a*2.0+g.phase)*6];
  }
  if(mode==="swarm"){
    const a=g.phase+t*.72*(.25+g.v);
    const r=Math.sqrt(g.u);
    return [width*.5+Math.cos(a)*width*.39*r,height*.54+Math.sin(a*1.04)*height*.34*r];
  }
  const a=g.u*Math.PI*2.6-t*1.45;
  return [width*(.06+g.u*.88),height*(.52+Math.sin(a+g.v*3.65)*.215+(g.v-.5)*.28)];
}
function render(now){
  if(!ctx||!width)return;
  const t=reduced.matches?0:now/1000;
  const ease=reduced.matches||!last?1:Math.min(.28,1-Math.pow(.88,Math.max(1,now-last)/16));
  last=now;
  ctx.clearRect(0,0,width,height);
  for(const g of glyphs){
    const [x,y]=position(g,t);
    g.x+=(x-g.x)*ease;
    g.y+=(y-g.y)*ease;
    g.dx*=.94;
    g.dy*=.94;
    ctx.fillStyle=g.color;
    ctx.globalAlpha=(g.color===colors[0]?.66:.89);
    ctx.fillText(g.ch,g.x+g.dx,g.y+g.dy);
  }
  ctx.globalAlpha=1;
}
function animate(now){
  frame=0;
  if(!visible||document.hidden||reduced.matches)return;
  render(now);
  frame=requestAnimationFrame(animate);
}
function run(){
  if(reduced.matches){render(performance.now());return;}
  if(visible&&!document.hidden&&!frame)frame=requestAnimationFrame(animate);
}
function scatter(x=width*.5,y=height*.54){
  const effect=reduced.matches?0:66;
  for(const g of glyphs){
    const angle=Math.atan2(g.y-y,g.x-x);
    const weight=effect*Math.max(.32,1-Math.hypot(g.x-x,g.y-y)/Math.max(width,height));
    g.dx+=Math.cos(angle)*weight;
    g.dy+=Math.sin(angle)*weight;
  }
  if(reduced.matches){
    mode=mode==="wave"?"orbit":mode==="orbit"?"swarm":"wave";
    updateMode();
  }
}
function updateMode(){
  modeButtons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===mode)));
  run();
}
modeButtons.forEach(b=>b.addEventListener("click",()=>{mode=b.dataset.mode;updateMode();}));
canvas.addEventListener("pointerup",event=>{
  const rect=canvas.getBoundingClientRect();
  scatter(event.clientX-rect.left,event.clientY-rect.top);
});
$("#scatter").addEventListener("click",()=>scatter());
if(ctx){
  new ResizeObserver(resize).observe(field);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;run();}).observe(field);
  reduced.addEventListener("change",run);
  document.addEventListener("visibilitychange",run);
  resize();run();
}

import("./assets/liquid-glass.esm.js").catch(()=>{});
