/* ===== Carrinho da Hobby Clínica e Pet Shop =====
   Guarda os itens no navegador (localStorage). Valores internos em centavos.
   Compra FICTÍCIA: nada é enviado para servidor nenhum. */
(function () {
  var CHAVE = "hobby_carrinho";
  var FRETE_GRATIS = 15000; // R$ 150,00 (em centavos)
  var FRETE = 1500;         // R$ 15,00 (em centavos)
  var memoria = [];         // plano B se o navegador bloquear o localStorage

  /* ---------- dados ---------- */
  function ler() {
    try { return JSON.parse(localStorage.getItem(CHAVE)) || []; }
    catch (e) { return memoria; }
  }
  function gravar(itens) {
    memoria = itens;
    try { localStorage.setItem(CHAVE, JSON.stringify(itens)); } catch (e) {}
  }
  function brl(centavos) {
    return (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }
  function esc(txt) {
    return String(txt).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function totais(itens) {
    var qtd = 0, subtotal = 0;
    itens.forEach(function (i) { qtd += i.qtd; subtotal += i.qtd * i.preco; });
    var frete = (subtotal === 0 || subtotal >= FRETE_GRATIS) ? 0 : FRETE;
    return { qtd: qtd, subtotal: subtotal, frete: frete, total: subtotal + frete };
  }

  /* ---------- ações ---------- */
  function adicionar(item) {
    var itens = ler();
    var achado = itens.filter(function (i) { return i.id === item.id; })[0];
    if (achado) { achado.qtd += 1; } else { item.qtd = 1; itens.push(item); }
    gravar(itens);
  }
  function alterarQtd(id, delta) {
    var itens = ler();
    itens.forEach(function (i) { if (i.id === id) i.qtd += delta; });
    gravar(itens.filter(function (i) { return i.qtd > 0; }));
  }
  function remover(id) {
    gravar(ler().filter(function (i) { return i.id !== id; }));
  }

  /* ---------- aviso rápido ---------- */
  var timerToast;
  function toast(msg) {
    var el = document.getElementById("toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.className = "toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("ativo");
    clearTimeout(timerToast);
    timerToast = setTimeout(function () { el.classList.remove("ativo"); }, 1800);
  }

  /* ---------- cabeçalho e barra de preço ---------- */
  function atualizarBarras() {
    var t = totais(ler());

    document.querySelectorAll(".cart-count").forEach(function (el) { el.textContent = t.qtd; });
    document.querySelectorAll(".cart-qtd-texto").forEach(function (el) {
      el.textContent = t.qtd === 0 ? "Carrinho vazio" : t.qtd + (t.qtd === 1 ? " item" : " itens");
    });
    document.querySelectorAll(".cart-subtotal").forEach(function (el) { el.textContent = brl(t.subtotal); });

    var falta = FRETE_GRATIS - t.subtotal;
    document.querySelectorAll(".bc-frete").forEach(function (el) {
      if (t.subtotal === 0) el.textContent = "Frete grátis acima de " + brl(FRETE_GRATIS);
      else if (falta > 0) el.textContent = "Faltam " + brl(falta) + " para o frete grátis";
      else el.innerHTML = (window.icone ? icone("truck") : "") + " Você ganhou frete grátis!";
    });
    document.querySelectorAll(".bc-prog span").forEach(function (el) {
      el.style.width = Math.min(100, (t.subtotal / FRETE_GRATIS) * 100) + "%";
    });
  }

  /* ---------- página do carrinho ---------- */
  function renderCarrinho() {
    var area = document.getElementById("carrinho-conteudo");
    if (!area) return;
    var itens = ler();

    if (itens.length === 0) {
      area.innerHTML =
        '<div class="vazio"><div class="icone">' + (window.icone ? icone("cart") : "") + '</div>' +
        "<h2>Seu carrinho está vazio</h2>" +
        "<p>Que tal dar uma olhada nos produtos da nossa loja?</p>" +
        '<a href="loja.html" class="btn">Ir para a loja</a></div>';
      return;
    }

    var t = totais(itens);
    var lista = itens.map(function (i) {
      return '<div class="item">' +
        '<div class="mini" style="background:' + esc(i.cor) + '">' +
        (i.img ? '<img src="' + esc(i.img) + '" alt="">' : (window.icone ? icone("paw") : "")) + "</div>" +
        '<div class="info-item"><h3>' + esc(i.nome) + "</h3>" +
        '<div class="unit">' + brl(i.preco) + " cada</div>" +
        '<div class="qtd">' +
        '<button type="button" data-acao="menos" data-id="' + esc(i.id) + '" aria-label="Diminuir">−</button>' +
        "<span>" + i.qtd + "</span>" +
        '<button type="button" data-acao="mais" data-id="' + esc(i.id) + '" aria-label="Aumentar">+</button>' +
        "</div></div>" +
        '<div class="dir"><span class="sub">' + brl(i.preco * i.qtd) + "</span>" +
        '<button type="button" class="remover" data-acao="remover" data-id="' + esc(i.id) + '">Remover</button></div>' +
        "</div>";
    }).join("");

    area.innerHTML =
      '<div class="cart-layout"><div>' + lista + "</div>" +
      '<aside class="resumo"><h3>Resumo do pedido</h3>' +
      '<div class="r-linha"><span>Produtos</span><span>' + brl(t.subtotal) + "</span></div>" +
      '<div class="r-linha"><span>Frete</span><span>' + (t.frete === 0 ? "Grátis" : brl(t.frete)) + "</span></div>" +
      '<div class="r-linha total"><span>Total</span><span>' + brl(t.total) + "</span></div>" +
      '<a href="checkout.html" class="btn">Finalizar compra</a>' +
      '<a href="loja.html" class="link-voltar">← Continuar comprando</a></aside></div>';
  }

  /* ---------- página de checkout (fictício) ---------- */
  function renderCheckout() {
    var form = document.getElementById("checkout-form");
    if (!form) return;
    var itens = ler();
    var t = totais(itens);

    document.getElementById("checkout-vazio").hidden = itens.length > 0;
    document.getElementById("checkout-area").hidden = itens.length === 0;
    if (itens.length === 0) return;

    document.getElementById("resumo-itens").innerHTML = itens.map(function (i) {
      return '<div class="r-item"><span>' + i.qtd + "× " + esc(i.nome) + "</span><span>" + brl(i.preco * i.qtd) + "</span></div>";
    }).join("");
    document.getElementById("r-subtotal").textContent = brl(t.subtotal);
    document.getElementById("r-frete").textContent = t.frete === 0 ? "Grátis" : brl(t.frete);
    document.getElementById("r-total").textContent = brl(t.total);

    // campos do cartão só valem (e só são obrigatórios) quando "Cartão" está marcado
    function atualizarPagto() {
      var cartao = document.getElementById("pg-cartao").checked;
      ["cartao", "validade", "cvv"].forEach(function (id) {
        var el = document.getElementById(id);
        el.disabled = !cartao;
        el.required = cartao;
        if (window.Validacao) Validacao.checar(el, false);
      });
    }
    form.querySelectorAll('input[name="pagto"]').forEach(function (r) { r.addEventListener("change", atualizarPagto); });
    atualizarPagto();

    form.onsubmit = function (e) {
      e.preventDefault();
      var atual = totais(ler());
      var numero = "HOB-" + String(Date.now()).slice(-6);
      document.getElementById("conf-numero").textContent = numero;
      document.getElementById("conf-total").textContent = brl(atual.total);
      document.getElementById("conf-nome").textContent = form.elements["nome"].value;
      document.getElementById("conf-email").textContent = form.elements["email"].value;
      gravar([]);                        // esvazia o carrinho
      document.getElementById("checkout-area").hidden = true;
      document.getElementById("confirmacao").hidden = false;
      atualizarBarras();
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
  }

  /* ---------- cliques ---------- */
  document.addEventListener("click", function (e) {
    var add = e.target.closest(".add");
    if (add) {
      adicionar({
        id: add.dataset.id,
        nome: add.dataset.nome,
        preco: Math.round(parseFloat(add.dataset.preco) * 100),
        img: add.dataset.img,
        cor: add.dataset.cor
      });
      atualizarBarras();
      toast(add.dataset.nome + " adicionado ao carrinho");
      var original = add.innerHTML;
      add.innerHTML = (window.icone ? icone("check") : "") + " Adicionado";
      add.disabled = true;
      setTimeout(function () { add.innerHTML = original; add.disabled = false; }, 1200);
      return;
    }

    var acao = e.target.closest("[data-acao]");
    if (acao) {
      var id = acao.dataset.id;
      if (acao.dataset.acao === "mais") alterarQtd(id, 1);
      if (acao.dataset.acao === "menos") alterarQtd(id, -1);
      if (acao.dataset.acao === "remover") remover(id);
      atualizarBarras();
      renderCarrinho();
    }
  });

  atualizarBarras();
  renderCarrinho();
  renderCheckout();
})();