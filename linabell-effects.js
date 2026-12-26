(function () {
  "use strict";

  // Trace from the notch around the left lobe. The paw and the glass stroke share this path.
  const curves = [
    [.14, .41, .103, .34, .044, .367, .044, .422],
    [.044, .422, .044, .475, .098, .516, .14, .555],
    [.14, .555, .182, .516, .237, .475, .237, .422],
    [.237, .422, .237, .367, .177, .34, .14, .41],
  ];
  function heartPoint(progress) {
    const p = Math.max(0, Math.min(1, progress)) * curves.length;
    const i = Math.min(Math.floor(p), curves.length - 1);
    const t = p - i, u = 1 - t;
    const [x0, y0, x1, y1, x2, y2, x3, y3] = curves[i];
    const cubic = (a, b, c, d) => u*u*u*a + 3*u*u*t*b + 3*u*t*t*c + t*t*t*d;
    return [cubic(x0, x1, x2, x3), cubic(y0, y1, y2, y3)];
  }
  window.mascotHeartPoint = heartPoint;
  const trail = Array.from({ length: 128 }, (_, i) => heartPoint(i / 128));

  window.createMascotEffects = function () {
    const canvas = document.createElement("canvas");
    canvas.height = canvas.width;
    canvas.className = "mascot-effects";
    canvas.setAttribute("aria-hidden", "true");
    const ctx = canvas.getContext("2d");
    let painted = false;

    function stroke(color, width) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }

    function glint(x, y, radius, angle, rays = 2) {
      ctx.beginPath();
      for (let i = 0; i < rays; i++) {
        const a = angle + Math.PI * i / rays;
        const dx = radius * Math.cos(a), dy = radius * Math.sin(a);
        ctx.moveTo(x - dx, y - dy);
        ctx.lineTo(x + dx, y + dy);
      }
      stroke(rays === 3 ? "#a4bbeb66" : "#f764a291", radius * .4);
      stroke("#fff", radius * .22);
    }

    function trace(progress) {
      ctx.beginPath();
      ctx.moveTo(...trail[0]);
      for (let i = 1; i < progress * trail.length; i++) ctx.lineTo(...trail[i]);
      ctx.lineTo(...heartPoint(progress));
    }

    function drawHeart(time, progress) {
      // Lift the completed sketch away from the paw, like a floating bubble.
      const float = Math.min(1, Math.max(0, (progress-.948)/.052));
      const scale = .724 + .276*float;
      ctx.save();
      ctx.translate(.155-.015*float,.458-.016*float);
      ctx.scale(scale,scale);
      ctx.translate(-.14,-.442);
      trace(progress);
      if (progress >= 1) {
        ctx.closePath();
        ctx.fillStyle = "#ff90bc33";
        ctx.fill();
      }
      stroke("#ff87bd42", .023);
      stroke("#dc3e8299", .015);
      stroke("#ff94bde6", .011);
      ctx.translate(-.0015, -.0026);
      trace(progress);
      stroke("#fff6f9dd", .003);
      ctx.translate(.0015, .0026);
      if (progress < 1) glint(...heartPoint(progress), .018, time * 2);
      if (progress > .92) {
        const r = .011 + .004 * Math.sin(5 * time);
        glint(.063, .377, r, .1);
        glint(.23, .46, .021 - r, -.2);
      }
      ctx.restore();
    }

    function drawSnow(time, amount) {
      for (let i = 0; i < 68; i++) {
        const y = (i * .618 + time * (.063 + i % 7 * .015)) % 1;
        const x = (i * .397) % 1 + .042 * Math.sin(time * 1.6 + i);
        const edge = Math.min(x, y, 1 - x, 1 - y);
        if (edge < .02) continue;
        const fade = Math.min(1, (edge - .02) * 8);
        ctx.globalAlpha = amount * fade * Math.min(.96, .14 + 2.6 * Math.abs(x - .5));
        if (i % 5 === 0) glint(x, y, .012 + i % 3 * .002, time + i, 3);
        else {
          ctx.beginPath();
          ctx.arc(x, y, .003 + (i % 4) * .0015, 0, Math.PI * 2);
          stroke("#9baddc47", .0027);
          ctx.fillStyle = "#fff";
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    function draw(size, time, heart, snow) {
      if (!painted && !heart && !snow) return;
      if (canvas.width !== size || canvas.height !== size) canvas.width = canvas.height = size;
      else ctx.clearRect(0, 0, 1, 1);
      ctx.setTransform(size, 0, 0, size, 0, 0);
      ctx.lineCap = ctx.lineJoin = "round";
      if (snow > 0) drawSnow(time, snow);
      if (heart > 0) drawHeart(time, heart);
      painted = heart > 0 || snow > 0;
    }
    return { canvas, draw };
  };
})();
