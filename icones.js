/* ===== Ícones da Hobby Clínica e Pet Shop =====
   Desenhados para o site, todos no mesmo estilo (traço arredondado, grade de 24x24).
   Este arquivo coloca os desenhos na página uma vez só; depois cada ícone é usado assim:
     <svg class="ico" aria-hidden="true"><use href="#i-nome"></use></svg>
   A cor do ícone é a cor do texto em volta (currentColor). Para trocar o tamanho, mude o font-size. */
(function () {
  "use strict";
  const D = {
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    phone: '<path d="M5 4h3.5l1.5 4.5-2.2 1.4a11 11 0 0 0 6.3 6.3l1.4-2.2 4.5 1.5V19a1.5 1.5 0 0 1-1.6 1.5C10.6 20 4 13.4 3.5 5.6A1.5 1.5 0 0 1 5 4z"/>',
    whatsapp: '<path d="M4.5 19.5l1.2-3.7a8 8 0 1 1 3.1 3z"/><path d="M9.3 8.3c.2 3 2.9 5.9 6 6.4l1-1.4-1.8-1-.9.8a4.6 4.6 0 0 1-2.4-2.4l.8-.9-1-1.8z"/>',
    chat: '<path d="M4 5h16v11H9.5L5 19.5V16H4z"/><path d="M8 9.5h8M8 12.5h5"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5v-3a4 4 0 0 1 8 0v3M12 14.5v2"/>',
    cart: '<path d="M3 4h2.2l2.3 11h10.8l2-7.5H6.4"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    "check-circle": '<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.8 2.8 5.4-5.5"/>',
    mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
    stethoscope: '<path d="M5.5 3H5v5a4.5 4.5 0 0 0 9 0V3h-.5"/><path d="M9.5 12.5V15a5 5 0 0 0 10 0v-2.3"/><circle cx="19.5" cy="10.5" r="2"/>',
    bag: '<path d="M5 8h14l-1 13H6z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    paw: '<path d="M12 12.5c-2.6 0-5 2.6-5 4.7 0 1.6 1.3 2.3 2.7 2.3.9 0 1.5-.4 2.3-.4s1.4.4 2.3.4c1.4 0 2.7-.7 2.7-2.3 0-2.1-2.4-4.7-5-4.7z"/><ellipse cx="5.8" cy="10.5" rx="1.7" ry="2.1"/><ellipse cx="9.3" cy="6.3" rx="1.7" ry="2.2"/><ellipse cx="14.7" cy="6.3" rx="1.7" ry="2.2"/><ellipse cx="18.2" cy="10.5" rx="1.7" ry="2.1"/>',
    dog: '<path d="M7.2 6.3C5 6 3.5 8.6 3.5 11.3c0 1.3 1 1.9 2 1.4l1.7-.9M16.8 6.3c2.2-.3 3.7 2.3 3.7 5 0 1.3-1 1.9-2 1.4l-1.7-.9"/><path d="M7.2 6.5C8.3 5.5 10 5 12 5s3.7.5 4.8 1.5V14a4.8 4.8 0 0 1-9.6 0z"/><path d="M10.8 14.6h2.4L12 16z"/><circle cx="10" cy="11" r=".7" fill="currentColor" stroke="none"/><circle cx="14" cy="11" r=".7" fill="currentColor" stroke="none"/>',
    cat: '<path d="M5.2 9.6L4.6 3.8l4.2 2.9a8 8 0 0 1 6.4 0l4.2-2.9-.6 5.8A7.3 7.3 0 1 1 5.2 9.6z"/><path d="M10.9 15h2.2L12 16.3zM7 16.3l-3.5.6M17 16.3l3.5.6"/><circle cx="9.5" cy="12.5" r=".7" fill="currentColor" stroke="none"/><circle cx="14.5" cy="12.5" r=".7" fill="currentColor" stroke="none"/>',
    syringe: '<path d="M14.8 6.2l3 3-8.6 8.6H6.2v-3z"/><path d="M16.3 4.7l3 3M18 3l3 3M6.2 17.8L3 21M11 10l1.5 1.5M8.8 12.2l1.5 1.5"/>',
    microscope: '<path d="M8.5 3.5l3-1.5 3 6-3 1.5z"/><path d="M10.2 9.2l1.3 2.6"/><path d="M14 8.5a6 6 0 0 1-2 11M5 21h14M7.5 17.5h6"/>',
    "medical-cross": '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    "calendar-check": '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"/>',
    "calendar-week": '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M7.5 14h1M11.5 14h1M15.5 14h1M7.5 17h1M11.5 17h1"/>',
    question: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7"/><circle cx="12" cy="16.8" r=".8" fill="currentColor" stroke="none"/>',
    shield: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/><path d="M8.8 12l2.2 2.2 4.2-4.4"/>',
    "shield-plus": '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/><path d="M12 8.5v6M9 11.5h6"/>',
    thermometer: '<path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z"/><path d="M12 9v7.5"/>',
    germ: '<circle cx="12" cy="12" r="5"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.9 2.9M15.5 15.5l2.9 2.9M5.6 18.4l2.9-2.9M15.5 8.5l2.9-2.9"/><circle cx="10.5" cy="11" r=".6" fill="currentColor" stroke="none"/><circle cx="13.5" cy="13.2" r=".6" fill="currentColor" stroke="none"/>',
    dna: '<path d="M7 3c0 5 10 5.5 10 9s-10 4-10 9M17 3c0 5-10 5.5-10 9s10 4 10 9"/><path d="M8.6 6h6.8M8.6 18h6.8M10.2 9.2h3.6M10.2 14.8h3.6"/>',
    drop: '<path d="M12 3.5s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/><path d="M9.2 14.5a2.8 2.8 0 0 0 2.8 2.8"/>',
    flask: '<path d="M9 3h6M10 3v6.2L4.8 18.3A1.8 1.8 0 0 0 6.4 21h11.2a1.8 1.8 0 0 0 1.6-2.7L14 9.2V3"/><path d="M7.2 15h9.6"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20.5h8M12 16v4.5M6 10h2.2l1.5-3 3 6 1.5-3H18"/>',
    bone: '<path transform="rotate(-45 12 12)" d="M8.13 10.6h7.74a2.8 2.8 0 1 1 3.57 1.4 2.8 2.8 0 1 1-3.57 1.4H8.13a2.8 2.8 0 1 1-3.57-1.4 2.8 2.8 0 1 1 3.57-1.4z"/>',
    xray: '<path d="M4 7.5V5a1 1 0 0 1 1-1h2.5M16.5 4H19a1 1 0 0 1 1 1v2.5M20 16.5V19a1 1 0 0 1-1 1h-2.5M7.5 20H5a1 1 0 0 1-1-1v-2.5"/><path d="M12 7v10M8.5 9.3c2-1 5-1 7 0M8 12.3c2.3-1 5.7-1 8 0M8.5 15.3c2-.9 5-.9 7 0"/>',
    warning: '<path d="M12 4l9 16H3z"/><path d="M12 10v4"/><circle cx="12" cy="17" r=".8" fill="currentColor" stroke="none"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="8" r=".8" fill="currentColor" stroke="none"/>',
    bowl: '<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M7.5 7.5c.6-1 1.6-1 2.2 0s1.6 1 2.3 0 1.6-1 2.3 0 1.6 1 2.2 0"/>',
    ball: '<circle cx="12" cy="12" r="8.5"/><path d="M5.6 6.4c3 3 3 8.2 0 11.2M18.4 6.4c-3 3-3 8.2 0 11.2"/>',
    bed: '<path d="M3 18.5V7.5M3 14h18v4.5M21 14v-1.5a3.5 3.5 0 0 0-3.5-3.5H11v5"/><circle cx="7" cy="11" r="1.8"/>',
    bottle: '<path d="M10 3h4M11 3v3.5M13 3v3.5"/><path d="M8.5 9a2.5 2.5 0 0 1 2.5-2.5h2A2.5 2.5 0 0 1 15.5 9v10a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2z"/><path d="M8.5 12h7M8.5 17h7"/>',
    collar: '<ellipse cx="12" cy="10" rx="8.5" ry="4.5"/><path d="M12 14.5v1.2"/><circle cx="12" cy="18.3" r="2.5"/>',
    truck: '<path d="M2.5 6h11v10h-11zM13.5 9.5h4l3 3.5v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    card: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    sparkles: '<path d="M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8z"/><path d="M18.5 15l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z"/>',
    logout: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="18" r="1.1" fill="currentColor" stroke="none"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M15.5 4.8a3.2 3.2 0 0 1 0 6.4M17.5 14.3A6 6 0 0 1 21 20"/>',
    hourglass: '<path d="M6 3h12M6 21h12M7.5 3v2.5L12 12l4.5-6.5V3M7.5 21v-2.5L12 12l4.5 6.5V21"/>',
    download: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M4 19.5h16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
    instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r=".9" fill="currentColor" stroke="none"/>',
    facebook: '<path d="M14 21v-8h3l.5-3.5H14V7.8c0-1 .4-1.8 1.9-1.8h1.7V3a20 20 0 0 0-2.6-.2c-2.6 0-4.4 1.6-4.4 4.5v2.2H7.7V13h2.9v8"/>'
  };

  let sprite = '<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">';
  Object.keys(D).forEach(n => {
    sprite += '<symbol id="i-' + n + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + D[n] + "</symbol>";
  });
  sprite += "</svg>";

  function inserir() {
    if (document.getElementById("i-pin")) return;
    document.body.insertAdjacentHTML("afterbegin", sprite);
  }
  if (document.body) inserir(); else document.addEventListener("DOMContentLoaded", inserir);

  /* Para usar nos outros scripts: icone("cart") devolve o <svg> pronto */
  window.icone = (nome, classe) =>
    '<svg class="ico' + (classe ? " " + classe : "") + '" aria-hidden="true" focusable="false"><use href="#i-' + nome + '"></use></svg>';
})();
