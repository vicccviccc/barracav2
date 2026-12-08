/* Cenas ilustrativas 2.5D. Movimento reversível pela rolagem, sem bibliotecas. */
"use strict";
(() => {
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)");
  const cenas = [...document.querySelectorAll("[data-cena]")];
  const limitar = v => Math.max(0, Math.min(1, v));
  const aberto = [35,143,218,279.5,358.5,426,528];
  const fechado = [134,219,273,314,374,422,504];
  let frame = 0;
  const visiveis = new Set(cenas);
  const controleMontagem = document.querySelector(".montagem-controle");
  let inicioDemonstracao = null;
  let demonstracao = false;
  let ultimaPosicao = 0;
  let manterFinal = false;
  controleMontagem?.addEventListener("click", () => {
    if (BB.movimentoReduzido?.() ?? reduzido.matches) return;
    inicioDemonstracao = performance.now();
    manterFinal = false;
    demonstracao = true;
    controleMontagem.textContent = "Repetir montagem";
    pedir();
  });
  // Carrega o novo recurso somente quando disponível. Não mostra ícone quebrado.
  // A montagem antiga permanece funcional como alternativa enquanto o recurso não existe.
  document.querySelectorAll("[data-recurso]").forEach(img => {
    const cena = img.closest("[data-cena]");
    const carregar = () => {
      img.addEventListener("load", () => {
        img.hidden = false;
        cena.classList.add("recurso-pronto");
        if (cena.dataset.cena === "burger" && controleMontagem) controleMontagem.hidden = false;
        pedir();
      }, {once:true});
      img.addEventListener("error", () => {
        if (cena.dataset.cena !== "burger") cena.closest("figure").classList.add("sem-recurso");
      }, {once:true});
      img.src = "assets/cena/" + img.dataset.recurso;
    };
    if (cena.dataset.cena === "burger" || !("IntersectionObserver" in window)) carregar();
    else {
      const observer = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) { observer.disconnect(); carregar(); }
      }, {rootMargin:"240px"});
      observer.observe(cena);
    }
  });
  function desenhar(agora) {
    frame = 0;
    for (const cena of cenas) {
      if (!visiveis.has(cena) && !(BB.movimentoReduzido?.() ?? reduzido.matches)) continue;
      const r = cena.getBoundingClientRect();
      const burger = cena.dataset.cena === "burger";
      let p = (BB.movimentoReduzido?.() ?? reduzido.matches) ? 1 : burger
        ? limitar((window.scrollY || 0) / Math.max(240, r.height * .72))
        : limitar((innerHeight - r.top) / (innerHeight * .75 + r.height * .25));
      if (burger) {
        if (demonstracao && !(BB.movimentoReduzido?.() ?? reduzido.matches)) {
          // Primeiro abre as camadas, depois reúne a composição.
          const tempo = limitar((agora - inicioDemonstracao) / 1550);
          p = tempo < .35 ? ultimaPosicao * (1 - tempo / .35) : (tempo - .35) / .65;
          if (tempo < 1) pedir();
          else { demonstracao = false; ultimaPosicao = 1; manterFinal = true; }
        } else { if (manterFinal) p = 1; ultimaPosicao = p; }
        const suavizado = p * p * (3 - 2 * p);
        const final = cena.querySelector(".burger-final");
        const mistura = cena.classList.contains("recurso-pronto") ? limitar((p - .70) / .30) : 0;
        if (final) { final.style.opacity = String(mistura); final.style.transform = "translateY(" + ((1-mistura)*8) + "px)"; }
        cena.querySelectorAll(".camada").forEach(img => {
          img.style.opacity = String(1-mistura);
          const i = Number(img.className.match(/camada--(\d+)/)[1]) - 1;
          const y = aberto[i] + (fechado[i] - aberto[i]) * suavizado;
          img.style.top = (y / 660 * 100) + "%";
          img.style.transform = "translateX(" + ((i % 2 ? 1 : -1) * (1 - suavizado) * 1.2) + "%)";
        });
      } else {
        const img = cena.querySelector(".recurso-final");
        if (img && !img.hidden) img.style.transform = "translateY(" + ((1-p)*12) + "px) rotate(" + ((1-p)*-3) + "deg)";
      }
    }
  }
  function pedir() { if (!frame) frame = requestAnimationFrame(desenhar); }
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(entradas => { entradas.forEach(e => e.isIntersecting ? visiveis.add(e.target) : visiveis.delete(e.target)); pedir(); }, {rootMargin:"80px"});
    cenas.forEach(c => io.observe(c));
  }
  addEventListener("scroll", () => { manterFinal = false; pedir(); }, {passive:true});
  addEventListener("resize", pedir, {passive:true});
  function atualizarPreferencia() {
    const pausa = BB.movimentoReduzido?.() ?? reduzido.matches;
    if (controleMontagem) controleMontagem.disabled = pausa;
    if (pausa) { demonstracao = false; cenas.forEach(c => { c.style.transform = ""; }); }
    pedir();
  }
  reduzido.addEventListener?.("change", atualizarPreferencia);
  addEventListener("bb-movimento", atualizarPreferencia);
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    cenas.forEach(c => {
      c.addEventListener("pointermove", e => {
        if ((BB.movimentoReduzido?.() ?? reduzido.matches)) return;
        const r = c.getBoundingClientRect();
        c.style.transform = "perspective(1000px) rotateX(" + ((.5-(e.clientY-r.top)/r.height)*6) + "deg) rotateY(" + (((e.clientX-r.left)/r.width-.5)*8) + "deg)";
      });
      c.addEventListener("pointerleave", () => { c.style.transform = ""; });
    });
  }
  atualizarPreferencia();
})();