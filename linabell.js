// Small local WebGL renderer for the articulated homepage mascot.
(function () {
  "use strict";
  const button = document.querySelector(".mascot");
  const openButton = document.querySelector(".open-model");
  const viewer = document.querySelector("#model-viewer");
  const stage = viewer.querySelector(".model-stage");
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const model = window.LinaBellModel;
  const gl = canvas.getContext("webgl", {
    alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power",
  });
  if (!gl || !model) return;

  const { scale, center, tilt, perspective } = model.camera;
  const effects = window.createMascotEffects();
  const strip = viewer.querySelector(".routine");
  const label = strip.querySelector(".pose-name");
  const count = strip.querySelector(".pose-count");
  const pause = strip.querySelector("[data-pause-pose]");

  // Generate short fibres once, distributed over the mesh by triangle area. The roots,
  // tips and slight variation in colour stay attached to each part as it moves.
  function fur(name, part) {
    const { vertices: v, indices } = part;
    const lines = [];
    let seed = 3421;
    const random = () => (seed = Math.imul(1664525,seed)+1013904223 >>> 0)/4294967296;
    const sample = new Float32Array(9);
    for (let i=0; i<indices.length; i+=3) {
      const a = indices[i]*10, b = indices[i+1]*10, c = indices[i+2]*10;
      if (v[a+9] !== 0) continue;
      const x = v[b]-v[a], y = v[b+1]-v[a+1], z = v[b+2]-v[a+2];
      const X = v[c]-v[a], Y = v[c+1]-v[a+1], Z = v[c+2]-v[a+2];
      const n = Math.floor(random()+565*Math.hypot(y*Z-z*Y,z*X-x*Z,x*Y-y*X));
      for (let j=0; j<n; j++) {
        const p = Math.sqrt(random()), q = p*random();
        for (let k=0; k<9; k++) sample[k] = (1-p)*v[a+k]+(p-q)*v[b+k]+q*v[c+k];
        const [u,h,w,nx,ny,nz,r,g,blue] = sample;
        const short = name === "head" && w>.83 && h<.21 && Math.abs(u)<.897;
        const length = (short ? .026 : name === "tail" ? .096 : .064)*(.39+random());
        const light = .83+.301*random();
        const dx = nx+.72*(random()-.5), dy = ny+.71*(random()-.5)-.251, dz = nz+.61*(random()-.5);
        lines.push(u,h,w,nx,ny,nz,r*light,g*light,blue*light,-.64,
          u+dx*length,h+dy*length,w+dz*length,nx,ny,nz,r*light+.073,g*light+.073,blue*light+.073,-.08);
      }
    }
    return new Float32Array(lines);
  }
  const vertex = `
    attribute vec3 position, normal, color;
    attribute float kind;
    uniform mat4 joint;
    varying vec3 tint, n, local;
    varying float material;
    void main() {
      vec4 world = joint * vec4(position, 1.);
      local = position;
      n = mat3(joint) * normal;
      tint = color;
      material = kind;
      gl_Position = vec4(${scale} * vec2(world.x, world.y - ${center} - ${tilt}*world.z),
                         -.23 * world.z, 1. - ${perspective} * world.z);
    }`;
  const fragment = `
    precision highp float;
    varying vec3 tint, n, local;
    varying float material;
    uniform float frown;
    float grain(vec3 p) {
      p = fract(p * vec3(.1031,.1030,.0973));
      p += dot(p, p.yxz + 33.33);
      return fract((p.x+p.y)*p.z);
    }
    void main() {
      if (material > 3.5 && frown > 0.) {
        float outward = local.x * (material > 4.5 ? 1. : -1.);
        if (local.y > .215-frown*(.127-.431*outward)) discard;
      }
      vec3 N = normalize(n);
      if (material >= 0. && !gl_FrontFacing) N = -N;
      vec3 V = normalize(vec3(0., ${tilt}, 1.));
      vec3 L = normalize(vec3(-.46,.84,.86));
      vec3 H = normalize(V + L);
      float light = max(0., (dot(N, L) + .28) / 1.28);
      float rim = pow(1. - max(0., dot(V,N)), 2.);
      float fill = max(0., dot(N,normalize(vec3(.95,.34,-.20))));
      vec3 c = tint * (vec3(.64,.515,.54) + vec3(.391,.50,.446)*light + vec3(.158,.171,.212)*fill);
      float spec = max(0.,dot(N,H));
      if (material < .5 || abs(material-2.) < .1) {
        // Soft studio lighting, velvety edges and a fine surface grain attached to the mesh.
        float fleck = grain(floor(local*173.)) - .5;
        c += .104*fleck + vec3(1.,.89,.83)*(.213*rim + .032*pow(spec, 10.));
      } else if (material < 1.5 || material > 3.5) {
        c += .257*pow(spec,82.) + vec3(.15,.18,.24)*rim;
        c += vec3(.118,.134,.148)*smoothstep(.57,.86,N.y);
      } else {
        c = tint;
      }
      gl_FragColor = vec4(c, material < 0. ? -material : 1.);
    }`;

  function shader(type, source) {
    const result = gl.createShader(type);
    gl.shaderSource(result,source);
    gl.compileShader(result);
    if (!gl.getShaderParameter(result,gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(result));
    }
    return result;
  }

  let meshes, jointLocation, frownLocation, channels;
  function initialize() {
    const program = gl.createProgram();
    gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program));
    }
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    frownLocation = gl.getUniformLocation(program,"frown");
    jointLocation = gl.getUniformLocation(program,"joint");
    channels = ["position","normal","color","kind"].map((name,i) => {
      const loc = gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(loc);
      return { loc, size: i === 3 ? 1 : 3, offset: i*12 };
    });
    function buffer(target, data) {
      const b = gl.createBuffer();
      gl.bindBuffer(target,b);
      gl.bufferData(target,data,gl.STATIC_DRAW);
      return b;
    }
    meshes = Object.entries(model.build()).map(([name,part]) => {
      const hair = fur(name,part);
      return {
        name, count: part.indices.length, strands: hair.length/10,
        vertices: buffer(gl.ARRAY_BUFFER,part.vertices),
        indices: buffer(gl.ELEMENT_ARRAY_BUFFER,part.indices),
        hair: hair.length ? buffer(gl.ARRAY_BUFFER,hair) : null,
      };
    });
  }
  let time = 0, clock = 0, yaw = 0, targetYaw = 0;
  let lookX = 0, lookY = 0, aimX = 0, aimY = 0;
  let action = "", startTime = 0, duration = 0;
  let frame = 0, previous = 0, visible = true, pointerId = null;
  let motion = document.documentElement.classList.contains("motion-on");
  let ready = false, paused = false;

  function render() {
    if (action && time >= startTime+duration) action = "";
    const scene = model.routine(clock);
    const name = motion ? action || scene.action : "";
    const phase = action ? (time-startTime)/duration : scene.phase;
    const pose = model.pose(time, yaw, lookX, lookY, name, phase);
    const { frown, heart, snow } = model.expression(name,phase);
    if (viewer.open && !action && label.textContent !== scene.label) {
      label.textContent = scene.label;
      count.textContent = (scene.index+1)+" / "+model.scenes.length;
    }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(frownLocation,frown);
    function bind(mesh,vertices) {
      gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
      for (const c of channels) gl.vertexAttribPointer(c.loc,c.size,gl.FLOAT,false,40,c.offset);
      gl.uniformMatrix4fv(jointLocation,false,pose[mesh.name]);
    }
    for (const mesh of meshes) {
      bind(mesh,mesh.vertices);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.indices);
      gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0);
    }
    // Base geometry occludes the back of the coat. Only the fine tips need blending.
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    for (const mesh of meshes) {
      if (!mesh.hair) continue;
      bind(mesh,mesh.hair);
      gl.drawArrays(gl.LINES,0,mesh.strands);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    effects.draw(canvas.width,time,heart,snow);
  }

  function resize() {
    const size = Math.min(1024, Math.round(canvas.getBoundingClientRect().width *
      Math.min(2.4,Math.max(1.6,window.devicePixelRatio))));
    if (!size || !ready) return;
    if (canvas.width !== size) {
      canvas.width = canvas.height = size;
      gl.viewport(0,0,size,size);
    }
    render();
  }

  function animate(now) {
    const dt = Math.min(.18,(now-previous)/1000);
    if (dt > 1/32 || pointerId !== null || action) {
      time += dt;
      if (!action && pointerId === null) clock += dt;
      previous = now;
      const damping = 1-Math.exp(-10*dt);
      yaw += (targetYaw-yaw) * (pointerId !== null ? 1 : damping);
      lookX += (aimX-lookX)*damping;
      lookY += (aimY-lookY)*damping;
      render();
    }
    if (!paused || action) frame = requestAnimationFrame(animate);
  }

  function updateLoop() {
    cancelAnimationFrame(frame);
    if (!ready || document.hidden || (!visible && !viewer.open)) return;
    previous = performance.now();
    if (motion && (!paused || action)) frame = requestAnimationFrame(animate);
    else render();
  }

  function play(name) {
    if (!motion) return;
    action = name;
    duration = { wave: 2.1, turn: 1.55, hop: 1.14 }[name];
    startTime = time;
    if (!paused) clock = Math.ceil(clock / model.seconds) * model.seconds;
    updateLoop();
    aimX = aimY = 0;
    targetYaw = name === "turn" ? yaw : Math.round(yaw/(2*Math.PI))*2*Math.PI;
  }

  function selectScene(delta) {
    const index = model.routine(clock).index, length = model.scenes.length;
    const next = (index+delta+length) % length;
    clock = (next+(paused ? (next === 1 ? .79 : .5) : .08))*model.seconds;
    if (paused) time = clock;
    action = "";
    lookX = lookY = aimX = aimY = targetYaw = yaw = 0;
    render();
  }
  strip.querySelector("[data-prev-pose]").addEventListener("click", () => selectScene(-1));
  strip.querySelector("[data-next-pose]").addEventListener("click", () => selectScene(1));
  pause.addEventListener("click", () => {
    paused = !paused;
    pause.setAttribute("aria-pressed",String(paused));
    pause.setAttribute("aria-label",paused ? "继续自动表演" : "暂停自动表演");
    updateLoop();
  });

  function syncMotion() {
    motion = document.documentElement.classList.contains("motion-on");
    strip.hidden = !motion;
    viewer.querySelector(".tricks").hidden = !motion;
    viewer.querySelector(".enable-motion").hidden = motion;
    if (!motion) {
      paused = false;
      pause.setAttribute("aria-pressed","false");
      pause.setAttribute("aria-label","暂停自动表演");
      action = "";
      clock = time = lookX = lookY = aimX = aimY = 0;
    }
    updateLoop();
  }

  function fallback() {
    ready = false;
    updateLoop();
    if (viewer.open) viewer.close();
    openButton.hidden = true;
    button.classList.remove("is-3d");
    canvas.remove();
    effects.canvas.remove();
  }

  function start() {
    try {
      initialize();
      ready = true;
      button.prepend(canvas,effects.canvas);
      resize();
      if (gl.isContextLost()) return fallback();
      button.classList.add("is-3d");
      openButton.hidden = !viewer.showModal;
      syncMotion();
    } catch (error) {
      fallback();
      console.warn("3D mascot unavailable",error);
    }
  }

  // The small and expanded views share the same model, pose and graphics context.
  openButton.addEventListener("click", () => {
    viewer.showModal();
    stage.prepend(canvas,effects.canvas);
    aimX = aimY = 0;
    resize();
    updateLoop();
  });
  viewer.querySelector(".close-model").addEventListener("click", () => viewer.close());
  viewer.querySelector(".enable-motion").addEventListener("click", () => {
    document.querySelector(".motion-toggle").click();
    stage.focus();
  });
  viewer.addEventListener("click", event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener("close", () => {
    if (ready) button.prepend(canvas,effects.canvas);
    targetYaw = yaw = aimX = aimY = 0;
    action = "";
    resize();
    updateLoop();
  });
  viewer.querySelectorAll("[data-trick]").forEach(control => {
    control.addEventListener("click", () => play(control.dataset.trick));
  });

  function follow(event) {
    if (!ready || !motion || pointerId !== null || event.pointerType !== "mouse") return;
    const box = canvas.getBoundingClientRect();
    const clamp = value => Math.max(-1,Math.min(1,value));
    aimX = clamp((event.clientX-box.left)/box.width-.5);
    aimY = clamp((event.clientY-box.top)/box.height-.4);
  }
  for (const area of [document.querySelector(".hero"),stage]) {
    area.addEventListener("pointermove", follow);
    area.addEventListener("pointerleave", () => { aimX = aimY = 0; });
  }

  for (const control of [button,stage]) {
    let origin, initial, dragged = false;
    control.addEventListener("pointerdown", event => {
      if (!ready || !event.isPrimary || event.button !== 0) return;
      pointerId = event.pointerId;
      origin = event.clientX;
      initial = yaw;
      dragged = false;
      control.setPointerCapture(pointerId);
    });
    control.addEventListener("pointermove", event => {
      if (event.pointerId !== pointerId) return;
      const dx = event.clientX-origin;
      if (!dragged && Math.abs(dx) < 5) return;
      dragged = true;
      targetYaw = yaw = initial + dx*2*Math.PI/control.offsetWidth;
      if (!motion || paused) render();
    });
    control.addEventListener("lostpointercapture", () => {
      pointerId = null;
      if (control === button && motion && !paused) targetYaw = Math.round(yaw/(2*Math.PI))*2*Math.PI;
    });
    control.addEventListener("click", event => {
      if (!ready) return;
      if (dragged && event.detail) event.stopImmediatePropagation();
      else play("wave");
      dragged = false;
    }, true);
    control.addEventListener("keydown", event => {
      if (!ready || !["ArrowLeft","ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      targetYaw += event.key === "ArrowLeft" ? -.45 : .45;
      if (!motion || paused) {
        yaw = targetYaw;
        render();
      }
    });
  }

  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    fallback();
  });
  canvas.addEventListener("webglcontextrestored",start);
  document.addEventListener("visibilitychange",updateLoop);
  new MutationObserver(syncMotion).observe(document.documentElement, {
    attributes: true, attributeFilter: ["class"],
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateLoop();
  }).observe(button);
  new ResizeObserver(resize).observe(canvas);
  start();
})();
