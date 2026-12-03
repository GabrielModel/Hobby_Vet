/* ===== Agenda da Hobby Clínica e Pet Shop =====
   Funciona de dois jeitos, e descobre sozinho qual usar:

   1) SERVIDOR (XAMPP): o site está em http://localhost/... com PHP e MySQL.
      Os agendamentos são salvos no banco pela API da pasta api/.
   2) DEMONSTRAÇÃO: não há PHP (ex.: GitHub Pages ou arquivo aberto direto).
      Os agendamentos ficam só neste navegador (localStorage).

   A clínica tem duas agendas que funcionam ao mesmo tempo:
     - Veterinária: consulta, vacinação, exame e cirurgia
     - Banho e tosa: banho e banho e tosa
   Então às 10:00 pode ter uma consulta E um banho, mas não duas consultas. */
(function () {
  "use strict";
  const CHAVE_LOCAL = "hobby_agendamentos";
  const DIAS_ANTECEDENCIA = 60;

  const STATUS = { pendente: "Pendente", confirmado: "Confirmado", concluido: "Concluído", cancelado: "Cancelado" };
  const AREA_DO_SERVICO = {
    "Consulta": "vet", "Vacinação": "vet", "Exame": "vet", "Cirurgia": "vet",
    "Banho": "estetica", "Banho e tosa": "estetica"
  };
  const SERVICOS = Object.keys(AREA_DO_SERVICO);
  const AREAS = { vet: "Veterinária", estetica: "Banho e tosa" };
  const ESPECIES = ["Cachorro", "Gato", "Outro"];

  /* ---------- utilitários ---------- */
  const pad = n => (n < 10 ? "0" : "") + n;
  const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const dataDe = s => { const p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); };
  const br = s => s.split("-").reverse().join("/");
  const esc = t => String(t == null ? "" : t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const areaDe = servico => AREA_DO_SERVICO[servico] || "vet";
  const nomeEspecie = a => (a.especie === "Outro" && a.animal ? a.animal : a.especie); // "Outro" + Coelho = Coelho

  /* Horários de 30 em 30 min: seg a sex 9h–19h, sábado 9h–14h, domingo fechado (igual ao api/config.php) */
  function horarios(dataIso) {
    const dia = dataDe(dataIso).getDay();
    if (dia === 0) return [];
    const fim = dia === 6 ? 14 : 19, lista = [];
    for (let h = 9; h < fim; h++) { lista.push(pad(h) + ":00"); lista.push(pad(h) + ":30"); }
    return lista;
  }

  /* Erro com o código HTTP junto (409 = horário ocupado, 401 = precisa de login, 422 = dado inválido) */
  function Falha(mensagem, status) { const e = new Error(mensagem); e.status = status || 0; return e; }

  /* =====================================================================
     QUAL MODO? (servidor ou demonstração)
     ===================================================================== */
  const estado = { modo: null, erroBanco: "", cache: [] };
  let detectando = null;

  function iniciar() {
    if (detectando) return detectando;
    detectando = (async () => {
      if (location.protocol === "file:") { estado.modo = "local"; return estado.modo; }
      try {
        const r = await fetch("api/status.php", { cache: "no-store", headers: { "X-Requested-With": "fetch" } });
        const tipo = r.headers.get("content-type") || "";
        if (!r.ok || tipo.indexOf("json") === -1) throw new Error("sem PHP");
        const j = await r.json();
        estado.modo = "servidor";
        estado.erroBanco = j.banco ? "" : (j.erro || "O banco de dados não está conectado.");
      } catch (e) {
        estado.modo = "local"; // GitHub Pages, arquivo aberto direto, ou servidor sem PHP
      }
      return estado.modo;
    })();
    return detectando;
  }

  /* ---------- chamada à API em PHP ---------- */
  async function api(caminho, opcoes) {
    opcoes = opcoes || {};
    const conf = { method: opcoes.metodo || "GET", headers: { "X-Requested-With": "fetch" }, credentials: "same-origin", cache: "no-store" };
    if (opcoes.corpo !== undefined) { conf.headers["Content-Type"] = "application/json"; conf.body = JSON.stringify(opcoes.corpo); }
    let r;
    try { r = await fetch("api/" + caminho, conf); }
    catch (e) { throw Falha("Sem conexão com o servidor. Confira se o Apache do XAMPP está ligado.", 0); }
    let j = null;
    try { j = await r.json(); } catch (e) { /* resposta sem JSON */ }
    if (!r.ok) throw Falha((j && j.erro) || "Erro no servidor (" + r.status + ").", r.status);
    return j || {};
  }

  /* =====================================================================
     MODO DEMONSTRAÇÃO (localStorage) — mesmas regras do servidor
     ===================================================================== */
  let memoria = []; // plano B se o navegador bloquear o localStorage
  const local = {
    ler() { try { return JSON.parse(localStorage.getItem(CHAVE_LOCAL)) || []; } catch (e) { return memoria; } },
    gravar(lista) { memoria = lista; try { localStorage.setItem(CHAVE_LOCAL, JSON.stringify(lista)); } catch (e) {} },
    ocupado(data, hora, ignorarId, area) {
      return local.ler().some(a => a.data === data && a.hora === hora && a.status !== "cancelado" && a.id !== ignorarId && areaDe(a.servico) === area);
    },
    criar(a, origem) {
      if (!horarios(a.data).includes(a.hora)) throw Falha("Esse horário não existe no expediente da clínica.", 422);
      if (a.status !== "cancelado" && local.ocupado(a.data, a.hora, null, areaDe(a.servico))) {
        throw Falha("Esse horário acabou de ser ocupado na agenda de " + AREAS[areaDe(a.servico)].toLowerCase() + ". Escolha outro.", 409);
      }
      const novo = Object.assign({}, a, {
        id: "A" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
        area: areaDe(a.servico), status: a.status || "pendente", origem: origem, criado: new Date().toISOString()
      });
      local.gravar(local.ler().concat([novo]));
      return novo;
    },
    atualizar(id, patch) {
      const lista = local.ler(), atual = lista.find(a => a.id === id);
      if (!atual) throw Falha("Agendamento não encontrado.", 404);
      const novo = Object.assign({}, atual, patch);
      novo.area = areaDe(novo.servico);
      if (!horarios(novo.data).includes(novo.hora)) throw Falha("A clínica não atende nesse horário.", 422);
      if (novo.status !== "cancelado" && local.ocupado(novo.data, novo.hora, id, novo.area)) {
        throw Falha("Esse horário já tem atendimento na agenda de " + AREAS[novo.area].toLowerCase() + ".", 409);
      }
      local.gravar(lista.map(a => (a.id === id ? novo : a)));
      return novo;
    }
  };

  /* =====================================================================
     FUNÇÕES PÚBLICAS (usadas pelo site e pelo painel)
     ===================================================================== */

  /* Quantos horários livres em cada dia dos próximos dias: { "2026-11-28": 12, ... } */
  async function disponibilidade(area) {
    await iniciar();
    if (estado.modo === "servidor") {
      const j = await api("horarios.php?dias=" + DIAS_ANTECEDENCIA + "&area=" + area);
      const mapa = {};
      (j.dias || []).forEach(d => { mapa[d.data] = d.livres; });
      return mapa;
    }
    const mapa = {}, hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    for (let i = 0; i < DIAS_ANTECEDENCIA; i++) {
      const d = new Date(hoje); d.setDate(d.getDate() + i);
      const di = iso(d), n = livresLocal(di, area).length;
      if (horarios(di).length) mapa[di] = n;
    }
    return mapa;
  }
  function livresLocal(dataIso, area) {
    const agora = new Date();
    return horarios(dataIso).filter(h => !local.ocupado(dataIso, h, null, area) && new Date(dataIso + "T" + h) > agora);
  }

  /* Horários livres de um dia numa agenda: ["09:00", "09:30", ...] */
  async function livresDoDia(dataIso, area) {
    await iniciar();
    if (estado.modo === "servidor") return (await api("horarios.php?data=" + dataIso + "&area=" + area)).livres || [];
    return livresLocal(dataIso, area);
  }

  /* Pedido de horário feito pelo site (entra como "pendente") */
  async function agendar(dados) {
    await iniciar();
    if (estado.modo === "servidor") return (await api("agendar.php", { metodo: "POST", corpo: dados })).agendamento;
    const limpo = Object.assign({}, dados, { status: "pendente" });
    if (limpo.website) return Object.assign({ id: "isca" }, limpo); // robô: finge sucesso e não grava
    delete limpo.website;
    return local.criar(limpo, "site");
  }

  /* ---------- painel: dados ---------- */
  const listar = () => estado.cache; // lista já carregada (use recarregar() para buscar de novo)

  async function recarregar() {
    await iniciar();
    estado.cache = estado.modo === "servidor" ? (await api("agendamentos.php")).agendamentos || [] : local.ler();
    return estado.cache;
  }

  /* Verificação rápida na lista carregada (o servidor confere de novo ao gravar) */
  function ocupado(data, hora, ignorarId, area) {
    area = area || "vet";
    return estado.cache.some(a => a.data === data && a.hora === hora && a.status !== "cancelado" &&
      a.id !== ignorarId && areaDe(a.servico) === area);
  }

  async function criar(dados) {
    await iniciar();
    const r = estado.modo === "servidor"
      ? (await api("agendamentos.php", { metodo: "POST", corpo: dados })).agendamento
      : local.criar(dados, "admin");
    await recarregar();
    return r;
  }

  async function atualizar(id, patch) {
    await iniciar();
    const r = estado.modo === "servidor"
      ? (await api("agendamentos.php", { metodo: "PUT", corpo: Object.assign({ id: id }, patch) })).agendamento
      : local.atualizar(id, patch);
    await recarregar();
    return r;
  }

  const mover = (id, data, hora) => atualizar(id, { data, hora });

  /* Muda o status de vários. Devolve { alterados, bloqueados: [ids que não deu para reativar] } */
  async function mudarStatus(ids, status) {
    await iniciar();
    let r;
    if (estado.modo === "servidor") {
      r = await api("agendamentos.php?acao=massa", { metodo: "POST", corpo: { ids, status } });
    } else {
      r = { alterados: 0, bloqueados: [] };
      ids.forEach(id => {
        try { local.atualizar(id, { status }); r.alterados++; }
        catch (e) { if (e.status === 409) r.bloqueados.push(id); else throw e; }
      });
    }
    await recarregar();
    return r;
  }

  async function excluir(ids) {
    await iniciar();
    ids = [].concat(ids);
    if (estado.modo === "servidor") await api("agendamentos.php?ids=" + ids.map(encodeURIComponent).join(","), { metodo: "DELETE" });
    else { const s = new Set(ids); local.gravar(local.ler().filter(a => !s.has(a.id))); }
    await recarregar();
  }

  async function limpar() {
    await iniciar();
    if (estado.modo === "servidor") await api("agendamentos.php?todos=1", { metodo: "DELETE" });
    else local.gravar([]);
    await recarregar();
  }

  /* Dados de exemplo, sempre em volta da data de hoje */
  async function seedDemo() {
    await iniciar();
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    const dados = [
      [-9, "10:00", "Mariana Souza", "(51) 98111-2201", "Thor", "Cachorro", "Banho e tosa", "concluido"],
      [-3, "09:00", "Mariana Souza", "(51) 98111-2201", "Thor", "Cachorro", "Consulta", "concluido"],
      [-2, "10:30", "Carlos Pereira", "(51) 98222-3302", "Mel", "Gato", "Vacinação", "concluido"],
      [-1, "14:00", "Fernanda Lima", "(51) 98333-4403", "Bidu", "Cachorro", "Exame", "concluido"],
      [-1, "16:30", "Rafael Costa", "(51) 98444-5504", "Luna", "Gato", "Consulta", "cancelado"],
      [0, "09:30", "Juliana Alves", "(51) 98555-6605", "Pipoca", "Cachorro", "Cirurgia", "confirmado"],
      [0, "09:30", "Diego Santos", "(51) 98888-9908", "Rex", "Cachorro", "Banho", "confirmado"],
      [0, "11:00", "Bruno Martins", "(51) 98666-7706", "Simba", "Gato", "Consulta", "confirmado"],
      [0, "12:00", "Lucas Ferreira", "(51) 98123-4520", "Bob", "Cachorro", "Banho e tosa", "pendente"],
      [0, "13:00", "Camila Rocha", "(51) 98777-8807", "Nina", "Cachorro", "Vacinação", "pendente"],
      [0, "17:30", "Mariana Souza", "(51) 98111-2201", "Toby", "Cachorro", "Consulta", "pendente"],
      [1, "09:00", "Diego Santos", "(51) 98888-9908", "Rex", "Cachorro", "Exame", "confirmado"],
      [1, "13:30", "Patrícia Gomes", "(51) 98999-1019", "Mia", "Gato", "Consulta", "pendente"],
      [1, "11:00", "Aline Barros", "(51) 98234-5621", "Frida", "Gato", "Banho", "pendente"],
      [2, "10:00", "Lucas Ferreira", "(51) 98123-4520", "Bob", "Cachorro", "Vacinação", "confirmado"],
      [2, "16:00", "Aline Barros", "(51) 98234-5621", "Frida", "Gato", "Cirurgia", "pendente"],
      [3, "11:30", "Carlos Pereira", "(51) 98222-3302", "Zeca", "Cachorro", "Consulta", "pendente"],
      [3, "11:30", "Renata Dias", "(51) 98321-6543", "Floquinho", "Outro:Coelho", "Banho", "pendente"],
      [4, "09:30", "Fernanda Lima", "(51) 98333-4403", "Mingau", "Gato", "Vacinação", "pendente"],
      [5, "10:00", "Rafael Costa", "(51) 98444-5504", "Luna", "Gato", "Exame", "pendente"],
      [7, "13:30", "Camila Rocha", "(51) 98777-8807", "Nina", "Cachorro", "Consulta", "pendente"],
      [12, "10:00", "Renata Dias", "(51) 98321-6543", "Kiwi", "Outro:Calopsita", "Consulta", "pendente"],
      [16, "09:00", "Mariana Souza", "(51) 98111-2201", "Thor", "Cachorro", "Banho e tosa", "pendente"]
    ];
    const lista = dados.map(d => {
      const dia = new Date(hoje); dia.setDate(dia.getDate() + d[0]);
      if (dia.getDay() === 0) dia.setDate(dia.getDate() + 1); // pula domingo
      const di = iso(dia), [especie, animal] = d[5].split(":");
      let hora = d[1];
      if (!horarios(di).includes(hora)) hora = horarios(di)[2]; // sábado fecha mais cedo
      return { data: di, hora, tutor: d[2], fone: d[3], pet: d[4], especie, animal: animal || "", servico: d[6], status: d[7], obs: "" };
    });
    if (estado.modo === "servidor") {
      await api("agendamentos.php?acao=lote", { metodo: "POST", corpo: { agendamentos: lista } });
    } else {
      lista.forEach(a => { try { local.criar(a, "admin"); } catch (e) { /* horário ocupado: pula */ } });
    }
    await recarregar();
  }

  /* ---------- painel: login ---------- */
  const SENHA_DEMO = "admin123"; // só no modo demonstração; no XAMPP o login é conferido pelo api/auth.php
  async function sessao() {
    await iniciar();
    if (estado.modo === "servidor") return api("auth.php?acao=sessao");
    let logado = false;
    try { logado = sessionStorage.getItem("hobby_admin") === "1"; } catch (e) {}
    return { logado, nome: logado ? "Administrador" : null };
  }
  async function login(email, senha) {
    await iniciar();
    if (estado.modo === "servidor") return api("auth.php?acao=login", { metodo: "POST", corpo: { email, senha } });
    if (senha !== SENHA_DEMO) throw Falha("Senha incorreta.", 401);
    try { sessionStorage.setItem("hobby_admin", "1"); } catch (e) {}
    return { ok: true, nome: "Administrador" };
  }
  async function logout() {
    await iniciar();
    if (estado.modo === "servidor") return api("auth.php?acao=logout", { metodo: "POST" });
    try { sessionStorage.removeItem("hobby_admin"); } catch (e) {}
  }
  async function trocarSenha(atual, nova) {
    return api("auth.php?acao=senha", { metodo: "POST", corpo: { atual, nova } });
  }

  window.Agenda = {
    STATUS, SERVICOS, AREAS, ESPECIES, areaDe, nomeEspecie, pad, iso, dataDe, br, esc, horarios,
    iniciar, modo: () => estado.modo, erroBanco: () => estado.erroBanco,
    disponibilidade, livresDoDia, agendar,
    listar, recarregar, ocupado, criar, atualizar, mover, mudarStatus, excluir, limpar, seedDemo,
    sessao, login, logout, trocarSenha
  };

  /* Campo "Qual animal?" que aparece quando a espécie é "Outro" (site e painel) */
  window.Agenda.ligarCampoAnimal = function (selectEspecie, campoAnimal) {
    const input = campoAnimal.querySelector("input");
    function atualizarCampo() {
      const outro = selectEspecie.value === "Outro";
      campoAnimal.hidden = !outro;
      input.required = outro;
      if (!outro) input.value = "";
    }
    selectEspecie.addEventListener("change", () => { atualizarCampo(); if (!campoAnimal.hidden) input.focus(); });
    atualizarCampo();
    return atualizarCampo;
  };

  /* =====================================================================
     FORMULÁRIO PÚBLICO (index.html)
     ===================================================================== */
  const form = document.getElementById("form-agendamento");
  if (!form) return;
  const f = form.elements, msg = document.getElementById("msg-ag");
  const $ = id => document.getElementById(id);
  const DIAS_SEM = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const WHATSAPP_CLINICA = "5551900000000"; // TROCAR: 55 + DDD + número, só dígitos
  const SEMANAS_A_FRENTE = 8; // até quantas semanas à frente dá para agendar
  const segundaDe = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const addDias = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

  const est = { semana: segundaDe(new Date()), data: "", hora: "", disp: {}, livresDia: [], carregandoDia: false, pedido: 0, primeiraVez: true };
  const areaAtual = () => areaDe(f.servico.value);
  const atualizarCampoAnimal = Agenda.ligarCampoAnimal(f.especie, $("campo-animal"));

  // botões "Agendar vacinação", "Agendar banho" etc. das outras páginas já chegam com o serviço escolhido
  const servicoUrl = new URLSearchParams(location.search).get("servico");
  if (servicoUrl && SERVICOS.includes(servicoUrl)) f.servico.value = servicoUrl;

  function renderDias() {
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    const primeira = segundaDe(hoje), ultima = addDias(primeira, 7 * (SEMANAS_A_FRENTE - 1));
    const dias = [0, 1, 2, 3, 4, 5].map(i => addDias(est.semana, i)); // seg a sáb
    $("ag-rotulo-sem").textContent = pad(dias[0].getDate()) + "/" + pad(dias[0].getMonth() + 1) + " a " +
      pad(dias[5].getDate()) + "/" + pad(dias[5].getMonth() + 1);
    $("ag-sem-ant").disabled = est.semana <= primeira;
    $("ag-sem-prox").disabled = est.semana >= ultima;

    $("grade-dias").innerHTML = dias.map(d => {
      const di = iso(d), passado = d < hoje, n = passado ? 0 : (est.disp[di] || 0);
      const cls = "dia-ag" + (di === est.data ? " ativo" : "") + (n === 0 ? " lotado" : "");
      const info = passado ? "–" : n === 0 ? "Lotado" : n + (n === 1 ? " livre" : " livres");
      return '<button type="button" role="radio" aria-checked="' + (di === est.data) + '" class="' + cls + '" data-data="' + di + '"' +
        (n === 0 ? " disabled" : "") + "><span>" + DIAS_SEM[d.getDay()] + "</span><strong>" + pad(d.getDate()) + "/" +
        pad(d.getMonth() + 1) + "</strong><small>" + info + "</small></button>";
    }).join("");
  }

  function renderHoras() {
    const g = $("grade-horas");
    if (!est.data) { g.innerHTML = '<p class="aviso-grade">Escolha um dia para ver os horários.</p>'; return; }
    if (est.carregandoDia) { g.innerHTML = '<p class="aviso-grade">Carregando horários…</p>'; return; }
    const agora = new Date();
    g.innerHTML = horarios(est.data).map(h => {
      const passou = new Date(est.data + "T" + h) <= agora, livre = est.livresDia.includes(h);
      const off = !livre || passou;
      return '<button type="button" role="radio" aria-checked="' + (h === est.hora) + '" class="hora-ag' +
        (h === est.hora ? " ativo" : "") + (off ? " ocupado" : "") + '" data-hora="' + h + '"' +
        (off ? ' disabled title="' + (passou ? "Horário já passou" : "Ocupado") + '"' : "") + ">" + h + "</button>";
    }).join("");
  }

  function atualizarEscolha() {
    f.data.value = est.data; f.hora.value = est.hora;
    const el = $("escolha-ag");
    el.hidden = !(est.data && est.hora);
    if (est.data && est.hora) {
      const d = dataDe(est.data);
      el.innerHTML = (window.icone ? icone("calendar-check") : "") + " " + esc(f.servico.value) + ", " +
        DIAS_SEM[d.getDay()] + " " + br(est.data) + " às " + est.hora;
    }
  }

  /* Busca de novo os horários livres (no servidor ou no navegador) e redesenha a grade */
  async function atualizarGrade() {
    const pedido = ++est.pedido, area = areaAtual();
    try {
      const disp = await disponibilidade(area);
      if (pedido !== est.pedido) return; // chegou resposta de um pedido antigo
      est.disp = disp;
      if (est.data && !est.disp[est.data]) { est.data = ""; est.hora = ""; }
      if (est.primeiraVez) { primeiraSemanaLivre(); est.primeiraVez = false; }
      renderDias();
      if (est.data) await carregarDia(est.data, pedido);
      else { renderHoras(); atualizarEscolha(); }
    } catch (e) {
      if (pedido === est.pedido) erro("Não foi possível carregar os horários: " + e.message);
    }
  }

  async function carregarDia(dataIso, pedido) {
    pedido = pedido || ++est.pedido;
    est.carregandoDia = true; renderHoras();
    try {
      const livres = await livresDoDia(dataIso, areaAtual());
      if (pedido !== est.pedido) return;
      est.livresDia = livres;
      if (est.hora && !livres.includes(est.hora)) est.hora = "";
    } catch (e) {
      est.livresDia = [];
      erro("Não foi possível carregar os horários: " + e.message);
    }
    est.carregandoDia = false;
    renderHoras(); atualizarEscolha();
  }

  // abre já na primeira semana que tem horário livre
  function primeiraSemanaLivre() {
    for (let i = 0; i < SEMANAS_A_FRENTE; i++) {
      const s = addDias(segundaDe(new Date()), 7 * i);
      if ([0, 1, 2, 3, 4, 5].some(n => est.disp[iso(addDias(s, n))] > 0)) { est.semana = s; return; }
    }
  }

  // trocar o serviço muda a agenda (veterinária x banho e tosa)
  form.querySelectorAll('input[name="servico"]').forEach(r => r.addEventListener("change", () => { msg.hidden = true; atualizarGrade(); }));
  $("grade-dias").addEventListener("click", e => {
    const b = e.target.closest(".dia-ag");
    if (!b || b.disabled) return;
    est.data = b.dataset.data; est.hora = ""; est.livresDia = [];
    renderDias(); carregarDia(est.data);
  });
  $("grade-horas").addEventListener("click", e => {
    const b = e.target.closest(".hora-ag");
    if (!b || b.disabled) return;
    est.hora = b.dataset.hora;
    msg.hidden = true;
    renderHoras(); atualizarEscolha();
  });
  $("ag-sem-ant").addEventListener("click", () => { est.semana = addDias(est.semana, -7); renderDias(); });
  $("ag-sem-prox").addEventListener("click", () => { est.semana = addDias(est.semana, 7); renderDias(); });

  renderDias(); renderHoras();
  iniciar().then(() => {
    if (estado.modo === "servidor" && estado.erroBanco) {
      erro("O agendamento pelo site está fora do ar no momento. Chame a clínica pelo WhatsApp.");
      console.warn("[Hobby] " + estado.erroBanco);
      form.querySelector('button[type="submit"]').disabled = true;
      return;
    }
    atualizarGrade();
  });
  // voltou para a aba ou outra aba agendou: atualiza a grade
  window.addEventListener("focus", () => { if (!enviando) atualizarGrade(); });
  window.addEventListener("storage", () => { if (estado.modo === "local") atualizarGrade(); });

  function erro(texto) {
    msg.hidden = false;
    msg.className = "msg erro";
    msg.setAttribute("role", "alert");
    msg.textContent = texto;
  }

  let enviando = false;
  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (enviando) return;
    if (!est.data || !est.hora) { erro("Escolha um dia e um horário."); $("grade-dias").scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    if (!form.checkValidity()) {
      const ruim = form.querySelector(":invalid");
      erro(ruim && ruim.name === "aceite" ? "Marque a caixa de concordância com a Política de Privacidade."
         : ruim && ruim.name === "animal" ? "Conte qual é o animal (ex.: coelho, calopsita)."
         : "Confira os campos destacados.");
      if (ruim) { ruim.focus(); if (window.Validacao) Validacao.checar(ruim, true); }
      return;
    }
    const botao = form.querySelector('button[type="submit"]'), textoBotao = botao.textContent;
    enviando = true; botao.disabled = true; botao.textContent = "Enviando…";
    let ag;
    try {
      ag = await agendar({
        tutor: f.tutor.value.trim(), cpf: f.cpf.value.trim(), fone: f.fone.value.trim(), pet: f.pet.value.trim(),
        especie: f.especie.value, animal: f.especie.value === "Outro" ? f.animal.value.trim() : "",
        servico: f.servico.value, data: est.data, hora: est.hora, obs: f.obs.value.trim(),
        website: f.website ? f.website.value : ""
      });
    } catch (err) {
      enviando = false; botao.disabled = false; botao.textContent = textoBotao;
      if (err.status === 409) { est.hora = ""; await atualizarGrade(); }
      erro(err.message);
      return;
    }
    enviando = false; botao.disabled = false; botao.textContent = textoBotao;
    form.reset();
    if (servicoUrl && SERVICOS.includes(servicoUrl)) f.servico.value = servicoUrl;
    atualizarCampoAnimal();
    est.hora = "";
    await atualizarGrade();

    // mensagem de sucesso + botão que já abre o WhatsApp com o texto pronto
    const texto = "Olá! Acabei de pedir um horário pelo site:\n" +
      "• " + ag.servico + " para " + ag.pet + " (" + nomeEspecie(ag) + ")\n" +
      "• " + DIAS_SEM[dataDe(ag.data).getDay()] + ", " + br(ag.data) + " às " + ag.hora + "\n" +
      "• Tutor: " + ag.tutor;
    msg.hidden = false;
    msg.className = "msg ok";
    msg.setAttribute("role", "status");
    msg.innerHTML = (window.icone ? icone("check-circle") : "") + " Pedido enviado: <strong>" + esc(ag.servico) + ", " + br(ag.data) + " às " + ag.hora + "</strong>. " +
      "A clínica confirma pelo WhatsApp. Para agilizar, mande a mensagem agora:<br>" +
      '<a class="btn-zap" target="_blank" rel="noopener" href="https://wa.me/' + WHATSAPP_CLINICA + "?text=" +
      encodeURIComponent(texto) + '">' + (window.icone ? icone("whatsapp") : "") + " Enviar pelo WhatsApp</a>";
    msg.scrollIntoView({ behavior: "smooth", block: "center" });
  });
})();
