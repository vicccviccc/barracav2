/* Efeitos decorativos independentes das regras do pedido. */
"use strict";
(() => {
  const sistema = matchMedia("(prefers-reduced-motion: reduce)");
  const botao = document.querySelector(".controle-movimento");
  let pausa = false;
  try { pausa = localStorage.getItem("bb-movimento") === "pausado"; } catch (_) {}
  function atualizar() {
    const reduz = sistema.matches || pausa;
    document.documentElement.classList.toggle("movimento-pausado", reduz);
    botao.setAttribute("aria-pressed", String(reduz));
    botao.textContent = sistema.matches ? "Movimento reduzido" : pausa ? "Retomar animações" : "Pausar animações";
    botao.disabled = sistema.matches;
    dispatchEvent(new Event("bb-movimento"));
  }
  BB.movimentoReduzido = () => sistema.matches || pausa;
  botao.hidden = false;
  botao.addEventListener("click", () => {
    pausa = !pausa;
    try { localStorage.setItem("bb-movimento", pausa ? "pausado" : "ativo"); } catch (_) {}
    atualizar();
  });
  sistema.addEventListener?.("change", atualizar);
  atualizar();
  // Só anima elementos que realmente entram na área visível.
  if ("IntersectionObserver" in window) {
    const entrada = new IntersectionObserver(registros => {
      registros.forEach(r => {
        if (!r.isIntersecting) return;
        if (!BB.movimentoReduzido()) r.target.classList.add("bb-revelado");
        entrada.unobserve(r.target);
      });
    }, {threshold:.12});
    document.querySelectorAll(".destaque__foto,.destaque__txt,.cardapio__cab h2,.categoria__titulo,.cartao,.bebidas__visual,.batata__visual,.sobremesas > div,.local__foto,.local__info").forEach(el => entrada.observe(el));
  }
})();
