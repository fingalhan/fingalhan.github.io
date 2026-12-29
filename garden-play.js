/* Special moves start and finish at the runners' actual positions on the grass. */
(() => {
  const {mix, unit, smooth, between, chase, stroke, entrance, swing, firstJump, land} = window.MeadowRun;
  const {sin, PI} = Math;
  const pulse = (t,a,b) => sin(PI*unit((t-a)/(b-a)));
  const duration = {rug:3.66, bug:1.24};

  function scene(stage, portrait, photo) {
    const {c, draw, joint, glints, brush} = stage;

    function turnWindow(degrees, diameter) {
      portrait.classList.toggle("window-open",degrees>0);
      if (degrees>0) {
        photo.style.setProperty("--depth",diameter*5+"px");
        photo.style.setProperty("--swing",degrees+"deg");
        photo.style.setProperty("--rim",degrees*.08+"px");
      } else {
        for (const prop of ["--swing","--depth","--rim"]) photo.style.removeProperty(prop);
      }
    }

    function signature(lane,t) {
      const extent = between(t,2.47,3.65)*(1-between(t,land+.04,land+.56));
      if (!extent) return;
      const s = lane.scale;
      const spring = sin((t-land)*18)*pulse(t,land,land+.55);
      const tip = stroke(lane,extent,spring);
      c.save();
      c.lineJoin = c.lineCap = "round";
      c.beginPath();
      c.moveTo(lane.ink.x,lane.ink.y);
      for (let i=1;i<=52;i++) {
        const point = stroke(lane,extent*i/52,spring);
        c.lineTo(point.x,point.y);
      }
      const ink = c.createLinearGradient(0,lane.ink.y,0,tip.y);
      ink.addColorStop(0,"#e57698");
      ink.addColorStop(.46,"#fb8eab");
      ink.addColorStop(1,"#f4af69");
      c.shadowColor = "#f49c89";
      c.shadowBlur = 8;
      c.strokeStyle = ink;
      c.lineWidth = 4.2*s;
      c.stroke();
      c.shadowBlur = 0;
      c.strokeStyle = "#fff0cc";
      c.lineWidth = 1.35*s;
      c.stroke();
      c.restore();
      glints(tip.x,tip.y,20*s,.48,false);
      for (let i=0;i<10;i++) {
        const v = t-3.68-i*.107;
        if (v<0 || v>.47) continue;
        const p = stroke(lane,(i*.092)**1.65);
        glints(p.x,p.y,16*s,v/.47,false);
      }
    }

    function opening(lane,t) {
      const {left,top,diameter:d,flight} = lane;
      turnWindow(swing(t),d);
      glints(left+.31*d,top+.66*d,d*.31,(t-.66)/.88,false);
      signature(lane,t);
      for (const second of [true,false]) {
        draw(entrance(lane,t,second),second,lane);
        const touch = second ? land : firstJump+flight;
        if (t>=touch && t<touch+.27) {
          const p = entrance(lane,touch,second);
          glints(p.x,p.ground,42*p.scale,(t-touch)/.27,true);
        }
      }
    }

    function print(x,y,size,opacity) {
      joint(x,y,-.24,()=>{
        c.globalAlpha = opacity;
        c.fillStyle = "#fff9f6";
        c.shadowColor = "#c86b9c";
        c.shadowBlur = 5;
        c.scale(size,size);
        for (const [a,b,r,h] of [[0,4,6,5],[-7,-2,2,3],[7,-2,2,3],[-3,-6,2.1,3],[3,-6,2.1,3]]) {
          c.beginPath();
          c.ellipse(a,b,r,h,a*.055,0,2*PI);
          c.fill();
        }
      });
    }

    function rug(lane,t,p,f) {
      const s = lane.scale, dir = p.dir;
      const up = between(t,.26,.98)*(1-between(t,2.49,3.15));
      const fold = up*88;
      const x = Math.max(117*s,Math.min(lane.width-117*s,(p.x+f.x)/2));
      const base = lane.inset*.46;
      const front = x+dir*82*s;
      const hand = front+dir*3*s;
      const bend = pulse(t,.04,.86);
      p.x = mix(p.x,hand,between(t,0,.51));
      p.dir = -dir;
      p.run = 1-between(t,0,.52);
      p.dip = bend;
      p.bow = .65*bend+.32*pulse(t,1.46,1.94);
      p.reach = up;
      const dive = between(t,1.86,2.76);
      p.x = mix(p.x,x-dir*8*s,dive);
      p.y += 110*s*dive;
      p.angle = .84*pulse(t,1.86,2.69);
      p.shadow *= 1-dive;
      const hop = between(t,.58,1.59);
      f.x = mix(f.x,x+dir*3*s,hop);
      f.y += s*(111*hop*hop-24*sin(hop*PI));
      f.run = 1-hop;
      f.phase += 14*t;
      f.angle = 1.04*hop;
      f.tuck = hop;
      f.shadow *= 1-hop;
      // Shadow under the actual wavy hem, then the figures, then its lined underside.
      if (up>0) joint(x,base,0,()=>{
        c.scale(s*dir,s);
        const shade = c.createRadialGradient(0,-6,2,0,-8,104);
        shade.addColorStop(0,"#392443");
        shade.addColorStop(1,"#81516747");
        c.fillStyle = shade;
        c.beginPath();
        c.moveTo(-109,0);
        c.bezierCurveTo(-58,-fold*.09,-18,-fold*1.22,50,-fold);
        c.quadraticCurveTo(77,-fold*.69,106,0);
        c.quadraticCurveTo(-20,up*15,-109,0);
        c.fill();
      });
      c.save();
      c.beginPath();
      c.rect(0,lane.top-lane.height,lane.width,-lane.top+lane.height+base);
      c.clip();
      if (hop<1) draw(f,true);
      if (t>1.29 && t<2.07) {
        const sink = between(t,1.67,2.07);
        joint(x-dir*16*s,base+s*(5+sink*42),0,()=>{
          c.scale(dir,1);
          brush(0,0,s,.44+.25*sin(18*t));
        });
      }
      if (dive>=.23 && dive<1) draw(p,false);
      c.restore();
      if (up>0) joint(x,base,0,()=>{
        c.scale(s*dir,s);
        const cloth = c.createLinearGradient(0,-fold-8,19,9);
        cloth.addColorStop(0,"#ffeed5");
        cloth.addColorStop(.35,"#f8c0cb");
        cloth.addColorStop(.85,"#af75a5");
        cloth.addColorStop(1,"#764f86");
        c.beginPath();
        c.moveTo(-111,0);
        c.bezierCurveTo(-55,-fold*.33,-2,-fold*1.32,53,-fold);
        c.quadraticCurveTo(78,-fold*.88,111,0);
        c.quadraticCurveTo(80,-fold*.36,47,-fold*.58);
        c.bezierCurveTo(10,-fold*.83,-45,0,-111,0);
        c.fillStyle = cloth;
        c.fill();
        c.lineWidth = 2.4;
        c.strokeStyle = "#ffdf9b";
        c.stroke();
        c.setLineDash([3,4]);
        c.beginPath();
        c.moveTo(-87,-fold*.12);
        c.bezierCurveTo(-43,-fold*.3,18,-fold*1.14,61,-fold*.82);
        c.strokeStyle = "#fffcde";
        c.lineWidth = 1.6;
        c.stroke();
        print(47,-fold*.8,.84,up);
      });
      if (dive<.23) draw(p,false);
      glints(front,base,34*s,(t-2.86)/.52,false);
    }

    function firefly(x,y,t,size) {
      joint(x,y,-.3,()=>{
        c.scale(size,size);
        c.shadowColor = "#ffb33c";
        c.shadowBlur = 10;
        c.fillStyle = "#ffcb45";
        c.strokeStyle = "#a3624c";
        c.lineWidth = 1;
        c.beginPath();
        c.ellipse(0,0,7,4.8,0,0,2*PI);
        c.fill();
        c.stroke();
        c.fillStyle="#805146";
        c.fillRect(-2,-4.5,2.6,9);
        c.beginPath();
        c.arc(5,-.6,3.7,0,2*PI);
        c.fill();
        c.fillStyle = "#ffffffe0";
        for (const side of [-1,1]) {
          c.beginPath();
          c.ellipse(side*3,-6,3,6,side*(.53+.4*sin(t*42)),0,2*PI);
          c.fill();
        }
      });
    }

    function pounce(lane,t,p,f,target) {
      const s = f.scale, jump = pulse(t,.12,1.02);
      const aim = target.x>f.x?1:-1;
      const reach = between(t,.12,.53)*(1-between(t,.62,1.13));
      p.run = 1-pulse(t,0,duration.bug);
      p.tilt = .18*jump;
      draw(p,false);
      f.x = mix(f.x,target.x-aim*19*s,reach);
      f.y -= Math.max(42*s,-target.y-38*s)*jump;
      f.tuck = jump;
      f.dip = pulse(t,0,.24)+pulse(t,.92,1.19);
      f.tilt = -.15*jump;
      f.reach = reach;
      f.dir = reach>.03 ? aim : f.dir;
      f.run = 1-jump;
      f.phase += t*12;
      draw(f,true);
      const escape = between(t,.52,1.17);
      const x = mix(target.x,lane.mouse?.x ?? target.x,.6*escape);
      const y = mix(target.y,lane.mouse?.y ?? target.y,.6*escape);
      firefly(x+aim*sin(PI*escape)*26*s,y-52*s*escape,t,1-smooth((t-.88)/.36));
      glints(target.x,target.y,28*s,(t-.5)/.38,false);
    }

    function play(name,lane,t,lap,age,target) {
      const p = chase(lane,lap,age,false), f = chase(lane,lap,age,true);
      if (name==="rug") rug(lane,t,p,f);
      else if (name==="bug") pounce(lane,t,p,f,target);
      else {
        draw(p,false);
        draw(f,true);
        if (lane.mouse && lane.mouse.y>-lane.height+20) {
          const gap = Math.hypot(lane.mouse.x-f.x,lane.mouse.y-f.y+43*f.scale);
          if (gap<215*f.scale) firefly(lane.mouse.x,lane.mouse.y,age,unit((215*f.scale-gap)/54));
        }
      }
    }
    return {opening,turnWindow,play};
  }
  window.GardenPlay = {scene,duration};
})();
