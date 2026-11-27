/* ===== Comportamentos simples do site ===== */
(function () {
  "use strict";

  /* Marca no menu a página em que a pessoa está */
  const pagina = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav a").forEach(a => {
    const destino = a.getAttribute("href");
    if (destino === pagina || (destino === "index.html" && pagina === "")) a.setAttribute("aria-current", "page");
  });

  /* Fecha o menu do celular ao tocar num link (âncoras na mesma página) */
  const toggle = document.getElementById("menu-toggle");
  document.querySelectorAll(".nav a").forEach(a => a.addEventListener("click", () => { if (toggle) toggle.checked = false; }));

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
