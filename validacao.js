/* ===== Validação e máscaras dos formulários (Hobby Clínica e Pet Shop) =====
   Basta colocar no <input> o atributo data-mascara com um destes valores:
     telefone  -> (51) 99999-9999 ou (51) 3333-4444  (máx. 11 dígitos, DDD válido)
     cpf       -> 000.000.000-00 (11 dígitos + confere os dígitos verificadores)
     cep       -> 00000-000 (8 dígitos)
     cartao    -> 0000 0000 0000 0000 (16 dígitos)
     validade  -> MM/AA (mês de 01 a 12, não pode estar vencido)
     cvv       -> 000 (3 dígitos)
   A pessoa não consegue digitar mais dígitos que o padrão, e o formulário
   não é enviado enquanto algum campo estiver errado. */
(function () {
  "use strict";

  const digitos = v => String(v || "").replace(/\D/g, "");

  /* ---------- regras de cada tipo ---------- */
  const REGRAS = {
    telefone: {
      max: 11,
      formatar(d) {
        if (d.length === 0) return "";
        if (d.length <= 2) return "(" + d;
        const ddd = d.slice(0, 2), resto = d.slice(2);
        if (resto.length <= 4) return "(" + ddd + ") " + resto;
        // 11 dígitos = celular (5 + 4); 10 dígitos = fixo (4 + 4)
        const corte = d.length === 11 ? 5 : 4;
        return "(" + ddd + ") " + resto.slice(0, corte) + "-" + resto.slice(corte);
      },
      validar(d) {
        if (d.length < 10) return "Digite o telefone completo com DDD.";
        if (d[0] === "0" || d[1] === "0") return "DDD inválido.";
        if (d.length === 11 && d[2] !== "9") return "Celular com 11 dígitos precisa começar com 9 depois do DDD.";
        if (d.length === 10 && !/[2-5]/.test(d[2])) return "Telefone fixo inválido. Se for celular, falta o 9.";
        if (/^(\d)\1+$/.test(d)) return "Telefone inválido.";
        return "";
      }
    },
    cpf: {
      max: 11,
      formatar(d) {
        return d.replace(/^(\d{3})(\d)/, "$1.$2")
                .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
                .replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
      },
      validar(d) {
        if (d.length < 11) return "O CPF precisa ter 11 dígitos.";
        if (!cpfValido(d)) return "CPF inválido. Confira os números.";
        return "";
      }
    },
    cep: {
      max: 8,
      formatar: d => d.replace(/^(\d{5})(\d)/, "$1-$2"),
      validar: d => (d.length < 8 ? "O CEP precisa ter 8 dígitos." : "")
    },
    cartao: {
      max: 16,
      formatar: d => d.replace(/(\d{4})(?=\d)/g, "$1 "),
      validar: d => (d.length < 16 ? "O número do cartão precisa ter 16 dígitos." : "")
    },
    validade: {
      max: 4,
      formatar: d => d.replace(/^(\d{2})(\d)/, "$1/$2"),
      validar(d) {
        if (d.length < 4) return "Use o formato MM/AA.";
        const mes = +d.slice(0, 2), ano = 2000 + +d.slice(2);
        if (mes < 1 || mes > 12) return "Mês inválido (01 a 12).";
        const hoje = new Date();
        if (ano < hoje.getFullYear() || (ano === hoje.getFullYear() && mes < hoje.getMonth() + 1)) return "Cartão vencido.";
        return "";
      }
    },
    cvv: {
      max: 3,
      formatar: d => d,
      validar: d => (d.length < 3 ? "O CVV precisa ter 3 dígitos." : "")
    }
  };

  /* Confere os dois dígitos verificadores do CPF */
  function cpfValido(cpf) {
    const d = digitos(cpf);
    if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
    for (let t = 9; t < 11; t++) {
      let soma = 0;
      for (let i = 0; i < t; i++) soma += +d[i] * (t + 1 - i);
      const dv = ((soma * 10) % 11) % 10;
      if (dv !== +d[t]) return false;
    }
    return true;
  }

  /* ---------- mensagem de erro embaixo do campo ---------- */
  function mostrarErro(input, msg) {
    let el = input.parentNode.querySelector(".erro-campo");
    if (!el) {
      el = document.createElement("small");
      el.className = "erro-campo";
      input.parentNode.appendChild(el);
    }
    el.textContent = msg;
    el.hidden = !msg;
    input.classList.toggle("invalido", !!msg);
  }

  /* Valida um campo. "mostrar" = exibir a mensagem já (só depois que a pessoa sai do campo) */
  function checar(input, mostrar) {
    const regra = REGRAS[input.dataset.mascara];
    if (!regra) return true;
    const d = digitos(input.value);
    let msg = "";
    if (d.length === 0) {
      msg = input.required ? "Preencha este campo." : "";
    } else {
      msg = regra.validar(d);
    }
    input.setCustomValidity(msg);
    if (mostrar || input.classList.contains("invalido")) mostrarErro(input, msg);
    return !msg;
  }

  function aplicarMascara(input) {
    const regra = REGRAS[input.dataset.mascara];
    if (!regra) return;
    const d = digitos(input.value).slice(0, regra.max); // corta o que passar do padrão
    input.value = regra.formatar(d);
  }

  function preparar(input) {
    if (input.dataset.mascaraPronta) return;
    const regra = REGRAS[input.dataset.mascara];
    if (!regra) return;
    input.dataset.mascaraPronta = "1";
    input.setAttribute("inputmode", "numeric");
    // limite de caracteres já formatados (ex.: CPF 11 dígitos = 14 caracteres)
    input.maxLength = regra.formatar("9".repeat(regra.max)).length;

    // bloqueia letras e não deixa passar do limite de dígitos
    // (se colar algo maior, a máscara corta o que sobrar)
    input.addEventListener("beforeinput", e => {
      if (!e.data || e.inputType.indexOf("insert") !== 0) return;
      if (!digitos(e.data)) { e.preventDefault(); return; }
      const selecionado = input.value.slice(input.selectionStart, input.selectionEnd);
      if (!digitos(selecionado) && digitos(input.value).length >= regra.max) e.preventDefault();
    });
    input.addEventListener("input", () => { aplicarMascara(input); checar(input, false); });
    input.addEventListener("blur", () => checar(input, true));
    aplicarMascara(input);
    checar(input, false);
  }

  function prepararTudo(raiz) {
    (raiz || document).querySelectorAll("[data-mascara]").forEach(preparar);
  }

  /* Ao tentar enviar: mostra todos os erros e foca o primeiro campo errado */
  document.addEventListener("submit", e => {
    const form = e.target;
    let primeiro = null;
    form.querySelectorAll("[data-mascara]").forEach(input => {
      if (input.disabled || input.closest("[hidden]")) return;
      if (!checar(input, true) && !primeiro) primeiro = input;
    });
    if (primeiro) {
      e.preventDefault();
      e.stopImmediatePropagation();
      primeiro.focus();
    }
  }, true);

  // Ao passar o valor por código (ex.: abrir um agendamento no painel), reformata
  function atualizar(input) { aplicarMascara(input); checar(input, false); mostrarErro(input, ""); }

  window.Validacao = { digitos, cpfValido, prepararTudo, atualizar, checar };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => prepararTudo());
  else prepararTudo();
})();
