/* The two atlases share a right-facing pose. Coordinates are in source pixels. */
(() => {
  const canvas = document.querySelector(".meadow-run");
  if (!canvas) return;
  const c = canvas.getContext("2d");
  if (!c) return;
  const {sin, cos, PI} = Math;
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
  function leg(model, phase, side) {
    const [x,y,w,h] = model.shoe;
    const length = model.legLength;
    const bend = .14 + .97 * Math.max(0, sin(phase + .55));
    const swing = -.86 * cos(phase) - .24;
    joint(side * 4, -2, swing, () => {
      c.drawImage(parts, x,y,w,h*.54, -6,-2,16,length*.57+2);
      joint(0, length*.42, bend, () => {
        c.drawImage(parts, x,y+h*.26,w,h*.74, -6,-length*.16,16,length*.74);
      });
    });
  }

  function arm(model, angle, near) {
    const [x,y,w,h] = model.sleeve;
    joint(near ? -10 : 10, -19, angle, () => {
      c.drawImage(parts, x,y,w,h*.54, -5.4,-4,10.8,15);
      joint(0,8,-.94, () => {
        c.drawImage(parts, x,y+h*.34,w,h*.66, -5.4,-4,10.8,17);
      });
    });
  }

  function runner(model, x, ground, scale, direction, phase) {
    const plush = model === fox;
    const flight = cos(phase)**2;
    const step = sin(phase*2);
    joint(x,ground,0, () => {
      c.scale(direction*scale,scale);
      joint(0,0,0, () => {
        c.scale(1,.22);
        const shade = c.createRadialGradient(0,0,0,0,0,25);
        shade.addColorStop(0,"#67423577");
        shade.addColorStop(1,"#67423500");
        c.fillStyle = shade;
        c.globalAlpha = 1-flight*.4;
        c.fillRect(-25,-25,50,50);
      });
      c.translate(0,-model.legLength+2-flight*5);
      if (plush) joint(-9,-3,.22+.20*sin(phase*2-.7), () => {
        c.drawImage(parts,...tail,-38,-31,42,36);
      });
      leg(model,phase+PI,1);
      leg(model,phase,-1);
      joint(0,0,.14+.025*step, () => {
        arm(model,.20+.87*cos(phase),false);
        const waist = plush ? 34 : 29;
        c.drawImage(parts,...model.jacket,-waist/2,-28,waist,31);
        if (!plush) {
          joint(0,-10,-.18, () => c.drawImage(parts,...book,-10,-9,20,19));
        }
        arm(model,plush ? .25-.89*cos(phase) : -.59+.09*step,true);
        // Rotate at the neck, keeping the chin over the collar.
        joint(2,-23,-.13+.054*sin(phase*2-.9), () => {
          const w = model.headWidth, h = w*model.head[3]/model.head[2];
          c.drawImage(heads,...model.head,-w*(plush ? .51 : .61),-h+(plush ? 2 : 5),w,h);
        });
      });
    });
  }

  let width, height, request, previous, visible = false;
  let lap = .32, elapsed = 0;
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 3);
    canvas.width = Math.round(width*ratio);
    canvas.height = Math.round(height*ratio);
    c.scale(ratio,ratio);
    c.imageSmoothingQuality = "high";
  }
  function draw(now) {
    const dt = previous ? Math.min(.05,(now-previous)/1000) : 0;
    previous = now;
    elapsed += dt;
    const scale = height/116;
    const span = width+240*scale;
    lap += dt * scale*(172+10*sin(2*elapsed))/span;
    const dir = Math.floor(lap)%2 ? -1 : 1;
    const progress = span*(lap%1)-120*scale;
    const center = dir === 1 ? progress : width-progress;
    const gap = scale*(105+16*sin(2*elapsed)+9*cos(.9*elapsed));
    const ground = height-7-4*sin(PI*(lap%1))**2;
    c.clearRect(0,0,width,height);
    runner(professor,center+dir*gap/2,ground,scale,dir,elapsed*13.4);
    runner(fox,center-dir*gap/2,ground+2,scale*.97,dir,elapsed*15.2+.8);
    request = requestAnimationFrame(draw);
  }
  function sync() {
    cancelAnimationFrame(request);
    previous = undefined;
    if (visible && document.documentElement.classList.contains("motion-on"))
      request = requestAnimationFrame(draw);
  }
  Promise.all([heads.decode(),parts.decode()]).then(() => {
    resize();
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(canvas);
    new MutationObserver(sync).observe(document.documentElement,{attributeFilter:["class"]});
  }).catch(() => { canvas.hidden = true; });
})();
