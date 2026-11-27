/* ===== Agenda da Hobby Clínica e Pet Shop =====
   Guarda os agendamentos no navegador (localStorage), então o painel admin
   só enxerga os agendamentos feitos NESTE mesmo navegador.
   Para uso real, troque listar()/gravar() por chamadas a um servidor
   (ex.: os arquivos .php) e o resto do código continua igual.

   A clínica tem duas agendas que funcionam ao mesmo tempo:
     - Veterinária: consulta, vacinação, exame e cirurgia
     - Banho e tosa: banho e banho e tosa
   Então às 10:00 pode ter uma consulta E um banho, mas não duas consultas. */
(function () {
  "use strict";
  const CHAVE = "hobby_agendamentos";
  let memoria = []; // plano B se o navegador bloquear o localStorage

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
  // "Outro" + animal informado vira o nome do animal (ex.: Coelho)
  const nomeEspecie = a => (a.especie === "Outro" && a.animal ? a.animal : a.especie);

  /* Horários de 30 em 30 min: seg a sex 9h–19h, sábado 9h–14h, domingo fechado */
  function horarios(dataIso) {
    const dia = dataDe(dataIso).getDay();
    if (dia === 0) return [];
    const fim = dia === 6 ? 14 : 19, lista = [];
    for (let h = 9; h < fim; h++) { lista.push(pad(h) + ":00"); lista.push(pad(h) + ":30"); }
    return lista;
  }

  /* ---------- dados ---------- */
  function listar() {
    try { return JSON.parse(localStorage.getItem(CHAVE)) || []; } catch (e) { return memoria; }
  }
  function gravar(lista) {
    memoria = lista;
    try { localStorage.setItem(CHAVE, JSON.stringify(lista)); } catch (e) {}
  }
  /* O horário está ocupado NAQUELA agenda (veterinária ou banho e tosa)? */
  function ocupado(data, hora, ignorarId, area) {
    area = area || "vet";
    return listar().some(a => a.data === data && a.hora === hora && a.status !== "cancelado" &&
      a.id !== ignorarId && areaDe(a.servico) === area);
  }
  function criar(a) {
    if (a.status !== "cancelado" && ocupado(a.data, a.hora, null, areaDe(a.servico))) return null;
    const lista = listar();
    a.id = "A" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    a.status = a.status || "pendente";
    a.criado = new Date().toISOString();
    lista.push(a);
    gravar(lista);
    return a;
  }
  function atualizar(id, patch) {
    gravar(listar().map(a => (a.id === id ? Object.assign({}, a, patch) : a)));
  }
  function atualizarVarios(ids, patch) {
    const set = new Set(ids);
    gravar(listar().map(a => (set.has(a.id) ? Object.assign({}, a, patch) : a)));
  }
  /* Muda dia/horário. Devolve false se a agenda daquele serviço já estiver ocupada. */
  function mover(id, data, hora) {
    const a = listar().find(x => x.id === id);
    if (!a || !horarios(data).includes(hora)) return false;
    if (a.status !== "cancelado" && ocupado(data, hora, id, areaDe(a.servico))) return false;
    atualizar(id, { data, hora });
    return true;
  }
  function excluir(id) { gravar(listar().filter(a => a.id !== id)); }
  function excluirVarios(ids) { const set = new Set(ids); gravar(listar().filter(a => !set.has(a.id))); }
  function limpar() { gravar([]); }

  /* Dados de exemplo, sempre em volta da data de hoje */
  function seedDemo() {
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
      [0, "14:00", "Lucas Ferreira", "(51) 98123-4520", "Bob", "Cachorro", "Banho e tosa", "pendente"],
      [0, "15:00", "Camila Rocha", "(51) 98777-8807", "Nina", "Cachorro", "Vacinação", "pendente"],
      [0, "17:30", "Mariana Souza", "(51) 98111-2201", "Toby", "Cachorro", "Consulta", "pendente"],
      [1, "09:00", "Diego Santos", "(51) 98888-9908", "Rex", "Cachorro", "Exame", "confirmado"],
      [1, "13:30", "Patrícia Gomes", "(51) 98999-1019", "Mia", "Gato", "Consulta", "pendente"],
      [1, "15:00", "Aline Barros", "(51) 98234-5621", "Frida", "Gato", "Banho", "pendente"],
      [2, "10:00", "Lucas Ferreira", "(51) 98123-4520", "Bob", "Cachorro", "Vacinação", "confirmado"],
      [2, "16:00", "Aline Barros", "(51) 98234-5621", "Frida", "Gato", "Cirurgia", "pendente"],
      [3, "11:30", "Carlos Pereira", "(51) 98222-3302", "Zeca", "Cachorro", "Consulta", "pendente"],
      [3, "11:30", "Renata Dias", "(51) 98321-6543", "Floquinho", "Outro:Coelho", "Banho", "pendente"],
      [4, "09:30", "Fernanda Lima", "(51) 98333-4403", "Mingau", "Gato", "Vacinação", "pendente"],
      [5, "10:00", "Rafael Costa", "(51) 98444-5504", "Luna", "Gato", "Exame", "pendente"],
      [7, "14:30", "Camila Rocha", "(51) 98777-8807", "Nina", "Cachorro", "Consulta", "pendente"],
      [12, "10:00", "Renata Dias", "(51) 98321-6543", "Kiwi", "Outro:Calopsita", "Consulta", "pendente"],
      [16, "09:00", "Mariana Souza", "(51) 98111-2201", "Thor", "Cachorro", "Banho e tosa", "pendente"]
    ];
    dados.forEach(d => {
      const dia = new Date(hoje); dia.setDate(dia.getDate() + d[0]);
      if (dia.getDay() === 0) dia.setDate(dia.getDate() + 1); // pula domingo
      const di = iso(dia), area = areaDe(d[6]);
      let hora = d[1];
      if (!horarios(di).includes(hora) || ocupado(di, hora, null, area)) hora = horarios(di).filter(h => !ocupado(di, h, null, area))[0];
      const [especie, animal] = d[5].split(":");
      criar({ data: di, hora, tutor: d[2], fone: d[3], pet: d[4], especie, animal: animal || "", servico: d[6], status: d[7], obs: "" });
    });
  }

  window.Agenda = {
    STATUS, SERVICOS, AREAS, ESPECIES, areaDe, nomeEspecie, pad, iso, dataDe, br, esc, horarios,
    listar, ocupado, criar, atualizar, atualizarVarios, mover, excluir, excluirVarios, limpar, seedDemo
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

  /* ---------- formulário público (index.html) ---------- */
  const form = document.getElementById("form-agendamento");
  if (!form) return;
  const f = form.elements, msg = document.getElementById("msg-ag");
  const $ = id => document.getElementById(id);
  const DIAS_SEM = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const WHATSAPP_CLINICA = "5551900000000"; // TROCAR: 55 + DDD + número, só dígitos
  const SEMANAS_A_FRENTE = 8; // até quantas semanas à frente dá para agendar
  const segundaDe = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const addDias = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

  const est = { semana: segundaDe(new Date()), data: "", hora: "" };
  const areaAtual = () => areaDe(f.servico.value);
  const atualizarCampoAnimal = Agenda.ligarCampoAnimal(f.especie, $("campo-animal"));

  // botões "Agendar vacinação", "Agendar banho" etc. das outras páginas já chegam com o serviço escolhido
  const servicoUrl = new URLSearchParams(location.search).get("servico");
  if (servicoUrl && SERVICOS.includes(servicoUrl)) f.servico.value = servicoUrl;

  /* horários livres de um dia (na agenda do serviço escolhido, e ainda no futuro) */
  function livres(dataIso) {
    const agora = new Date(), area = areaAtual();
    return horarios(dataIso).filter(h => !ocupado(dataIso, h, null, area) && new Date(dataIso + "T" + h) > agora);
  }

  function renderDias() {
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    const primeira = segundaDe(hoje), ultima = addDias(primeira, 7 * (SEMANAS_A_FRENTE - 1));
    const dias = [0, 1, 2, 3, 4, 5].map(i => addDias(est.semana, i)); // seg a sáb
    $("ag-rotulo-sem").textContent = pad(dias[0].getDate()) + "/" + pad(dias[0].getMonth() + 1) + " a " +
      pad(dias[5].getDate()) + "/" + pad(dias[5].getMonth() + 1);
    $("ag-sem-ant").disabled = est.semana <= primeira;
    $("ag-sem-prox").disabled = est.semana >= ultima;

    $("grade-dias").innerHTML = dias.map(d => {
      const di = iso(d), passado = d < hoje, n = passado ? 0 : livres(di).length;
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
    const agora = new Date(), area = areaAtual();
    g.innerHTML = horarios(est.data).map(h => {
      const oc = ocupado(est.data, h, null, area), passou = new Date(est.data + "T" + h) <= agora;
      const off = oc || passou;
      return '<button type="button" role="radio" aria-checked="' + (h === est.hora) + '" class="hora-ag' +
        (h === est.hora ? " ativo" : "") + (off ? " ocupado" : "") + '" data-hora="' + h + '"' +
        (off ? ' disabled title="' + (oc ? "Ocupado" : "Horário já passou") + '"' : "") + ">" + h + "</button>";
    }).join("");
  }

  function atualizarEscolha() {
    f.data.value = est.data; f.hora.value = est.hora;
    const el = $("escolha-ag");
    el.hidden = !(est.data && est.hora);
    if (est.data && est.hora) {
      const d = dataDe(est.data);
      el.innerHTML = (window.icone ? icone("calendar-check") : "") + " " + esc(f.servico.value) + ", " +
        DIAS_SEM[d.getDay()] + ", " + br(est.data) + " às " + est.hora;
    }
  }

  function renderGradeAg() {
    // se o horário escolhido foi ocupado (outra aba) ou passou, desmarca
    if (est.hora && (ocupado(est.data, est.hora, null, areaAtual()) || new Date(est.data + "T" + est.hora) <= new Date())) est.hora = "";
    if (est.data && !livres(est.data).length) { est.data = ""; est.hora = ""; }
    renderDias(); renderHoras(); atualizarEscolha();
  }

  // trocar o serviço muda a agenda (veterinária x banho e tosa)
  form.querySelectorAll('input[name="servico"]').forEach(r => r.addEventListener("change", () => { msg.hidden = true; renderGradeAg(); }));
  $("grade-dias").addEventListener("click", e => {
    const b = e.target.closest(".dia-ag");
    if (!b || b.disabled) return;
    est.data = b.dataset.data; est.hora = "";
    renderGradeAg();
  });
  $("grade-horas").addEventListener("click", e => {
    const b = e.target.closest(".hora-ag");
    if (!b || b.disabled) return;
    est.hora = b.dataset.hora;
    msg.hidden = true;
    renderGradeAg();
  });
  $("ag-sem-ant").addEventListener("click", () => { est.semana = addDias(est.semana, -7); renderDias(); });
  $("ag-sem-prox").addEventListener("click", () => { est.semana = addDias(est.semana, 7); renderDias(); });

  // abre já na primeira semana que tem horário livre
  (function primeiraSemanaLivre() {
    for (let i = 0; i < SEMANAS_A_FRENTE; i++) {
      const s = addDias(segundaDe(new Date()), 7 * i);
      if ([0, 1, 2, 3, 4, 5].some(n => { const d = addDias(s, n); return d >= segundaDe(new Date()) && livres(iso(d)).length; })) { est.semana = s; return; }
    }
  })();
  renderGradeAg();
  window.addEventListener("storage", renderGradeAg);   // outra aba agendou: atualiza a grade
  window.addEventListener("focus", renderGradeAg);

  function erro(texto) {
    msg.hidden = false;
    msg.className = "msg erro";
    msg.setAttribute("role", "alert");
    msg.textContent = texto;
  }

  form.addEventListener("submit", e => {
    e.preventDefault();
    if (!est.data || !est.hora) { erro("Escolha um dia e um horário."); $("grade-dias").scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    if (!form.checkValidity()) {
      const ruim = form.querySelector(":invalid");
      erro(ruim && ruim.name === "aceite" ? "Marque a caixa de concordância com a Política de Privacidade."
         : ruim && ruim.name === "animal" ? "Conte qual é o animal (ex.: coelho, calopsita)."
         : "Confira os campos destacados.");
      if (ruim) { ruim.focus(); if (window.Validacao) Validacao.checar(ruim, true); }
      return;
    }
    const ag = criar({
      tutor: f.tutor.value.trim(), cpf: f.cpf.value.trim(), fone: f.fone.value.trim(), pet: f.pet.value.trim(),
      especie: f.especie.value, animal: f.especie.value === "Outro" ? f.animal.value.trim() : "",
      servico: f.servico.value, data: est.data, hora: est.hora, obs: f.obs.value.trim()
    });
    if (!ag) {
      est.hora = "";
      renderGradeAg();
      erro("Esse horário acabou de ser ocupado. Escolha outro.");
      return;
    }
    form.reset();
    if (servicoUrl && SERVICOS.includes(servicoUrl)) f.servico.value = servicoUrl;
    atualizarCampoAnimal();
    est.hora = "";
    renderGradeAg();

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
