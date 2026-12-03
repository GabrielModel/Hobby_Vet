/* ===== Comportamentos simples do site ===== */
(function () {
  "use strict";

  /* Marca no menu a página em que a pessoa está */
  const pagina = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav a").forEach(a => {
    const destino = a.getAttribute("href");
    if (destino === pagina || (destino === "index.html" && pagina === "")) a.setAttribute("aria-current", "page");
  });

  /* Menu do celular: abre logo abaixo do cabeçalho e trava a rolagem da página enquanto estiver aberto */
  const toggle = document.getElementById("menu-toggle");
  const header = document.querySelector(".header");
  function atualizarMenu() {
    if (!toggle) return;
    if (toggle.checked && header) document.documentElement.style.setProperty("--topo-menu", Math.round(header.getBoundingClientRect().bottom) + "px");
    document.body.classList.toggle("menu-aberto", toggle.checked);
    const botao = document.querySelector(".hamburger");
    if (botao) botao.setAttribute("aria-label", toggle.checked ? "Fechar menu" : "Abrir menu");
  }
  function fecharMenu() { if (toggle && toggle.checked) { toggle.checked = false; atualizarMenu(); } }
  if (toggle) {
    toggle.addEventListener("change", atualizarMenu);
    document.querySelectorAll(".nav a").forEach(a => a.addEventListener("click", fecharMenu)); // tocou num link: fecha
    document.addEventListener("keydown", e => { if (e.key === "Escape") fecharMenu(); });
    window.addEventListener("resize", () => { if (window.innerWidth > 760) fecharMenu(); else atualizarMenu(); });
  }

  /* "Como é a consulta": no computador abre ao passar o mouse; no celular, ao tocar */
  document.querySelectorAll(".passo-btn").forEach(btn => {
    const li = btn.closest("li");
    btn.addEventListener("click", () => {
      const aberto = li.classList.toggle("aberto");
      btn.setAttribute("aria-expanded", aberto);
    });
    li.addEventListener("mouseenter", () => btn.setAttribute("aria-expanded", "true"));
    li.addEventListener("mouseleave", () => { if (!li.classList.contains("aberto")) btn.setAttribute("aria-expanded", "false"); });
  });
})();
