/* ===== Filtros da loja: categoria, cães/gatos, busca e ordenação =====
   Cada produto no loja.html tem data-cat (categoria) e data-para (caes, gatos ou ambos).
   A URL guarda o filtro (ex.: loja.html?cat=Rações&q=bola), então dá para mandar o link. */
(function () {
  "use strict";
  const lista = document.getElementById("lista-produtos");
  if (!lista) return;
  const $ = id => document.getElementById(id);
  const produtos = Array.from(lista.querySelectorAll(".produto"));
  produtos.forEach((p, i) => { p.dataset.ordem = i; }); // ordem original = "mais vendidos"
  const linksCat = document.querySelectorAll(".filtros a[data-cat]");
  const checks = document.querySelectorAll('.filtros input[name="para"]');
  const busca = $("busca-loja"), ordem = $("ordem"), contagem = $("contagem");

  // tira acentos e deixa minúsculo, para "racao" achar "Ração"
  const normal = t => String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const preco = p => parseFloat(p.querySelector(".add").dataset.preco);

  const url = new URLSearchParams(location.search);
  const estado = {
    cat: url.get("cat") || "",
    q: url.get("q") || "",
    para: (url.get("para") || "").split(",").filter(Boolean),
    ordem: url.get("ordem") || ""
  };
  busca.value = estado.q;
  ordem.value = estado.ordem;
  checks.forEach(c => { c.checked = estado.para.includes(c.value); });

  const vazio = document.createElement("div");
  vazio.className = "sem-resultado";
  vazio.innerHTML = '<div class="icone">' + (window.icone ? icone("search") : "") + '</div><h3>Nenhum produto encontrado</h3><p>Tente outra palavra ou limpe os filtros.</p>' +
    '<button type="button" class="btn">Limpar filtros</button>';
  vazio.querySelector("button").addEventListener("click", () => {
    estado.cat = ""; estado.q = ""; estado.para = []; estado.ordem = "";
    busca.value = ""; ordem.value = ""; checks.forEach(c => { c.checked = false; });
    aplicar();
  });

  function salvarUrl() {
    const p = new URLSearchParams();
    if (estado.cat) p.set("cat", estado.cat);
    if (estado.q) p.set("q", estado.q);
    if (estado.para.length) p.set("para", estado.para.join(","));
    if (estado.ordem) p.set("ordem", estado.ordem);
    const qs = p.toString();
    try { history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "")); } catch (e) {}
  }

  function aplicar() {
    const q = normal(estado.q);
    const visiveis = produtos.filter(p => {
      if (estado.cat && p.dataset.cat !== estado.cat) return false;
      // marcar "Cães" mostra produtos de cães e os que servem para os dois
      if (estado.para.length && p.dataset.para !== "ambos" && !estado.para.includes(p.dataset.para)) return false;
      if (q && !normal(p.querySelector("h3").textContent + " " + p.dataset.cat).includes(q)) return false;
      return true;
    });
    if (estado.ordem === "menor") visiveis.sort((a, b) => preco(a) - preco(b));
    else if (estado.ordem === "maior") visiveis.sort((a, b) => preco(b) - preco(a));
    else visiveis.sort((a, b) => a.dataset.ordem - b.dataset.ordem);

    produtos.forEach(p => { p.hidden = true; });
    visiveis.forEach(p => { p.hidden = false; lista.appendChild(p); });
    if (visiveis.length) vazio.remove(); else lista.appendChild(vazio);

    const n = visiveis.length;
    contagem.textContent = "Mostrando " + n + (n === 1 ? " produto" : " produtos") +
      (estado.cat ? " em " + estado.cat : "") + (estado.q ? ' para "' + estado.q + '"' : "");
    linksCat.forEach(a => {
      const ativo = a.dataset.cat === estado.cat;
      a.classList.toggle("ativo", ativo);
      if (ativo) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
    salvarUrl();
  }

  linksCat.forEach(a => a.addEventListener("click", e => {
    e.preventDefault();
    estado.cat = a.dataset.cat;
    aplicar();
  }));
  checks.forEach(c => c.addEventListener("change", () => {
    estado.para = Array.from(checks).filter(x => x.checked).map(x => x.value);
    aplicar();
  }));
  busca.addEventListener("input", () => { estado.q = busca.value; aplicar(); });
  busca.form.addEventListener("submit", e => { e.preventDefault(); estado.q = busca.value; aplicar(); });
  ordem.addEventListener("change", () => { estado.ordem = ordem.value; aplicar(); });

  aplicar();
})();
