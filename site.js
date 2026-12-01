const $ = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const hero = $(".hero");
const heroPhoto = $(".hero-photo");
const overlay = $(".dive-overlay");
const tracks = [
  {title:"Competitions",copy:"Design, prototype and test your ideas in robotics and engineering challenges.",label:"Browse competitions",href:"https://techfest.org/competitions",image:"compete",alt:"Wheeled student competition robot on a plywood test track"},
  {title:"Workshops",copy:"Learn by building. Explore sessions in robotics, electronics, AI and software.",label:"Browse workshops",href:"https://techfest.org/workshops",image:"learn",alt:"Students working on electronics beside an oscilloscope"},
  {title:"Exhibitions and talks",copy:"See prototypes and installations, and hear how researchers and engineers approach their work.",label:"View the official programme",href:"https://techfest.org/",image:"explore",alt:"Students examining an engineering prototype at an exhibition"}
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

const viewNames = new Set(["top","programme","signal","visit"]);
const trackVideo = $("#track-video");
const flash = $(".case-flash");
const tabs = all(".tabs [role=tab]");
const types = ["ENGINEERING CHALLENGES","HANDS-ON LEARNING","PROTOTYPES AND TALKS"];
let current = "top", active = 0, busy = false, lastWheel = 0;
let touchStart = null;
function setVideoState() {
  if(current==="programme"&&!reduced.matches&&!document.hidden)trackVideo.play().catch(()=>{});
  else trackVideo.pause();
}
function choose(index, focus=false) {
  active=(index+tracks.length)%tracks.length;
  const track=tracks[active];
  tabs.forEach((tab,i)=>{
    tab.setAttribute("aria-selected",String(i===active));
    tab.tabIndex=i===active?0:-1;
  });
  $("#programme-detail").setAttribute("aria-labelledby",tabs[active].id);
  trackVideo.pause();
  trackVideo.poster="./assets/"+track.image+".webp";
  if(!reduced.matches)trackVideo.src="./assets/"+track.image+".mp4";
  trackVideo.setAttribute("aria-label",track.alt);
  $("#track-title").textContent=track.title;
  $("#track-type").textContent=types[active];
  $("#track-summary").textContent=track.copy;
  const link=$("#track-url");
  link.href=track.href;
  link.firstChild.textContent=track.label+" ";
  $("#track-count").textContent="0"+(active+1)+" / 03";
  if(!reduced.matches&&current==="programme") {
    flash.animate([{opacity:.12},{opacity:0}],{duration:380,easing:"ease-out"});
    $(".case-ticket").animate([{opacity:.2,transform:"translateY(-19px) rotate(-3deg)"},{opacity:1,transform:"none"}],{duration:480,easing:"cubic-bezier(.18,.75,.17,1)"});
  }
  setVideoState();
  if(focus)tabs[active].focus();
}
function show(view){
  current=view;
  document.body.dataset.view=view;
  setVideoState();
}
const viewFromHash = () => {
  const requested=location.hash.slice(1);
  return viewNames.has(requested)?requested:"top";
};
function navigate(view,update=true){
  if(view===current||busy)return;
  if(update)history.pushState(null,"","#"+view);
  if((current==="top"&&view==="programme")||(current==="programme"&&view==="top")){
    dive(view);
    return;
  }
  show(view);
  if(view!=="top")$("#"+view+" h2").focus({preventScroll:true});
}
async function dive(view){
  busy=true;
  const entering=view==="programme";
  if(entering)choose(0);
  if(reduced.matches){show(view);busy=false;}
  else {
    overlay.classList.add("running");
    const photo=$(".dive-photo");
    const washLayer=$(".dive-wash");
    const ease="cubic-bezier(.55,.08,.22,1)";
    const zoom=photo.animate(entering?[
      {transform:"scale(1)",opacity:1},{transform:"scale(1.7)",opacity:1,offset:.42},{transform:"scale(7)",opacity:.86}
    ]:[
      {transform:"scale(5)",opacity:.75},{transform:"scale(1.1)",opacity:1}
    ],{duration:entering?1100:710,easing:ease,fill:"both"});
    const wash=washLayer.animate(entering?[
      {opacity:0},{opacity:0,offset:.53},{opacity:1}
    ]:[{opacity:1},{opacity:0,offset:.7},{opacity:0}],{duration:entering?1100:710,easing:ease,fill:"both"});
    await zoom.finished.catch(()=>{});
    show(viewFromHash());
    if(current==="programme")choose(0);
    await overlay.animate([{opacity:1},{opacity:0}],{duration:entering?420:280,easing:"ease-out"}).finished.catch(()=>{});
    zoom.cancel();wash.cancel();overlay.classList.remove("running");busy=false;
  }
  if(current==="programme")tabs[active].focus({preventScroll:true});
  else if(current==="top")$("#enter-programme").focus({preventScroll:true});
}
function advance(direction){
  if(busy)return;
  if(current==="top"&&direction>0){navigate("programme");return;}
  if(current!=="programme")return;
  if(direction<0&&active===0)navigate("top");
  else choose(active+direction);
}
$("#enter-programme").addEventListener("click",()=>navigate("programme"));
$("#enter-screen").addEventListener("click",()=>navigate("programme"));
$(".screen-hit").addEventListener("click",()=>advance(1));
$("#track-prev").addEventListener("click",()=>advance(-1));
$("#track-next").addEventListener("click",()=>advance(1));
tabs.forEach((tab,i)=>tab.addEventListener("click",()=>choose(i)));
$(".tabs").addEventListener("keydown",event=>{
  const indexes={ArrowLeft:active-1,ArrowRight:active+1,Home:0,End:tracks.length-1};
  if(!(event.key in indexes))return;
  event.preventDefault();event.stopPropagation();
  choose(indexes[event.key],true);
});
all("a[href^='#']").forEach(link=>{
 const name=link.hash.slice(1);
 if(!viewNames.has(name))return;
 link.addEventListener("click",event=>{event.preventDefault();navigate(name);});
});
all("section h2").forEach(heading=>heading.tabIndex=-1);
addEventListener("popstate",()=>navigate(viewFromHash(),false));
addEventListener("wheel",event=>{
  if(!["top","programme"].includes(current)||event.ctrlKey||Math.abs(event.deltaY)<18)return;
  const view=$("#"+current);
  if(view.scrollHeight>view.clientHeight+3&&((event.deltaY>0&&view.scrollTop<view.scrollHeight-view.clientHeight-3)||(event.deltaY<0&&view.scrollTop>3)))return;
  event.preventDefault();
  const now=performance.now();
  if(busy||now-lastWheel<850)return;
  lastWheel=now;
  advance(Math.sign(event.deltaY));
},{passive:false});
addEventListener("keydown",event=>{
 if(!["top","programme"].includes(current)||event.defaultPrevented||event.altKey||event.metaKey||event.ctrlKey)return;
 if(event.key==="Escape"&&current==="programme"){event.preventDefault();navigate("top");return;}
 const forward=["ArrowDown","PageDown","ArrowRight"," "],backward=["ArrowUp","PageUp","ArrowLeft"];
 if(event.key===" "&&event.target.closest?.("button,a"))return;
 if(!forward.includes(event.key)&&!backward.includes(event.key))return;
 event.preventDefault();
 advance(forward.includes(event.key)?1:-1);
});
addEventListener("touchstart",event=>{
 if(["top","programme"].includes(current)&&!event.target.closest("a,button")&&event.touches.length===1)touchStart=event.touches[0];
},{passive:true});
addEventListener("touchend",event=>{
 if(!touchStart)return;
 const finger=event.changedTouches[0],dx=finger.clientX-touchStart.clientX,dy=finger.clientY-touchStart.clientY;
 touchStart=null;
 const view=$("#"+current);
 if(view.scrollHeight>view.clientHeight+3&&Math.abs(dy)>Math.abs(dx)&&current==="programme")return;
 if(Math.max(Math.abs(dx),Math.abs(dy))>=40)advance(Math.sign(Math.abs(dy)>Math.abs(dx)?-dy:-dx));
},{passive:true});
addEventListener("touchcancel",()=>{touchStart=null;},{passive:true});
document.addEventListener("visibilitychange",setVideoState);
reduced.addEventListener("change",()=>{
 if(reduced.matches){trackVideo.pause();trackVideo.removeAttribute("src");trackVideo.load();}
 else choose(active);
});
if(reduced.matches){trackVideo.removeAttribute("src");trackVideo.load();}
show(viewFromHash());

const field=$("#signal-screen");
const canvas=$("#glyphs");
const ctx=canvas.getContext("2d");
const modeButtons=all("[data-mode]");
const chars="⋅+*01210=+⋅";
const colors=["#667367","#869285","#a8b0a1","#ddd8c4","#aebeab"];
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
