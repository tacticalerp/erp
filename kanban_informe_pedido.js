/* Registro del pedido en PDF (Conde 2026-12-22): botón en las fichas del Kanban creadas desde el bot de WhatsApp.
   Una hoja de 21 x 14 cm (horizontal) para imprimir y guardar en el archivo físico. Lleva la foto aprobada, el comprobante del
   abono, cliente, celular, dirección, ciudad, rompecabezas (cantidad, forma, tamaño y fichas), fechas, total, abono y saldo.
   SOLO ADMINISTRADORES: tiene precios y datos de contacto (en el Kanban nunca se ven precios, regla de Conde).
   Usa opiCargarJsPDF / opiLogo de kanban_op_partes.js y botwaUrlBase / botwaKey / db_kanban_* del Hub. */

function kirEsAdmin(){ return !!(window.tacticalUsuarioPerfil && window.tacticalUsuarioPerfil.rol === 'administrador'); }
function kirCop(n){ return n == null || isNaN(n) ? '' : '$' + Math.round(Number(n)).toLocaleString('es-CO'); }
function kirCel(t){
  const d = String(t || '').replace(/\D/g, '');
  if(/^573\d{9}$/.test(d)) return d.slice(2, 5) + ' ' + d.slice(5, 8) + ' ' + d.slice(8);
  if(/^3\d{9}$/.test(d)) return d.slice(0, 3) + ' ' + d.slice(3, 6) + ' ' + d.slice(6);
  return t ? '+' + d : '';
}
function kirFecha(v, conHora){
  if(!v) return '';
  const d = /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? new Date(v + 'T12:00:00') : new Date(v);
  if(isNaN(d)) return String(v);
  const f = d.toLocaleDateString('es-CO', { weekday: conHora === 'dia' ? 'long' : undefined, day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Bogota' });
  return conHora === true ? f + ', ' + d.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Bogota' }) : f;
}

// Imagen -> JPG reducido (máx. 1400 px) sobre blanco, para que el PDF no pese de más. Devuelve null si no se pudo.
async function kirImagen(blob){
  try{
    const url = URL.createObjectURL(blob);
    const im = await new Promise((ok, mal) => { const x = new Image(); x.onload = () => ok(x); x.onerror = mal; x.src = url; });
    const k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
    const cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height); cx.drawImage(im, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    return { data: c.toDataURL('image/jpeg', 0.85), w: c.width, h: c.height };
  }catch(e){ return null; }
}
async function kirImagenDeUrl(url, headers){
  try{ const r = await fetch(url, headers ? { headers } : undefined); if(!r.ok) return null; return await kirImagen(await r.blob()); }
  catch(e){ return null; }
}

// Fotos aprobadas: la vista previa de cada rompecabezas (si no hay, la foto original; si no, la miniatura de la ficha).
async function kirFotosAprobadas(f, comprobante){
  const filas = (typeof db_kanban_bot_fotos !== 'undefined' ? db_kanban_bot_fotos : []).filter(x => x.ficha_id === f.id).sort((a, b) => (a.orden || 0) - (b.orden || 0));
  const out = [];
  for(const x of filas){
    let img = null;
    for(const ruta of [x.ruta_preview, x.ruta_original]){
      if(img || !ruta || (comprobante && String(ruta).split('/').pop() === comprobante)) continue;   // nunca el pago como foto aprobada
      const { data } = await tacticalSupabase.storage.from('bot-rompecabezas-media').createSignedUrl(ruta, 300);
      if(data && data.signedUrl) img = await kirImagenDeUrl(data.signedUrl);
    }
    if(img){ img.cap = x.fichas ? `${x.fichas} fichas${x.medida ? ' · ' + String(x.medida).replace('x', ' × ') + ' cm' : ''}` : ''; out.push(img); }
  }
  // Sin fotos del bot (borradas a los 30 días o pedido hecho a mano): se usan las miniaturas de la ficha y sus "Imágenes de referencia".
  if(!out.length){
    const urls = [...new Set([...(f.lineas || []).map(l => l.fotoUrl), ...(f.fotos || []).map(p => p && p.url)].filter(Boolean))];
    for(const u of urls){ const img = await kirImagenDeUrl(u); if(img) out.push(img); }
  }
  return out;
}

async function kirDatosBot(f){
  const url = typeof botwaUrlBase === 'function' ? botwaUrlBase() : '', key = typeof botwaKey === 'function' ? botwaKey() : '';
  if(!url || !key) return { error: 'Este equipo no tiene configurada la clave del bot (sección Bot WhatsApp): el PDF sale sin abono, saldo ni comprobante.' };
  try{
    const ts = Date.parse(f.fechaCreacion || '') || Date.now();
    const r = await fetch(`${url}/api/pedidos/por-ficha/${encodeURIComponent(f.id)}?nombre=${encodeURIComponent(f.nombreCli || '')}&ts=${ts}`, { headers: { 'x-api-key': key } });
    if(!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    if(!d.encontrado) return { error: 'No encontré el pedido en el bot (puede ser muy antiguo): el PDF sale sin abono, saldo ni comprobante.' };
    if(d.comprobante) d.comprobanteImg = await kirImagenDeUrl(`${url}/media/${encodeURIComponent(d.comprobante)}`, { 'x-api-key': key });
    return d;
  }catch(e){ return { error: 'No se pudo consultar el bot (' + e.message + '): el PDF sale sin abono, saldo ni comprobante.' }; }
}

// Dibuja una imagen ajustada dentro de una caja (centrada, con borde fino).
function kirDibujarImagen(doc, img, x, y, w, h){
  const k = Math.min(w / img.w, h / img.h), iw = img.w * k, ih = img.h * k;
  const ix = x + (w - iw) / 2, iy = y + (h - ih) / 2;
  doc.addImage(img.data, 'JPEG', ix, iy, iw, ih);
  doc.setDrawColor(205, 205, 205); doc.setLineWidth(0.2); doc.rect(ix, iy, iw, ih, 'S');
  return { ix, iy, iw, ih };
}
function kirCajaVacia(doc, x, y, w, h, texto){
  doc.setDrawColor(200, 200, 200); doc.setLineWidth(0.3); doc.setLineDashPattern([1.2, 1.2], 0); doc.rect(x, y, w, h, 'S'); doc.setLineDashPattern([], 0);
  doc.setFont('helvetica', 'italic'); doc.setFontSize(7.5); doc.setTextColor(150, 150, 150);
  doc.text(doc.splitTextToSize(texto, w - 6), x + w / 2, y + h / 2, { align: 'center' });
}

async function kanbanRegistroPedidoPdf(fichaId, btn){
  if(!kirEsAdmin()){ tacticalAviso('El registro del pedido tiene precios y datos de contacto: solo lo descargan los administradores.'); return; }
  const f = (typeof db_kanban !== 'undefined' ? db_kanban : []).find(x => x.id === fichaId); if(!f) return;
  const txtBtn = btn ? btn.textContent : '';
  if(btn){ btn.disabled = true; btn.textContent = 'Armando PDF…'; }
  try{
    await opiCargarJsPDF();
    const [bot, logo] = await Promise.all([kirDatosBot(f), opiLogo()]);
    const fotos = await kirFotosAprobadas(f, !bot.error && bot.comprobante);
    const ok = !bot.error;
    const c = (typeof db_kanban_contacto !== 'undefined' && db_kanban_contacto[f.id]) || {};

    const { jsPDF } = window.jspdf;
    const W = 210, H = 140, M = 7;                       // 21 x 14 cm, horizontal
    const doc = new jsPDF({ unit: 'mm', format: [W, H], orientation: 'landscape' });
    const ROJO = [163, 37, 47], GRIS = [100, 100, 100], NEGRO = [25, 25, 25];

    // ---- Encabezado ----
    if(logo){ const lh = 10; doc.addImage(logo.data, 'JPEG', M, M - 1, lh * logo.ratio, lh); }
    const tit = 'REGISTRO DE PEDIDO';
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
    const tw = doc.getTextWidth(tit) + 10;
    doc.setFillColor(...ROJO); doc.rect(W - M - tw, M - 1, tw, 7.5, 'F');
    doc.setTextColor(255, 255, 255); doc.text(tit, W - M - tw / 2, M + 4.1, { align: 'center' });
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...NEGRO);
    doc.text((f.ot || 'Sin OT') + (f.fechaCreacion ? '  ·  Pago verificado el ' + kirFecha(f.fechaCreacion) : ''), W - M, M + 10.5, { align: 'right' });
    doc.setDrawColor(210, 210, 210); doc.setLineWidth(0.3); doc.line(M, M + 13, W - M, M + 13);

    const top = M + 16, pie = H - 10, alto = pie - top;
    const etiqueta = (t, x, y) => { doc.setFont('helvetica', 'bold'); doc.setFontSize(6.5); doc.setTextColor(...GRIS); doc.text(t.toUpperCase(), x, y); };

    // ---- Columna izquierda: foto(s) aprobada(s) ----
    const AX = M, AW = 60;
    etiqueta(fotos.length > 1 ? 'Fotos aprobadas' : 'Foto aprobada', AX, top);
    const fy = top + 2, fh = alto - 2;
    if(!fotos.length) kirCajaVacia(doc, AX, fy, AW, fh, 'Sin foto guardada (las fotos del bot se borran a los 30 días)');
    else{
      const n = Math.min(fotos.length, 4), cols = n > 2 ? 2 : 1, filas = Math.ceil(n / cols), g = 2;
      const cw = (AW - g * (cols - 1)) / cols, ch = (fh - g * (filas - 1)) / filas;
      const conCap = fotos.length > 1 && fotos.some(x => x.cap), capH = conCap ? 3.2 : 0;
      fotos.slice(0, 4).forEach((img, i) => {
        const x = AX + (i % cols) * (cw + g), y = fy + Math.floor(i / cols) * (ch + g);
        const r = kirDibujarImagen(doc, img, x, y, cw, ch - capH);
        if(conCap && img.cap){ doc.setFont('helvetica', 'normal'); doc.setFontSize(6.5); doc.setTextColor(...GRIS); doc.text(img.cap, x + cw / 2, r.iy + r.ih + 2.6, { align: 'center', maxWidth: cw }); }
      });
      if(fotos.length > 4){ doc.setFont('helvetica', 'italic'); doc.setFontSize(6.5); doc.setTextColor(...GRIS); doc.text(`+ ${fotos.length - 4} foto(s) más en la ficha`, AX, pie + 3); }
    }

    // ---- Columna derecha: comprobante ----
    const CW = 48, CX = W - M - CW;
    etiqueta('Comprobante del abono', CX, top);
    if(ok && bot.comprobanteImg) kirDibujarImagen(doc, bot.comprobanteImg, CX, top + 2, CW, alto - 2);
    else kirCajaVacia(doc, CX, top + 2, CW, alto - 2, ok ? 'Sin comprobante guardado' : 'Sin datos del bot');

    // ---- Columna central: datos ----
    const BX = AX + AW + 5, BW = CX - 5 - BX;
    const items = ok && bot.items && bot.items.length ? bot.items : null;
    const lineasProd = items
      ? items.map(it => `${it.cantidad || 1} × Rompecabezas${it.forma ? ' ' + it.forma : ''} de ${String(it.medida || '').replace('x', ' × ')} cm — ${it.fichas} fichas`)
      : (f.lineas || []).map(l => (typeof kanbanSinPrecios === 'function' ? kanbanSinPrecios(l.desc) : l.desc));
    const ciudad = (ok && bot.ciudad) || (ok && bot.enBogota === true ? 'Bogotá' : ok && bot.enBogota === false ? 'Fuera de Bogotá' : '') || f.entrega || '';
    const cliente = [
      ['Nombre', f.nombreCli || (ok && bot.nombre) || ''],
      ['Celular', kirCel(c.celular || (ok && bot.celular)) || 'Sin celular'],
      ['Dirección', c.direccion || '______________________________'],
      ['Ciudad', ciudad + (ok && bot.recogeEnFabrica ? ' (recoge en fábrica)' : '')],
    ];
    const extras = [];
    if(ok && bot.caja){ const cj = String(bot.caja).replace(/^estandar$/i, 'estándar'); extras.push(['Caja', cj.charAt(0).toUpperCase() + cj.slice(1)]); }
    if(ok && bot.express) extras.push(['Express', `Sí (${bot.cantidadExpress || 1} unidad(es))`]);
    if(ok && bot.iman) extras.push(['Con imán', `Sí (${bot.cantidadIman || 1} unidad(es))`]);
    if(ok && bot.frase) extras.push(['Frase', `«${bot.frase}»${bot.tipografia ? ' (tipografía ' + bot.tipografia + ')' : ''}`]);
    const fechas = [
      ['Pedido hecho', ok && bot.fecha ? kirFecha(bot.fecha) : ''],
      ['Entrega estimada', f.fechaEntrega ? kirFecha(f.fechaEntrega, 'dia') : ''],
    ].filter(x => x[1]);
    const envio = ok && bot.envio != null ? Number(bot.envio) : null;
    const pagos = ok ? [
      ['Total del pedido', kirCop(bot.total)],
      ...(envio != null ? [['Envío', bot.recogeEnFabrica ? 'Recoge en fábrica' : kirCop(envio)], ['Total con envío', kirCop((bot.total || 0) + envio)]] : []),
      ['Abono recibido', kirCop(bot.anticipo) + (bot.comprobanteAt ? '  (' + kirFecha(bot.comprobanteAt, true) + ')' : '')],
    ] : [];

    // Ajusta el tamaño de letra para que todo quepa en la columna.
    const dibujarDatos = (fs, medir) => {
      let y = top; const lh = fs * 0.42;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(fs - 0.5);
      const labW = Math.max(...[...cliente, ...extras, ...fechas, ...pagos].map(r => doc.getTextWidth(r[0]))) + 3;
      const sec = t => { if(!medir) etiqueta(t, BX, y); y += 3.4; };
      const fila = (a, b, negrita) => {
        doc.setFont('helvetica', negrita ? 'bold' : 'normal'); doc.setFontSize(fs);
        const lineas = doc.splitTextToSize(String(b || ''), BW - labW);
        if(!medir){
          doc.setFont('helvetica', 'normal'); doc.setFontSize(fs - 0.5); doc.setTextColor(...GRIS); doc.text(a, BX, y);
          doc.setFont('helvetica', negrita ? 'bold' : 'normal'); doc.setFontSize(fs); doc.setTextColor(...NEGRO); doc.text(lineas, BX + labW, y);
        }
        y += lineas.length * lh + 1.2;
      };
      doc.setFontSize(fs);
      sec('Cliente'); cliente.forEach((r, i) => fila(r[0], r[1], i === 0)); y += 1.5;
      sec('Pedido');
      lineasProd.forEach(t => { doc.setFont('helvetica', 'bold'); doc.setFontSize(fs); const ls = doc.splitTextToSize(t, BW); if(!medir){ doc.setFont('helvetica', 'bold'); doc.setFontSize(fs); doc.setTextColor(...NEGRO); doc.text(ls, BX, y); } y += ls.length * lh + 1.2; });
      extras.forEach(r => fila(r[0], r[1]));
      fechas.forEach(r => fila(r[0], r[1]));
      y += 1.5;
      sec('Pagos');
      if(!ok){
        doc.setFont('helvetica', 'italic'); doc.setFontSize(fs - 1); const ls = doc.splitTextToSize(bot.error, BW);
        if(!medir){ doc.setFont('helvetica', 'italic'); doc.setFontSize(fs - 1); doc.setTextColor(180, 83, 9); doc.text(ls, BX, y); }
        y += ls.length * lh + 1.5;
      } else {
        pagos.forEach(r => fila(r[0], r[1]));
        // Saldo destacado
        if(!medir){
          doc.setFillColor(253, 236, 236); doc.rect(BX, y - lh - 0.6, BW, lh + 3, 'F');
          doc.setFont('helvetica', 'bold'); doc.setFontSize(fs + 0.5); doc.setTextColor(...ROJO);
          doc.text('Saldo pendiente', BX + 1.5, y + 0.4); doc.text(kirCop(bot.saldo), BX + BW - 1.5, y + 0.4, { align: 'right' });
        }
        y += lh + 4;
      }
      // Para llenar a mano cuando se pague el saldo
      if(!medir){
        doc.setFont('helvetica', 'normal'); doc.setFontSize(fs - 0.5); doc.setTextColor(...GRIS);
        const t1 = 'Saldo pagado el:', t2 = 'Recibió:', x2 = BX + BW * 0.6;
        doc.text(t1, BX, y); doc.text(t2, x2, y);
        doc.setDrawColor(150, 150, 150); doc.setLineWidth(0.2);
        doc.line(BX + doc.getTextWidth(t1) + 1, y + 0.5, x2 - 2, y + 0.5); doc.line(x2 + doc.getTextWidth(t2) + 1, y + 0.5, BX + BW, y + 0.5);
      }
      y += lh + 1;
      return y;
    };
    let fs = 9.6;
    while(fs > 6 && dibujarDatos(fs, true) > pie + 1) fs -= 0.4;
    dibujarDatos(fs, false);

    // ---- Pie ----
    const quien = (window.tacticalUsuarioPerfil && (window.tacticalUsuarioPerfil.nombre || window.tacticalUsuarioPerfil.email)) || '';
    doc.setFont('helvetica', 'normal'); doc.setFontSize(6.5); doc.setTextColor(150, 150, 150);
    doc.text(`Documento interno · Tactical Rompecabezas · Generado el ${kirFecha(new Date().toISOString(), true)}${quien ? ' por ' + quien : ''}`, W / 2, H - 4, { align: 'center' });

    const nombre = ['Registro', f.ot || '', f.nombreCli || ''].filter(Boolean).join(' ').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() + '.pdf';
    doc.save(nombre);
    if(!ok) tacticalAviso(bot.error);
  }catch(e){
    console.error('Registro del pedido', e);
    tacticalAviso('No se pudo armar el PDF: ' + (e.message || e));
  }finally{
    if(btn){ btn.disabled = false; btn.textContent = txtBtn; }
  }
}
