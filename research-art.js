// Small, schematic illustrations, independent of the papers' experimental results.
window.ResearchArt = (() => {
  const flower = '<g transform="translate(60 30)">' +
    Array.from({length: 8}, (_, i) => '<ellipse rx="6" ry="11" cy="-10" fill="' +
      (i % 2 ? '#f09aad' : '#f6b0c2') + '" transform="rotate(' + i * 45 + ')"/>').join("") +
    '<circle r="8" fill="#f6ca62"/><circle cx="-2" cy="-2" r="3" fill="#ffeaa5"/></g>';
  const scan = '<path stroke="#5e9d85" fill="none" stroke-width="3" d="M60 31q-6 15 2 38"/>' +
    '<path fill="#8bb7a1" d="M61 63Q42 63 40 49Q55 48 61 63M61 58Q64 43 81 46Q76 59 61 58"/>' +
    flower + '<path d="M32 21V8h13m30 0h13v13m0 18v13H75m-30 0H32V39" fill="none" stroke-width="2" stroke="#885592"/>' +
    '<path class="scan-beam" d="M33 10h54" stroke="#9e467b" stroke-width="2"/>';
  const town = '<rect width="120" height="70" fill="#c6dfb7"/>' +
    '<path stroke="#99c5dd" stroke-width="12" d="M0 26Q40 7 53 46T127 49" fill="none"/>' +
    '<path d="M40 -5 24 77M-8 52 127 9" stroke="#fff8de" stroke-width="5" fill="none"/>' +
    '<path d="M7 5h18v11H7zM46 6h17v10H46zM5 57h13v9H5zM92 37h21v12H92z" fill="#b6756b" stroke="#fff3d9" stroke-width="2"/>';
  const land = '<path fill="#b9a4da" d="M10 60 46 16 78 60Z"/><path fill="#9a82ba" d="M50 60 80 26 111 60Z"/><circle cx="83" cy="12" r="8" fill="#f5c879"/>';
  const network = [[18,18],[18,52],[58,9],[58,35],[58,61],[100,35]];
  const nodes = network.map(([x,y],i) => '<circle class="neuron" cx="'+x+'" cy="'+y+'" r="6.5" style="--i:'+i+'"/>').join("");
  const points = [[13,15],[27,18],[22,32],[42,25],[35,11],[24,46],[42,53],[28,60]];
  const clusters = [0,1].map(i => '<g class="cluster group-'+i+'" fill="'+(i ? '#d56187' : '#459b93')+'">' +
    points.map(([x,y]) => '<circle cx="'+(x + i*64)+'" cy="'+(i ? 70-y : y)+'" r="4"/>').join("") + '</g>').join("");
  const topics = {
    all: ["选择研究方向，查看示意图与相关论文。", scan],
    vision: ["计算机怎样在一张图片里找到花朵？", scan],
    learning: ["模型从样本中学习，把输入特征用于预测。", '<path d="M18 18 58 9 100 35 58 61 18 52 58 35 18 18 58 61M18 52 58 9M58 35H100" stroke="#c2a0e3" fill="none" stroke-width="1.6"/>'+nodes],
    multi: ["结合画面、声音和文字，理解视频内容。", '<g stroke="#44948e" fill="none" stroke-width="2"><rect x="8" y="5" width="24" height="16" rx="3"/><path d="m10 18 6-7 4 5 4-3 5 5M9 35h3l3-6 4 13 4-14 4 11 3-4h3M11 51h18m-18 6h13m-13 6h16"/><path class="flow-lines" d="M37 12Q59 12 73 35H37m0 22Q59 57 73 35" stroke-dasharray="4 4"/></g><circle cx="90" cy="35" r="18" fill="#61b4a9"/><path fill="white" d="M85 26v18l14-9z"/>'],
    pose: ["追踪身体关键点，识别动作并统计重复次数。", '<g stroke="#bb674b" stroke-width="4" stroke-linecap="round" fill="none"><circle cx="60" cy="11" r="6" fill="#f7bc86"/><path d="M60 22v20l-13 10-3 12M60 42l13 10 3 12"/><path class="arm-left" d="M60 22 41 25 34 12"/><path class="arm-right" d="M60 22 79 25 86 12"/></g><circle cx="60" cy="22" r="4" fill="#eeaf57"/><circle cx="60" cy="42" r="4" fill="#eeaf57"/>'],
    change: ["拖动分界线，对比两个时相的建筑分布。", town + '<g class="new-houses"><path d="M67 5h15v10H67zM89 2h20v9H89zM63 37h18v12H63z" fill="#cd6f54" stroke="#fff7df" stroke-width="2"/></g>', "对比两期建筑分布"],
    watermark: ["拖动滑块，观察水印显现的效果。", land + '<g class="watermark" fill="white" transform="translate(62 42) rotate(-15)"><path d="m0-15 4 11 12 4-12 4-4 11-4-11-12-4 12-4Z"/><circle r="20" stroke="white" stroke-width="2" fill="none"/></g>', "水印可见度"],
    incremental: ["学习新类别时，如何保留模型已有的知识？", '<path d="M59 64V28m0 15L33 23m26 23 27-24" fill="none" stroke="#8d6d53" stroke-width="4"/><g fill="#89b99b"><circle cx="32" cy="21" r="14"/><circle cx="59" cy="18" r="15"/></g><g class="new-branch"><circle cx="87" cy="19" r="15" fill="#ad8acb"/><path d="M80 19h14m-7-7v14" stroke="#fff" stroke-width="3"/></g>'],
    domain: ["让模型学到不同成像条件下共有的特征。", clusters],
  };
  function render(container, key) {
    const [caption, graphic, slider] = topics[key];
    const art = container.querySelector(".topic-art");
    container.querySelector("#topic-caption").textContent = caption;
    art.dataset.scene = key;
    art.innerHTML = '<svg viewBox="0 0 120 70" aria-hidden="true" preserveAspectRatio="xMidYMid meet">' + graphic + '</svg>';
    if (!slider) return;
    const range = document.createElement("input");
    range.type = "range";
    range.min = 0;
    range.max = 100;
    range.value = 50;
    range.setAttribute("aria-label", slider);
    art.append(range);
    const layer = art.querySelector(key === "change" ? ".new-houses" : ".watermark");
    const update = () => {
      if (key === "change") {
        layer.style.clipPath = "inset(0 0 0 " + range.value + "%)";
        art.style.setProperty("--split", range.value + "%");
      } else layer.style.opacity = range.value / 100;
    };
    range.addEventListener("input", update);
    update();
  }
  return { render };
})();
