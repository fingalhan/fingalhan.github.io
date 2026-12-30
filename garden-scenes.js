/* Short scroll-triggered scenes. The real course spread keeps its native
   keyboard order, links, sliders and page-turn controller throughout. */
(() => {
  const {mix,between,rest} = window.MeadowRun;
  const {sin,cos,PI} = Math;
  window.GardenScenes = (stage,enabled) => {
    const book = document.querySelector(".course-book");
    const teaching = document.getElementById("teaching");
    const cottage = document.querySelector(".cottage");
    const campus = cottage.parentElement;
    const make = (parent,name) => {
      const el=document.createElement("canvas");
      el.className=name;
      el.setAttribute("aria-hidden","true");
      parent.append(el);
      return stage(el);
    };
    const classes = make(teaching,"book-guests");
    const bio = stage(document.querySelector(".bio-guests"));
    const home = stage(campus.querySelector(".walk-home"));
    const header = document.querySelector(".site-header");
    const trips = new Map();
    let frame, last;
    function tick(now) {
      const dt=last==null?0:Math.min(.06,(now-last)/1000);
      last=now;
      for (const [target,trip] of trips) {
        const canvas=target.canvas;
        const w=canvas.clientWidth, h=canvas.clientHeight;
        if (!w || !h || !enabled()) {
          finish(target);
          continue;
        }
        target.size(w,h);
        target.clear();
        trip.time+=dt;
        if (trip.time>=0) trip.draw(trip.time,w,h);
        if (trip.time>=trip.duration) finish(target);
      }
      if (trips.size) frame=requestAnimationFrame(tick);
      else last=undefined;
    }
    function finish(target) {
      const trip=trips.get(target);
      if (!trip) return;
      trips.delete(target);
      if (!trip.persist) target.clear();
      trip.done?.();
    }
    function play(target,duration,draw,done,delay=0,persist=false) {
      finish(target);
      trips.set(target,{duration,draw,done,time:-delay,persist});
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(tick);
    }

    let pending=false, bioVisible=false;
    function peek() {
      if (!enabled()) return;
      pending=!bioVisible;
      if (pending || trips.has(bio)) return;
      bio.canvas.classList.add("visiting");
      play(bio,2.4,(t,w,h)=>{
        const clearance=bio.canvas.parentElement.getBoundingClientRect().top-header.offsetHeight;
        const shift=Math.min(h*.55,Math.max(0,h*.79-clearance));
        bio.canvas.style.transform="translateY("+shift+"px)";
        const s=w/160;
        for (const second of [false,true]) {
          const time=t-(second ? .28 : 0);
          const rise=between(time,0,.53)*(1-between(time,1.47,2.07));
          if (!rise) continue;
          const x=w*(second ? .72 : .29);
          bio.draw({...rest(x,h+(105-79*rise)*s,s,second?-1:1),
            shadow:0,tilt:.12*sin(time*5)},second);
          if (second && rise>.88) {
            bio.paw(x-16*s,h-2*s,1.26*s);
            bio.paw(x+16*s,h-2*s,1.26*s);
          }
        }
      },()=>{
        bio.canvas.classList.remove("visiting");
        bio.canvas.style.removeProperty("transform");
      },.15);
    }
    new IntersectionObserver(([entry])=>{
      bioVisible=entry.isIntersecting;
      if (bioVisible && pending) peek();
    }).observe(bio.canvas);

    let delivered=false;
    function resetBook() {
      book.classList.remove("await-book","delivering");
      book.style.removeProperty("transform");
      book.style.removeProperty("opacity");
    }
    function skipBook() {
      delivered=true;
      finish(classes);
      resetBook();
    }
    // Interacting at any time immediately yields to the actual page turn.
    book.addEventListener("pointerdown",skipBook);
    book.addEventListener("focusin",skipBook);
    book.addEventListener("click",skipBook,true);
    window.bringCourseBook = open => {
      if (delivered || !enabled() || book.contains(document.activeElement)) {
        resetBook();
        open();
        return;
      }
      delivered=true;
      let turned=false;
      const turn=()=>{
        if (turned) return;
        turned=true;
        open();
      };
      book.classList.add("delivering","await-book");
      teaching.classList.add("unpacking");
      play(classes,3.36,(t,w,h)=>{
        const s=Math.min(1.19,w/478);
        const cx=w/2, cy=book.offsetTop+book.offsetHeight*.5;
        const approach=between(t,0,.97);
        const handX=cx-66*s, handY=cy+24*s;
        const give=between(t,.94,1.51);
        const grow=between(t,1.41,2.32);
        const fade=between(t,1.43,1.76);
        const x=mix(-43*s,handX,approach)-fade*w*.28;
        const y=handY+6*sin(t*14)*(1-approach);
        if (fade<1) {
          classes.c.save();
          classes.c.globalAlpha=1-fade;
          classes.draw({...rest(x,y,s),phase:t*14,run:1-approach,reach:give,
            bow:.18*give,empty:t>=.94},false);
          classes.c.restore();
        }
        if (t>=.94 && t<1.75) {
          const passX=mix(handX,cx,1-(1-give)**2);
          const passY=mix(handY-35*s,cy,give)-sin(PI*give)*13*s;
          classes.c.save();
          classes.c.globalAlpha=1-between(t,1.46,1.74);
          classes.smallBook(passX,passY,(22+30*give+130*grow)*s,-.18+give*.39);
          classes.c.restore();
        }
        if (t>=1.41 && t<2.32) {
          book.classList.remove("await-book");
          book.style.opacity=between(t,1.44,1.78);
          book.style.transform="scale("+mix(.045,1,grow)+") rotate("+(-7*(1-grow))+"deg)";
        }
        if (t>=1.55) turn();
        if (t>=2.32) resetBook();
        classes.glints(cx,cy,90*s,(t-1.16)/.68,false);
        const peek=between(t,1.79,2.35)*(1-between(t,2.85,3.32));
        if (peek>0) {
          const px=w-51*s, py=book.offsetTop+6;
          const z=Math.min(.7,book.offsetTop/100);
          classes.c.save();
          classes.c.beginPath();
          classes.c.rect(0,0,w,py);
          classes.c.clip();
          classes.draw({...rest(px,py+z*(104-86*peek),z,-1),shadow:0,tilt:.15*cos(6*t)},true);
          classes.c.restore();
          if (peek>.94) for (const side of [-1,1]) classes.paw(px+side*17*z,py,1.3*z);
        }
      },()=>{
        teaching.classList.remove("unpacking");
        resetBook();
        if (enabled()) turn();
      });
    };

    const lightsOn = 5.55;
    let game, assets, visit=0;
    async function loadYard() {
      const load=async src=>{
        const image=new Image();
        image.src=src;
        try { await image.decode(); return image; }
        catch { return null; }
      };
      const photos=new Set(Array.from(document.querySelectorAll("#students .cohort li img"),img=>img.src));
      const [mallet,bump,...faces]=await Promise.all([
        load("assets/students/mallet.svg"),load("assets/students/bump.svg"),...Array.from(photos,load),
      ]);
      return {mallet,bump,faces:faces.filter(Boolean)};
    }
    function arriving(t) {
      const {c,draw,joint,glints}=home;
      const room=cottage.getBoundingClientRect(), landscape=campus.getBoundingClientRect();
      const z=room.width/300;
      const x0=room.left-landscape.left, y0=room.top-landscape.top;
      const door=x0+193*z, floor=y0+202*z;
      const layout={door,floor,z,width:landscape.width};
      if (game) {
        if (t<game.duration) return game.play(t,layout);
        t-=game.duration;
      }
      const open=between(t,1.62,2.08)*(1-between(t,4.29,4.99));
      const light=between(t,4.9,lightsOn);
      cottage.style.setProperty("--door",(-105*open)+"deg");
      cottage.style.setProperty("--warmth",open);
      cottage.style.setProperty("--light",.1+.9*light);
      if (open) {
        const ray=c.createLinearGradient(0,floor,0,floor+30*z);
        ray.addColorStop(0,"rgba(255,216,121,"+.83*open+")");
        ray.addColorStop(1,"rgba(255,217,154,0)");
        c.fillStyle=ray;
        c.beginPath();
        c.moveTo(door-28*z,floor);
        c.lineTo(door+28*z,floor);
        c.lineTo(door+69*z,floor+30*z);
        c.lineTo(door-25*z,floor+30*z);
        c.fill();
      }
      for (const second of [false,true]) {
        const at=second?1.93:1.52;
        const enter=second?2.1:3.67;
        const walk=between(t,second ? .17 : 0,at);
        const cross=between(t,enter,enter+.71);
        const peek=second?between(t,2.76,3.05)*(1-between(t,3.36,3.71)):0;
        const size=(second ? .71 : .78)*z;
        const start=game?.departure(layout,second) ?? rest(landscape.width+54*z,floor+13*z,size);
        const wait=door+(second ? (game ? -11 : 105) : 45)*z;
        const s=mix(start.scale,size,walk);
        const x=mix(mix(start.x,wait,walk),door,cross)+9*z*peek;
        const y=mix(start.y,floor+5*z,walk)+(8*sin(PI*walk)-7*cross)*z;
        const wave=second?peek>.77:t>3.05 && t<3.65;
        c.save();
        c.globalAlpha=1-between(cross,.63,.99)+peek;
        if (cross>=.99 || peek>0) {
          c.beginPath();
          c.rect(door-27*z,floor-78*z,54*z,76*z);
          c.clip();
        }
        draw({...rest(x,y,s*(1-.26*cross),wave || (game && second && t<.17)?1:-1),phase:t*13,
          run:between(walk,0,.12)*(1-between(walk,.87,1))+sin(PI*cross),wave:wave?t:0,
          shadow:1-cross,empty:true,reach:second?0:sin(PI*between(t,1.33,2.2))},second);
        c.restore();
      }
      if (t>1.4 && t<2.04) joint(door+22*z,floor-29*z,-.17,()=>{
        c.scale(.78*z,.78*z);
        c.strokeStyle="#ffe89d";
        c.lineWidth=3.4;
        c.beginPath();
        c.arc(8,0,4,0,PI*2);
        c.moveTo(4,0);
        c.lineTo(-9,0);
        c.lineTo(-9,5);
        c.stroke();
      });
      glints(door+17*z,floor-37*z,26*z,(t-1.51)/.44,false);
      if (light>0) {
        // The SVG smoke keeps drifting after the canvas settles on its last frame.
        cottage.classList.add("fire-lit");
        // Silhouettes drawn from the very same heads in the two window panes.
        c.save();
        c.beginPath();
        c.rect(x0+68*z,y0+120*z,70*z,40*z);
        c.clip();
        c.filter="brightness(0.26) sepia(1)";
        c.globalAlpha=light*.81;
        for (const other of [false,true]) {
          const px=x0+(other?120:86)*z;
          draw({...rest(px,y0+181*z,.49*z,other?-1:1),shadow:0,tilt:.15},other);
        }
        c.restore();
      }
    }
    let atHome=false, nearHome=false;
    async function homecoming() {
      if (atHome || !enabled()) return;
      atHome=true;
      const id=++visit;
      const {faces,mallet,bump}=await (assets ??= loadYard());
      if (id!==visit || !enabled()) return;
      // Missing photos should never prevent the original walk and light-up.
      if (window.GardenMoles && mallet && faces.length>=3) {
        game=window.GardenMoles.match(home,faces,mallet,bump);
      }
      play(home,lightsOn+(game?.duration ?? 0),arriving,null,trips.has(classes)?2.46:.1,true);
    }
    new IntersectionObserver(([entry])=>{
      cottage.classList.toggle("in-view",entry.isIntersecting);
      nearHome=entry.intersectionRatio>=.86 ||
        (entry.intersectionRatio>=.57 && entry.boundingClientRect.bottom<=innerHeight);
      if (nearHome) homecoming();
      else if (!entry.isIntersecting && atHome && !cottage.classList.contains("fire-lit")) resetHome();
    },{threshold:[0,.57,.86]}).observe(campus);

    function balloon() {
      if (!enabled() || scrollY<100) return;
      const ride=make(document.body,"ride-home");
      const size=Math.min(160,innerWidth*.29);
      ride.canvas.style.width=size+"px";
      ride.canvas.style.height=size*1.56+"px";
      const {c,draw,joint}=ride;
      play(ride,1.94,(t,w,h)=>{
        const u=t/1.94;
        ride.canvas.style.transform="translateY("+(h*.22-(innerHeight+h*.4)*u*u)+"px)";
        joint(w/2,h*.45,.07*sin(6*t),()=>{
          c.scale(w/160,w/160);
          c.fillStyle="#bd7160";
          c.strokeStyle="#794f60";
          c.lineWidth=2;
          for (const a of [-1,1]) {
            c.beginPath();
            c.moveTo(a*49,9);
            c.lineTo(a*33,100);
            c.stroke();
          }
          for (const [r,color] of [[1,"#b97099"],[.79,"#fbb5ac"],[.48,"#fff1ce"],[.22,"#ffbd89"]]) {
            c.beginPath();
            c.moveTo(-25*r,42);
            c.bezierCurveTo(-121*r,-63,-57*r,-100,0,-100);
            c.bezierCurveTo(57*r,-100,121*r,-63,25*r,42);
            c.fillStyle=color;
            c.fill();
          }
          draw({...rest(-17,120,.56),shadow:0,wave:t},false);
          draw({...rest(17,121,.56,-1),shadow:0,wave:t+.2},true);
          c.fillStyle="#b96b54";
          c.fillRect(-33,94,66,33);
          c.fillStyle="#ffcc8d";
          c.fillRect(-37,92,74,7);
          c.fillRect(-33,117,66,5);
        });
      },()=>ride.canvas.remove());
    }
    function resetHome() {
      visit++;
      finish(home);
      home.clear();
      atHome=false;
      game=null;
      cottage.classList.remove("fire-lit");
      cottage.removeAttribute("style");
    }
    document.querySelector(".return-home").addEventListener("click",()=>{
      resetHome();
      balloon();
    });
    new ResizeObserver(()=>{
      if (!cottage.classList.contains("fire-lit") || trips.has(home) || !enabled()) return;
      home.size(campus.clientWidth,campus.clientHeight);
      home.clear();
      arriving(lightsOn+(game?.duration ?? 0));
    }).observe(campus);
    new MutationObserver(()=>{
      if (!enabled()) {
        pending=false;
        for (const target of trips.keys()) finish(target);
        resetBook();
        resetHome();
      } else if (nearHome) homecoming();
    }).observe(document.documentElement,{attributeFilter:["class","data-edition"]});
    return {peek};
  };
})();
