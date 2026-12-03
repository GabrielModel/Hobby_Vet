/* ===== Painel administrativo =====
   Usa o agenda.js, que fala com a API em PHP (banco MySQL do XAMPP) ou,
   sem servidor, com o modo demonstração (dados só neste navegador). */
(function () {
  "use strict";
  const A = window.Agenda, esc = A.esc, pad = A.pad;
  const $ = id => document.getElementById(id);
  const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const DIAS_LONGOS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const MESES_LONGOS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const ICONE_ESPECIE = { Cachorro: "dog", Gato: "cat", Outro: "paw" };
  const ICONE_AREA = { vet: "stethoscope", estetica: "bottle" };
  const TITULOS = { agenda: "Agenda", lista: "Agendamentos", clientes: "Clientes" };
  const HORAS_GRADE = A.horarios("2024-01-01"); // uma segunda-feira: 09:00 a 18:30

  /* ---------- datas ---------- */
  const hoje0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const addDias = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const segunda = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const inicioMes = d => new Date(d.getFullYear(), d.getMonth(), 1);
  const fimMes = d => new Date(d.getFullYear(), d.getMonth() + 1, 0);
  const curta = d => pad(d.getDate()) + " " + MESES[d.getMonth()];
  const semDomingo = (d, passo) => { while (d.getDay() === 0) d = addDias(d, passo || 1); return d; };
  const zap = fone => "https://wa.me/55" + String(fone).replace(/\D/g, "");
  const primeiro = n => String(n).split(" ")[0];
  const iniciais = n => String(n).split(" ").filter(Boolean).slice(0, 2).map(p => p[0]).join("").toUpperCase();
  const icone = (n, c) => window.icone(n, c);
  const iconeEspecie = esp => icone(ICONE_ESPECIE[esp] || "paw");
  const telaPequena = window.matchMedia("(max-width: 760px)");

  const estado = {
    aba: "agenda",
    view: telaPequena.matches ? "dia" : "semana",
    ref: semDomingo(hoje0()),
    area: "",
    editando: null,
    sel: new Set(),
    ocupado: false,
    cli: { per: "tudo", ref: hoje0(), modo: "blocos" }
  };

  /* ---------- aviso rápido (com botão "Desfazer" opcional) ---------- */
  let timer;
  function toast(msg, desfazer) {
    let el = $("toast");
    if (!el) { el = document.createElement("div"); el.id = "toast"; el.className = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.innerHTML = "<span>" + esc(msg) + "</span>" + (desfazer ? '<button type="button">Desfazer</button>' : "");
    if (desfazer) el.querySelector("button").addEventListener("click", () => { el.classList.remove("ativo"); desfazer(); });
    el.classList.add("ativo");
    clearTimeout(timer); timer = setTimeout(() => el.classList.remove("ativo"), desfazer ? 6000 : 3000);
  }

  /* Roda uma ação no servidor: mostra o erro se der errado e volta ao login se a sessão expirou.
     Devolve o resultado, ou null se falhou. */
  async function executar(acao) {
    estado.ocupado = true;
    document.body.classList.add("aguardando");
    try {
      return await acao();
    } catch (e) {
      if (e.status === 401) { mostrarLogin("Sua sessão expirou. Entre de novo."); return null; }
      toast(e.message || "Algo deu errado.");
      return null;
    } finally {
      estado.ocupado = false;
      document.body.classList.remove("aguardando");
    }
  }

  /* =====================================================================
     LOGIN
     ===================================================================== */
  const servidor = () => A.modo() === "servidor";

  function mostrarLogin(erro) {
    $("app").hidden = true; $("login").hidden = false;
    $("erro-login").textContent = erro || ""; $("erro-login").hidden = !erro;
  }

  async function prepararLogin() {
    await A.iniciar();
    $("campo-email").hidden = !servidor();
    $("email").required = servidor();
    $("dica-login").innerHTML = servidor()
      ? "Entre com o e-mail e a senha cadastrados no banco."
      : "Modo demonstração (sem servidor): a senha é <strong>admin123</strong>.";
    if (servidor() && A.erroBanco()) {
      $("erro-login").textContent = A.erroBanco();
      $("erro-login").hidden = false;
    }
    try {
      const s = await A.sessao();
      if (s.logado) return entrar();
    } catch (e) { /* sem sessão: mostra o login */ }
    $("login").hidden = false;
    (servidor() ? $("email") : $("senha")).focus();
  }

  async function entrar() {
    $("login").hidden = true; $("app").hidden = false;
    $("btn-senha").hidden = !servidor();
    const aviso = $("aviso-modo");
    aviso.hidden = false;
    if (!servidor()) {
      aviso.className = "aviso-modo demo";
      aviso.innerHTML = icone("info") + " <span><strong>Modo demonstração:</strong> sem servidor PHP, os agendamentos ficam salvos só neste navegador. Para usar o banco de dados, abra o site pelo XAMPP (http://localhost/...).</span>";
    } else if (A.erroBanco()) {
      aviso.className = "aviso-modo erro-banco";
      aviso.innerHTML = icone("warning") + " <span>" + esc(A.erroBanco()) + "</span>";
    } else {
      aviso.hidden = true;
    }
    await executar(() => A.recarregar());
    renderTudo();
  }

  $("form-login").addEventListener("submit", async e => {
    e.preventDefault();
    const botao = $("btn-entrar");
    botao.disabled = true;
    try {
      await A.login($("email").value.trim(), $("senha").value);
      $("senha").value = "";
      $("erro-login").hidden = true;
      await entrar();
    } catch (err) {
      $("erro-login").textContent = err.message;
      $("erro-login").hidden = false;
    }
    botao.disabled = false;
  });
  $("btn-sair").addEventListener("click", async () => {
    try { await A.logout(); } catch (e) {}
    location.reload();
  });

  /* ---------- trocar senha ---------- */
  const modalSenha = $("modal-senha");
  $("btn-senha").addEventListener("click", () => { $("form-senha").reset(); $("erro-senha").hidden = true; modalSenha.showModal(); });
  $("senha-fechar").addEventListener("click", () => modalSenha.close());
  $("form-senha").addEventListener("submit", async e => {
    e.preventDefault();
    const erro = t => { $("erro-senha").textContent = t; $("erro-senha").hidden = false; };
    if ($("s-nova").value !== $("s-conf").value) return erro("As duas senhas novas não são iguais.");
    try {
      await A.trocarSenha($("s-atual").value, $("s-nova").value);
      modalSenha.close();
      toast("Senha alterada");
    } catch (err) { erro(err.message); }
  });

  const ativos = () => A.listar().filter(a => a.status !== "cancelado");
  const visivelNaArea = a => !estado.area || A.areaDe(a.servico) === estado.area;

  /* ---------- cartões do topo ---------- */
  function renderStats() {
    const at = ativos(), hoje = A.iso(new Date()), ini = A.iso(segunda(new Date())), fim = A.iso(addDias(segunda(new Date()), 6));
    $("st-hoje").textContent = at.filter(a => a.data === hoje).length;
    $("st-semana").textContent = at.filter(a => a.data >= ini && a.data <= fim).length;
    $("st-pend").textContent = A.listar().filter(a => a.status === "pendente").length;
    $("st-clientes").textContent = montarClientes(null).length;
  }

  /* =====================================================================
     AGENDA: dia / semana / mês
     ===================================================================== */
  function chipHtml(a, mini) {
    const area = A.areaDe(a.servico);
    if (mini) {
      return '<button type="button" class="chip chip-mini st-' + a.status + ' ar-' + area + '" data-id="' + esc(a.id) + '" title="' +
        esc(a.hora + " " + a.pet + " (" + a.servico + ")") + '">' + icone(ICONE_AREA[area]) + "<b>" + a.hora + "</b> " + esc(a.pet) + "</button>";
    }
    return '<button type="button" class="chip st-' + a.status + ' ar-' + area + '" data-id="' + esc(a.id) + '">' +
      '<strong>' + icone(ICONE_AREA[area]) + " " + esc(a.pet) + "</strong><span>" + esc(a.servico) + ", " + esc(primeiro(a.tutor)) + "</span></button>";
  }

  function diasDaVisao() {
    if (estado.view === "dia") return [estado.ref];
    const s = segunda(estado.ref);
    return [0, 1, 2, 3, 4, 5].map(i => addDias(s, i)); // seg a sáb
  }

  function renderAgenda() {
    document.querySelectorAll("[data-view]").forEach(b => b.setAttribute("aria-pressed", b.dataset.view === estado.view));
    const mes = estado.view === "mes";
    $("grade-wrap").hidden = mes; $("mes").hidden = !mes;
    if (mes) renderMes(); else renderGrade();
  }

  function renderGrade() {
    const dias = diasDaVisao(), hoje = A.iso(new Date()), agora = new Date();
    const lista = ativos().filter(visivelNaArea);
    const areasLivres = estado.area ? [estado.area] : ["vet", "estetica"];
    let h = '<div class="g-canto"></div>' + dias.map(d =>
      '<div class="g-dia' + (A.iso(d) === hoje ? " hoje" : "") + '"><span>' + DIAS[d.getDay()] + "</span><strong>" + pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "</strong></div>").join("");

    HORAS_GRADE.forEach(hr => {
      h += '<div class="g-hora">' + hr + "</div>";
      dias.forEach(d => {
        const di = A.iso(d);
        if (!A.horarios(di).includes(hr)) { h += '<div class="g-cel fechado"></div>'; return; }
        const ags = lista.filter(a => a.data === di && a.hora === hr).sort((x, y) => A.areaDe(y.servico).localeCompare(A.areaDe(x.servico)));
        const passado = new Date(di + "T" + hr) < agora;
        const temVaga = areasLivres.some(ar => !ags.some(a => A.areaDe(a.servico) === ar));
        h += '<div class="g-cel alvo' + (passado ? " passado" : "") + '" data-data="' + di + '" data-hora="' + hr + '">' +
          ags.map(a => chipHtml(a)).join("") +
          (!passado && temVaga ? '<button type="button" class="add-slot" data-data="' + di + '" data-hora="' + hr + '" aria-label="Agendar ' + hr + '">+</button>' : "") +
          "</div>";
      });
    });
    const g = $("grade");
    g.innerHTML = h;
    g.classList.toggle("um-dia", dias.length === 1);
    g.style.gridTemplateColumns = dias.length === 1 ? "64px 1fr" : "";
    const d0 = dias[0], d5 = dias[dias.length - 1];
    $("rotulo-ag").textContent = dias.length === 1
      ? DIAS_LONGOS[d0.getDay()] + ", " + d0.getDate() + " de " + MESES_LONGOS[d0.getMonth()]
      : curta(d0) + " a " + curta(d5) + " de " + d5.getFullYear();
  }

  function renderMes() {
    const ref = estado.ref, ini = segunda(inicioMes(ref)), fim = fimMes(ref);
    const lista = ativos().filter(visivelNaArea), hoje = A.iso(new Date());
    let h = '<div class="m-cab">' + ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map(d => "<span>" + d + "</span>").join("") + '</div><div class="m-grade">';
    for (let d = new Date(ini); d <= fim || d.getDay() !== 1; d = addDias(d, 1)) {
      const di = A.iso(d), fora = d.getMonth() !== ref.getMonth(), domingo = d.getDay() === 0;
      const ags = lista.filter(a => a.data === di).sort((x, y) => x.hora.localeCompare(y.hora));
      const mostrar = telaPequena.matches ? 0 : 3;
      h += '<div class="m-dia' + (fora ? " fora" : "") + (domingo ? " fechado" : " alvo") + (di === hoje ? " hoje" : "") + '" data-data="' + di + '">' +
        '<button type="button" class="m-num" data-ir="' + di + '" aria-label="Ver ' + A.br(di) + '">' + d.getDate() + "</button>" +
        ags.slice(0, mostrar).map(a => chipHtml(a, true)).join("") +
        (ags.length > mostrar ? '<button type="button" class="m-mais" data-ir="' + di + '">' + (mostrar ? "+" + (ags.length - mostrar) + " mais" : ags.length + " atend.") + "</button>" : "") +
        "</div>";
    }
    $("mes").innerHTML = h + "</div>";
    $("rotulo-ag").textContent = MESES_LONGOS[ref.getMonth()] + " de " + ref.getFullYear();
  }

  function moverPeriodo(passo) {
    if (estado.view === "dia") estado.ref = semDomingo(addDias(estado.ref, passo), passo);
    else if (estado.view === "semana") estado.ref = addDias(estado.ref, 7 * passo);
    else estado.ref = new Date(estado.ref.getFullYear(), estado.ref.getMonth() + passo, 1);
    renderAgenda();
  }
  $("ag-ant").addEventListener("click", () => moverPeriodo(-1));
  $("ag-prox").addEventListener("click", () => moverPeriodo(1));
  $("ag-hoje").addEventListener("click", () => { estado.ref = semDomingo(hoje0()); renderAgenda(); });
  document.querySelectorAll("[data-view]").forEach(b => b.addEventListener("click", () => {
    estado.view = b.dataset.view;
    if (estado.view === "dia") estado.ref = semDomingo(estado.ref);
    renderAgenda();
  }));
  $("ag-area").addEventListener("change", e => { estado.area = e.target.value; renderAgenda(); });

  /* clique: abrir atendimento, agendar horário livre, ou ir para um dia (mês) */
  let ignorarClique = false;
  $("aba-agenda").addEventListener("click", e => {
    if (ignorarClique) { ignorarClique = false; return; }
    const chip = e.target.closest(".chip"), add = e.target.closest(".add-slot"), ir = e.target.closest("[data-ir]");
    if (chip) abrirModal(chip.dataset.id);
    else if (add) abrirModal(null, { data: add.dataset.data, hora: add.dataset.hora });
    else if (ir) { estado.ref = A.dataDe(ir.dataset.ir); estado.view = "dia"; renderAgenda(); }
  });

  /* =====================================================================
     ARRASTAR E SOLTAR (mouse e toque)
     - Mouse: clique no atendimento e arraste.
     - Toque: segure o dedo ~0,35 s e arraste (assim a página continua rolando normalmente).
     ===================================================================== */
  const drag = { id: null, chip: null, fantasma: null, ativo: false, x0: 0, y0: 0, timer: null, alvo: null };

  function iniciarArraste(x, y) {
    drag.ativo = true;
    const r = drag.chip.getBoundingClientRect();
    const f = drag.chip.cloneNode(true);
    f.className += " fantasma";
    f.style.width = Math.min(r.width, 220) + "px";
    document.body.appendChild(f);
    drag.fantasma = f;
    drag.chip.classList.add("arrastando");
    document.body.classList.add("modo-arraste");
    if (navigator.vibrate) { try { navigator.vibrate(15); } catch (e) {} }
    moverFantasma(x, y);
  }
  function alvoEm(x, y) {
    if (drag.fantasma) drag.fantasma.style.display = "none";
    const el = document.elementFromPoint(x, y);
    if (drag.fantasma) drag.fantasma.style.display = "";
    return el && el.closest(".alvo");
  }
  function destinoDe(alvo) {
    const a = A.listar().find(x => x.id === drag.id);
    if (!alvo || !a) return null;
    return { a, data: alvo.dataset.data, hora: alvo.dataset.hora || a.hora }; // no mês mantém o horário
  }
  function podeSoltar(dest) {
    if (!dest || !A.horarios(dest.data).includes(dest.hora)) return false;
    if (dest.data === dest.a.data && dest.hora === dest.a.hora) return true;
    return !A.ocupado(dest.data, dest.hora, dest.a.id, A.areaDe(dest.a.servico));
  }
  function moverFantasma(x, y) {
    drag.fantasma.style.transform = "translate(" + (x + 10) + "px," + (y - 18) + "px)";
    const alvo = alvoEm(x, y);
    if (drag.alvo && drag.alvo !== alvo) drag.alvo.classList.remove("alvo-ok", "alvo-ruim");
    drag.alvo = alvo;
    if (alvo) alvo.classList.add(podeSoltar(destinoDe(alvo)) ? "alvo-ok" : "alvo-ruim");
    // rola a grade e a página quando o arraste chega perto da borda
    const wrap = $("grade-wrap"), r = wrap.getBoundingClientRect();
    if (!wrap.hidden) {
      if (y > r.bottom - 40) wrap.scrollTop += 12; else if (y < r.top + 50) wrap.scrollTop -= 12;
      if (x > r.right - 40) wrap.scrollLeft += 12; else if (x < r.left + 70) wrap.scrollLeft -= 12;
    }
    if (y > window.innerHeight - 30) window.scrollBy(0, 12); else if (y < 30) window.scrollBy(0, -12);
  }
  async function soltar(x, y) {
    const dest = destinoDe(alvoEm(x, y));
    limparArraste();
    ignorarClique = true; setTimeout(() => { ignorarClique = false; }, 50);
    if (!dest || (dest.data === dest.a.data && dest.hora === dest.a.hora)) return;
    if (!A.horarios(dest.data).includes(dest.hora)) { toast("A clínica não atende nesse horário."); return; }
    const antes = { data: dest.a.data, hora: dest.a.hora }, id = dest.a.id, pet = dest.a.pet;
    const ok = await executar(() => A.mover(id, dest.data, dest.hora));
    renderTudo();
    if (!ok) return;
    const d = A.dataDe(dest.data);
    toast(pet + " movido para " + DIAS[d.getDay()] + " " + A.br(dest.data).slice(0, 5) + " às " + dest.hora, async () => {
      const volta = await executar(() => A.mover(id, antes.data, antes.hora));
      if (volta) toast("Mudança desfeita");
      renderTudo();
    });
  }
  function limparArraste() {
    clearTimeout(drag.timer);
    if (drag.fantasma) drag.fantasma.remove();
    if (drag.chip) drag.chip.classList.remove("arrastando");
    if (drag.alvo) drag.alvo.classList.remove("alvo-ok", "alvo-ruim");
    document.body.classList.remove("modo-arraste");
    Object.assign(drag, { id: null, chip: null, fantasma: null, ativo: false, alvo: null, timer: null });
  }

  // mouse (e caneta)
  $("aba-agenda").addEventListener("pointerdown", e => {
    if (e.pointerType === "touch" || e.button !== 0) return;
    const chip = e.target.closest(".chip");
    if (!chip) return;
    Object.assign(drag, { id: chip.dataset.id, chip, x0: e.clientX, y0: e.clientY, ativo: false });
    e.preventDefault();
  });
  document.addEventListener("pointermove", e => {
    if (!drag.chip || e.pointerType === "touch") return;
    if (!drag.ativo && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 5) iniciarArraste(e.clientX, e.clientY);
    if (drag.ativo) moverFantasma(e.clientX, e.clientY);
  });
  document.addEventListener("pointerup", e => {
    if (!drag.chip || e.pointerType === "touch") return;
    if (drag.ativo) soltar(e.clientX, e.clientY);
    else { const id = drag.id; limparArraste(); ignorarClique = true; setTimeout(() => { ignorarClique = false; }, 50); abrirModal(id); }
  });

  // toque: segurar para arrastar
  $("aba-agenda").addEventListener("touchstart", e => {
    const chip = e.target.closest(".chip");
    if (!chip || e.touches.length > 1) return;
    const t = e.touches[0];
    Object.assign(drag, { id: chip.dataset.id, chip, x0: t.clientX, y0: t.clientY, ativo: false });
    drag.timer = setTimeout(() => iniciarArraste(drag.x0, drag.y0), 350);
  }, { passive: true });
  document.addEventListener("touchmove", e => {
    if (!drag.chip) return;
    const t = e.touches[0];
    if (!drag.ativo) {
      if (Math.hypot(t.clientX - drag.x0, t.clientY - drag.y0) > 8) limparArraste(); // é rolagem, não arraste
      return;
    }
    e.preventDefault(); // durante o arraste a página não rola
    moverFantasma(t.clientX, t.clientY);
  }, { passive: false });
  document.addEventListener("touchend", e => {
    if (!drag.chip) return;
    if (drag.ativo) { const t = e.changedTouches[0]; e.preventDefault(); soltar(t.clientX, t.clientY); }
    else limparArraste(); // toque rápido: o "click" abre o atendimento
  });
  document.addEventListener("touchcancel", limparArraste);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && drag.ativo) limparArraste(); });

  /* =====================================================================
     LISTA DE AGENDAMENTOS com seleção em massa
     ===================================================================== */
  function filtrados() {
    const q = $("f-busca").value.trim().toLowerCase(), st = $("f-status").value, sv = $("f-servico").value, per = $("f-periodo").value;
    const hoje = A.iso(new Date()), em7 = A.iso(addDias(new Date(), 7));
    const mIni = A.iso(inicioMes(new Date())), mFim = A.iso(fimMes(new Date()));
    return A.listar().filter(a => {
      if (q && !(a.tutor + " " + a.pet + " " + a.fone + " " + (a.cpf || "") + " " + (a.animal || "")).toLowerCase().includes(q)) return false;
      if (st && a.status !== st) return false;
      if (sv && a.servico !== sv) return false;
      if (per === "hoje" && a.data !== hoje) return false;
      if (per === "proximos" && !(a.data >= hoje && a.data <= em7)) return false;
      if (per === "mes" && !(a.data >= mIni && a.data <= mFim)) return false;
      if (per === "passados" && !(a.data < hoje)) return false;
      return true;
    }).sort((x, y) => (x.data + x.hora).localeCompare(y.data + y.hora));
  }

  function selectStatus(a) {
    return '<select class="st-sel st-' + a.status + '" data-status-id="' + esc(a.id) + '" aria-label="Status de ' + esc(a.pet) + '">' +
      Object.keys(A.STATUS).map(k => '<option value="' + k + '"' + (k === a.status ? " selected" : "") + ">" + A.STATUS[k] + "</option>").join("") + "</select>";
  }

  function renderLista() {
    const l = filtrados(), existentes = new Set(A.listar().map(a => a.id));
    estado.sel.forEach(id => { if (!existentes.has(id)) estado.sel.delete(id); });
    $("corpo-lista").innerHTML = l.length ? l.map(a => {
      const marcado = estado.sel.has(a.id);
      return '<tr class="' + (marcado ? "selecionada" : "") + '">' +
        '<td class="col-sel"><input type="checkbox" data-sel="' + esc(a.id) + '"' + (marcado ? " checked" : "") + ' aria-label="Selecionar ' + esc(a.pet) + '"></td>' +
        '<td data-label="Data e hora"><strong>' + A.br(a.data) + "</strong><small>" + a.hora + "</small></td>" +
        '<td data-label="Tutor">' + esc(a.tutor) + "<small>" + esc(a.fone) + (a.cpf ? ", CPF " + esc(a.cpf) : "") + "</small></td>" +
        '<td data-label="Pet">' + iconeEspecie(a.especie) + " " + esc(a.pet) + "<small>" + esc(A.nomeEspecie(a)) + "</small></td>" +
        '<td data-label="Serviço">' + icone(ICONE_AREA[A.areaDe(a.servico)]) + " " + esc(a.servico) + "</td>" +
        '<td data-label="Status">' + selectStatus(a) + "</td>" +
        '<td class="acoes-td"><div class="acoes-linha">' +
        '<a class="mini-btn" target="_blank" rel="noopener" href="' + zap(a.fone) + '" aria-label="WhatsApp de ' + esc(a.tutor) + '">' + icone("whatsapp") + "</a>" +
        '<button class="mini-btn" data-acao="editar" data-id="' + esc(a.id) + '">Editar</button></div></td></tr>';
    }).join("") : '<tr><td colspan="7" class="vazio-tab">' + (A.listar().length ? "Nenhum agendamento com esses filtros." : "Nenhum agendamento ainda.") + "</td></tr>";
    atualizarBarraSel(l);
  }

  function atualizarBarraSel(l) {
    l = l || filtrados();
    const n = estado.sel.size, visiveisSel = l.filter(a => estado.sel.has(a.id)).length;
    $("barra-sel").hidden = n === 0;
    $("sel-qtd").textContent = n + (n === 1 ? " selecionado" : " selecionados");
    const todos = $("sel-todos");
    todos.checked = l.length > 0 && visiveisSel === l.length;
    todos.indeterminate = visiveisSel > 0 && visiveisSel < l.length;
  }

  ["f-busca", "f-status", "f-servico", "f-periodo"].forEach(id => $(id).addEventListener("input", renderLista));
  $("sel-todos").addEventListener("change", e => {
    filtrados().forEach(a => { if (e.target.checked) estado.sel.add(a.id); else estado.sel.delete(a.id); });
    renderLista();
  });
  $("corpo-lista").addEventListener("change", async e => {
    const cb = e.target.closest("[data-sel]"), st = e.target.closest("[data-status-id]");
    if (cb) {
      if (cb.checked) estado.sel.add(cb.dataset.sel); else estado.sel.delete(cb.dataset.sel);
      cb.closest("tr").classList.toggle("selecionada", cb.checked);
      atualizarBarraSel();
    }
    if (st) {
      const status = st.value;
      const r = await executar(() => A.mudarStatus([st.dataset.statusId], status));
      if (r) toast(r.bloqueados.length ? "Não deu: o horário já foi ocupado por outro agendamento." : "Status alterado para " + A.STATUS[status].toLowerCase());
      renderTudo();
    }
  });
  $("corpo-lista").addEventListener("click", e => {
    const b = e.target.closest("[data-acao]");
    if (b && b.dataset.acao === "editar") abrirModal(b.dataset.id);
  });

  document.querySelectorAll("[data-massa]").forEach(b => b.addEventListener("click", async () => {
    const status = b.dataset.massa, ids = Array.from(estado.sel);
    const r = await executar(() => A.mudarStatus(ids, status));
    if (r) {
      toast(r.alterados + (r.alterados === 1 ? " agendamento marcado" : " agendamentos marcados") + " como " + A.STATUS[status].toLowerCase() +
        (r.bloqueados.length ? ". " + r.bloqueados.length + " não mudou porque o horário já está ocupado." : ""));
      estado.sel.clear(); // limpa a seleção para não excluir nada sem querer depois
    }
    renderTudo();
  }));
  $("sel-excluir").addEventListener("click", async () => {
    const n = estado.sel.size;
    if (!confirm("Excluir " + n + (n === 1 ? " agendamento" : " agendamentos") + " definitivamente?")) return;
    const ok = await executar(() => A.excluir(Array.from(estado.sel)).then(() => true));
    if (ok) { estado.sel.clear(); toast(n + (n === 1 ? " agendamento excluído" : " agendamentos excluídos")); }
    renderTudo();
  });
  $("sel-limpar").addEventListener("click", () => { estado.sel.clear(); renderLista(); });

  function baixarCsv(lista, nome) {
    const linhas = [["Data", "Hora", "Tutor", "CPF", "Telefone", "Pet", "Espécie", "Serviço", "Status", "Observações"]]
      .concat(lista.map(a => [A.br(a.data), a.hora, a.tutor, a.cpf || "", a.fone, a.pet, A.nomeEspecie(a), a.servico, A.STATUS[a.status], a.obs || ""]));
    const csv = "﻿" + linhas.map(l => l.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(";")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url; link.download = nome; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  $("btn-csv").addEventListener("click", () => baixarCsv(filtrados(), "agendamentos.csv"));
  $("sel-csv").addEventListener("click", () => baixarCsv(A.listar().filter(a => estado.sel.has(a.id)), "agendamentos-selecionados.csv"));

  /* =====================================================================
     CLIENTES: blocos ou lista, busca, filtros e período
     ===================================================================== */
  function intervaloCli() {
    const c = estado.cli, r = c.ref;
    if (c.per === "dia") return [A.iso(r), A.iso(r), DIAS_LONGOS[r.getDay()] + ", " + r.getDate() + " de " + MESES_LONGOS[r.getMonth()]];
    if (c.per === "semana") { const s = segunda(r), f = addDias(s, 6); return [A.iso(s), A.iso(f), curta(s) + " a " + curta(f)]; }
    if (c.per === "mes") return [A.iso(inicioMes(r)), A.iso(fimMes(r)), MESES_LONGOS[r.getMonth()] + " de " + r.getFullYear()];
    return null;
  }

  // agrupa os agendamentos por cliente (telefone). Com período, conta só os atendimentos dentro dele.
  function montarClientes(intervalo) {
    const hoje = A.iso(new Date()), mapa = {};
    A.listar().forEach(a => {
      const k = String(a.fone).replace(/\D/g, "") || a.tutor.toLowerCase();
      const c = mapa[k] || (mapa[k] = { nome: a.tutor, fone: a.fone, cpf: "", pets: {}, especies: new Set(), total: 0, noPeriodo: 0, proximo: null, ultimo: null, servicos: new Set() });
      if (a.cpf) c.cpf = a.cpf;
      c.pets[a.pet] = a;
      c.especies.add(a.especie);
      if (a.status === "cancelado") return;
      c.total++;
      if (intervalo && a.data >= intervalo[0] && a.data <= intervalo[1]) { c.noPeriodo++; c.servicos.add(a.servico); }
      if (!intervalo) c.servicos.add(a.servico);
      const chave = a.data + " " + a.hora;
      if ((a.status === "pendente" || a.status === "confirmado") && a.data >= hoje && (!c.proximo || chave < c.proximo.chave)) c.proximo = { chave, data: a.data, hora: a.hora };
      if (a.status === "concluido" && (!c.ultimo || chave > c.ultimo.chave)) c.ultimo = { chave, data: a.data };
    });
    let lista = Object.keys(mapa).map(k => mapa[k]);
    if (intervalo) lista = lista.filter(c => c.noPeriodo > 0);
    return lista;
  }

  function clientesFiltrados() {
    const intervalo = intervaloCli();
    const q = $("c-busca").value.trim().toLowerCase(), esp = $("c-especie").value, sit = $("c-situacao").value, ordem = $("c-ordem").value;
    const seisMeses = A.iso(addDias(new Date(), -182));
    const l = montarClientes(intervalo).filter(c => {
      if (q && !(c.nome + " " + c.fone + " " + c.cpf + " " + Object.keys(c.pets).join(" ")).toLowerCase().includes(q)) return false;
      if (esp && !c.especies.has(esp)) return false;
      if (sit === "proximo" && !c.proximo) return false;
      if (sit === "sem" && c.proximo) return false;
      if (sit === "sumido" && (c.proximo || (c.ultimo && c.ultimo.data >= seisMeses))) return false;
      return true;
    });
    const cmp = {
      nome: (x, y) => x.nome.localeCompare(y.nome),
      total: (x, y) => (intervalo ? y.noPeriodo - x.noPeriodo : y.total - x.total) || x.nome.localeCompare(y.nome),
      proximo: (x, y) => (x.proximo ? x.proximo.chave : "9").localeCompare(y.proximo ? y.proximo.chave : "9"),
      ultimo: (x, y) => (y.ultimo ? y.ultimo.chave : "0").localeCompare(x.ultimo ? x.ultimo.chave : "0")
    };
    return { lista: l.sort(cmp[ordem] || cmp.nome), intervalo };
  }

  function petsHtml(c) {
    return Object.keys(c.pets).map(p => "<span>" + iconeEspecie(c.pets[p].especie) + " " + esc(p) +
      (c.pets[p].especie === "Outro" && c.pets[p].animal ? " <small>(" + esc(c.pets[p].animal) + ")</small>" : "") + "</span>").join("");
  }

  function renderClientes() {
    const c = estado.cli, { lista, intervalo } = clientesFiltrados();
    document.querySelectorAll("[data-per]").forEach(b => b.setAttribute("aria-pressed", b.dataset.per === c.per));
    document.querySelectorAll("[data-modo]").forEach(b => b.setAttribute("aria-pressed", b.dataset.modo === c.modo));
    $("c-nav").hidden = c.per === "tudo";
    if (intervalo) $("c-rotulo").textContent = intervalo[2];
    $("c-contagem").textContent = lista.length + (lista.length === 1 ? " cliente" : " clientes") + (intervalo ? " atendidos no período" : "");
    const atend = cl => (intervalo ? cl.noPeriodo : cl.total);
    const caixa = $("clientes");
    caixa.className = c.modo === "lista" ? "clientes-lista painel" : "clientes";
    if (!lista.length) {
      caixa.innerHTML = '<div class="vazio-cli">' + (A.listar().length ? "Nenhum cliente com esses filtros." : "Nenhum cliente ainda. Eles aparecem aqui quando alguém agenda pelo site.") + "</div>";
      return;
    }
    if (c.modo === "lista") {
      caixa.innerHTML = '<table class="tabela tabela-cli"><thead><tr><th>Cliente</th><th>Pets</th><th>Atendimentos</th><th>Próximo</th><th>Última visita</th><th></th></tr></thead><tbody>' +
        lista.map(cl => "<tr>" +
          '<td data-label="Cliente"><strong>' + esc(cl.nome) + "</strong><small>" + esc(cl.fone) + (cl.cpf ? ", CPF " + esc(cl.cpf) : "") + "</small></td>" +
          '<td data-label="Pets"><div class="pets">' + petsHtml(cl) + "</div></td>" +
          '<td data-label="Atendimentos">' + atend(cl) + "</td>" +
          '<td data-label="Próximo">' + (cl.proximo ? A.br(cl.proximo.data) + " " + cl.proximo.hora : "–") + "</td>" +
          '<td data-label="Última visita">' + (cl.ultimo ? A.br(cl.ultimo.data) : "–") + "</td>" +
          '<td class="acoes-td"><div class="acoes-linha"><button class="mini-btn" data-ver-cli="' + esc(cl.fone) + '">Agendamentos</button>' +
          '<a class="mini-btn ok" target="_blank" rel="noopener" href="' + zap(cl.fone) + '" aria-label="WhatsApp de ' + esc(cl.nome) + '">' + icone("whatsapp") + "</a></div></td></tr>").join("") +
        "</tbody></table>";
      return;
    }
    caixa.innerHTML = lista.map(cl =>
      '<article class="cliente"><div class="cli-topo"><div class="avatar">' + esc(iniciais(cl.nome)) + "</div>" +
      "<div><strong>" + esc(cl.nome) + "</strong><small>" + esc(cl.fone) + "</small></div></div>" +
      '<div class="pets">' + petsHtml(cl) + "</div>" +
      '<div class="cli-info"><b>' + atend(cl) + "</b> atendimento" + (atend(cl) === 1 ? "" : "s") + (intervalo ? " no período" : "") +
      (cl.servicos.size ? ": " + esc(Array.from(cl.servicos).join(", ")) : "") +
      (cl.proximo ? "<br>Próximo: <b>" + A.br(cl.proximo.data) + " às " + cl.proximo.hora + "</b>" : "") +
      (cl.ultimo ? "<br>Última visita: <b>" + A.br(cl.ultimo.data) + "</b>" : "") + "</div>" +
      '<div class="cli-acoes"><button class="mini-btn" data-ver-cli="' + esc(cl.fone) + '">Ver agendamentos</button>' +
      '<a class="mini-btn ok" target="_blank" rel="noopener" href="' + zap(cl.fone) + '">' + icone("whatsapp") + " WhatsApp</a></div></article>").join("");
  }

  ["c-busca", "c-especie", "c-situacao", "c-ordem"].forEach(id => $(id).addEventListener("input", renderClientes));
  document.querySelectorAll("[data-per]").forEach(b => b.addEventListener("click", () => { estado.cli.per = b.dataset.per; renderClientes(); }));
  document.querySelectorAll("[data-modo]").forEach(b => b.addEventListener("click", () => {
    estado.cli.modo = b.dataset.modo;
    try { localStorage.setItem("hobby_admin_modo_cli", b.dataset.modo); } catch (e) {}
    renderClientes();
  }));
  try { estado.cli.modo = localStorage.getItem("hobby_admin_modo_cli") || "blocos"; } catch (e) {}
  function moverCli(passo) {
    const c = estado.cli;
    if (c.per === "dia") c.ref = addDias(c.ref, passo);
    else if (c.per === "semana") c.ref = addDias(c.ref, 7 * passo);
    else c.ref = new Date(c.ref.getFullYear(), c.ref.getMonth() + passo, 1);
    renderClientes();
  }
  $("c-ant").addEventListener("click", () => moverCli(-1));
  $("c-prox").addEventListener("click", () => moverCli(1));
  $("clientes").addEventListener("click", e => {
    const b = e.target.closest("[data-ver-cli]");
    if (!b) return;
    $("f-busca").value = b.dataset.verCli; $("f-status").value = ""; $("f-servico").value = ""; $("f-periodo").value = "";
    trocarAba("lista");
  });

  /* ---------- abas ---------- */
  function trocarAba(aba) {
    estado.aba = aba;
    document.querySelectorAll(".nav-btn").forEach(x => x.classList.toggle("ativo", x.dataset.aba === aba));
    ["agenda", "lista", "clientes"].forEach(a => { $("aba-" + a).hidden = a !== aba; });
    $("titulo-aba").textContent = TITULOS[aba];
    renderTudo();
  }
  document.querySelectorAll(".nav-btn").forEach(b => b.addEventListener("click", () => trocarAba(b.dataset.aba)));

  function renderTudo() {
    $("data-hoje").textContent = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    renderStats(); renderAgenda(); renderLista(); renderClientes();
  }

  /* =====================================================================
     MODAL (novo / editar)
     ===================================================================== */
  const modal = $("modal"), form = $("form-ag"), campos = form.elements;
  const atualizarCampoAnimal = A.ligarCampoAnimal(campos.especie, $("m-campo-animal"));

  function preencherHoras(data, selecionada, ignorarId) {
    const lista = data ? A.horarios(data) : [], area = A.areaDe(campos.servico.value);
    if (!lista.length) { campos.hora.innerHTML = '<option value="">' + (data ? "Fechado aos domingos" : "Escolha a data") + "</option>"; return; }
    campos.hora.innerHTML = lista.map(h => {
      const oc = A.ocupado(data, h, ignorarId, area);
      return '<option value="' + h + '"' + (oc ? " disabled" : "") + (h === selecionada ? " selected" : "") + ">" + h + (oc ? " (ocupado)" : "") + "</option>";
    }).join("");
    if (!campos.hora.value || campos.hora.selectedOptions[0].disabled) {
      const livre = lista.find(h => !A.ocupado(data, h, ignorarId, area));
      campos.hora.value = livre || "";
    }
  }

  function abrirModal(id, pre) {
    const a = id ? A.listar().find(x => x.id === id) : null;
    estado.editando = a ? a.id : null;
    const area = estado.area || "vet";
    const v = a || Object.assign({ tutor: "", cpf: "", fone: "", pet: "", especie: "Cachorro", animal: "", servico: area === "estetica" ? "Banho" : "Consulta",
      data: A.iso(new Date()), hora: "", status: "confirmado", obs: "" }, pre || {});
    ["tutor", "cpf", "fone", "pet", "especie", "servico", "data", "status", "obs"].forEach(k => { campos[k].value = v[k] || ""; });
    atualizarCampoAnimal();
    campos.animal.value = v.animal || "";
    if (window.Validacao) { Validacao.atualizar(campos.cpf); Validacao.atualizar(campos.fone); }
    preencherHoras(v.data, v.hora, estado.editando);
    $("modal-titulo").textContent = a ? "Agendamento" : "Novo agendamento";
    $("btn-excluir").hidden = !a;
    $("link-zap").hidden = !a;
    if (a) $("link-zap").href = zap(a.fone);
    $("meta-criado").textContent = a && a.criado
      ? "Pedido em " + new Date(a.criado).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) + (a.origem === "site" ? ", pelo site" : ", pelo painel")
      : "";
    $("erro-modal").hidden = true;
    modal.showModal();
  }

  campos.data.addEventListener("change", () => preencherHoras(campos.data.value, campos.hora.value, estado.editando));
  campos.servico.addEventListener("change", () => preencherHoras(campos.data.value, campos.hora.value, estado.editando));
  $("btn-novo").addEventListener("click", () => abrirModal(null));
  $("modal-fechar").addEventListener("click", () => modal.close());
  modal.addEventListener("click", e => { if (e.target === modal) modal.close(); });

  function erroModal(t) { $("erro-modal").textContent = t; $("erro-modal").hidden = false; }
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const dados = {
      tutor: campos.tutor.value.trim(), cpf: campos.cpf.value.trim(), fone: campos.fone.value.trim(), pet: campos.pet.value.trim(),
      especie: campos.especie.value, animal: campos.especie.value === "Outro" ? campos.animal.value.trim() : "",
      servico: campos.servico.value, data: campos.data.value, hora: campos.hora.value, status: campos.status.value, obs: campos.obs.value.trim()
    };
    if (!dados.hora) return erroModal("Escolha um horário disponível.");
    const botao = form.querySelector('button[type="submit"]');
    botao.disabled = true;
    try {
      if (estado.editando) { await A.atualizar(estado.editando, dados); toast("Agendamento salvo"); }
      else { await A.criar(dados); toast("Agendamento criado"); }
      modal.close();
    } catch (err) {
      if (err.status === 401) { modal.close(); mostrarLogin("Sua sessão expirou. Entre de novo."); }
      else erroModal(err.message);
    }
    botao.disabled = false;
    renderTudo();
  });

  $("btn-excluir").addEventListener("click", async () => {
    if (!confirm("Excluir este agendamento definitivamente?")) return;
    const id = estado.editando;
    const ok = await executar(() => A.excluir([id]).then(() => true));
    if (ok) { estado.sel.delete(id); modal.close(); toast("Agendamento excluído"); }
    renderTudo();
  });

  /* ---------- dados de exemplo / limpar ---------- */
  $("btn-seed").addEventListener("click", async () => {
    if (!confirm("Adicionar agendamentos de exemplo em volta da data de hoje" + (servidor() ? " no banco de dados" : "") + "?")) return;
    const ok = await executar(() => A.seedDemo().then(() => true));
    if (ok) toast("Dados de exemplo carregados");
    renderTudo();
  });
  $("btn-limpar").addEventListener("click", async () => {
    if (!confirm(servidor() ? "Apagar TODOS os agendamentos do banco de dados? Isso não tem volta." : "Apagar TODOS os agendamentos deste navegador?")) return;
    const ok = await executar(() => A.limpar().then(() => true));
    if (ok) { estado.sel.clear(); toast("Todos os agendamentos foram apagados"); }
    renderTudo();
  });

  /* ---------- atualização automática ---------- */
  // Busca de novo no servidor (ou no navegador) quando o painel volta a ficar visível
  // e a cada 60 segundos, para aparecerem os agendamentos novos feitos pelo site.
  async function atualizarSozinho() {
    if ($("app").hidden || drag.ativo || modal.open || modalSenha.open || estado.ocupado || document.hidden) return;
    try { await A.recarregar(); renderTudo(); }
    catch (e) { if (e.status === 401) mostrarLogin("Sua sessão expirou. Entre de novo."); }
  }
  window.addEventListener("focus", atualizarSozinho);
  window.addEventListener("storage", () => { if (!servidor()) atualizarSozinho(); });
  setInterval(atualizarSozinho, 60000);
  if (telaPequena.addEventListener) telaPequena.addEventListener("change", () => { if (!$("app").hidden) renderAgenda(); });

  prepararLogin();
})();
