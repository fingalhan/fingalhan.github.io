/* The meadow and the four smaller stages share two decoded sprite sheets.
   Only an active scene has a clock. All canvas coordinates are CSS pixels. */
(() => {
  const M = window.MeadowRun, play = window.GardenPlay;
  if (!M || !play || !window.IntersectionObserver || !window.ResizeObserver) return;
  const hero = document.querySelector(".hero");
  const portrait = hero.querySelector(".portrait");
  const photo = portrait.querySelector(".portrait-image");
  const track = hero.querySelector(".meadow-track");
  const ink = hero.querySelector("h1 img");
  const enabled = () => document.documentElement.classList.contains("motion-on");
  const heads = new Image(), parts = new Image();
  heads.src = "assets/meadow-heads.webp";
  parts.src = "assets/meadow-parts.webp";

  function stage(canvas) {
    const c = canvas.getContext("2d");
    if (!c) throw new Error("Canvas 2D unavailable");
    function size(w,h,origin=0) {
      const ratio = Math.min(devicePixelRatio,2);
      const width = Math.ceil(w*ratio), height = Math.ceil(h*ratio);
      if (canvas.width!==width || canvas.height!==height) {
        canvas.width = width;
        canvas.height = height;
      }
      c.setTransform(ratio,0,0,ratio,0,origin*ratio);
      c.imageSmoothingQuality = "high";
    }
    function clear() {
      c.save();
      c.resetTransform();
      c.clearRect(0,0,canvas.width,canvas.height);
      c.restore();
    }
    return {canvas,c,size,clear,...M.painter(c,heads,parts)};
  }

  function init() {
    const main = stage(track.querySelector("canvas"));
    const scenes = window.GardenScenes(stage,enabled);
    const actions = play.scene(main,portrait,photo);
    const replay = document.createElement("button");
    replay.type = "button";
    replay.className = "signature-replay";
    replay.title = "重播开窗和签名滑梯";
    replay.setAttribute("aria-label","Han Wang，重播开窗和签名滑梯");
    ink.replaceWith(replay);
    replay.append(ink);
    let lane, mode="opening", elapsed=0, age=0, lap=0, target;
    let visible=false, previous, request, lastBug=-10;
    let pendingRug=false, nextRug=7;
    let travelled=0, pointer, bottom, origin;
    function resize() {
      const row=track.getBoundingClientRect(), box=portrait.getBoundingClientRect();
      const sign=ink.getBoundingClientRect(), area=hero.getBoundingClientRect();
      if (!row.width || !row.height) return;
      // The last Bézier point in han-wang.svg after its -4 degree rotation.
      lane=M.layout(row.width,row.height,box.left-row.left,box.top-row.bottom,box.width,
        matchMedia("(max-width: 700px)").matches,
        {x:sign.left-row.left+sign.width*.983,y:sign.top-row.bottom+sign.height*.448});
      lane.inset=area.bottom-row.bottom;
      lane.height=row.height;
      bottom=row.bottom+scrollY;
      origin=row.left;
      fit();
    }
    function fit() {
      const tall=mode!=="run" && enabled();
      const pad=tall?lane.inset:0;
      const h=tall?Math.ceil(bottom-hero.getBoundingClientRect().top-scrollY):lane.height;
      main.canvas.style.height=(h+pad)+"px";
      main.canvas.style.bottom=(-pad)+"px";
      main.size(lane.width,h+pad,h);
    }
    function change(next) {
      mode=next;
      elapsed=0;
      fit();
    }
    function finishOpening() {
      actions.turnWindow(0);
      age=Math.max(0,elapsed-M.land-M.settle/2);
      lap=lane.lap+M.distance(age)*lane.scale/lane.span;
      change("run");
    }
    function finishMove() {
      if (mode==="rug") {
        scenes.peek();
        // Both have gone under the hem. Enter again from outside the frame.
        lap=lap>=1?1:0;
      }
      change("run");
    }

    function step(dt) {
      const {width:w,scale:s,span}=lane;
      const margin=Math.min(146*s,w*.39);
      const center=(lap%1)*span-120*s;
      const remaining=w-center;
      const fox=M.chase(lane,lap,age,true);
      const ready=center>margin-2 && remaining>margin-2;
      const near=lane.mouse && Math.hypot(lane.mouse.x-fox.x,lane.mouse.y-fox.y+50*s)<128*s;
      if (ready && near && travelled-lastBug>2.8) {
        target={...lane.mouse};
        lastBug=travelled;
        change("bug");
      } else if (ready && (pendingRug || travelled>=nextRug)) {
        pendingRug=false;
        nextRug=travelled+25;
        change("rug");
      } else {
        lap+=(M.distance(age+dt)-M.distance(age))*s/span;
        lap%=2;
        age+=dt;
        travelled+=dt;
      }
    }

    function draw(now) {
      const dt=previous==null?0:Math.min(.06,(now-previous)/1000);
      previous=now;
      lane.mouse=pointer && now-pointer.time<1900 ?
        {x:pointer.x-origin+9,y:pointer.y+scrollY-bottom-9}:null;
      elapsed+=dt;
      if (mode==="opening" && elapsed>=M.end) finishOpening();
      else if (mode==="run") step(dt);
      else if (elapsed>=play.duration[mode]) finishMove();
      main.clear();
      if (mode==="opening") actions.opening(lane,elapsed);
      else actions.play(mode,lane,elapsed,lap,age,target);
      request=requestAnimationFrame(draw);
    }
    function sync() {
      cancelAnimationFrame(request);
      previous=undefined;
      replay.disabled=!enabled();
      if (!enabled()) {
        if (mode==="opening" && elapsed) finishOpening();
        else if (mode!=="opening") change("run");
        pointer=null;
        pendingRug=false;
        main.clear();
        return;
      }
      if (lane && visible && !document.hidden) {
        fit();
        request=requestAnimationFrame(draw);
      }
    }
    replay.addEventListener("click",()=>{
      pointer=null;
      pendingRug=false;
      age=travelled=0;
      nextRug=7;
      lastBug=-10;
      change("opening");
      sync();
    });
    function aim(event) {
      if (!enabled() || event.target.closest("button,a")) return;
      pointer={x:event.clientX,y:event.clientY,time:performance.now()};
    }
    hero.addEventListener("pointermove",e=>{ if (e.pointerType==="mouse") aim(e); });
    hero.addEventListener("pointerdown",aim);
    hero.addEventListener("pointerleave",e=>{ if (e.pointerType==="mouse") pointer=null; });
    const arrow=hero.querySelector(".scroll-down");
    arrow.addEventListener("pointerenter",()=>{ if (mode!=="rug" && enabled()) pendingRug=true; });
    arrow.addEventListener("click",()=>{
      if (enabled()) scenes.peek();
    });
    window.addEventListener("scroll",()=>{
      pointer=null;
      if (!enabled() || !visible) return;
      if (scrollY>80 && scrollY<165 && mode==="run" && bottom-scrollY>160) pendingRug=true;
    },{passive:true});
    resize();
    const observer=new ResizeObserver(resize);
    for (const el of [hero,portrait,track,ink]) observer.observe(el);
    window.addEventListener("resize",resize);
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      sync();
    }).observe(hero);
    document.addEventListener("visibilitychange",sync);
    new MutationObserver(sync).observe(document.documentElement,{attributeFilter:["class"]});
  }
  Promise.all([heads.decode(),parts.decode(),photo.decode()]).then(init).catch(error=>{
    track.hidden=true;
    document.querySelector(".course-book").classList.remove("await-book");
    console.warn("Garden animation unavailable",error);
  });
})();
