/* Our Little Corner: visual effects (sky, particles, sparkles, confetti, sounds, colour theme). Safe to delete: the site still works without it. */
(() => {
const R = document.documentElement, rm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ls = { get:(k,d)=>{try{return localStorage.getItem("olc."+k)??d}catch{return d}}, set:(k,v)=>{try{localStorage.setItem("olc."+k,v)}catch{}} };
let accent = ls.get("accent","blue"), amb = ls.get("ambient","stars"), snd = ls.get("sound","on")==="on";
R.dataset.accent = accent;
const mkCanvas = id => { const c=document.createElement("canvas"); c.id=id; c.setAttribute("aria-hidden","true"); document.body.prepend(c); return c; };
const sky = mkCanvas("sky"), fx = mkCanvas("fx"), sx = sky.getContext("2d"), fxx = fx.getContext("2d");
let W=0, H=0;
const size = () => { const d=Math.min(devicePixelRatio||1,2); W=innerWidth; H=innerHeight; for(const c of [sky,fx]){ c.width=W*d; c.height=H*d; c.style.width=W+"px"; c.style.height=H+"px"; c.getContext("2d").setTransform(d,0,0,d,0,0);} };
size(); addEventListener("resize", () => { size(); if(rm) frame(0); });
const N = innerWidth<720 ? 32 : 60;
const P = Array.from({length:N}, () => ({x:Math.random()*innerWidth, y:Math.random()*innerHeight, r:Math.random()*1.6+.7, v:Math.random()*.5+.25, p:Math.random()*6.28, a:Math.random()*6.28}));
const isLight = () => R.dataset.theme==="light";
function drawSky(t){
  sx.clearRect(0,0,W,H); const d=new Date(), h=d.getHours()+d.getMinutes()/60, light=isLight();
  const st = (h<5||h>=20)?["#050a1f","#0a1440"] : h<8?["#2b2a6b","#ff9a8b"] : h<17?["#1d5fd6","#7ec8ff"] : ["#3a2a6b","#ff7a59"];
  const g=sx.createLinearGradient(0,0,0,H); g.addColorStop(0,st[0]); g.addColorStop(1,st[1]);
  sx.globalAlpha = light?.14:.3; sx.fillStyle=g; sx.fillRect(0,0,W,H);
  const day=h>=6&&h<18, prog=day?(h-6)/12:((h>=18?h-18:h+6)/12), bx=W*(.1+.8*prog), by=H*.3-Math.sin(prog*Math.PI)*H*.18;
  const rg=sx.createRadialGradient(bx,by,0,bx,by,80); rg.addColorStop(0,day?"rgba(255,226,154,.95)":"rgba(225,235,255,.9)"); rg.addColorStop(.35,day?"rgba(255,160,120,.35)":"rgba(160,190,255,.25)"); rg.addColorStop(1,"rgba(0,0,0,0)");
  sx.globalAlpha = light?.55:1; sx.fillStyle=rg; sx.beginPath(); sx.arc(bx,by,80,0,6.28); sx.fill(); sx.globalAlpha=1;
  if(amb==="off") return;
  for(const p of P){
    if(amb==="stars"){ const a=.25+.6*Math.abs(Math.sin(t/900+p.p)); sx.fillStyle=light?`rgba(47,123,255,${a*.5})`:`rgba(255,255,255,${a})`; sx.beginPath(); sx.arc(p.x,p.y,p.r,0,6.28); sx.fill(); }
    else if(amb==="petals"){ p.y+=p.v*1.1; p.x+=Math.sin(t/1000+p.p)*.6; if(p.y>H+10){p.y=-10;p.x=Math.random()*W} sx.save(); sx.translate(p.x,p.y); sx.rotate(t/700+p.p); sx.fillStyle=`rgba(255,160,195,${light?.7:.55})`; sx.beginPath(); sx.ellipse(0,0,p.r*3.2,p.r*1.6,0,0,6.28); sx.fill(); sx.restore(); }
    else { p.a+=(Math.random()-.5)*.3; p.x+=Math.cos(p.a)*.5; p.y+=Math.sin(p.a)*.5; if(p.x<0)p.x=W; if(p.x>W)p.x=0; if(p.y<0)p.y=H; if(p.y>H)p.y=0;
      const a=.35+.65*Math.abs(Math.sin(t/600+p.p)), f=sx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r*6); f.addColorStop(0,`rgba(220,255,150,${a})`); f.addColorStop(1,"rgba(220,255,150,0)"); sx.fillStyle=f; sx.beginPath(); sx.arc(p.x,p.y,p.r*6,0,6.28); sx.fill(); }
  }
}
const parts = [], COL=["#2f7bff","#4cc9ff","#8b7bff","#ff7ab8","#ffc65c","#3ee6b0"];
function drawFx(){
  fxx.clearRect(0,0,W,H);
  for(let i=parts.length-1;i>=0;i--){ const p=parts[i]; p.x+=p.vx; p.y+=p.vy; p.vy+=p.g; p.rot+=p.vr; p.life--;
    if(p.life<=0||p.y>H+30){ parts.splice(i,1); continue; }
    fxx.save(); fxx.globalAlpha=Math.min(1,p.life/25); fxx.translate(p.x,p.y); fxx.rotate(p.rot); fxx.fillStyle=p.c;
    if(p.s){ fxx.beginPath(); fxx.arc(0,0,p.sz,0,6.28); fxx.fill(); } else fxx.fillRect(-p.sz,-p.sz/2,p.sz*2,p.sz); fxx.restore(); }
}
function frame(t){ if(!document.hidden){ drawSky(t); drawFx(); } if(!rm) requestAnimationFrame(frame); }
requestAnimationFrame(frame);

let ac; const beep=(f=520,d=.09,v=.035)=>{ if(!snd) return; try{ ac=ac||new (window.AudioContext||window.webkitAudioContext)(); const o=ac.createOscillator(), g=ac.createGain(); o.type="sine"; o.frequency.value=f; g.gain.setValueAtTime(v,ac.currentTime); g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+d); o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime+d); }catch{} };
function confetti(){ [523,659,784,1047].forEach((f,i)=>setTimeout(()=>beep(f,.14,.04),i*90)); if(rm||parts.length>350) return;
  for(let i=0;i<100;i++) parts.push({x:W/2+(Math.random()-.5)*140,y:H*.35,vx:(Math.random()-.5)*10,vy:-Math.random()*10-3,g:.26,life:110+Math.random()*50,sz:4+Math.random()*4,rot:Math.random()*6,vr:(Math.random()-.5)*.3,c:COL[i%COL.length]}); }
window.OLC_FX = { confetti, beep };

let lastT=0;
if(!rm) addEventListener("pointermove", e => { const n=performance.now(); if(n-lastT<35||parts.length>350) return; lastT=n;
  parts.push({s:1,x:e.clientX,y:e.clientY,vx:(Math.random()-.5)*1.2,vy:(Math.random()-.5)*1.2,g:.03,life:30,sz:1.5+Math.random()*2.2,rot:0,vr:0,c:Math.random()<.5?"#ffc65c":"#4cc9ff"}); }, {passive:true});

const label = () => { document.querySelectorAll('[data-fx="sound"]').forEach(b=>{b.textContent=snd?"🔊":"🔇"}); document.querySelectorAll('[data-fx="ambient"]').forEach(b=>b.title="Background effect: "+amb); document.querySelectorAll('[data-fx="accent"]').forEach(b=>b.title="Colour theme: "+accent); };
document.addEventListener("click", e => {
  const b=e.target.closest("[data-fx]");
  if(b){ const k=b.dataset.fx;
    if(k==="accent"){ accent=accent==="blue"?"rose":"blue"; R.dataset.accent=accent; ls.set("accent",accent); }
    if(k==="ambient"){ const o=["stars","petals","fireflies","off"]; amb=o[(o.indexOf(amb)+1)%o.length]; ls.set("ambient",amb); }
    if(k==="sound"){ snd=!snd; ls.set("sound",snd?"on":"off"); }
    label(); if(rm) frame(0); return; }
  if(e.target.closest("button,.nav-link,a")){ beep(); if(snd&&navigator.vibrate) navigator.vibrate(8); }
});
label();
// Typewriter greeting on each page title
const host = document.getElementById("page-content");
if(host && !rm) new MutationObserver(() => { const h=host.querySelector(".welcome-row h1:not([data-tw])"); if(!h) return; h.dataset.tw=1; const full=h.textContent; let i=0; h.textContent=""; h.setAttribute("aria-label",full); const id=setInterval(()=>{ i++; h.textContent=full.slice(0,i); if(i>=full.length) clearInterval(id); },32); }).observe(host,{childList:true,subtree:true});
})();
