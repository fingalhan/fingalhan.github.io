/* The two atlases share a right-facing pose. Coordinates are in source pixels. */
(() => {
  const {sin, cos, PI} = Math;
  const mix = (a, b, t) => a + (b-a)*t;
  const unit = t => Math.max(0, Math.min(1, t));
  const smooth = t => unit(t)**2 * (3-2*unit(t));
  const firstJump = 2.26, delay = .36, settle = .16;
  const end = 3.94;

  function swing(t) {
    const opening = smooth((t-.3)/.92);
    const rebound = 3 * sin(PI*unit((t-.95)/.5));
    return (58*opening+rebound) * (1-smooth((t-3.04)/.8));
  }

  // All positions are CSS pixels relative to the bottom edge of the grass.
  function layout(width, height, left, top, diameter, stacked) {
    const scale = height/116;
    const span = width+240*scale;
    const center = stacked ? Math.max(136*scale, width*.25) : left-.21*diameter;
    const lap = stacked ? (center+120*scale)/span : 1+(width-center+120*scale)/span;
    return { width, scale, span, left, top, diameter, stacked, lap, flight: stacked ? 1.05 : .84 };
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

  // Integral of the running speed. Both landings feed the very same stride
  // and lane used for the chase, even though they leave the sill separately.
  function distance(t) {
    return 172*t + 5*(1-cos(2*t));
  }
  function entrance(lane, t, second) {
    const {left, top, diameter: d, flight, stacked} = lane;
    const jump = firstJump + (second ? delay : 0);
    const peek = t - (second ? 1.22 : .91);
    if (peek < 0) return null;
    const sinceLanding = t-jump-flight;
    const running = smooth(sinceLanding/settle);
    const age = Math.max(0, sinceLanding);
    const ramp = age < settle ? age**2/(2*settle) : age-settle/2;
    const step = ramp - (second ? 0 : delay);
    const lap = lane.lap + distance(step)*lane.scale/lane.span;
    const pose = chase(lane, lap, step, second);
    if (sinceLanding >= settle) return pose;

    const u = unit((t-jump)/flight);
    const rise = smooth(peek/.48);
    const crouch = sin(PI*unit((t-jump+.2)/.2));
    const bounce = sin(PI*unit(sinceLanding/settle));
    const perch = second ? .475 : .226;
    const sill = .5 + Math.sqrt(.46**2 - (perch-.5)**2);
    const lean = sin((peek-.3)*5)*(1-u);
    const startX = left + d*(perch + .009*lean);
    const startY = top + d*(sill+.1 + .39*(1-rise) - .026*sin(PI*unit((peek-.25)/.46))
      + .007*lean + .028*crouch);
    const lift = stacked ? .44*d : .31*d;
    const x = stacked
      ? mix(mix(startX, 42*lane.scale, smooth(u/.52)), pose.x, smooth((u-.85)/.15))
      : mix(startX, pose.x, smooth((u-.055)/.945));
    const y = mix(startY, pose.ground, u*u) - 4*lift*u*(1-u);
    return {
      ...pose, x, y,
      scale: mix(d*.00385, pose.scale, smooth(u)),
      dir: stacked && u > .76 ? 1 : -1,
      run: running, tuck: sin(PI*u), dip: crouch + bounce,
      tilt: (second ? -.14 : .13)*lean,
      shadow: smooth((u-.48)/.52),
      // Until the feet clear the sill, the lower bodies stay behind the frame.
      clip: u < .25 ? d*(.46 + .4*smooth((u-.14)/.11)) : 0,
    };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { swing, layout, entrance, chase, distance, firstJump, delay, end, settle };
    return;
  }
  const canvas = document.querySelector(".meadow-run");
  const portrait = document.querySelector(".portrait");
  if (!canvas || !portrait) return;
  const track = canvas.parentElement;
  const hero = canvas.closest(".hero");
  const photo = portrait.querySelector(".portrait-image");
  const c = canvas.getContext("2d");
  if (!c) return;
  const heads = new Image(), parts = new Image();
  heads.src = "assets/meadow-heads.webp";
  parts.src = "assets/meadow-parts.webp";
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
    const swing = mix(-bend*.52 - side*(.11+.56*pose.tuck),
      -.86*cos(phase) - .24, pose.run);
    joint(side * 4, -2, swing, () => {
      c.drawImage(parts, x,y,w,h*.54, -6,-2,16,length*.57+2);
      joint(0, length*.42, bend, () => {
        c.drawImage(parts, x,y+h*.26,w,h*.74, -6,-length*.16,16,length*.74);
      });
    });
  }

  function arm(model, angle, near, elbow = -.94) {
    const [x,y,w,h] = model.sleeve;
    joint(near ? -10 : 10, -19, angle, () => {
      c.drawImage(parts, x,y,w,h*.54, -5.4,-4,10.8,15);
      joint(0,8,elbow, () => {
        c.drawImage(parts, x,y+h*.34,w,h*.66, -5.4,-4,10.8,17);
      });
    });
  }

  function runner(model, pose) {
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
      c.translate(0,-model.legLength+2-flight*5+4*dip);
      if (plush) joint(-9,-3,.22+.20*run*sin(phase*2-.7)+.4*tuck, () => {
        c.drawImage(parts,...tail,-38,-31,42,36);
      });
      leg(model,phase+PI,1,pose);
      leg(model,phase,-1,pose);
      joint(0,0,.14*run+.025*step+.24*dip-.09*tuck, () => {
        arm(model,mix(-.54-1.34*tuck,.20+.87*cos(phase),run),false,mix(-.4,-.94,run));
        const waist = plush ? 34 : 29;
        c.drawImage(parts,...model.jacket,-waist/2,-28,waist,31);
        if (!plush) {
          joint(0,-10,-.18, () => c.drawImage(parts,...book,-10,-9,20,19));
        }
        arm(model,plush ? mix(.43+1.15*tuck,.25-.89*cos(phase),run) : -.59+.09*step,
          true, plush ? mix(.38,-.94,run) : -.94);
        // Rotate at the neck, keeping the chin over the collar.
        joint(2,-23,-.13*run+.054*run*sin(phase*2-.9)+tilt+.16*tuck, () => {
          const w = model.headWidth, h = w*model.head[3]/model.head[2];
          c.drawImage(heads,...model.head,-w*(plush ? .51 : .61),-h+(plush ? 2 : 5),w,h);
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

  let lane, canvasHeight, request, previous, lap;
  let visible = false, entering = true, elapsed = 0;
  const enabled = () => document.documentElement.classList.contains("motion-on");
  function resize() {
    const row = track.getBoundingClientRect();
    const box = portrait.getBoundingClientRect();
    if (!row.width || !row.height) return;
    lane = layout(row.width,row.height,box.left-row.left,box.top-row.bottom,box.width,
      matchMedia("(max-width: 700px)").matches);
    // Only allocate the tall canvas while the figures travel down from the photo.
    canvasHeight = entering && enabled() ? Math.ceil(-lane.top) : row.height;
    canvas.style.height = canvasHeight+"px";
    const ratio = Math.min(devicePixelRatio, entering ? 2 : 3);
    canvas.width = Math.round(row.width*ratio);
    canvas.height = Math.round(canvasHeight*ratio);
    c.scale(ratio,ratio);
    c.translate(0,canvasHeight);
    c.imageSmoothingQuality = "high";
  }

  function turnWindow(degrees) {
    portrait.classList.toggle("window-open", degrees > 0);
    if (degrees > 0) {
      photo.style.setProperty("--depth", lane.diameter*5+"px");
      photo.style.setProperty("--swing", degrees+"deg");
      photo.style.setProperty("--rim", degrees*.08+"px");
    } else {
      photo.style.removeProperty("--swing");
      photo.style.removeProperty("--depth");
      photo.style.removeProperty("--rim");
    }
  }

  function drawEntrance() {
    const {left, top, diameter: d, flight} = lane;
    turnWindow(swing(elapsed));
    glints(left+.31*d,top+.66*d,d*.31,(elapsed-.66)/.88,false);
    for (const second of [true,false]) {
      const pose = entrance(lane,elapsed,second);
      if (!pose) continue;
      runner(second ? fox : professor, pose);
      const age = elapsed-firstJump-(second ? delay : 0)-flight;
      if (age >= 0 && age < .27) {
        const landing = entrance(lane,elapsed-age,second);
        glints(landing.x,landing.ground,42*landing.scale,age/.27,true);
      }
    }
  }

  function startChase() {
    entering = false;
    turnWindow(0);
    resize();
    elapsed = Math.max(0,elapsed-firstJump-delay-lane.flight-settle/2);
    lap = lane.lap + distance(elapsed)*lane.scale/lane.span;
  }

  function draw(now) {
    const dt = previous == null ? 0 : Math.min(.05,(now-previous)/1000);
    previous = now;
    if (!entering) lap += (distance(elapsed+dt)-distance(elapsed))*lane.scale/lane.span;
    elapsed += dt;
    if (entering && elapsed >= end) startChase();
    c.clearRect(0,-canvasHeight,lane.width,canvasHeight);
    if (entering) drawEntrance();
    else {
      runner(professor,chase(lane,lap,elapsed,false));
      runner(fox,chase(lane,lap,elapsed,true));
    }
    request = requestAnimationFrame(draw);
  }
  function sync() {
    cancelAnimationFrame(request);
    previous = undefined;
    if (!enabled()) {
      if (entering && elapsed > 0) startChase();
      return;
    }
    if (entering && !elapsed) resize();
    if (lane && visible && !document.hidden) request = requestAnimationFrame(draw);
  }
  Promise.all([heads.decode(),parts.decode(),photo.decode()]).then(() => {
    resize();
    const observer = new ResizeObserver(resize);
    for (const element of [hero, portrait, track]) observer.observe(element);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(hero);
    document.addEventListener("visibilitychange",sync);
    new MutationObserver(sync).observe(document.documentElement,{attributeFilter:["class"]});
  }).catch(() => { canvas.hidden = true; });
})();
