(() => {
  "use strict";

  function layer(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas.getContext("2d");
  }

  function pixelDemo(ctx, art) {
    const { width, height } = ctx.canvas;
    const small = layer(Math.ceil(width / 2), Math.ceil(height / 2));
    small.imageSmoothingQuality = "high";
    ctx.imageSmoothingEnabled = false;
    return size => {
      if (size === 1) return ctx.drawImage(art, 0, 0, width, height);
      const w = Math.round(width / size), h = Math.round(height / size);
      small.drawImage(art, 0, 0, w, h);
      ctx.drawImage(small.canvas, 0, 0, w, h, 0, 0, width, height);
    };
  }

  // Separable Sobel without pixel readback: local file:// images can taint a canvas.
  function sobel(art, width, height) {
    const gray = layer(width, height), smooth = layer(width, height);
    const gradient = layer(width, height), ink = layer(width, height);
    gray.drawImage(art, 0, 0, width, height);
    gray.globalCompositeOperation = "saturation";
    gray.fillRect(0, 0, width, height); // Black has zero saturation, retaining only luminance.

    ink.globalCompositeOperation = "lighter";
    for (const [x, y] of [[1, 0], [0, 1]]) {
      // Two half-opacity blends give weights [1, 2, 1] / 4 across the perpendicular axis.
      smooth.globalAlpha = 1;
      smooth.drawImage(gray.canvas, -y, -x);
      smooth.globalAlpha = .5;
      smooth.drawImage(gray.canvas, y, x);
      smooth.drawImage(gray.canvas, 0, 0);

      // Absolute central difference, accumulating |Gx| + |Gy|.
      gradient.globalCompositeOperation = "source-over";
      gradient.drawImage(smooth.canvas, -x, -y);
      gradient.globalCompositeOperation = "difference";
      gradient.drawImage(smooth.canvas, x, y);
      ink.drawImage(gradient.canvas, 0, 0);
    }

    // Invert, suppress paper grain, deepen the contours and tint the ink.
    function wash(mode, color) {
      ink.globalCompositeOperation = mode;
      ink.fillStyle = color;
      ink.fillRect(0, 0, width, height);
    }
    wash("difference", "#fff");
    wash("lighter", "#121212");
    ink.globalCompositeOperation = "multiply";
    for (let i = 0; i < 3; i++) ink.drawImage(ink.canvas, 0, 0);
    wash("screen", "#743759");
    ink.strokeStyle = "#fff";
    ink.lineWidth = 2;
    ink.strokeRect(0, 0, width, height);
    return ink.canvas;
  }

  function edgeDemo(ctx, art) {
    const { width, height } = ctx.canvas;
    const edges = sobel(art, width, height);
    return percent => {
      const span = Math.round(width * percent / 100);
      const split = width - span;
      if (split) ctx.drawImage(art, 0, 0, width, height);
      if (span) ctx.drawImage(edges, split, 0, span, height, split, 0, span, height);
      if (split && span) {
        ctx.fillStyle = "#fffe";
        ctx.fillRect(split - 3, 0, 6, height);
        ctx.fillStyle = "#8e5082";
        ctx.fillRect(split - 1, 0, 2, height);
      }
    };
  }

  function loopDemo(art, range, output) {
    const angle = document.getElementById("programming-angle");
    function update() {
      const count = Number(range.value);
      const step = 360 / count;
      const petals = [];
      for (let i = 0; i < count; i++) {
        const petal = document.createElement("span");
        petal.style.transform = "rotate(" + i * step + "deg)";
        petals.push(petal);
      }
      art.replaceChildren(...petals);
      art.parentElement.setAttribute("aria-label", "循环" + count + "次，画出" + count + "片花瓣");
      angle.textContent = "360° ÷ " + count + (Number.isInteger(step) ? " = " + step : " ≈ " + step.toFixed(1)) + "°";
      output.value = count + " 次";
      range.setAttribute("aria-valuetext", output.value);
    }
    range.addEventListener("input", update);
    update();
  }

  function setup(figure) {
    const name = figure.dataset.demo;
    const art = document.getElementById(name + "-art");
    const range = document.getElementById(name + "-range");
    const output = document.getElementById(name + "-value");
    if (!art || !range || !output) return;
    if (name === "programming") return loopDemo(art, range, output);
    const canvas = figure.querySelector("canvas");
    if (!canvas) return;

    const media = name === "media";
    let draw, frame;
    function fallback() {
      canvas.hidden = true;
      range.disabled = true;
    }
    function paint() {
      frame = 0;
      if (!art.complete) return;
      if (!art.naturalWidth) return fallback();
      try {
        if (!draw) draw = (media ? pixelDemo : edgeDemo)(canvas.getContext("2d"), art);
        draw(Number(range.value));
      } catch {
        fallback(); // The original illustration stays visible underneath.
      }
    }
    function update() {
      output.value = range.value + (media ? " px" : "%");
      range.setAttribute("aria-valuetext", output.value);
      if (!frame) frame = requestAnimationFrame(paint);
    }
    range.addEventListener("input", update);
    if (!art.complete) {
      art.addEventListener("load", update, { once: true });
      art.addEventListener("error", fallback, { once: true });
      art.loading = "eager";
    }
    update();
  }

  const observer = "IntersectionObserver" in window && new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      setup(entry.target);
    }
  });
  for (const figure of document.querySelectorAll(".course-figure[data-demo]")) {
    if (observer) observer.observe(figure);
    else setup(figure);
  }
})();
