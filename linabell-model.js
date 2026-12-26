// Articulated plush model, based on the six supplied pose references.
// The rest pose faces +Z. Each moving part has its own local frame at the joint.
(function () {
  "use strict";
  const { sin, cos, PI, sqrt, abs, max, min, exp } = Math;
  const tau = 2 * PI;
  const clamp = v => min(1, max(0, v));
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * clamp(t));
  const tint = (a, k) => a.map(v => v * k);
  const add = (a, b) => a.map((x, i) => x + b[i]);
  const sub = (a, b) => a.map((x, i) => x - b[i]);
  const cross = ([x, y, z], [a, b, c]) => [y*c-z*b, z*a-x*c, x*b-y*a];
  const unit = a => tint(a, 1 / (Math.hypot(...a) || 1));
  const rgb = hex => [hex >> 16, (hex >> 8) & 255, hex & 255].map(c => c / 255);
  const rose = rgb(0xf5b4aa), peach = rgb(0xffcabc), cream = rgb(0xfff3e6);
  const pink = rgb(0xee9c9d), dark = rgb(0x291d43);
  const violet = rgb(0xc597cd), gold = rgb(0xf2ac4c), white = [1,1,1];
  const plush = 0, velvet = 2, shine = 3;

  // Rigid transforms in column-major order, shared by modelling and posing.
  function frame([x, y, z] = [0, 0, 0], pitch = 0, yaw = 0, roll = 0) {
    const a = cos(pitch), b = sin(pitch), c = cos(yaw), d = sin(yaw);
    const e = cos(roll), f = sin(roll);
    return [
      c*e + d*b*f, a*f, c*b*f - d*e, 0,
      d*b*e - c*f, a*e, d*f + c*b*e, 0,
      d*a, -b, c*a, 0,
      x, y, z, 1,
    ];
  }

  function compose(parent, local) {
    const out = new Float32Array(16);
    for (let i = 0; i < 16; i += 4) {
      for (let j = 0; j < 4; j++) {
        out[i+j] = parent[j]*local[i] + parent[4+j]*local[i+1] +
          parent[8+j]*local[i+2] + parent[12+j]*local[i+3];
      }
    }
    return out;
  }

  function transform(m, [x,y,z]) {
    return [0,1,2].map(i => m[i]*x + m[i+4]*y + m[i+8]*z + m[i+12]);
  }

  function build() {
    const parts = {};
    let part;
    function joint(name) {
      part = parts[name] = { vertices: [], indices: [] };
    }

    // Surfaces wrap around u. At each sample store position, smooth normal, albedo and material.
    function surface(cols, rows, position, color, material = plush) {
      const start = part.vertices.length / 10;
      const points = [];
      for (let j = 0; j <= rows; j++) {
        points.push(Array.from({length: cols}, (_, i) => position(tau*i/cols, j/rows)));
      }
      for (let j = 0; j <= rows; j++) {
        for (let i = 0; i < cols; i++) {
          const next = (i+1) % cols, prev = (i+cols-1) % cols;
          const p = points[j][i];
          const row = points[max(1, min(rows-1, j))];
          const du = sub(row[next], row[prev]);
          const dv = sub(points[min(rows,j+1)][i], points[max(0,j-1)][i]);
          const n = unit(cross(du,dv));
          const shade = typeof color === "function" ? color(...p, j/rows, tau*i/cols) : color;
          part.vertices.push(...p, ...n, ...shade, material);
          if (j === rows) continue;
          const a = start+j*cols+i, b = start+j*cols+next;
          part.indices.push(a,b,a+cols,b,b+cols,a+cols);
        }
      }
    }

    function ball(center, radii, color, material = plush, roll = 0, detail = 16, yaw = 0) {
      const m = frame(center, 0, yaw, roll);
      surface(detail, detail/2, (u,t) => {
        const r = sin(t*PI);
        return transform(m, [radii[0]*sin(u)*r, -radii[1]*cos(t*PI), radii[2]*cos(u)*r]);
      }, color, material);
    }

    // Sweep elliptical sections along a centreline. Used for tufts, limbs, the tail and embroidery.
    function sweep(path, radius, color, material = plush, cols = 12, rows = 10) {
      const rings = [];
      for (let i = 0; i <= rows; i++) {
        const t = i/rows;
        const tangent = unit(sub(path(min(1,t+.001)), path(max(0,t-.001))));
        const side = unit(cross(tangent, [0,0,1]));
        const normal = cross(side,tangent);
        const [w,h] = radius(t);
        rings.push({ center: path(t), a: tint(side,w), b: tint(normal,h) });
      }
      surface(cols, rows, (u,t) => {
        const { center, a, b } = rings[Math.round(t*rows)];
        return add(center, add(tint(a,sin(u)), tint(b,cos(u))));
      }, color, material);
    }

    // Smooth weight for the sculpted cheeks and the painted markings.
    const bell = v => exp(-v*v);
    const oval = (x,y) => 1-x*x-y*y;
    const soft = v => Math.pow(max(0,sin(PI*v)),.52);

    joint("body");
    surface(68,46,(u,t) => {
      const y = -cos(PI*t);
      const r = sin(PI*t)*(1-.28*y);
      return [.826*r*sin(u), 1.03+.98*y, .653*r*cos(u)-.06];
    }, (x,y,z) => {
      const bib = oval(x/(.547-.115*(y-1)),(y-1.08)/.81);
      const base = mix(rose,cream,z > 0 ? .5+8*bib : 0);
      return tint(base, 1-.30*clamp((y-1.04)*2.1) - .17*clamp((.57-y)*2.5));
    });

    // A plumed brush curling around the hip, with the tip resting next to the feet.
    joint("tail");
    sweep(t => [
      -2.379*t-.108*sin(tau*t),
      .12+.38*sin(PI*t)-.40*t*t-.104*bell((t-.88)/.17),
      -.58*sin(PI*t)+.945*t*t-.368*t**8
    ], t => {
      const r = (.435+.61*t)*soft(t)*(1-.54*clamp((t-.726)*3.65));
      return [r, r*.94];
    }, (x,y,z,t,u) => {
      const edge = t-.705 + .029*cos(7*u)+.009*sin(12*u);
      return tint(mix(rose,cream,edge*55+.5),.81+.19*clamp(t*1.6)-.12*clamp(-y*2));
    }, plush, 52, 60);

    function pawPads(size, depth) {
      // One broad pad with two small lobes and three toe beans.
      const pad = (x,y,z,w,h,roll) => ball([size*x,size*y,depth+size*z],
        [size*w,size*h,size*.071], pink,velvet,roll,20);
      pad(0,-.14,0,.384,.352,0);
      for (const s of [-1,1]) {
        pad(s*.28,-.26,-.039,.20,.20,0);
        pad(s*.52,.295,-.14,.145,.208,-s*.43);
      }
      pad(0,.544,-.092,.156,.204,0);
    }

    for (const s of [-1,1]) {
      joint("leg"+s);
      ball([-s*.215,.026,-.472],[.407,.396,.617],(x,y,z) =>
        tint(rose, .94+.10*y+.09*z),plush,0,36,s*.315);
      ball([0,0,0],[.432,.504,.282],(x,y) =>
        tint(cream,1-.12*clamp(-y*2.6)),plush,0,40);
      pawPads(.452,.278);

      // Align each section between two joints, so the mittens can twist independently.
      for (const limb of ["arm","forearm"]) {
        joint(limb+s);
        surface(28,24,(u,t) => {
          const r = .279*sin(PI*t)**.7;
          return [r*sin(u), .5-.815*cos(PI*t), r*cos(u)];
        }, (x,y) => tint(rose,.93+.06*y));
      }
      joint("paw"+s);
      ball([0,-.055,-.096],[.372,.354,.263],rose,plush,0,32);
      ball([0,.051,.008],[.365,.354,.304],cream,plush,0,32);
      for (let i = -1; i <= 1; i++) {
        ball([.174*i,.247-.056*abs(i),.072],[.155,.165,.194],cream,plush,-.15*i,20);
      }
      pawPads(.35,.303);
    }

    joint("head");
    // A rounded forehead over a pair of broad cheeks and a raised, cream velvet muzzle.
    const cheek = y => 1.545*(1-.078*y+.072*bell((y+.42)/.37));
    const muzzle = (x,y) => .319*bell(x/.566)*bell((y+.572)/.499);
    const faceZ = (x,y) => 1.153*sqrt(max(0,oval(x/cheek(y),y/1.302)))+muzzle(x,y);
    surface(154,108,(angle,t) => {
      const u = angle-.47*sin(angle);
      const y = -1.302*cos(PI*t), r = sin(PI*t);
      const x = cheek(y)*sin(u)*r;
      return [x,y,1.153*r*cos(u)+muzzle(x,y)*clamp(3*cos(u))];
    }, (x,y,z) => {
      const a = abs(x);
      const mask = oval((a-.727-.112*y)/(.502-.106*y),(y-.084)/.605);
      const chin = oval(x/.618,(y+.615)/.496);
      const join = .135*clamp(1-abs(mask-chin)/.54)**2;
      const base = mix(rose,cream,z>0 ? .5+(max(mask,chin)+join)*3.85 : 0);
      const blush = z>.34 ? bell((a-.995)/.253)*bell((y+.424)/.17) : 0;
      const shadow = z>0 ? .19*bell((x-1.04)/.427)*bell((y-.827)/.417)
        + .19*bell((a-.576)/.255)*bell((y+.102)/.234)
        + .16*bell(x/.209)*bell((y+.504)/.158) : 0;
      return tint(mix(base,pink,.48*blush),1-shadow-.09*clamp(-y-.41));
    });
    const thread = rgb(0x875953);
    // The embroidered double smile stays on the muzzle while the mouth opens beneath it.
    function seam(path,width) {
      sweep(t => {
        const [x,y] = path(t);
        return [x,y,faceZ(x,y)+.021];
      }, t => [1,1].map(() => width*(1-.51*t*t)),thread,velvet,10,20);
    }
    seam(t => [0,-.465-t*.15],.021);
    for (const s of [-1,1]) {
      seam(t => [s*.293*t,-.605-.103*sin(PI*t)+.029*t],.020);
    }
    surface(42,26,(u,t) => {
      const h = -cos(t*PI), r = sin(t*PI);
      return [.198*sin(u)*r*(1+.161*h),-.414+.132*h,1.411+.121*cos(u)*r];
    }, (x,y) => mix(rgb(0xe27e78),rgb(0xffb39e),.58+3*(y+.42)),velvet);

    joint("mouth");
    // Local Y runs down from the centre of the top lip to the lower lip.
    surface(48,28,(u,t) => {
      const h = -cos(t*PI), r = sin(t*PI);
      const x = .204*sin(u)*r*(1+.215*h);
      return [x, .182*(h-1)-.046*(x/.204)**2, .032*cos(u)*r-.056*(x/.204)**2];
    }, (x,y) => mix(rgb(0x9b4d59),rgb(0xff97a1),clamp((-y-.136-1.17*x*x)*38)),velvet);

    for (const s of [-1,1]) {
      joint("eye"+s);
      // Round, dark glass bead eyes with navy edges. Material 4/5 selects the eyelid side.
      surface(48,32,(u,t) => {
        const r = sin(PI*t);
        return [.203*sin(u)*r,-.21*cos(PI*t),.129*cos(u)*r];
      }, (x,y) => {
        const iris = mix(rgb(0x212145),rgb(0x45649e),.41-3.64*y);
        const edge = oval(x/.194,y/.198);
        const pupil = oval((x+.006*s)/.154,(y-.012)/.157);
        return mix(mix(dark,iris,edge*8),rgb(0x16162e),.56+pupil*8);
      },s<0 ? 4 : 5);
      ball([-.049,.068,.118],[.033,.035,.013],white,shine,0,16);
      ball([.036,.039,.128],[.013,.014,.008],white,shine,0,12);
      for (let i = 0; i < 3; i++) {
        sweep(t => [s*(.142+.131*t-.026*i),.06+i*.048+t*t*(.065+.022*i),
          .025-.025*t], t => [.019*(1-t*t),.014*(1-t*t)],dark,velvet,10,12);
      }
      joint("closed"+s);
      sweep(t => [s*(.423*t-.198),.099*sin(t*PI)-.024,.065-.029*(2*t-1)**2],
        t => [.047*soft(t),.032*soft(t)],rgb(0x222347),velvet,12,24);
      for (let i = 0; i < 2; i++) {
        sweep(t => [s*(.145+.149*t-.026*i),.01+i*.036+.076*t*t,.027],
          t => [.019*(1-t*t),.014*(1-t*t)],dark,velvet,8,10);
      }

      joint("ear"+s);
      // The folded plush rim frames a recessed blush-pink inner ear.
      surface(78,58,(u,t) => {
        const r = Math.pow(max(0,sin(PI*t)),.54);
        const p = sin(u), q = cos(u);
        const x = s*(.295+.596*t-.213*sin(PI*t)) + .943*r*(1.247-.761*t)*p;
        const rim = q > 0 ? .233*bell((p*p-.63)/.324) : 0;
        const fold = .14*bell((t-.91)/.072)*max(0,q);
        return [x,2.03*t, r*(.269*q+rim)+fold-.135*t];
      }, (x,y,z,t,u) => {
        if (cos(u)<=0) return rose;
        const p = s*sin(u), edge = abs(p)+.183*(2*t-1)**2;
        const inner = mix(rgb(0xce807d),peach,.715-.5*edge-.23*t);
        const rim = mix(rose,peach,.59*clamp((.9-edge)*6));
        return mix(inner,rim,max((edge-.69)*11,(t-.835)*19));
      });
      if (s === 1) {
        const center = [.281,.826,.571];
        for (let i = 0; i < 5; i++) {
          const angle = i*tau/5+.275;
          const petal = frame(center,-.127,.246,angle);
          surface(28,22, (u,t) => {
            const r = soft(t), w = .209*r*(.725+.502*t);
            return transform(petal,[w*sin(u),.591*t,
              .147*r*cos(u)+.105*t*t+.058*t*sin(u)**2-.028*bell(sin(u)/.24)*r]);
          }, (x,y,z,t,u) => mix(violet,rgb(0xf2ccf5),
            .126+.642*t+.131*cos(u)-.094*bell(sin(u)/.21)),velvet);
        }
        ball(add(center,[.017,0,.161]),[.128,.13,.111],gold,velvet,0,22);
      }
    }
    for (const part of Object.values(parts)) {
      part.vertices = new Float32Array(part.vertices);
      part.indices = new Uint16Array(part.indices);
    }
    return parts;
  }

  const camera = { scale: .34, center: 2.54, tilt: .074, perspective: .024 };
  const scenes = [
    ["pounce","双爪出击"], ["heart","歪头画心"], ["press","贴贴爪爪"],
    ["laugh","捧脸大笑"], ["snow","抬头看雪"], ["roll","倒着探头"],
  ];
  const seconds = 4;
  const ease = t => .5-.5*cos(PI*clamp(t));
  const ramp = (t,start,end) => ease((t-start)/(end-start));
  const scaleBy = (m,x,y=x,z=x) => {
    for (let j=0; j<3; j++) {
      m[j] *= x;
      m[j+4] *= y;
      m[j+8] *= z;
    }
    return m;
  };

  function routine(time) {
    const slot = time / seconds;
    const index = Math.floor(slot) % scenes.length;
    const [action,label] = scenes[index];
    return { index, action, label, phase: slot-Math.floor(slot) };
  }

  function expression(action,p) {
    const weight = ramp(p,0,.21) * ramp(p,1,.81);
    return {
      weight,
      frown: action === "pounce" ? weight : 0,
      heart: action === "heart" ? ramp(p,.19,.69) : 0,
      snow: action === "snow" ? ramp(p,0,.21) : action === "roll" ? ramp(p,1,.73) : 0,
    };
  }

  // Local Y is the axis of the stuffed sleeve. Align both ends to the moving joints.
  function sleeve(a,b) {
    const y = sub(b,a);
    const x = unit(cross(y,abs(y[2]) > .8*Math.hypot(...y) ? [0,1,0] : [0,0,1]));
    const z = unit(cross(x,y));
    return [...x,0,...y,0,...z,0,...a,1];
  }

  function pose(t, yaw, lookX, lookY, action, phase) {
    const { weight, heart } = expression(action,phase);
    const beat = phase*tau;
    const pounce = action === "pounce" ? weight : 0;
    const draw = action === "heart" ? weight : 0;
    const press = action === "press" ? weight : 0;
    const laugh = action === "laugh" ? weight : 0;
    const snow = action === "snow" ? weight : 0;
    const roll = action === "roll" ? weight : 0;
    const wave = action === "wave" ? weight : 0;
    const flight = (phase-.12)/.54;
    const hop = action === "hop" ? max(0,4*flight*(1-flight)) : 0;
    const crouch = action === "hop"
      ? .09*max(0,1-abs(phase-.08)/.08) + .10*max(0,1-abs(phase-.72)/.13) : 0;
    const turn = action === "turn" ? (1-cos(PI*phase))*PI : 0;
    const flip = action === "roll" ? PI*(ramp(phase,.02,.32)+ramp(phase,.72,.99)) : 0;
    const giggle = laugh*sin(beat*5);
    const breath = .026*sin(t*2.38)-crouch+.038*giggle;
    const push = pounce*(.5-.5*cos(beat*3));
    const focus = 1-.85*(pounce+draw+press+laugh+snow+roll);
    // Tumble about the centre of the character, pulling back as the ears sweep sideways.
    const distance = 1-.211*abs(sin(flip))-.04*roll;
    const pivot = scaleBy(frame([.13*(1-roll)-.074*draw,2.52+.44*hop,0],0,0,-flip),distance);
    const root = compose(pivot,frame([0,-2.495,0],0,yaw+turn-.044));
    const body = compose(root,frame([.107*draw,breath,.105*push],0,0,.017*sin(1.8*t)));
    const head = compose(body,frame(
      [.072*draw,2.635-.08*pounce+.035*giggle,.08+.112*press+.095*roll],
      -.023+.033*sin(1.9*t)+lookY*.123*focus-.107*hop+.17*pounce-.285*laugh
        -.148*snow+.064*roll+.046*giggle,
      .044+.055*sin(t*.93)+lookX*.324*focus-.129*draw+.262*snow*sin(beat),
      .045+.039*sin(1.32*t)-.059*lookX*focus-.312*draw+.178*laugh
        -.045*press-.058*pounce+.072*roll*sin(beat*2)-.114*wave,
    ));
    const tail = compose(root,frame(
      [0,.71,-.371],.035*sin(t*2),-.08+.157*sin(t*2.08),-.038*sin(t*2.24)-.077*wave,
    ));
    const pose = { body, head, tail };
    const joy = laugh*(.925+.075*sin(beat*5));
    const mouth = frame([0,-.622,1.357]);
    mouth[5] = joy;
    mouth[6] = .738*joy;
    mouth[14] -= .226*(1-laugh);
    pose.mouth = compose(head,mouth);
    const blink = 1-min(1,15*abs((t+.55)%3.91-1.93)**1.24);
    const shut = max(blink,laugh);
    for (const s of [-1,1]) {
      const twitch = .092*max(0,cos(t*1.72+s))**22*sin(t*19)*(1-hop)*(1-.75*draw);
      pose["ear"+s] = compose(head,frame([s*.765,.13,-.022],0,0,
        s*(twitch-.17*hop-.081*pounce+.047*giggle-.025*draw)));
      const eyeCenter = [s*.578,-.121,1.141];
      const eye = frame(add(eyeCenter,[0,0,-.217*shut]),0,s*.398);
      pose["eye"+s] = compose(head,scaleBy(eye,1-.051*pounce,1-.957*shut-.03*pounce,1));
      const lid = frame(add(eyeCenter,[0,0,-.168*(1-shut)]),0,s*.398);
      pose["closed"+s] = compose(head,scaleBy(lid,1,.22+.78*shut,1));
      pose["leg"+s] = compose(root,frame(
        [s*.841,.511+.021*sin(2*t+s)+.11*hop,.614],
        -.14+.035*sin(2*t+s)-.285*hop,s*.318,-s*(.264+.17*hop),
      ));

      // Targets include palm pitch, yaw and roll. Turn the pads inwards when cupping the face.
      const left = s < 0;
      let hand = [s*.393,.876+.033*sin(2*t+s),.861,1.024,-s*.815,-s*.243];
      const reach = (amount,x,y,z,pitch,yaw,roll) => {
        if (amount) hand = mix(hand,[s*x,y,z,pitch,s*yaw,s*roll],amount);
      };
      reach(left ? wave : 0,1.471+.186*sin(beat*4),2.043+.086*cos(beat*4),
        1.088,-.048,.073,-.347*sin(beat*4));
      reach(hop,1.18,1.294,.869,.343,.483,-.613);
      reach(pounce,1.322+.083*push,2.164+.106*push-s*.107,1.156+.435*push,
        -.034,.081,-.395+.13*push);
      if (draw && left) {
        const [x,y] = window.mascotHeartPoint(heart);
        // The top left of the paw draws on the glass, then pulls back to reveal the heart.
        const back = ramp(phase,.67,.787);
        reach(draw,1.686-(x-.14)*4.063-.35*back,2.42-(y-.44)*4.063-.694*back,
          1.188,-.081,-.147,-.161);
      }
      reach(left ? snow : snow+draw,1.337,1.018+.103*sin(beat+s),.542,.935,1.18,-.413);
      reach(press,1.14+.054*cos(beat*2),1.944+.058*sin(beat*2+s),1.195+.12*cos(beat*3),
        -.064,-.063,-.083);
      reach(laugh,.996,2.12+.192*s+.05*giggle,1.038,-.526,-1.65,.417);
      reach(roll,.931+.038*sin(beat*3),1.812+.052*sin(beat*3+s),1.028,-.48,-1.691,.431);

      const shoulder = [s*.566,1.436,.147];
      const wrist = hand.slice(0,3);
      const raised = clamp((hand[1]-.885)/1.16);
      const elbow = add(mix(shoulder,wrist,.497),
        [s*(.225-.074*raised),-.106-.352*raised,.072-.11*raised]);
      pose["arm"+s] = compose(body,sleeve(shoulder,elbow));
      pose["forearm"+s] = compose(body,sleeve(elbow,wrist));
      const paw = frame(wrist,hand[3],hand[4],hand[5]);
      pose["paw"+s] = compose(body,scaleBy(paw,.889+.272*raised+.136*push));
    }
    return pose;
  }

  window.LinaBellModel = { build, pose, camera, routine, expression, scenes, seconds };
})();
