/* Cenas ilustrativas 2.5D. Movimento reversível pela rolagem, sem bibliotecas. */
"use strict";
(() => {
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)");
  const cenas = [...document.querySelectorAll("[data-cena]")];
  const limitar = v => Math.max(0, Math.min(1, v));
  const aberto = [35,143,218,279.5,358.5,426,528];
  const fechado = [205,255.76,288.7,314.35,349.45,378.34,425.86];
  let frame = 0;
  const visiveis = new Set(cenas);
  function desenhar() {
    frame = 0;
    for (const cena of cenas) {
      if (!visiveis.has(cena) && !reduzido.matches) continue;
      const r = cena.getBoundingClientRect();
      const burger = cena.dataset.cena === "burger";
      const p = reduzido.matches ? 1 : burger
        ? limitar((window.scrollY || 0) / Math.max(240, r.height * .72))
        : limitar((innerHeight - r.top) / (innerHeight * .75 + r.height * .25));
      if (burger) {
        const suavizado = p * p * (3 - 2 * p);
        cena.querySelectorAll(".camada").forEach(img => {
          const i = Number(img.className.match(/camada--(\d+)/)[1]) - 1;
          const y = aberto[i] + (fechado[i] - aberto[i]) * suavizado;
          img.style.top = (y / 660 * 100) + "%";
          img.style.transform = "translateX(" + ((i % 2 ? 1 : -1) * (1 - suavizado) * 1.2) + "%)";
        });
      } else {
        cena.querySelectorAll("img").forEach((img,i) => {
          const dx = (i % 2 ? 1 : -1) * (1 - p) * 26;
          img.style.transform = "translate(" + dx + "px," + ((1-p) * (i+1) * 12) + "px) rotate(" + ((i%2?1:-1)*(1-p)*8) + "deg)";
        });
      }
    }
  }
  function pedir() { if (!frame) frame = requestAnimationFrame(desenhar); }
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(entradas => { entradas.forEach(e => e.isIntersecting ? visiveis.add(e.target) : visiveis.delete(e.target)); pedir(); }, {rootMargin:"80px"});
    cenas.forEach(c => io.observe(c));
  }
  addEventListener("scroll", pedir, {passive:true});
  addEventListener("resize", pedir, {passive:true});
  reduzido.addEventListener?.("change", pedir);
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    cenas.forEach(c => {
      c.addEventListener("pointermove", e => {
        if (reduzido.matches) return;
        const r = c.getBoundingClientRect();
        c.style.transform = "perspective(1000px) rotateX(" + ((.5-(e.clientY-r.top)/r.height)*6) + "deg) rotateY(" + (((e.clientX-r.left)/r.width-.5)*8) + "deg)";
      });
      c.addEventListener("pointerleave", () => { c.style.transform = ""; });
    });
  }
  pedir();
})();