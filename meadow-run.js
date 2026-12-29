/* The two atlases share a right-facing pose. Coordinates are in source pixels. */
(() => {
  const {sin, cos, PI} = Math;
  const mix = (a, b, t) => a + (b-a)*t;
  const unit = t => Math.max(0, Math.min(1, t));
  const smooth = t => unit(t)**2 * (3-2*unit(t));
  const firstJump = 2.26, delay = .65, settle = .18;
  const ride = 3.69, land = 4.84, end = 5.46;
  const between = (t, a, b) => smooth((t-a)/(b-a));

  function swing(t) {
    const opening = smooth((t-.3)/.92);
    const rebound = 3 * sin(PI*unit((t-.95)/.5));
    return (58*opening+rebound) * (1-smooth((t-3.32)/.8));
  }

  // All positions are CSS pixels relative to the bottom edge of the grass.
  function layout(width, height, left, top, diameter, stacked, ink) {
    const scale = height/116, span = width+240*scale;
    const center = stacked ? Math.max(120*scale,width*.38) : ink.x + Math.min(diameter*.35,140);
    const lap = 1+(width-center+120*scale)/span;
    return { width, scale, span, left, top, diameter, stacked, lap, ink, flight: stacked ? 1.05 : .84 };
  }
  function chase(lane, lap, t, second) {
    const {scale, span, width} = lane;
    const dir = Math.floor(lap)%2 ? -1 : 1;
    const progress = span*(lap%1)-120*scale;
    const center = dir === 1 ? progress : width-progress;
    const gap = scale*(105+16*sin(2*t)+9*cos(.9*t));
    const ground = -7-4*sin(PI*(lap%1))**2 + (second ? 2 : 0);
    return {
      x: center + dir*gap*(second ? -.5 : .5), y: ground, ground,
      scale: scale*(second ? .97 : 1), dir, phase: second ? t*15.2+.8 : t*13.4,
      run: 1, tuck: 0, dip: 0, tilt: 0, shadow: 1,
    };
  }


  function distance(t) {
    return 172*t + 5*(1-cos(2*t));
  }

  // Both the ink and the seat follow this two-part cubic curve. The phone
  // route hugs the right margin until it clears the action buttons.
  function stroke(lane, u, spring = 0) {
    const {ink, width, stacked, scale:s} = lane;
    const finish = chase(lane,lane.lap,0,true);
    const bend = stacked ? width-37*s : ink.x+(finish.x-ink.x)*.53;
    const mid = ink.y * (stacked ? .35 : .53) + spring*14*s;
    const cubic = (a,b,c,d,t) => a*(1-t)**3+3*b*t*(1-t)**2+3*c*t*t*(1-t)+d*t**3;
    const t = unit(u*2), v = unit(u*2-1);
    const endY = finish.y-4*s;
    return u < .5 ? {
      x: cubic(ink.x,bend, bend,bend,t),
      y: cubic(ink.y,ink.y-45*s,mix(ink.y,mid,.45),mid,t),
    } : {
      x: cubic(bend,bend,mix(bend,finish.x,.34),finish.x,v),
      y: cubic(mid,mid*.31,endY,endY,v),
    };
  }

  function entrance(lane, t, second) {
    const {left, top, diameter:d, stacked, scale:s} = lane;
    const peek = t - (second ? 1.22 : .91);
    if (peek < 0) return null;
    const jump = firstJump + (second ? delay : 0);
    const touch = second ? land : jump+lane.flight;
    const age = Math.max(0,t-land);
    const step = age < settle ? age**2/(2*settle) : age-settle/2;
    const pose = chase(lane,lane.lap+distance(step)*s/lane.span,step,second);
    if (age >= settle) return pose;

    const u = unit((t-jump)/(second ? ride-jump : lane.flight));
    const crouch = sin(PI*unit((t-jump+.2)/.2));
    const bounce = sin(PI*unit((t-touch)/settle));
    const perch = second ? .475 : .226;
    const sill = .5 + Math.sqrt(.46**2 - (perch-.5)**2);
    const lean = sin((peek-.3)*5)*(1-u);
    const startX = left + d*(perch + .009*lean);
    const startY = top + d*(sill+.1 + .39*(1-smooth(peek/.48)) - .026*sin(PI*unit((peek-.25)/.46))
      + .007*lean + .028*crouch);
    const lift = stacked ? .44*d : .31*d;
    const watching = !second && t >= touch && t < land-.1;
    const p = {
      ...pose,
      x: stacked
        ? mix(mix(startX,42*s,smooth(u/.52)),pose.x,smooth((u-.85)/.15))
        : mix(startX,pose.x,smooth((u-.055)/.945)),
      y: mix(startY,pose.ground,u*u) - 4*lift*u*(1-u),
      scale: mix(d*.00385,pose.scale,smooth(u)),
      dir: watching ? 1 : -1,
      run: smooth(age/settle), tuck: sin(PI*u), dip: crouch+bounce,
      tilt: (second ? -.14 : .13)*lean - (watching ? .28 : 0),
      reach: second ? 0 : between(t,3.05,3.4)*(1-between(t,4.38,4.78)),
      shadow: smooth((u-.48)/.52),
      clip: u < .25 ? d*(.46 + .4*smooth((u-.14)/.11)) : 0,
    };
    if (!second || t < jump) return p;

    const progress = unit((t-ride)/(land-ride));
    const slide = progress**1.65;
    const seat = between(t,ride-.18,ride+.06)*(1-between(t,land-.14,land));
    const point = stroke(lane,slide);
    const target = mix(point.y,pose.ground,between(t,land-.1,land)) + seat*18*s;
    const fly = sin(PI*u);
    p.x = mix(startX,point.x,smooth(u));
    p.y = mix(startY,target,stacked ? u*u : u) - fly*(stacked ? d*.29 : Math.max(d*.31,(startY-target)*.51));
    p.dir = stacked || t < ride-.1 || t > land-.06 ? -1 : 1;
    if (stacked && t > jump+.2 && t < ride+.35) p.dir = 1;
    p.shadow = between(t,land-.28,land);
    p.sit = seat;
    p.scale *= 1-.14*seat;
    p.tilt += .13*seat*sin(progress*PI);
    return p;
  }

  function rest(x,y,scale,dir=1) {
    return { x, y, ground:y, dir, scale, phase:0, run:0, tuck:0, dip:0, tilt:0, shadow:1 };
  }

  const professor = {
    head: [10, 23, 358, 346], jacket: [25, 15, 156, 167],
    sleeve: [255, 14, 68, 171], shoe: [422, 19, 110, 162],
    legLength: 26, headWidth: 54
  };
  const fox = {
    head: [395, 28, 369, 318], jacket: [17, 210, 175, 160],
    sleeve: [254, 206, 75, 168], shoe: [419, 210, 112, 164],
    legLength: 21, headWidth: 67
  };
  const book = [592, 26, 155, 151], tail = [582, 209, 171, 165];

  function painter(c, heads, parts) {
    function joint(x, y, angle, draw) {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      draw();
      c.restore();
    }

    // Split the trouser leg at the knee. The two pieces overlap as it flexes.
    function leg(model, phase, side, pose) {
      const [x,y,w,h] = model.shoe;
      const length = model.legLength;
      const bend = mix(.16 + .76*pose.tuck + .78*pose.dip,
        .14 + .97*Math.max(0, sin(phase+.55)), pose.run);
      const swing = mix(-bend*.52 - side*(.11+.56*pose.tuck) - (pose.sit || 0)*(1.52+side*.17),
        -.86*cos(phase) - .24, pose.run);
      joint(side * 4, -2, swing, () => {
        c.drawImage(parts, x,y,w,h*.54, -6,-2,16,length*.57+2);
        joint(0, length*.42, bend, () => {
          c.drawImage(parts, x,y+h*.26,w,h*.74, -6,-length*.16,16,length*.74);
        });
      });
    }

    function arm(model, angle, near, elbow = -.94, tool) {
      const [x,y,w,h] = model.sleeve;
      joint(near ? -10 : 10, -19, angle, () => {
        c.drawImage(parts, x,y,w,h*.54, -5.4,-4,10.8,15);
        joint(0,8,elbow, () => {
          // Pivot the prop at the palm, independent of how much the elbow bends.
          if (tool) joint(0,10,-angle-elbow,tool.draw);
          c.drawImage(parts, x,y+h*.34,w,h*.66, -5.4,-4,10.8,17);
        });
      });
    }

    function draw(pose, second, lane) {
      if (!pose) return;
      const model = second ? fox : professor;
      const { x, y, ground, scale, dir, phase, tuck, dip, tilt, run, shadow } = pose;
      const plush = model === fox;
      const flight = cos(phase)**2 * run;
      const step = sin(phase*2) * run;
      if (shadow) joint(x,ground,0, () => {
        c.scale(scale*(1+.25*dip),.22*scale);
        const shade = c.createRadialGradient(0,0,0,0,0,25);
        shade.addColorStop(0,"#67423577");
        shade.addColorStop(1,"#67423500");
        c.fillStyle = shade;
        c.globalAlpha = shadow*(1-flight*.4);
        c.fillRect(-25,-25,50,50);
      });
      joint(x,y,0, () => {
        if (pose.clip) {
          c.beginPath();
          c.arc(lane.left+lane.diameter/2-x, lane.top+lane.diameter/2-y, pose.clip, 0, 2*PI);
          c.clip();
        }
        c.scale(dir*scale,scale);
        c.rotate(pose.angle || 0);

        c.translate(0,-model.legLength+2-flight*5+4*dip);
        if (plush) joint(-9,-3,.22+.20*run*sin(phase*2-.7)+.4*tuck, () => {
          c.drawImage(parts,...tail,-38,-31,42,36);
        });
        leg(model,phase+PI,1,pose);
        leg(model,phase,-1,pose);
        joint(0,0,.14*run+.025*step+.24*dip-.09*tuck-.28*(pose.sit || 0)+(pose.bow || 0), () => {
          if (pose.tool) arm(model,pose.tool.shoulder,false,pose.tool.elbow,pose.tool);
          else arm(model,mix(mix(-.54-1.34*tuck,.20+.87*cos(phase),run),
            -1.75,pose.reach || 0),false,mix(-.4,-.94,run));
          const waist = plush ? 34 : 29;
          c.drawImage(parts,...model.jacket,-waist/2,-28,waist,31);
          if (!plush && !pose.empty) {
            joint(0,-10,-.18, () => c.drawImage(parts,...book,-11,-10,22,21));
          }
          if (!pose.wave) arm(model,plush ? mix(.43+1.15*tuck,.25-.89*cos(phase),run) : -.59+.09*step,
            true, plush ? mix(.38,-.94,run) : -.94);
          // Rotate at the neck, keeping the chin over the collar.
          joint(2,-23,-.13*run+.054*run*sin(phase*2-.9)+tilt+.16*tuck, () => {
            const w = model.headWidth, h = w*model.head[3]/model.head[2];
            c.drawImage(heads,...model.head,-w*(plush ? .51 : .61),-h+(plush ? 2 : 5),w,h);
          });
          if (pose.wave) joint(-10,-16,1.55, () => {
            const [a,b,w,h] = model.sleeve;
            c.drawImage(parts,a,b,w,h*.58,-6,-2,12,18);
            joint(0,11,1.42+.54*sin(pose.wave*15), () => {
              c.drawImage(parts,a,b+h*.35,w,h*.65,-6,-3,12,21);
            });
          });
        });
      });
    }

    // A few short glints catch the light as the window opens and each foot lands.
    function glints(x, y, size, progress, impact) {
      if (progress < 0 || progress > 1) return;
      c.save();
      c.globalAlpha = sin(PI*progress);
      for (let i=0; i<6; i++) {
        const angle = PI*(i+.6)/6.2;
        const r = size*(.35+.67*progress)*(i%2 ? .8 : 1);
        const dx = x+cos(angle)*r;
        const dy = y-sin(angle)*r*(impact ? .56 : 1);
        joint(dx, dy, progress*.7, () => {
          const length = Math.min(6, size*.12)*(i%2 ? .68 : 1);
          c.fillStyle = i%2 ? "#ffe394" : "#fffbea";
          c.beginPath();
          c.moveTo(0,-length);
          for (let j=0; j<4; j++) {
            c.quadraticCurveTo(0,0,length,0);
            c.rotate(PI/2);
          }
          c.fill();
        });
      }
      c.restore();
    }
    function paw(x,y,s) {
      c.drawImage(parts,253,319,76,56,x-s*6,y-s*4.5,12*s,9*s);
    }
    function smallBook(x,y,w,angle) {
      joint(x,y,angle,() => c.drawImage(parts,...book,-w/2,-w*.48,w,w*.97));
    }
    function brush(x,y,s,angle) {
      joint(x,y,angle,() => c.drawImage(parts,...tail,-41*s,-33*s,44*s,37*s));
    }
    return {draw, glints, joint, paw, smallBook, brush};
  }

  const api = {swing, layout, entrance, chase, distance, firstJump, delay, end, settle,
    ride, land, stroke, rest, painter, mix, unit, smooth, between};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else window.MeadowRun = api;
})();
