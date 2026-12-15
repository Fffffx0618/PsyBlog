(() => {
  "use strict";

  function showFigure(source) {
    const dialog = document.createElement("dialog");
    dialog.className = "bt-viewer";
    dialog.setAttribute("aria-label", "图片预览");
    dialog.innerHTML = `<img draggable="false">
      <nav aria-label="图片操作">
        <button aria-label="缩小">−</button>
        <button aria-label="复位">1×</button>
        <button aria-label="放大">+</button>
        <button aria-label="关闭">×</button>
      </nav>`;
    const image = dialog.querySelector("img");
    image.src = source.currentSrc || source.src;
    image.alt = source.alt;
    let scale = 1, x = 0, y = 0;
    function transform() {
      const limit = (offset, size) => Math.max(-size / 2, Math.min(size / 2, offset));
      x = limit(x, image.width * scale);
      y = limit(y, image.height * scale);
      image.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    }
    function zoom(factor, cx = 0, cy = 0) {
      const next = Math.max(.5, Math.min(8, scale * factor));
      x = cx + (x - cx) * next / scale;
      y = cy + (y - cy) * next / scale;
      scale = next;
      transform();
    }
    const [minus, reset, plus, close] = dialog.querySelectorAll("button");
    minus.onclick = () => zoom(.8);
    plus.onclick = () => zoom(1.25);
    reset.onclick = () => { x = y = 0; scale = 1; transform(); };
    close.onclick = () => dialog.close();
    dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
    dialog.onclose = () => dialog.remove();
    dialog.onwheel = e => {
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * .002), e.clientX - dialog.clientWidth / 2, e.clientY - dialog.clientHeight / 2);
    };
    image.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      image.setPointerCapture(e.pointerId);
      const dx = e.clientX - x, dy = e.clientY - y;
      image.onpointermove = move => {
        if (move.pointerId !== e.pointerId) return;
        x = move.clientX - dx;
        y = move.clientY - dy;
        transform();
      };
    };
    image.onlostpointercapture = () => { image.onpointermove = null; };
    document.body.append(dialog);
    dialog.showModal();
  }

  function enhanceReading() {
    const article = document.querySelector("article.md-typeset");
    if (!article) return;
    const kinds = { 定义: "definition", 定理: "theorem", 证明: "proof" };
    for (const title of article.querySelectorAll(".note > .admonition-title, details.note > summary")) {
      const match = title.textContent.trim().match(/^(定义|定理|证明|definition\b|theorem\b|proof\b)/i);
      if (match) title.parentElement.dataset.kind = kinds[match[1]] || match[1].toLowerCase();
    }
    for (const pre of article.querySelectorAll("div.highlight > pre")) {
      const lang = [...pre.parentElement.classList].find(c => c.startsWith("language-"))?.slice(9);
      if (lang && lang !== "text") pre.dataset.language = lang === "cpp" ? "C++" : lang.toUpperCase();
    }
    for (const img of article.querySelectorAll("img:not(.bt-figure)")) {
      if (img.closest("a, button, table, .twemoji, .mermaid, .arithmatex") || img.hasAttribute("onclick")) continue;
      const parent = img.parentElement;
      if (!parent.matches("article, figure") && (parent.textContent.trim() || parent.children.length > 1)) continue;
      img.classList.add("bt-figure");
      img.tabIndex = 0;
      img.setAttribute("role", "button");
      img.setAttribute("aria-label", "放大图片 " + img.alt);
      img.onclick = () => showFigure(img);
      img.onkeydown = e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          img.click();
        }
      };
    }
  }

  if (typeof document$ !== "undefined") document$.subscribe(enhanceReading);
  else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", enhanceReading);
  else enhanceReading();
})();
