/* =====================================================================================
   PDF de cotización para el cliente — formato limpio en 2 páginas (Conde 2026-12-18).
   Página 1: lo que el cliente necesita para decidir (foto, datos clave, precios con
   "antes de IVA" en pequeño, 4 tarjetas, Aprobar por WhatsApp, video de referencia).
   Página 2: ficha técnica, cómo trabajamos, condiciones, "también lo hacemos con tu marca".
   Todo en tuteo. 1 producto = diseño grande; 2 o más = filas compactas (5+ más bajas).
   Lo usan las 9 calculadoras, Cuadernos (Hub), la reimpresión del Hub y el PDF de
   varias cantidades (tactical-avanzado.js). Necesita: TACTICAL_INFO, TACTICAL_LOGO_B64,
   tacticalPdfPartirDescripcion (precios_tactical.js) y tacticalImprimirConTitulo.
   ===================================================================================== */
(function(){
  // Fuente de la marca (la misma de tacticalmg.co); se carga apenas abre la página para que
  // esté lista al imprimir. Sin internet se usa Arial.
  if(!document.getElementById('tq-fuentes')){
    const l = document.createElement('link');
    l.id = 'tq-fuentes'; l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Barlow:wght@400;500;600;700&display=swap';
    document.head.appendChild(l);
  }
  if(document.getElementById('tq-estilos')) return;
  const st = document.createElement('style'); st.id = 'tq-estilos';
  st.textContent = `
  .tq{ --rojo:#d9232b; --rojo-osc:#a81c22; --tinta:#1b1d22; --gris:#5d6470; --gris-claro:#8a909b; --linea:#e4e2df; --fondo:#f6f5f3; --verde:#1f9d55;
    font-family:Barlow,"Segoe UI",Arial,sans-serif; color:var(--tinta); -webkit-print-color-adjust:exact; print-color-adjust:exact; }
  .tq *{ box-sizing:border-box; }
  .tq a{ text-decoration:none; }
  .tq h1, .tq h2{ color:var(--tinta); letter-spacing:normal; text-transform:none; background:none; border:none; padding:0; }
  .tq-enc, .tq-enc2, .tq-pie{ background:none; box-shadow:none; position:static; }
  .tq .tq-c{ font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; }
  .tq .tq-num{ font-variant-numeric:tabular-nums; }
  .tq-pag{ min-height:268mm; padding:10mm 13mm 8mm; display:flex; flex-direction:column; background:#fff; }
  .tq-pag + .tq-pag{ break-before:page; page-break-before:always; }
  @media screen{ .tq-pag + .tq-pag{ border-top:2px dashed #c9ccd1; } }
  @media print{ #print-area:has(.tq){ padding:0 !important; } }
  #tactical-vp-hoja:has(.tq){ padding:0 !important; }

  .tq-enc{ display:flex; justify-content:space-between; align-items:flex-end; padding-bottom:9px; border-bottom:2.5px solid var(--rojo); }
  .tq-enc img{ height:46px; display:block; }
  .tq-enc-der{ text-align:right; }
  .tq-tipo{ font-size:9.5px; letter-spacing:.16em; color:var(--gris); font-weight:600; }
  .tq-ot{ font-size:30px; font-weight:700; line-height:1; }
  .tq-fechas{ font-size:10.5px; color:var(--gris); margin-top:3px; }
  .tq-para{ display:flex; justify-content:space-between; align-items:center; gap:12px; margin:12px 0 14px; }
  .tq-para-txt{ font-size:11.5px; color:var(--gris); }
  .tq-para-txt strong{ font-size:16px; color:var(--tinta); font-weight:700; margin:0 4px; }

  /* un producto */
  .tq-prod{ display:grid; grid-template-columns:80mm 1fr; gap:8mm; align-items:start; }
  .tq-prod.sin-foto{ grid-template-columns:1fr; }
  .tq-foto{ width:80mm; height:88mm; border-radius:10px; overflow:hidden; background:var(--fondo); }
  .tq-foto img{ width:100%; height:100%; object-fit:cover; display:block; }
  .tq-nombre{ font-size:29px; font-weight:700; line-height:1.03; margin:2px 0 5px; }
  .tq-sub{ font-size:11.5px; color:var(--gris); margin:0 0 9px; line-height:1.4; }
  .tq-chips{ display:flex; flex-wrap:wrap; gap:5px; margin-bottom:12px; }
  .tq-chips span{ font-size:10.5px; font-weight:600; background:var(--fondo); border:1px solid var(--linea); border-radius:999px; padding:3px 9px; color:#3b3f46; }
  .tq-sec{ font-size:11px; letter-spacing:.14em; font-weight:700; color:var(--rojo); margin:0 0 5px; }
  .tq-precios{ width:100%; border-collapse:separate; border-spacing:0 5px; }
  .tq-precios td{ padding:8px 10px; background:var(--fondo); font-size:12px; vertical-align:middle; }
  .tq-precios td:first-child{ border-radius:8px 0 0 8px; font-weight:700; font-size:14px; white-space:nowrap; }
  .tq-precios td:last-child{ border-radius:0 8px 8px 0; text-align:right; }
  .tq-precios .tq-u{ color:var(--gris); white-space:nowrap; }
  .tq-precios .tq-u b{ color:var(--tinta); font-size:14px; }
  .tq-precios .tq-t{ font-size:20px; font-weight:700; white-space:nowrap; }
  .tq-mini{ display:block; font-size:9px; font-weight:500; color:var(--gris-claro); letter-spacing:.02em; line-height:1.2; }
  .tq-precios tr.mejor td{ background:#fdf0f0; }
  .tq-precios tr.mejor td:first-child{ box-shadow:inset 3px 0 0 var(--rojo); }
  .tq-badge{ display:inline-block; margin-left:6px; font-size:9.5px; font-weight:700; color:#fff; background:var(--rojo); border-radius:4px; padding:2px 6px; vertical-align:2px; }
  .tq-nota{ font-size:9.5px; color:var(--gris-claro); margin-top:1px; }

  /* varios productos */
  .tq-lista{ display:flex; flex-direction:column; gap:6px; }
  .tq-item{ display:grid; grid-template-columns:27mm 1fr 17mm 25mm 30mm; gap:10px; align-items:center; border:1px solid var(--linea); border-radius:10px; padding:6px 10px 6px 6px; break-inside:avoid; }
  .tq-item.sin-foto{ grid-template-columns:1fr 17mm 25mm 30mm; padding-left:12px; }
  .tq-item-foto{ width:27mm; height:27mm; border-radius:7px; overflow:hidden; background:var(--fondo); }
  .tq-item-foto img{ width:100%; height:100%; object-fit:cover; display:block; }
  .tq-item-nom{ font-weight:700; font-size:17px; line-height:1.05; margin-bottom:4px; }
  .tq-item .tq-chips{ gap:3px; margin-bottom:5px; }
  .tq-item .tq-chips span{ font-size:9.6px; padding:1px 7px; }
  .tq-item-det{ font-size:9.8px; color:var(--gris); line-height:1.3; margin-bottom:4px; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
  .tq-item-video{ display:inline-flex; align-items:center; gap:5px; font-size:10px; font-weight:700; color:#cc0000; }
  .tq-item-num{ text-align:right; font-variant-numeric:tabular-nums; }
  .tq-item-num small{ display:block; font-size:8.6px; letter-spacing:.08em; text-transform:uppercase; color:var(--gris-claro); }
  .tq-item-num b{ font-size:13px; white-space:nowrap; }
  .tq-item-num.total b{ font-family:"Barlow Condensed",Arial,sans-serif; font-size:18px; }
  .tq-item-cants{ display:flex; flex-direction:column; gap:2px; }
  .tq-compacto .tq-item{ grid-template-columns:18mm 1fr 17mm 25mm 30mm; padding:4px 10px 4px 4px; }
  .tq-compacto .tq-item-foto{ width:18mm; height:18mm; }
  .tq-compacto .tq-item-nom{ font-size:15px; }
  .tq-compacto .tq-item-det{ -webkit-line-clamp:1; }
  .tq-resumen{ display:flex; justify-content:flex-end; align-items:center; gap:22px; margin:8px 0 0; background:var(--tinta); color:#fff; border-radius:10px; padding:9px 14px; font-variant-numeric:tabular-nums; }
  .tq-resumen div{ font-size:11px; color:#c9ccd1; text-align:right; }
  .tq-resumen div b{ display:block; color:#fff; font-size:13px; }
  .tq-resumen .gran{ font-family:"Barlow Condensed",Arial,sans-serif; font-size:26px; font-weight:700; color:#fff; }
  .tq-resumen .gran small{ font-family:Barlow,Arial,sans-serif; font-size:10px; font-weight:500; color:#c9ccd1; display:block; letter-spacing:.08em; }

  /* tarjetas, botones */
  .tq-conds{ display:grid; grid-template-columns:repeat(4,1fr); gap:6px; margin:16px 0 14px; }
  .tq-cond{ border:1px solid var(--linea); border-radius:9px; padding:8px 9px; display:flex; gap:7px; align-items:flex-start; }
  .tq-cond svg{ flex:0 0 18px; color:var(--rojo); margin-top:1px; }
  .tq-cond b{ display:block; font-family:"Barlow Condensed",Arial,sans-serif; font-size:14px; line-height:1.05; }
  .tq-cond span{ font-size:10px; color:var(--gris); line-height:1.25; display:block; margin-top:2px; }
  .tq-cta{ display:flex; gap:10px; align-items:stretch; }
  .tq-wa{ flex:1.3; display:flex; align-items:center; gap:10px; background:var(--verde); color:#fff !important; border-radius:10px; padding:11px 14px; }
  .tq-wa svg{ flex:0 0 26px; }
  .tq-wa b, .tq-yt b{ display:block; font-family:"Barlow Condensed",Arial,sans-serif; font-size:20px; line-height:1.02; }
  .tq-wa span, .tq-yt span{ font-size:10.5px; opacity:.92; }
  .tq-yt{ flex:1; display:flex; align-items:center; gap:10px; background:#ff0000; color:#fff !important; border-radius:10px; padding:10px 14px; }
  .tq-yt b{ font-size:17px; }
  .tq-yt svg{ flex:0 0 38px; }
  .tq-final{ margin-top:10px; display:flex; justify-content:space-between; align-items:center; gap:10px; }
  .tq-vend{ font-size:11px; color:var(--gris); display:flex; align-items:center; gap:8px; }
  .tq-vend .ini{ width:26px; height:26px; border-radius:50%; background:var(--tinta); color:#fff; display:grid; place-items:center; font-weight:700; font-size:11px; }
  .tq-vend b{ color:var(--tinta); }
  .tq-web{ display:inline-flex; align-items:center; gap:7px; border:1.5px solid var(--tinta); color:var(--tinta) !important; border-radius:999px; padding:6px 14px 6px 10px; font-size:11.5px; font-weight:700; }
  .tq-web svg{ color:var(--rojo); }
  .tq-web small{ font-weight:500; color:var(--gris); }
  .tq-aviso{ margin-top:20px; display:flex; align-items:center; gap:14px; border:1.5px dashed #e8b4b6; background:#fffafa; border-radius:12px; padding:11px 14px; }
  .tq-aviso .t{ font-family:"Barlow Condensed",Arial,sans-serif; font-weight:700; font-size:17px; line-height:1.05; white-space:nowrap; }
  .tq-aviso .t em{ font-style:normal; color:var(--rojo); }
  .tq-aviso .l{ font-size:11px; color:var(--gris); line-height:1.35; }
  .tq-aviso .l b{ color:var(--tinta); font-weight:600; }
  .tq-aviso .ir{ margin-left:auto; font-size:10.5px; font-weight:700; color:var(--rojo); white-space:nowrap; }
  .tq-pie{ margin-top:auto; padding-top:8px; border-top:1px solid var(--linea); display:flex; justify-content:space-between; gap:10px; font-size:9.5px; color:var(--gris-claro); }
  .tq-pie .sig{ color:var(--rojo); font-weight:700; }

  /* página 2 */
  .tq-enc2{ display:flex; justify-content:space-between; align-items:center; padding-bottom:7px; border-bottom:1.5px solid var(--linea); margin-bottom:12px; }
  .tq-enc2 img{ height:28px; }
  .tq-enc2 div{ font-size:11px; color:var(--gris); }
  .tq-enc2 b{ color:var(--tinta); }
  .tq h2.tq-h{ font-family:"Barlow Condensed",Arial,sans-serif; font-size:19px; margin:0 0 6px; color:var(--tinta); }
  .tq-ficha{ display:grid; grid-template-columns:38mm 1fr; margin:0 0 14px; border-top:1px solid var(--linea); }
  /* ficha en la página 1 (un producto): dos columnas para llenar el espacio sin pasar a otra hoja */
  .tq-ficha1{ margin-top:16px; }
  .tq-ficha1 .tq-ficha{ grid-template-columns:27mm 1fr 27mm 1fr; column-gap:0; margin:0; }
  .tq-ficha1 .tq-ficha dt{ padding-left:2px; }
  .tq-ficha1 .tq-ficha dd{ padding-right:12px; }
  .tq-ficha1 .tq-ficha dt.ini{ grid-column:1; }
  .tq-ficha1 .tq-ficha .largo{ grid-column:2 / -1; }
  .tq-ficha dt, .tq-ficha dd{ margin:0; padding:5px 0; border-bottom:1px solid var(--linea); font-size:11px; line-height:1.35; }
  .tq-ficha dt{ color:var(--gris); font-weight:600; padding-right:8px; }
  .tq-ficha dd.ancho{ grid-column:1 / -1; }
  .tq-fichas{ display:grid; grid-template-columns:1fr 1fr; gap:7px; margin:0 0 12px; }
  .tq-fichas.tres{ grid-template-columns:1fr 1fr 1fr; }
  .tq-fichas.tres .tq-fc .tq-ficha{ grid-template-columns:19mm 1fr; }
  .tq-fc{ border:1px solid var(--linea); border-radius:9px; padding:8px 10px; break-inside:avoid; }
  .tq-fc-t{ font-family:"Barlow Condensed",Arial,sans-serif; font-weight:700; font-size:14px; margin-bottom:4px; display:flex; align-items:center; gap:6px; }
  .tq-fc-t span{ width:17px; height:17px; border-radius:50%; background:var(--rojo); color:#fff; font-size:10.5px; display:grid; place-items:center; flex:0 0 17px; }
  .tq-fc .tq-ficha{ grid-template-columns:24mm 1fr; margin:0; border-top:none; }
  .tq-fc .tq-ficha dt, .tq-fc .tq-ficha dd{ font-size:9.8px; padding:2.5px 0; border-bottom:none; border-top:1px solid var(--linea); }
  .tq-pasos{ display:grid; grid-template-columns:repeat(4,1fr); gap:6px; margin:0 0 14px; }
  .tq-paso{ background:var(--fondo); border-radius:9px; padding:8px 10px; }
  .tq-paso .n{ font-family:"Barlow Condensed",Arial,sans-serif; font-weight:700; font-size:20px; color:var(--rojo); line-height:1; }
  .tq-paso b{ display:block; font-size:12px; margin:2px 0; }
  .tq-paso span{ font-size:10px; color:var(--gris); line-height:1.3; display:block; }
  .tq-condiciones{ columns:2; column-gap:8mm; margin:0 0 12px; padding-left:16px; font-size:9.8px; line-height:1.4; color:#3b3f46; }
  .tq-condiciones li{ break-inside:avoid; margin-bottom:5px; }
  .tq-obs{ border-left:3px solid var(--rojo); background:var(--fondo); padding:6px 10px; font-size:10.5px; margin:0 0 12px; border-radius:0 6px 6px 0; }
  .tq-tambien{ border:1.5px solid var(--linea); border-radius:12px; padding:11px 13px 12px; margin:0 0 10px; break-inside:avoid; }
  .tq-tambien-top{ display:flex; justify-content:space-between; align-items:baseline; gap:10px; margin-bottom:8px; }
  .tq-tambien-top span{ font-size:10.5px; color:var(--gris); }
  .tq-tambien h2.tq-h{ margin:0; }
  .tq-sug{ display:flex; align-items:center; gap:10px; background:#fdf0f0; border-radius:9px; padding:7px 10px; margin-bottom:8px; font-size:11px; }
  .tq-sug b{ color:var(--rojo-osc); }
  .tq-btn-v{ margin-left:auto; white-space:nowrap; background:var(--verde); color:#fff !important; font-weight:700; font-size:10.5px; border-radius:999px; padding:5px 11px; }
  .tq-lineas{ display:grid; grid-template-columns:repeat(4,1fr); gap:6px; }
  .tq-linea{ display:flex; gap:7px; align-items:center; background:var(--fondo); border-radius:8px; padding:6px 8px; }
  .tq-linea svg{ flex:0 0 20px; color:var(--rojo); }
  .tq-linea b{ display:block; font-size:11px; line-height:1.1; }
  .tq-linea span{ display:block; font-size:9.3px; color:var(--gris); line-height:1.2; }
  .tq-tambien.corto{ padding:9px 12px; display:flex; align-items:center; gap:12px; }
  .tq-tambien.corto h2.tq-h{ font-size:16px; white-space:nowrap; }
  .tq-tambien.corto p{ margin:0; font-size:10.5px; color:var(--gris); line-height:1.35; }
  .tq-confianza{ display:grid; grid-template-columns:1fr auto; gap:6px 16px; align-items:center; background:var(--tinta); color:#fff; border-radius:12px; padding:10px 16px; break-inside:avoid; }
  .tq-confianza .cifra{ font-family:"Barlow Condensed",Arial,sans-serif; font-size:19px; font-weight:700; line-height:1.05; }
  .tq-confianza .cifra em{ font-style:normal; color:#ff5a60; }
  .tq-confianza .det{ font-size:11px; color:#d5d8dd; }
  .tq-web-claro{ display:inline-flex; align-items:center; gap:7px; background:#fff; color:var(--tinta) !important; border-radius:999px; padding:8px 16px 8px 12px; font-size:12px; font-weight:700; white-space:nowrap; }
  .tq-web-claro svg{ color:var(--rojo); }
  `;
  document.head.appendChild(st);
})();

const TQ_ICONOS = {
  pago: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  fabrica: '<path d="M2 20V9l6 4V9l6 4V4h4l1 16z"/><path d="M2 20h20"/>',
  asesoria: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01"/>',
  calendario: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  globo: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
};
function tqSvg(nombre, tam){ return `<svg viewBox="0 0 24 24" width="${tam||18}" height="${tam||18}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${TQ_ICONOS[nombre]}</svg>`; }
const TQ_WA_SVG = '<svg viewBox="0 0 24 24" width="26" height="26" fill="#fff"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.4-1.5-.9-.8-1.5-1.8-1.6-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2.1-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5 2.5 1 3 .8 3.6.7.6-.1 1.8-.7 2-1.5.3-.7.3-1.4.2-1.5-.1-.1-.3-.2-.6-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4C2.7 15.6 2.2 13.8 2.2 12 2.2 6.6 6.6 2.2 12 2.2S21.8 6.6 21.8 12 17.4 21.8 12 21.8zM12 0C5.4 0 0 5.4 0 12c0 2.1.6 4.2 1.6 6L0 24l6.2-1.6c1.8 1 3.8 1.5 5.8 1.5 6.6 0 12-5.4 12-12S18.6 0 12 0z"/></svg>';
const TQ_YT_SVG = (w, h) => `<svg viewBox="0 0 38 27" width="${w}" height="${h}"><rect width="38" height="27" rx="7" fill="#fff"/><path d="M15 7.5v12l10-6z" fill="#ff0000"/></svg>`;
const TQ_YT_ROJO = '<svg viewBox="0 0 38 27" width="17" height="12"><rect width="38" height="27" rx="7" fill="#ff0000"/><path d="M15 7.5v12l10-6z" fill="#fff"/></svg>';

const TQ_LINEAS_TAMBIEN = [
  // [ícono, nombre, detalle, líneas del ERP a las que corresponde (si se cotiza esa línea, no se ofrece)]
  ['<path d="M7 3h10v4l-2 2v12H9V9L7 7z"/><path d="M9 13h6"/>', 'Merchandising', 'Termos, mugs, esferos y kits', ['promocionales']],
  ['<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>', 'Bolsas publicitarias', 'Papel, kraft o tela', ['bolsas']],
  ['<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>', 'Cajas y empaques', 'Para tu producto o regalo', ['cajas']],
  ['<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', 'Calendarios', 'Escritorio, pared o imán', []],
  ['<path d="M4 4h7v16H4zM13 4h7v16h-7z"/>', 'Catálogos y brochures', 'Revistas y catálogos', ['universal']],
  ['<path d="M3 6h7l2 2h9v11H3z"/>', 'Carpetas', 'Para propuestas y eventos', ['carpetas']],
  ['<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M5 7H3M5 12H3M5 17H3M9 8h6"/>', 'Cuadernos y agendas', 'Corporativos y de bolsillo', ['cuadernos']],
  ['<path d="M4 4h7v3a2 2 0 1 0 0 4v2H4zM13 4h7v9h-3a2 2 0 1 0-4 0z"/><path d="M4 15h16v5H4z"/>', 'Rompecabezas', 'Con tu foto o tu marca', ['rompecabezas']],
  ['<path d="M4 5h16v14H4z"/><path d="M10 5v14M15 5v14"/>', 'Volantes y plegables', 'Afiches, plegables e imanes', ['volantes']],
];
// Texto corto de la página 1 ("¿Sabías que también…?") y del pedido de varios productos.
const TQ_TAMBIEN_CORTO = [
  ['**Termos, mugs, esferos y kits**', ['promocionales']], ['bolsas', ['bolsas']], ['cajas y empaques', ['cajas']],
  ['calendarios', []], ['catálogos', ['universal']], ['plegables', ['volantes']], ['carpetas', ['carpetas']],
  ['agendas', ['cuadernos']], ['rompecabezas', ['rompecabezas']],
];
// Complemento sugerido según lo que se cotiza (página 2, una sola línea).
const TQ_SUGERIDO = {
  cuadernos: ['tus cuadernos', 'esferos y bolsas con el mismo diseño'],
  bolsas: ['tus bolsas', 'tarjetas, stickers o cajas con tu marca'],
  cajas: ['tus cajas', 'bolsas y tarjetas con el mismo diseño'],
  carpetas: ['tus carpetas', 'cuadernos, esferos y plegables'],
  cubo_rubik: ['tus cubos', 'bolsas o cajas de regalo con tu marca'],
  rompecabezas: ['tus rompecabezas', 'cajas y bolsas de regalo'],
  volantes: ['tus impresos', 'carpetas y bolsas con tu marca'],
};

function tqEsc(t){ return String(t == null ? '' : t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function tqNeg(t){ return tqEsc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'); }
function tqTelWa(tel){ const d = String(tel||'').replace(/\D/g,''); return d.length === 10 ? '57' + d : d; }

// Artículo para el botón de video: "Mira un video de [un cuaderno] similar al que quieres".
function tacticalCotArticulo(linea, params){
  const p = params || {};
  if(linea === 'cuadernos'){
    return ({escolar:'un cuaderno escolar', cuaderno_anillado:'un cuaderno anillado', agenda_ejecutiva:'una agenda', libretas:'una libreta'})[p.lineaProducto] || 'un cuaderno';
  }
  if(linea === 'cubo_rubik' && p.conCaja === false) return 'un cubo Rubik';
  return ({bolsas:'una bolsa', cajas:'una caja', carpetas:'una carpeta', cubo_rubik:'un cubo Rubik', rompecabezas:'un rompecabezas',
    volantes:'un impreso', promocionales:'un producto', universal:'un producto', manual:'un producto'})[linea] || 'un producto';
}
// Etiquetas cortas para la página 1.
function tqPapelChip(s){
  if(typeof s !== 'string' || !s.includes('__')) return '';
  const [n, g] = s.split('__');
  return `${n}${g ? ' ' + g + ' g' : ''}`;
}
function tqTintasChip(t, r){
  t = Number(t) || 0; r = Number(r) || 0;
  if(!t && !r) return '';
  const n = x => x >= 4 ? 'Full color' : (x === 1 ? '1 tinta' : `${x} tintas`);
  if(!r) return n(t);
  if(t === r) return `${n(t)} por ambas caras`;
  return `${n(t)} / ${n(r).toLowerCase()} atrás`;
}
function tqNum(v){ return String(v).replace('.', ','); }
// Datos clave que se ven en la página 1 (máximo 5), los que el cliente suele preguntar en cada producto
// (Conde 2026-12-18). params = datos del formulario; resultado = cálculo (trae el troquel con sus medidas).
function tacticalCotDestacados(linea, params, resultado){
  const p = params || {};
  const r = resultado || {};
  const t = r.troquel || null;
  const out = [];
  const add = x => { if(x) out.push(x); };
  if(linea === 'bolsas'){
    add(tqMedidaBolsa(t));   // bolsa armada, nunca papel ni troquel
    add(tqPapelChip(p.sustrato));
    add(tqTintasChip(p.tintasTiro, p.tintasRetiro));
    add(({corona:'Manija de cordón', entorchado:'Manija de papel entorchado'})[p.tipoAgarradera]);
    if(p.plastificado) add('Plastificada');
  } else if(linea === 'cajas'){
    const c = t ? (t.profundo != null ? t.profundo : t.largo) : null;
    if(t && t.ancho != null && t.alto != null) add(`${tqNum(t.ancho)} × ${tqNum(t.alto)}${c != null ? ' × ' + tqNum(c) : ''} cm`);
    add(tqPapelChip(p.sustrato));
    add(tqTintasChip(p.tintasTiro, p.tintasRetiro));
  } else if(linea === 'carpetas'){
    const b = (t && t.bolsillos) || p.custBolsillos;
    const prof = (t && t.profundidadBolsillo) || p.custProfundidad;
    if(b) add(`${b} ${b > 1 ? 'bolsillos' : 'bolsillo'}${prof ? ' de ' + tqNum(prof) + ' cm' : ''}`);
    add(tqPapelChip(p.sustrato));
    add(tqTintasChip(p.tintasTiro, p.tintasRetiro));
    if(p.plastificado) add(Number(p.carasPlastificado) === 2 ? 'Plastificada por ambas caras' : 'Plastificada');
  } else if(linea === 'cubo_rubik'){
    if(p.caras) add(`${p.caras} ${Number(p.caras) === 1 ? 'cara personalizada' : 'caras personalizadas'}`);
    add(p.conCaja ? 'Con caja de empaque impresa' : 'Sin caja de empaque');
  } else if(linea === 'rompecabezas'){
    if(t && t.fichas) add(`${t.fichas} piezas`);
    const an = p.troquelEsNuevo ? p.anchoNuevoCm : (t && t.ancho), al = p.troquelEsNuevo ? p.altoNuevoCm : (t && t.alto);
    if(an && al) add(`${tqNum(an)} × ${tqNum(al)} cm`);
    add(tqPapelChip(p.sustrato));
    if(p.usarMarco) add('Con marco');
  } else if(linea === 'volantes'){
    if(r.esMultiItem){
      const n = (r.detallesItems || []).length;
      add(n ? `Kit de ${n} piezas impresas` : 'Kit de piezas impresas');
    } else {
      if(r.esIman || p.modoCalc === 'iman') add('Imán');
      if(p.ancho && p.alto) add(`${tqNum(p.ancho)} × ${tqNum(p.alto)} cm`);
      add(tqPapelChip(p.sustrato));
      add(tqTintasChip(p.tintasTiro, p.tintasRetiro));
      if(p.esPlegable) add(({2:'Díptico', 3:'Tríptico'})[Number(p.secciones)] || `Plegable en ${p.secciones} cuerpos`);
      if(p.plastificado) add(Number(p.carasPlastificado) === 2 ? 'Plastificado por ambas caras' : 'Plastificado');
    }
  } else if(linea === 'universal'){
    if(p.ancho && p.alto) add(`${tqNum(p.ancho)} × ${tqNum(p.alto)} cm`);
    const comps = p.componentes || [];
    const pags = comps.filter(c => c && c.tipo === 'cuadernillo').reduce((s, c) => s + (Number(c.paginas) || 0), 0);
    if(pags) add(`${pags} páginas`);
    else { const h = comps.find(c => c && c.tipo === 'hojas' && Number(c.hojas) > 1); if(h) add(`${h.hojas} hojas`); }
    add(({dura:'Tapa dura', blanda:'Tapa blanda'})[p.tapaTipo]);
    if(p.anillado) add('Anillo doble O');
    if(comps[0]) add(tqPapelChip(comps[0].sustrato));
  }
  if(out.length) return out.slice(0, 5);
  if(linea === 'cuadernos' && p.lineaProducto){
    if(p.anchoCm && p.altoCm) out.push(`${String(p.anchoCm).replace('.', ',')} × ${String(p.altoCm).replace('.', ',')} cm`);
    const tapa = ({dura:'Tapa dura', semidura:'Tapa semidura', blanda:'Tapa blanda'})[p.tapaTipo];
    if(tapa) out.push(tapa);
    if(p.tacoHojas) out.push(`${p.tacoHojas} hojas en el taco`);
    const ins = (p.lineasImpresion || []).filter(l => l && l.rol === 'inserto').reduce((s, l) => s + (Number(l.hojasPorCuaderno) || 0), 0);
    if(ins > 0) out.push(`${ins} ${ins === 1 ? 'inserto' : 'insertos'}`);
    const enc = ({grapa:'Grapa', hilo:'Cosido con hilo', hilo_cinta:'Hilo con cinta', anillo_doble_o:'Anillo doble O', costura:'Cosida', hotmelt:'Hotmelt', colbon:'Pegada (colbón)'})[p.encuadernacionTipo];
    if(enc && out.length < 5) out.push(enc);
  }
  return out.slice(0, 5);
}

// Cuadernos: nombre limpio y ficha técnica armada con los datos del formulario (no con el texto).
const TQ_NOMBRE_CUADERNO = {escolar:'Cuaderno escolar', cuaderno_anillado:'Cuaderno anillado', agenda_ejecutiva:'Agenda ejecutiva', libretas:'Libreta'};
function tqMedida(a, b){ return `${String(a).replace('.', ',')} × ${String(b).replace('.', ',')} cm`; }
function tqTintas(t, r){
  t = Number(t) || 0; r = Number(r) || 0;
  const n = x => x >= 4 ? 'full color' : (x === 1 ? '1 tinta' : `${x} tintas`);
  if(!t && !r) return 'sin impresión';
  if(!r) return `${n(t)} por una cara`;
  if(t === r) return `${n(t)} por ambas caras`;
  return `${n(t)} por delante y ${n(r)} por detrás`;
}
function tqPapel(s){ return s && s.nombre ? `${s.nombre}${s.gramaje ? ' ' + s.gramaje + ' g' : ''}` : ''; }
function tqAcabados(l){ return (l.acabados || []).filter(a => a && a.tipo && a.tipo !== 'otro').map(a => String(a.tipo).replace(/_/g, ' ')).join(', '); }
function tacticalCotFichaCuaderno(p){
  if(!p || !p.lineaProducto) return [];
  const filas = [];
  const lineas = p.lineasImpresion || [];
  filas.push(['Tamaño', tqMedida(p.anchoCm, p.altoCm)]);
  const tapa = ({dura:'Dura', semidura:'Semidura', blanda:'Blanda'})[p.tapaTipo];
  if(tapa) filas.push(['Tapa', tapa + (p.tapaTipo === 'dura' && p.cartonCalibreMm ? `, cartón de ${String(p.cartonCalibreMm).replace('.', ',')} mm` : '')]);
  const car = lineas.find(l => l && l.rol === 'caratula');
  if(car) filas.push(['Carátula', [tqPapel(car.sustrato), tqTintas(car.tintasTiro, car.tintasRetiro), tqAcabados(car)].filter(Boolean).join(', ')]);
  const taco = lineas.find(l => l && l.rol === 'taco');
  if(p.tacoHojas){
    const tacoDet = taco ? [tqPapel(taco.sustrato) ? 'en ' + tqPapel(taco.sustrato) : '', tqTintas(taco.tintasTiro, taco.tintasRetiro)].filter(Boolean).join(', ') : '';
    filas.push(['Taco', `${p.tacoHojas} hojas` + (tacoDet ? ' ' + tacoDet : '')]);
  }
  lineas.filter(l => l && l.rol === 'inserto').forEach(l => {
    const h = Number(l.hojasPorCuaderno) || 0;
    filas.push([l.nombre ? `Inserto (${l.nombre})` : 'Insertos', `${h} ${h === 1 ? 'hoja' : 'hojas'}${tqPapel(l.sustrato) ? ' en ' + tqPapel(l.sustrato) : ''}, ${tqTintas(l.tintasTiro, l.tintasRetiro)}${l.intercalado ? ', intercalados' : ''}`]);
  });
  if(p.guardasCantidad > 0) filas.push(['Guardas', `${p.guardasCantidad}${tqPapel(p.guardasSustrato) ? ' en ' + tqPapel(p.guardasSustrato) : ''}, ${tqTintas(p.guardasTintasTiro, 0)}${p.guardasPlastificado ? ', plastificadas' : ''}`]);
  const enc = ({grapa:'Grapa', hilo:'Cosido con hilo', hilo_cinta:'Cosido con hilo y cinta', anillo_doble_o:'Anillo doble O', costura:'Costura', hotmelt:'Hotmelt', colbon:'Pegado con colbón'})[p.encuadernacionTipo];
  if(enc) filas.push(['Encuadernación', enc + (p.anilladoDosSecciones ? ', en 2 secciones' : '')]);
  (p.extras || []).forEach(e => { if(e && e.desc) filas.push(['Adicional', e.desc]); });
  return filas;
}

// Medida de la bolsa ARMADA (ancho × alto × fuelle) -- nunca la del papel ni la del troquel abierto
// (Conde 2026-12-18). El troquel nuevo solo trae ancho y fuelle de la bolsa armada.
function tqMedidaBolsa(t){
  if(!t || !t.ancho) return '';
  const f = t.profundo != null ? t.profundo : t.largo;
  if(t.alto) return `${tqNum(t.ancho)} × ${tqNum(t.alto)}${f ? ' × ' + tqNum(f) : ''} cm`;
  return `${tqNum(t.ancho)} cm de ancho${f ? ' × ' + tqNum(f) + ' cm de fuelle' : ''}`;
}
function tqPapelTxt(s){
  if(typeof s !== 'string' || !s.includes('__')) return '';
  const [n, g] = s.split('__');
  return `${n}${g ? ' ' + g + ' g' : ''}`;
}
// Ficha técnica de las demás líneas, armada con los datos del cálculo (Conde 2026-12-18: "la ficha de
// bolsas queda pobre"). Solo lo que el cliente entiende: medidas del producto terminado, material,
// impresión y acabados. Nada de pliegos, troqueles ni tamaños de impresión.
function tacticalCotFichaGeneral(linea, params, resultado){
  const p = params || {}, r = resultado || {}, t = r.troquel || null;
  const filas = [];
  const add = (a, b) => { if(b) filas.push([a, String(b).charAt(0).toUpperCase() + String(b).slice(1)]); };
  const impresion = (tt, rr) => (Number(tt) || Number(rr)) ? tqTintas(tt, rr) : '';
  const plast = (on, caras, fem) => on ? (Number(caras) === 2 ? `Plastificad${fem ? 'a' : 'o'} por ambas caras` : `Plastificad${fem ? 'a' : 'o'}`) : '';
  if(linea === 'bolsas'){
    const m = tqMedidaBolsa(t);
    add('Bolsa armada', m ? m + (t && t.alto ? ' (ancho × alto × fuelle)' : '') : '');
    add('Papel', tqPapelTxt(p.sustrato));
    add('Impresión', impresion(p.tintasTiro, p.tintasRetiro));
    add('Acabado', plast(p.plastificado, 1, true));
    add('Manija', ({corona:'Cordón', entorchado:'Papel entorchado'})[p.tipoAgarradera]);
  } else if(linea === 'cajas'){
    if(t && t.ancho != null && t.alto != null){ const c = t.profundo != null ? t.profundo : t.largo; add('Caja armada', `${tqNum(t.ancho)} × ${tqNum(t.alto)}${c != null ? ' × ' + tqNum(c) : ''} cm`); }
    add('Material', tqPapelTxt(p.sustrato));
    add('Impresión', impresion(p.tintasTiro, p.tintasRetiro));
  } else if(linea === 'carpetas'){
    if(t && t.ancho && t.alto) add('Carpeta cerrada', `${tqNum(t.ancho)} × ${tqNum(t.alto)} cm`);
    const b = (t && t.bolsillos) || p.custBolsillos, prof = (t && t.profundidadBolsillo) || p.custProfundidad;
    if(b) add('Bolsillos', `${b}${prof ? ', de ' + tqNum(prof) + ' cm' : ''}`);
    add('Material', tqPapelTxt(p.sustrato));
    add('Impresión', impresion(p.tintasTiro, p.tintasRetiro));
    add('Acabado', plast(p.plastificado, p.carasPlastificado, true));
  } else if(linea === 'cubo_rubik'){
    if(p.caras) add('Personalización', `${p.caras} ${Number(p.caras) === 1 ? 'cara impresa' : 'caras impresas'} con tu diseño`);
    add('Empaque', p.conCaja ? `Caja impresa${p.tintasCaja ? ', ' + tqTintas(p.tintasCaja, 0) : ''}` : 'Sin caja');
  } else if(linea === 'rompecabezas'){
    if(t && t.fichas) add('Piezas', String(t.fichas));
    const an = p.troquelEsNuevo ? p.anchoNuevoCm : (t && t.ancho), al = p.troquelEsNuevo ? p.altoNuevoCm : (t && t.alto);
    if(an && al) add('Tamaño armado', `${tqNum(an)} × ${tqNum(al)} cm`);
    add('Material', tqPapelTxt(p.sustrato));
    if(p.usarMarco) add('Presentación', 'Con marco');
  } else if(linea === 'volantes'){
    if(r.esMultiItem){
      (r.detallesItems || []).forEach((it, i) => {
        const q = it.item || it.params || it;
        const txt = [q.ancho && q.alto ? `${tqNum(q.ancho)} × ${tqNum(q.alto)} cm` : '', tqPapelTxt(q.sustrato), impresion(q.tintasTiro, q.tintasRetiro)].filter(Boolean).join(', ');
        add(it.nombre || q.nombre || `Pieza ${i + 1}`, txt);
      });
    } else {
      if(r.esIman || p.modoCalc === 'iman') add('Producto', 'Imán');
      if(p.ancho && p.alto) add('Tamaño', `${tqNum(p.ancho)} × ${tqNum(p.alto)} cm${p.esPlegable ? ' (abierto)' : ''}`);
      if(p.esPlegable) add('Plegado', ({2:'Díptico (2 cuerpos)', 3:'Tríptico (3 cuerpos)'})[Number(p.secciones)] || `${p.secciones} cuerpos`);
      add('Papel', tqPapelTxt(p.sustrato));
      add('Impresión', impresion(p.tintasTiro, p.tintasRetiro));
      add('Acabado', plast(p.plastificado, p.carasPlastificado, false));
    }
  } else if(linea === 'universal'){
    if(p.ancho && p.alto) add('Tamaño', `${tqNum(p.ancho)} × ${tqNum(p.alto)} cm`);
    (p.componentes || []).forEach(c => {
      if(!c) return;
      const cant = c.tipo === 'cuadernillo' ? (c.paginas ? `${c.paginas} páginas` : '') : (Number(c.hojas) > 1 ? `${c.hojas} hojas` : '');
      add(c.nombre || 'Parte', [[cant, tqPapelTxt(c.sustrato) ? 'en ' + tqPapelTxt(c.sustrato) : ''].filter(Boolean).join(' '), impresion(c.tintasTiro, c.tintasRetiro), c.plast ? (Number(c.plast) === 2 ? 'plastificado por ambas caras' : 'plastificado') : ''].filter(Boolean).join(', '));
    });
    add('Tapa', ({dura:'Dura', blanda:'Blanda'})[p.tapaTipo]);
    if(p.anillado) add('Encuadernación', 'Anillo doble O');
  }
  (p.extras || []).forEach(e => { if(e && e.desc) filas.push(['Adicional', e.desc]); });
  return filas;
}

// Línea "vieja" ({desc, cantidad, monto, precioUnitario, fotoUrl, videoUrl, linea, params}) -> producto del PDF.
function tacticalCotProductoDesdeLinea(l, aplicaIva){
  const cant = Number(l.cantidad) || 1;
  const unit = l.precioUnitario != null ? l.precioUnitario : (l.monto / cant / (aplicaIva ? 1.19 : 1));
  let desc = String(l.desc || '').trim();
  let tit, det, fichaFilas = null;
  const p = l.params || {};
  if(l.linea === 'cuadernos' && p.lineaProducto){
    // El texto automático ("500 Cuaderno Anillado 17x24cm, tapa dura") se cambia por un nombre limpio;
    // si el comercial escribió su propia descripción, esa va en la ficha.
    tit = `${TQ_NOMBRE_CUADERNO[p.lineaProducto] || 'Cuaderno'} ${tqMedida(p.anchoCm, p.altoCm)}`;
    const auto = `${p.cantidad} `;
    let propio = desc;
    const i = desc.indexOf(' — ');
    if(/^\d/.test(desc) && i > 0 && desc.startsWith(auto)) propio = desc.slice(i + 3).trim();
    else if(/^\d+\s+(cuaderno|agenda|libreta)/i.test(desc) && desc.length < 90) propio = '';
    det = propio;
    fichaFilas = tacticalCotFichaCuaderno(p);
  } else {
    // "2.000 Cuaderno escolar 23,5 x 16,5 cm — detalle": el guion largo separa nombre y detalle.
    const g = desc.indexOf(' — ');
    if(g > 0 && g <= 90){ tit = desc.slice(0, g); det = desc.slice(g + 3).trim(); }
    else [tit, det] = (typeof tacticalPdfPartirDescripcion === 'function') ? tacticalPdfPartirDescripcion(desc) : [desc, ''];
    // sin la cantidad delante del nombre (ya está en la tabla de precios)
    const m = /^\s*([\d.,]+)\s+(?=\S)/.exec(tit);
    if(m && Number(m[1].replace(/[.,]/g, '')) === cant && tit.length > m[0].length + 3){
      tit = tit.slice(m[0].length); tit = tit.charAt(0).toUpperCase() + tit.slice(1);
    }
    const fg = (l.fichaFilas && l.fichaFilas.length) ? l.fichaFilas : tacticalCotFichaGeneral(l.linea, p, l.resultado);
    if(fg.length) fichaFilas = fg;
  }
  return {
    titulo: tit, detalle: det, fichaFilas,
    destacados: l.destacados || tacticalCotDestacados(l.linea, l.params, l.resultado),
    articulo: tacticalCotArticulo(l.linea, l.params), linea: l.linea || '',
    fotoUrl: l.fotoUrl || '', videoUrl: l.videoUrl || '',
    filas: [{ cantidad: cant, unitario: unit, total: l.monto }],
  };
}

// Ficha técnica: el detalle se parte en frases; "Etiqueta: valor" va en dos columnas.
function tqFichaHtml(texto){
  const t = String(texto || '').trim();
  if(!t) return '';
  const partes = t.split(/\.\s+(?=[A-ZÁÉÍÓÚÑ¿*])|\n+/).map(s => s.trim().replace(/\.$/, '')).filter(Boolean);
  return '<dl class="tq-ficha">' + partes.map(s => {
    const m = /^([^:]{2,34}):\s*(.+)$/.exec(s);
    return m ? `<dt>${tqNeg(m[1])}</dt><dd>${tqNeg(m[2])}</dd>` : `<dd class="ancho">${tqNeg(s)}</dd>`;
  }).join('') + '</dl>';
}
function tqFichaProducto(p, dosCol){
  if(p.fichaFilas && p.fichaFilas.length){
    // En dos columnas, un dato largo (descripción, insertos, piezas del kit) ocupa el ancho completo
    // para que no quede un texto de 4 líneas apretado en media columna.
    const fila = (a, b, siempreLargo) => {
      const largo = dosCol && (siempreLargo || String(b).length > 48);
      return `<dt${largo ? ' class="ini"' : ''}>${tqEsc(a)}</dt><dd${largo ? ' class="largo"' : ''}>${tqNeg(b)}</dd>`;
    };
    let filas = p.fichaFilas.slice();
    if(dosCol){   // los largos al final, para que las parejas cortas queden alineadas arriba
      const cortos = filas.filter(f => String(f[1]).length <= 48), largos = filas.filter(f => String(f[1]).length > 48);
      filas = cortos.concat(largos);
    }
    return '<dl class="tq-ficha">' + (p.detalle ? fila('Descripción', p.detalle, true) : '') +
      filas.map(f => fila(f[0], f[1])).join('') + '</dl>';
  }
  return tqFichaHtml(p.detalle);
}
function tqResumenCorto(texto, max){
  const t = String(texto || '').replace(/\*\*/g, '').trim();
  if(t.length <= max) return t;
  const c = t.lastIndexOf(' ', max);
  return t.slice(0, c > 40 ? c : max).replace(/[,;:.]$/, '') + '…';
}

/* d = { ot, fecha:Date, validezTexto?, cliente:{empresa,encargado,telefono,correo}, vendedor, productos:[{titulo, detalle,
         destacados[], articulo, linea, fotoUrl, videoUrl, filas:[{cantidad, unitario, total}]}], aplicaIva, mostrarTotal,
         total, fmt, moneda, sinIvaTexto, condiciones[], plazo, observaciones, mockupHtml } */
function tacticalCotPdfHtml(d){
  const fmt = d.fmt || (n => '$' + Math.round(n).toLocaleString('es-CO'));
  const info = (typeof TACTICAL_INFO !== 'undefined') ? TACTICAL_INFO : {nit:'', direccion:'', web:'www.tacticalmg.co', telefono:'311 222 8871', correo:'contacto@tacticalmg.co'};
  const logo = (typeof TACTICAL_LOGO_B64 !== 'undefined') ? TACTICAL_LOGO_B64 : '';
  const aplicaIva = d.aplicaIva !== false;
  const mostrarTotal = d.mostrarTotal !== false;
  const usd = d.moneda === 'USD';
  const prods = (d.productos || []).filter(Boolean);
  const uno = prods.length === 1;
  // Conde 2026-12-18: la medida no se repite -- si una etiqueta ya está en el nombre, se quita.
  const tqNorm = s => String(s || '').toLowerCase().replace(/×/g, 'x').replace(/,/g, '.').replace(/\s+/g, '');
  prods.forEach(p => { const nt = tqNorm(p.titulo); p.destacados = (p.destacados || []).filter(c => !nt.includes(tqNorm(c))); });
  // Las líneas cotizadas no se ofrecen en "también hacemos" (no ofrecer bolsas en una cotización de bolsas).
  const lineasCot = new Set(prods.map(p => p.linea).filter(Boolean));
  const tambienCorto = TQ_TAMBIEN_CORTO.filter(x => !x[1].some(c => lineasCot.has(c))).map(x => x[0]);
  const tambienPedido = (() => {   // versión del pedido de varios productos: sin negrita y con el merchandising al final
    const l = tambienCorto.filter(x => !x.startsWith('**'));
    if(tambienCorto.some(x => x.startsWith('**'))) l.push('mugs, esferos y kits');
    const s = l.join(' · ');
    return s.charAt(0).toUpperCase() + s.slice(1);
  })();
  const cli = d.cliente || {};
  const fecha = d.fecha instanceof Date ? d.fecha : new Date(d.fecha || Date.now());
  const fechaTxt = fecha.toLocaleDateString('es-CO', {year:'numeric', month:'long', day:'numeric'});
  const vence = new Date(fecha); vence.setDate(vence.getDate() + 30);
  const venceTxt = vence.toLocaleDateString('es-CO', {year:'numeric', month:'long', day:'numeric'});
  const validezPropia = d.validezTexto && !/30 días calendario/i.test(d.validezTexto) ? String(d.validezTexto) : '';
  const ot = d.ot || '';
  const vendObj = (typeof VENDEDORES !== 'undefined' && d.vendedor && VENDEDORES[d.vendedor]) || null;
  const telVend = (vendObj && vendObj.telefono) || '';
  const telAprobar = tqTelWa(telVend || info.telefono);
  const variasCant = uno && prods[0].filas.length > 1;
  const textoAprobar = `Hola, apruebo la cotización ${ot}.` + (variasCant ? ' Cantidad: ' : '');
  const linkAprobar = `https://wa.me/${telAprobar}?text=${encodeURIComponent(textoAprobar)}`;
  const web = 'https://' + String(info.web || 'www.tacticalmg.co').replace(/^https?:\/\//, '').replace(/^www\./, '');
  const webTxt = web.replace('https://', '');
  const notaPrecio = aplicaIva ? 'antes de IVA' : (usd ? 'USD' : '');
  const notaTotal = aplicaIva ? 'IVA incluido' : '';

  // ---- condiciones (tuteo) y tarjetas ----
  const condiciones = (d.condiciones || []).map(c => String(c).trim()).filter(Boolean);
  const plazo = String(d.plazo || '').trim();
  const plazoLinea = (!plazo || /^a convenir\.?$/i.test(plazo))
    ? 'El plazo de entrega se confirma al aprobar el diseño, según la cantidad, los acabados y la temporada.'
    : `Plazo de entrega: ${plazo}.`.replace(/\.\.$/, '.');
  const notaIva = usd ? 'Precios en dólares (USD).' : (aplicaIva ? 'Precios en pesos colombianos. El valor por unidad no incluye IVA; los totales sí incluyen el IVA del 19 %.'
    : (d.sinIvaTexto || 'Precios en pesos colombianos. Cuenta de cobro: no se cobra IVA.'));
  const condicionesTodas = [plazoLinea, ...condiciones, notaIva];
  const condPago = condiciones.find(c => /pago/i.test(c)) || '';
  const pagoEstandar = !condPago || (condPago.match(/50\s*%/g) || []).length >= 2;
  const tarjetaPago = pagoEstandar
    ? ['Pago 50 % / 50 %', 'Anticipo para iniciar; el saldo, cuando veas las fotos de tu pedido listo.']
    : ['Forma de pago', tqResumenCorto(condPago.replace(/^forma de pago\s*:?\s*/i, ''), 78)];
  const tarjetas = [
    ['pago', tarjetaPago[0], tarjetaPago[1]],
    ['fabrica', 'Fabricación propia', 'Planta en Bogotá: sin intermediarios y con control de calidad.'],
    ['asesoria', 'Asesoría personalizada', 'Te acompañamos en materiales, cantidades, acabados y diseño.'],
    ['calendario', validezPropia ? 'Vigencia' : 'Válida 30 días', validezPropia ? tqResumenCorto(validezPropia, 60) : `Hasta el ${venceTxt}.`],
  ];
  const tarjetasHtml = '<div class="tq-conds">' + tarjetas.map(t => `<div class="tq-cond">${tqSvg(t[0])}<div><b>${tqEsc(t[1])}</b><span>${tqEsc(t[2])}</span></div></div>`).join('') + '</div>';

  // ---- encabezado y cliente ----
  const tipo = uno ? 'COTIZACIÓN' : `COTIZACIÓN · ${prods.length} PRODUCTOS`;
  const enc = `<div class="tq-enc">
      ${logo ? `<img src="${logo}" alt="Tactical Marketing">` : '<b class="tq-c" style="font-size:26px;">TACTICAL</b>'}
      <div class="tq-enc-der"><div class="tq-tipo">${tipo}</div><div class="tq-ot tq-c tq-num">${tqEsc(ot)}</div>
        <div class="tq-fechas">${fechaTxt} · ${validezPropia ? 'vigencia: ' + tqEsc(validezPropia) : 'válida hasta el ' + venceTxt}</div></div>
    </div>`;
  const contacto = [cli.encargado ? 'Atención: ' + tqEsc(cli.encargado) : '', tqEsc(cli.telefono || ''), tqEsc(cli.correo || '')].filter(Boolean).join(' · ');
  const para = `<div class="tq-para"><div class="tq-para-txt">Preparada para <strong>${tqEsc(cli.empresa || 'Cliente')}</strong>${contacto ? ' · ' + contacto : ''}</div>${d.mockupHtml || ''}</div>`;

  const ini = String(d.vendedor || '').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
  const vendHtml = d.vendedor ? `<div class="tq-vend"><div class="ini">${tqEsc(ini)}</div>Te atiende <b>${tqEsc(d.vendedor)}${telVend ? ' · ' + tqEsc(telVend) : ''}</b></div>` : '<div></div>';
  const finalHtml = `<div class="tq-final">${vendHtml}<a class="tq-web" href="${web}">${tqSvg('globo', 15)}Conoce más productos <small>${tqEsc(webTxt)}</small></a></div>`;
  const btnAprobar = (sub) => `<a class="tq-wa" href="${linkAprobar}">${TQ_WA_SVG}<div><b>Aprobar por WhatsApp</b><span>${sub}</span></div></a>`;

  let pag1 = '';
  let pag2Prod = '';
  let fichaEnPag1 = false;
  if(uno){
    const p = prods[0];
    const filas = p.filas.slice().sort((a, b) => a.cantidad - b.cantidad);
    const base = filas[0] ? filas[0].unitario : 0;
    const mayor = filas.length > 1 ? filas[filas.length - 1] : null;
    const filasHtml = filas.map(f => {
      const ahorro = base > 0 && f !== filas[0] ? Math.round((1 - f.unitario / base) * 100) : 0;
      return `<tr class="${f === mayor ? 'mejor' : ''}">
        <td>${Number(f.cantidad).toLocaleString('es-CO')} u.${ahorro >= 3 ? `<span class="tq-badge">AHORRA ${ahorro} %</span>` : ''}</td>
        <td class="tq-u"><b>${fmt(f.unitario)}</b> c/u${notaPrecio ? `<span class="tq-mini">${notaPrecio}</span>` : ''}</td>
        <td><span class="tq-t tq-c">${fmt(f.total)}</span>${notaTotal ? `<span class="tq-mini">${notaTotal}</span>` : ''}</td></tr>`;
    }).join('');
    // Ficha técnica en la página 1 (Conde 2026-12-18: quedaba un espacio en blanco al final de la hoja).
    // Solo si cabe: se estiman las filas que ocupa en dos columnas; si es larga, sigue en la página 2.
    if(p.fichaFilas && p.fichaFilas.length){
      const lin = t => Math.ceil(String(t).length / 105);
      const cortos = p.fichaFilas.filter(f => String(f[1]).length <= 48).length;
      const filasVis = Math.ceil(cortos / 2) + p.fichaFilas.filter(f => String(f[1]).length > 48).reduce((s, f) => s + lin(f[1]), 0) + (p.detalle ? lin(p.detalle) + 1 : 0);   // la descripción también sale bajo el nombre
      // medido en el navegador: con 3 cantidades caben 4 filas; cada cantidad extra ocupa ~2 filas de la ficha
      fichaEnPag1 = filasVis <= 4 - Math.max(0, filas.length - 3) * 2;
    }
    const sub = (p.detalle && (!p.destacados.length || p.fichaFilas)) ? `<p class="tq-sub">${tqEsc(tqResumenCorto(p.detalle, 190))}</p>` : '';
    const chips = p.destacados.length ? `<div class="tq-chips">${p.destacados.map(c => `<span>${tqEsc(c)}</span>`).join('')}</div>` : '';
    pag1 = `
      <div class="tq-prod${p.fotoUrl ? '' : ' sin-foto'}">
        ${p.fotoUrl ? `<div class="tq-foto"><img src="${p.fotoUrl}" alt=""></div>` : ''}
        <div>
          <h1 class="tq-nombre tq-c">${tqNeg(p.titulo)}</h1>
          ${sub}${chips}
          <div class="tq-sec">${filas.length > 1 ? 'ELIGE LA CANTIDAD' : 'PRECIO'}</div>
          <table class="tq-precios tq-num">${filasHtml}</table>
          ${!aplicaIva && !usd ? '<div class="tq-nota">Cuenta de cobro: no se cobra IVA.</div>' : ''}
        </div>
      </div>
      ${tarjetasHtml}
      <div class="tq-cta">
        ${btnAprobar(variasCant ? 'Se abre el chat con la OT; solo escribe la cantidad que elegiste.' : 'Se abre el chat con la OT lista para confirmar.')}
        ${p.videoUrl ? `<a class="tq-yt" href="${p.videoUrl}">${TQ_YT_SVG(38, 27)}<div><b>Mira un video de ${tqEsc(p.articulo)} similar ${/^una /.test(p.articulo) ? 'a la' : 'al'} que quieres</b><span>Así se ve terminado · en YouTube</span></div></a>` : ''}
      </div>
      ${finalHtml}
      ${fichaEnPag1 ? `<div class="tq-ficha1"><h2 class="tq-h">Ficha técnica</h2>${tqFichaProducto(p, true)}</div>` : ''}
      <div class="tq-aviso"><div class="t">¿Sabías que también<br><em>hacemos esto con tu marca?</em></div>
        <div class="l">${tambienCorto.map(tqNeg).join(' · ')}.</div>
        <div class="ir">Ver página 2 →</div></div>`;
    pag2Prod = fichaEnPag1 ? '' : `<h2 class="tq-h">Ficha técnica</h2>${tqFichaProducto(p) || `<dl class="tq-ficha"><dd class="ancho">${tqNeg(p.titulo)}</dd></dl>`}`;
  } else {
    const compacto = prods.length >= 5;
    const filasHtml = prods.map(p => {
      const f0 = p.filas[0] || {cantidad:0, unitario:0, total:0};
      const variasF = p.filas.length > 1;
      const col = (etq, fn, mini, cls) => `<div class="tq-item-num ${cls||''}"><small>${etq}</small>${variasF ? `<div class="tq-item-cants">${p.filas.map(f => `<b>${fn(f)}</b>`).join('')}</div>` : `<b>${fn(f0)}</b>`}${mini ? `<span class="tq-mini">${mini}</span>` : ''}</div>`;
      const chips = p.destacados.length ? `<div class="tq-chips">${p.destacados.slice(0, compacto ? 3 : 4).map(c => `<span>${tqEsc(c)}</span>`).join('')}</div>` : (p.detalle ? `<div class="tq-item-det">${tqEsc(tqResumenCorto(p.detalle, 160))}</div>` : '');
      return `<div class="tq-item${p.fotoUrl ? '' : ' sin-foto'}">
        ${p.fotoUrl ? `<div class="tq-item-foto"><img src="${p.fotoUrl}" alt=""></div>` : ''}
        <div><div class="tq-item-nom tq-c">${tqNeg(p.titulo)}</div>${chips}
          ${p.videoUrl ? `<a class="tq-item-video" href="${p.videoUrl}">${TQ_YT_ROJO} Mira un video de ${tqEsc(p.articulo)} similar ${/^una /.test(p.articulo) ? 'a la' : 'al'} que quieres</a>` : ''}</div>
        ${col('Cantidad', f => Number(f.cantidad).toLocaleString('es-CO'))}
        ${col('Por unidad', f => fmt(f.unitario), notaPrecio)}
        ${col('Total', f => fmt(f.total), notaTotal, 'total')}
      </div>`;
    }).join('');
    const total = Number(d.total) || prods.reduce((s, p) => s + p.filas.reduce((a, f) => a + (Number(f.total) || 0), 0), 0);
    const subtotal = aplicaIva ? total / 1.19 : total;
    const resumen = !mostrarTotal ? '' : `<div class="tq-resumen">
        ${aplicaIva ? `<div>Subtotal sin IVA<b>${fmt(subtotal)}</b></div><div>IVA 19 %<b>${fmt(total - subtotal)}</b></div>` : (usd ? '' : '<div>Cuenta de cobro<b>sin IVA</b></div>')}
        <div class="gran"><small>TOTAL DEL PEDIDO</small>${fmt(total)}</div></div>`;
    pag1 = `
      <div class="tq-sec">TU PEDIDO</div>
      <div class="tq-lista${compacto ? ' tq-compacto' : ''}">${filasHtml}</div>
      ${resumen}
      ${tarjetasHtml}
      <div class="tq-cta">${btnAprobar('Se abre el chat con la OT. Si quieres quitar o cambiar un producto, escríbelo ahí mismo.')}</div>
      ${finalHtml}`;
    pag2Prod = `<h2 class="tq-h">Ficha técnica de cada producto</h2><div class="tq-fichas${prods.length >= 7 ? ' tres' : ''}">` + prods.map((p, i) =>
      `<div class="tq-fc"><div class="tq-fc-t"><span>${i + 1}</span>${tqNeg(p.titulo)}</div>${tqFichaProducto(p) || ''}</div>`).join('') + '</div>';
  }

  const lineaSug = TQ_SUGERIDO[uno ? (prods[0].linea || '') : ''];
  const linkAgregar = `https://wa.me/${telAprobar}?text=${encodeURIComponent(`Hola, quiero cotizar otro producto junto con la ${ot}`)}`;
  const tambien = prods.length >= 7 ? '' : uno ? `<div class="tq-tambien">
      <div class="tq-tambien-top"><h2 class="tq-h">También lo hacemos con tu marca</h2><span>Todo en un solo proveedor, un solo pedido y un solo despacho.</span></div>
      ${lineaSug ? `<div class="tq-sug">Para acompañar ${lineaSug[0]}: <b>${lineaSug[1]}.</b><a class="tq-btn-v" href="${linkAgregar}">Cotízalos en el mismo pedido</a></div>` : ''}
      <div class="tq-lineas">${TQ_LINEAS_TAMBIEN.filter(x => !x[3].some(c => lineasCot.has(c))).slice(0, 8).map(x => `<div class="tq-linea"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${x[0]}</svg><div><b>${x[1]}</b><span>${x[2]}</span></div></div>`).join('')}</div>
    </div>` : `<div class="tq-tambien corto"><h2 class="tq-h">También lo hacemos con tu marca</h2>
      <p>${tqEsc(tambienPedido)}.</p>
      <a class="tq-btn-v" href="${linkAgregar}">Agrégalo a este pedido</a></div>`;

  const datosEmpresa = [info.nit, info.direccion, webTxt, info.correo, info.telefono].filter(Boolean).map(tqEsc).join(' · ');
  return `<div class="tq">
    <div class="tq-pag">
      ${enc}${para}${pag1}
      <div class="tq-pie"><span class="sig">${fichaEnPag1 ? 'Cómo trabajamos, condiciones y otros productos con tu marca' : `Ficha técnica, condiciones${uno ? ' y otros productos con tu marca' : ''}`} en la página 2 →</span><span>Página 1 de 2</span></div>
    </div>
    <div class="tq-pag">
      <div class="tq-enc2">${logo ? `<img src="${logo}" alt="">` : ''}<div><b>${tqEsc(ot)}</b> · ${tqEsc(cli.empresa || 'Cliente')} · ${fichaEnPag1 ? 'Cómo trabajamos y condiciones' : 'Ficha técnica y condiciones'}</div></div>
      ${pag2Prod}
      <h2 class="tq-h">Cómo trabajamos</h2>
      <div class="tq-pasos">
        <div class="tq-paso"><div class="n">1</div><b>Apruebas y anticipas</b><span>Confirmas ${uno ? 'la cantidad' : 'el pedido'} y pagas el anticipo.</span></div>
        <div class="tq-paso"><div class="n">2</div><b>Diseño y prueba</b><span>Montaje digital y prueba de color para tu visto bueno.</span></div>
        <div class="tq-paso"><div class="n">3</div><b>Producción</b><span>Fabricamos todo en nuestra planta.</span></div>
        <div class="tq-paso"><div class="n">4</div><b>Entrega</b><span>Fotos de tu pedido listo, saldo y despacho en la fecha acordada.</span></div>
      </div>
      <h2 class="tq-h">Condiciones comerciales</h2>
      <ol class="tq-condiciones">${condicionesTodas.map(c => `<li>${tqNeg(c)}</li>`).join('')}</ol>
      ${d.observaciones ? `<div class="tq-obs"><b>Observaciones:</b> ${tqNeg(d.observaciones)}</div>` : ''}
      ${tambien}
      <div class="tq-confianza">
        <div><div class="cifra">Más de <em>1.000 clientes satisfechos</em> en Colombia y el exterior</div>
          <div class="det">Fabricamos en Bogotá desde 2008, enviamos a todo el país y exportamos a varios países de la región.</div></div>
        <a class="tq-web-claro" href="${web}">${tqSvg('globo', 15)}Ver trabajos en ${tqEsc(webTxt)}</a>
      </div>
      <div class="tq-pie"><span>${datosEmpresa}</span><span>Página 2 de 2</span></div>
    </div>
  </div>`;
}

// Atajo para las páginas: arma el PDF desde el formato de líneas que ya usan todas las calculadoras.
function tacticalCotPdfDesdeLineas(datos){
  const aplicaIva = datos.aplicaIva !== false;
  return tacticalCotPdfHtml({
    ot: datos.ot, fecha: datos.fecha, validezTexto: datos.validezTexto, cliente: datos.cliente, vendedor: datos.vendedor,
    productos: (datos.lineas || []).map(l => tacticalCotProductoDesdeLinea(l, aplicaIva)),
    aplicaIva, mostrarTotal: datos.mostrarTotal, total: datos.total, fmt: datos.fmt, moneda: datos.moneda, sinIvaTexto: datos.sinIvaTexto,
    condiciones: datos.condiciones, plazo: datos.plazo, observaciones: datos.observaciones, mockupHtml: datos.mockupHtml,
  });
}
function tacticalCotPdfMostrar(html, titulo){
  const area = document.getElementById('print-area');
  area.innerHTML = html;
  area.style.display = 'block';
  tacticalImprimirConTitulo(titulo);
}
