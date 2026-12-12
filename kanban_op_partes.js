/* ==========================================================================================================
   ÓRDENES DE IMPRESIÓN POR PARTE (OP Carátula, OP Taco, OP Insertos…) — Conde 2026-12-12
   - Se crean SOLAS cuando una ficha del Kanban llega a «En Producción» (casi siempre el diseño ya está aprobado; en Diseño todavía
     cambia y no vale la pena crear órdenes con cada ajuste).
   - Una OP por cada parte que se imprime, con: datos de la cotización (máquina, montaje, tintas, papel, pliegos, tamaños, acabados),
     la imagen de esa parte sacada del montaje de Montajes y Sherpas y el PLANO DE CORTE del papel.
   - Botón rojo «Revisar OP» en la ficha hasta que producción o administrador las revisa. Solo esos dos roles las modifican.
   - No se imprimen: son PDF de media carta para enviar al proveedor (botón PDF y botón WhatsApp).
   - Si la ficha vuelve a Diseño quedan «EN REVISIÓN — NO ENVIAR»; al volver a Producción se pregunta si se actualizan o se conservan.
   - La OP en sí es la «OP General» (la de siempre, con todas las líneas); estas son las de cada parte.
   - Kanban: nunca precios (todo texto pasa por kanbanSinPrecios) ni enlaces a herramientas con precios.
   Tabla: ordenes_impresion (supabase/migracion_ordenes_impresion.sql). Imágenes: bucket tactical-fotos, carpeta ordenes_impresion/.
   Usa del Hub: db_kanban, db_cotizaciones, db_clientes, cotizarCuaderno, COT_NOMBRE_MAQUINA, kanbanMontajes*, kanbanSinPrecios,
   renderKanban, kanbanOcupado, kanbanVistaActiva, TACTICAL_LOGO_B64; de precios_tactical.js: tacticalMejorLayoutPliego,
   tacticalDibujarPlanoCorteSVG, tacticalPlanoCorteTexto, TACTICAL_COLOR_*.
   ========================================================================================================== */
const OPI_DIAS = 120;                 // las OP (fila + imágenes) se borran solas 120 días después del último cambio
const OPI_IMG_MAX = [900, 1400];      // px máximos de cada imagen guardada (~60-150 KB en JPG)
const OPI_ROLES_EDITAN = ['administrador', 'produccion'];
const OPI_CAMPOS = [
  ['producto', 'Producto'], ['cantidad', 'Cantidad'], ['detalle', 'Detalle'], ['maquina', 'Máquina'],
  ['montaje', 'Montaje (corte, cm)'], ['tintas', 'Tintas'], ['papel', 'Papel'], ['pliego', 'Pliego (cm)'],
  ['pliegos', 'Pliegos'], ['tamanos', 'Tamaños'], ['acabados', 'Acabados'], ['proveedor', 'Proveedor'],
  ['fecha', 'Fecha de entrega'], ['notas', 'Notas']
];
const OPI_NOMBRE_LINEA = { cuadernos:'Cuaderno', volantes:'Volantes', bolsas:'Bolsa', cajas:'Caja', carpetas:'Carpeta', rompecabezas:'Rompecabezas',
  universal:'Impresión', cubo_rubik:'Cubo Rubik', promocionales:'Promocional', libre:'Producto' };
const OPI_ACABADOS = { plastificado:'Plastificado', uv_parcial:'UV parcial', troquelado:'Troquelado', estampado:'Estampado', colaminado:'Colaminado', fondo_pleno:'Fondo pleno' };

let opiLista = [], opiCargadoEn = 0, opiCargando = false, opiDisponible = true, opiLimpiezaHecha = false;
let opiEd = null;   // editor abierto: { fila, f, partes, cambiado, subidas:[], borrar:[] }

function opiClienteEd(){ return opiEd ? (opiEd.fila.cliente || (opiEd.f && opiEd.f.nombreCli) || '') : ''; }
function opiEsc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function opiLimpio(s){ return (typeof kanbanSinPrecios === 'function' ? kanbanSinPrecios(String(s == null ? '' : s)) : String(s == null ? '' : s)).replace(/<[^>]*>/g, '').trim(); }
function opiNorm(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }
function opiPuedeEditar(){ const r = window.tacticalUsuarioPerfil && window.tacticalUsuarioPerfil.rol; return OPI_ROLES_EDITAN.includes(r); }
function opiUsuario(){ const u = window.tacticalUsuarioPerfil || {}; return u.nombre || u.email || null; }
function opiNum(n){ return (Math.round(n * 10) / 10).toString().replace('.', ','); }
function opiMedida(a, b){ return (a && b) ? opiNum(a) + 'x' + opiNum(b) : ''; }
function opiLeerMedida(t){
  const m = /(\d+(?:[.,]\d+)?)\s*[x×X*]\s*(\d+(?:[.,]\d+)?)/.exec(String(t || ''));
  if(!m) return null;
  const a = parseFloat(m[1].replace(',', '.')), b = parseFloat(m[2].replace(',', '.'));
  return (a > 0 && b > 0) ? [a, b] : null;
}
function opiAviso(msg, tipo){ if(typeof tacticalAviso === 'function') tacticalAviso(msg, tipo || 'info'); else console.log(msg); }
function opiErrTabla(e){ return /ordenes_impresion|does not exist|relation|schema cache/i.test((e && e.message) || ''); }

/* ---------- Plano de corte: siempre se arma con «Montaje» y «Pliego» de la OP, así si producción corrige una medida el dibujo
   y los tamaños se rehacen solos (mismo cálculo del motor: tacticalMejorLayoutPliego). Si no se pueden leer, el guardado. ---------- */
function opiPlano(parte){
  const c = parte.campos || {};
  const mo = opiLeerMedida(c.montaje), pl = opiLeerMedida(c.pliego);
  if(mo && pl && typeof tacticalMejorLayoutPliego === 'function'){
    const L = tacticalMejorLayoutPliego(mo[0], mo[1], pl[0], pl[1]);
    if(L && L.total > 0) return { piezaAncho:mo[0], piezaAlto:mo[1], pliegoAncho:pl[0], pliegoAlto:pl[1], columnas:L.principal.columnas, filas:L.principal.filas, rotado:L.principal.rotado, piezasPorPliego:L.total, secundaria:L.secundaria };
  }
  return parte.pc || null;
}
function opiResumen(parte, cliente){
  const c = parte.campos || {};
  const trozos = [];
  if(c.montaje) trozos.push('montaje en ' + c.montaje);
  if(c.tintas) trozos.push(c.tintas + ' tintas');
  if(c.pliegos) trozos.push(c.pliegos + ' pliegos' + (c.pliego ? ' de ' + c.pliego : ''));
  if(c.tamanos) trozos.push(c.tamanos + ' tamaños');
  if(c.papel) trozos.push(c.papel);
  return (parte.parte || 'Parte') + (cliente ? ' — ' + cliente : '') + (trozos.length ? ' · ' + trozos.join(' · ') : '');
}

/* ---------- Datos de cada parte, desde la ficha (y la cotización de Cuadernos guardada, recalculada con el motor de hoy) ---------- */
function opiParte(nombre, rol, campos, pc){
  const base = {}; OPI_CAMPOS.forEach(([k]) => { base[k] = ''; });
  Object.keys(campos || {}).forEach(k => { base[k] = campos[k] == null ? '' : String(campos[k]); });
  return { id: 'p' + Math.random().toString(36).slice(2, 9), parte: nombre, rol: rol || 'pieza', campos: base, pc: pc || null, img: null };
}
function opiCamposDePlano(pc, nPliegos){
  if(!pc) return { pliegos: nPliegos != null ? String(nPliegos) : '' };
  return { montaje: opiMedida(pc.piezaAncho, pc.piezaAlto), pliego: opiMedida(pc.pliegoAncho, pc.pliegoAlto),
    pliegos: nPliegos != null ? String(nPliegos) : '', tamanos: (nPliegos && pc.piezasPorPliego) ? String(nPliegos * pc.piezasPorPliego) : '' };
}
function opiRolDeNombre(t){ const n = opiNorm(t); return /caratula|portada|tapa/.test(n) ? 'caratula' : /taco|interior/.test(n) ? 'taco' : /inserto/.test(n) ? 'inserto' : /guarda/.test(n) ? 'guarda' : 'pieza'; }
function opiAcabados(lista){
  return (lista || []).map(a => a && (a.nombre || OPI_ACABADOS[a.tipo] || a.tipo)).filter(Boolean).join(', ');
}
/* ---------- Las otras calculadoras: cada una guarda su cotización completa (params + resultado) en cotizaciones_calculadoras.
   De ahí salen tintas, papel, máquina, acabados y, si el producto tiene varias partes (Universal: hojas, base…; Volantes kit;
   Cubo: stickers y caja), una OP por parte. Solo lo que se imprime (backing, cartón, base de marco no llevan orden de impresión). */
function opiMaquina(det, digital){
  if(digital || (det && det.via === 'digital')) return (typeof TACTICAL_NOMBRE_MAQUINA !== 'undefined' && TACTICAL_NOMBRE_MAQUINA.digital) || 'Digital';
  if(!det) return '';
  return (typeof TACTICAL_NOMBRE_MAQUINA !== 'undefined' && TACTICAL_NOMBRE_MAQUINA[det.fraccion]) || det.fraccion || '';
}
function opiPapel(sus){ const [n, g] = String(sus || '').split('__'); return n ? n + (g ? ' ' + g + ' gr' : '') : ''; }
function opiTintas(t, r){ return (t == null && r == null) ? '' : (parseInt(t, 10) || 0) + 'x' + (parseInt(r, 10) || 0); }
function opiPlast(on, caras){ return on ? 'Plastificado' + (caras > 1 ? ' 2 caras' : (caras === 1 ? ' 1 cara' : '')) : ''; }
function opiPartesDeCalculadora(linea, cot, desc){
  const p = cot.params || {}, r = cot.resultado || {};
  const cant = (p.cantidad || linea.cantidad) ? (p.cantidad || linea.cantidad) + ' u.' : '';
  const base = { producto: desc, cantidad: cant };
  const mk = (nombre, rol, campos, dm) => opiParte(nombre, rol, Object.assign({}, base, campos, opiCamposDePlano(dm && dm.planoCorte, dm ? dm.nPliegos : null)), dm && dm.planoCorte);
  const out = [];
  switch(linea.linea){
    case 'universal':
      (r.partes || []).forEach(pt => {
        if(!pt || !pt.detalleImpresion) return;
        out.push(mk(pt.nombre || 'Parte', opiRolDeNombre(pt.nombre), {
          maquina: opiMaquina(pt.detalleImpresion, pt.usaDigital), tintas: opiTintas(pt.tintasTiro, pt.tintasRetiro),
          papel: pt.sustratoNombre ? pt.sustratoNombre + ' ' + pt.gramaje + ' gr' : '',
          detalle: (pt.hojas ? pt.hojas + ' por unidad' : '') + (pt.ancho ? ' · pieza ' + opiMedida(pt.ancho, pt.alto) + ' cm' : '') + (pt.unico ? ' · cada una con diseño distinto' : ''),
          acabados: pt.carasPlastificado > 0 ? 'Plastificado ' + pt.carasPlastificado + ' cara(s)' : '' }, pt.detalleMaterial));
      });
      break;
    case 'volantes':
      if(r.esMultiItem){
        (r.detallesItems || []).forEach(d => {
          const it = d.item || {}, rr = d.resultado || {};
          out.push(mk(d.nombre || 'Ítem', 'pieza', {
            maquina: opiMaquina(rr.detalleImpresion), tintas: opiTintas(it.tintasTiro, it.tintasRetiro), papel: opiPapel(it.sustrato),
            detalle: it.ancho ? 'Pieza ' + opiMedida(it.ancho, it.alto) + ' cm' : '',
            acabados: [opiPlast(it.plastificado, it.carasPlastificado), it.esPlegable ? 'Plegado ' + (it.secciones === 3 ? 'tríptico' : 'díptico') : ''].filter(Boolean).join(', ') }, rr.detalleMaterial));
        });
      } else {
        out.push(mk(r.esIman ? 'Imán' : (p.esPlegable ? 'Plegable' : 'Volante'), 'pieza', {
          maquina: opiMaquina(r.detalleImpresion, r.usaDigital), tintas: opiTintas(p.tintasTiro, r.esIman ? 0 : p.tintasRetiro), papel: opiPapel(p.sustrato),
          detalle: p.ancho ? 'Pieza ' + opiMedida(p.ancho, p.alto) + ' cm' : '',
          acabados: [opiPlast(p.plastificado, p.carasPlastificado), r.esPlegable ? 'Plegado ' + (r.secciones === 3 ? 'tríptico' : 'díptico') : '', r.esIman ? 'Corte ' + (r.detalleCorte && r.detalleCorte.via === 'laser' ? 'láser' : 'troquel') : ''].filter(Boolean).join(', ') }, r.detalleMaterial));
      }
      break;
    case 'bolsas': case 'cajas': case 'carpetas':
      out.push(mk(OPI_NOMBRE_LINEA[linea.linea] + (r.troquel && r.troquel.id ? ' ' + r.troquel.id : ''), 'pieza', {
        maquina: opiMaquina(r.detalleImpresion), tintas: opiTintas(p.tintasTiro, p.tintasRetiro) + (r.fondoPleno ? ' (fondo pleno)' : ''), papel: opiPapel(p.sustrato),
        detalle: r.anchoMontaje ? 'Montaje del troquel ' + opiMedida(r.anchoMontaje, r.altoMontaje) + ' cm' : '',
        acabados: opiPlast(p.plastificado || r.plastificado, p.carasPlastificado) }, r.detalleMaterial));
      break;
    case 'rompecabezas':
      if(r.detalleMaterial) out.push(mk('Rompecabezas' + (r.troquel && r.troquel.id ? ' ' + r.troquel.id : ''), 'pieza', {
        maquina: opiMaquina(r.detalleImpresion), tintas: '4x0', papel: opiPapel(p.sustrato),
        detalle: (r.troquel && r.troquel.fichas ? r.troquel.fichas + ' fichas · ' : '') + (r.anchoMontaje ? 'pieza ' + opiMedida(r.anchoMontaje, r.altoMontaje) + ' cm' : '') + (r.conMarco ? ' · con marco' : ''),
        acabados: 'Plastificado (antes de cortar)' }, r.detalleMaterial));
      break;
    case 'cubo_rubik': {
      const di = r.detalleImpresionCubo || {};
      out.push(opiParte('Stickers del cubo', 'pieza', Object.assign({}, base, {
        maquina: r.usaDigital ? opiMaquina(null, true) : 'Litográfico', tintas: '4x0', papel: 'Adhesivo P4',
        pliego: '70x100', pliegos: di.nPliegosMaterial70x100 != null ? String(di.nPliegosMaterial70x100) : '',
        detalle: (p.caras ? p.caras + ' cara(s) · ' : '') + (di.caraSheetLabel || ''), acabados: 'Brillo UV serigrafía total' }), null));
      if(r.conCaja && r.detalleCaja){
        const dc = r.detalleCaja;
        out.push(mk('Caja de empaque', 'pieza', { maquina: dc.usaDigitalCaja ? opiMaquina(null, true) : opiMaquina(dc.impresionCajaElegida), tintas: opiTintas(dc.tintasCaja, 0),
          papel: 'Propalcote 300 gr', detalle: 'Caja 26x23 cm', acabados: 'Troquelado y pegado' }, dc.detalleMaterialCaja));
      }
      break;
    }
  }
  return out;
}
async function opiCotizacionDeLinea(linea, f){
  if(linea.params && linea.resultado) return { params: linea.params, resultado: linea.resultado };   // pedidos de varios productos: viene en la línea
  if(!f.ot || typeof tacticalSupabase === 'undefined') return null;
  try{
    const { data, error } = await tacticalSupabase.from('cotizaciones_calculadoras').select('params, resultado, created_at').eq('linea', linea.linea).eq('ot', f.ot).order('created_at', { ascending: false }).limit(1);
    if(error || !data || !data.length) return null;
    return data[0];
  } catch(e){ return null; }
}
async function opiArmarPartes(f){
  const partes = [];
  const cot = (f.ot && typeof db_cotizaciones !== 'undefined') ? db_cotizaciones.find(c => c.ot === f.ot) : null;
  const lineas = (f.lineas && f.lineas.length) ? f.lineas : [null];
  for(const linea of lineas){
    if(linea && linea.linea && linea.linea !== 'cuadernos' && OPI_NOMBRE_LINEA[linea.linea]){
      try{
        const cc = await opiCotizacionDeLinea(linea, f);
        const dePartes = cc ? opiPartesDeCalculadora(linea, cc, opiLimpio(linea.desc || f.titulo || '')) : [];
        if(dePartes.length){ partes.push(...dePartes); continue; }
      } catch(e){ console.warn('OP por parte: no se pudo leer la cotización guardada', e); }
    }
    opiPartesDeLinea(linea, f, cot, partes);
  }
  return partes;
}
function opiPartesDeLinea(linea, f, cot, partes){
  [linea].forEach(linea => {
    if(!linea){ partes.push(opiParte(opiLimpio(f.titulo) || 'Producto', 'pieza', { producto: opiLimpio(f.titulo) })); return; }
    const desc = opiLimpio(linea.desc || f.titulo || '');
    if(linea.linea === 'cuadernos' && cot && cot.params && typeof cotizarCuaderno === 'function'){
      try{
        const r = cotizarCuaderno(cot.params), p = cot.params;
        let alguna = false;
        Object.keys(r.detalleLineas).forEach(clave => {
          const dl = r.detalleLineas[clave], det = dl.detalleImpresion;
          if(!det) return;   // solo lo que se imprime (guardas en blanco, cartón… no llevan orden de impresión)
          alguna = true;
          const dm = dl.detalleMaterial || {}, pc = dm.planoCorte || null;
          const maq = det.via === 'digital' ? (COT_NOMBRE_MAQUINA.digital || 'Digital') : (COT_NOMBRE_MAQUINA[det.fraccion] || det.fraccion || '');
          partes.push(opiParte(clave, dl.rol || opiRolDeNombre(clave), Object.assign({
            producto: desc, cantidad: (p.cantidad || linea.cantidad || '') + ' cuadernos',
            detalle: dl.hojas ? dl.hojas + ' hoja(s) por cuaderno' : '', maquina: maq,
            tintas: (dl.tintasTiro || 0) + 'x' + (dl.tintasRetiro || 0),
            papel: dl.sustrato ? dl.sustrato.nombre + ' ' + dl.sustrato.gramaje + ' gr' : '',
            acabados: opiAcabados(dl.acabadosList)
          }, opiCamposDePlano(pc, dm.nPliegos)), pc));
        });
        if(alguna) return;
      } catch(e){ console.warn('OP por parte: no se pudo recalcular la cotización de Cuadernos', e); }
    }
    const cant = linea.cantidad ? linea.cantidad + ' u.' : '';
    if(linea.planoCorteLineas && linea.planoCorteLineas.length){
      linea.planoCorteLineas.forEach(pl => partes.push(opiParte(pl.clave || 'Parte', opiRolDeNombre(pl.clave), Object.assign({ producto: desc, cantidad: cant }, opiCamposDePlano(pl.planoCorte, null)), pl.planoCorte)));
      return;
    }
    const pc = linea.planoCorte || null;
    partes.push(opiParte(OPI_NOMBRE_LINEA[linea.linea] || 'Producto', 'pieza', Object.assign({
      producto: desc, cantidad: cant, maquina: opiLimpio(linea.maquina || ''), papel: opiLimpio(linea.material || '')
    }, opiCamposDePlano(pc, linea.nPliegos != null ? linea.nPliegos : null)), pc));
  });
  return partes;
}

/* ---------- Imagen de cada parte: la del montaje guardado (Montajes y Sherpas) que corresponda ---------- */
function opiFuenteImagen(parte, i, partes, mont){
  if(!mont) return null;
  const pm = Array.isArray(mont.partes) ? mont.partes.filter(x => x && x.url) : [];
  if(!pm.length) return mont.url_jpg ? { url: mont.url_jpg, titulo: 'Montaje completo' } : null;
  let m = null;
  if(parte.rol === 'caratula' || parte.rol === 'guarda') m = pm.find(x => x.rol === 'caratula');
  else if(parte.rol === 'taco') m = pm.find(x => x.rol === 'taco');
  else if(parte.rol === 'inserto'){
    const ins = pm.filter(x => x.rol === 'inserto');
    const n = opiNorm(parte.parte);
    const k = partes.filter(x => x.rol === 'inserto').indexOf(parte);
    m = ins.find(x => x.nombre && (n.includes(opiNorm(x.nombre)) || opiNorm(x.nombre).includes(n))) || ins[k] || ins[0];
  }
  if(!m && pm.length === partes.length) m = pm[i];
  if(!m) m = pm[0];
  return m ? { url: m.url, titulo: m.titulo || '' } : null;
}
// Baja la imagen, la achica (máx. 900x1400 px) y la sube a ordenes_impresion/: la OP queda con SU copia, así no se pierde
// aunque el montaje se reemplace o se borre a los 3 meses.
async function opiBlobChico(blob){
  const url = URL.createObjectURL(blob);
  try{
    const im = await new Promise((ok, mal) => { const x = new Image(); x.onload = () => ok(x); x.onerror = mal; x.src = url; });
    const k = Math.min(1, OPI_IMG_MAX[0] / im.naturalWidth, OPI_IMG_MAX[1] / im.naturalHeight);
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
    const cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height); cx.drawImage(im, 0, 0, c.width, c.height);
    return await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.82));
  } finally { URL.revokeObjectURL(url); }
}
async function opiSubirImagen(blob, f){
  const chico = await opiBlobChico(blob);
  const ruta = `ordenes_impresion/${String(f.ot || 'sinOT').replace(/[^\w\-]+/g, '_')}/${f.id}/${Date.now()}-${Math.random().toString(36).slice(2, 6)}.jpg`;
  const bucket = tacticalSupabase.storage.from(TACTICAL_STORAGE_BUCKET);
  const r = await bucket.upload(ruta, chico, { contentType: 'image/jpeg', upsert: true });
  if(r.error) throw r.error;
  return { ruta, url: bucket.getPublicUrl(ruta).data.publicUrl };
}
async function opiCopiarDesdeUrl(url, f){
  const resp = await fetch(url, { cache: 'no-store' });
  if(!resp.ok) throw new Error('No se pudo bajar la imagen del montaje (' + resp.status + ')');
  return opiSubirImagen(await resp.blob(), f);
}
async function opiBorrarImagenes(rutas){
  rutas = (rutas || []).filter(Boolean); if(!rutas.length) return;
  try{ await tacticalSupabase.storage.from(TACTICAL_STORAGE_BUCKET).remove(rutas); } catch(e){ console.warn('OP por parte: no se pudieron borrar imágenes viejas', e); }
}
function opiRutasDeFila(fila){ return ((fila && fila.partes) || []).map(p => p && p.img && p.img.ruta).filter(Boolean); }

/* ---------- Carga liviana para el Kanban (como los montajes: solo con el Kanban abierto, como mucho cada 5 min) ---------- */
async function opiAsegurar(forzar){
  if(!opiDisponible || opiCargando || typeof tacticalSupabase === 'undefined') return;
  if(!forzar && ((typeof kanbanVistaActiva === 'function' && !kanbanVistaActiva()) || (Date.now() - opiCargadoEn) < 5 * 60000)) return;
  opiCargando = true;
  try{
    const r = await tacticalSupabase.from('ordenes_impresion').select('id, ficha_id, ot, estado, partes, revisada_por, revisada_at, updated_at').order('updated_at', { ascending: false }).limit(400);
    opiCargadoEn = Date.now();
    if(r.error){ if(opiErrTabla(r.error)) opiDisponible = false; return; }
    const firma = l => l.map(o => o.id + o.estado + o.updated_at).join(',');
    const antes = firma(opiLista);
    opiLista = r.data || [];
    if(antes !== firma(opiLista) && !(typeof kanbanOcupado === 'function' && kanbanOcupado()) && typeof renderKanban === 'function') renderKanban();
    if(!opiLimpiezaHecha){ opiLimpiezaHecha = true; opiLimpiarVencidas(); }
  } catch(e){ console.warn('No se pudieron consultar las OP por parte:', e); }
  finally { opiCargando = false; }
}
async function opiLimpiarVencidas(){
  try{
    const limite = new Date(Date.now() - OPI_DIAS * 86400000).toISOString();
    const { data, error } = await tacticalSupabase.from('ordenes_impresion').select('id, partes').lt('updated_at', limite).limit(200);
    if(error || !data || !data.length) return;
    await opiBorrarImagenes(data.flatMap(opiRutasDeFila));
    await tacticalSupabase.from('ordenes_impresion').delete().in('id', data.map(o => o.id));
  } catch(e){ console.warn('Limpieza de OP por parte:', e); }
}
function opiDeFicha(f){ return f ? opiLista.find(o => o.ficha_id === f.id) || null : null; }
function opiTagHtml(f){
  if(!f || f.origen === 'b2c') return '';
  const o = opiDeFicha(f); if(!o) return '';
  const n = (o.partes || []).length;
  const stop = `onclick="event.stopPropagation(); opiAbrir('${f.id}')" ontouchstart="event.stopPropagation();"`;
  if(o.estado === 'pendiente') return `<div style="margin:2px 0 4px;"><button type="button" class="opi-tag opi-tag-rojo" ${stop} title="Se crearon solas al pasar a Producción: producción o administrador debe revisar los datos de cada parte antes de enviarlas al proveedor">Revisar OP${n > 1 ? ' (' + n + ')' : ''}</button></div>`;
  if(o.estado === 'en_revision') return `<div style="margin:2px 0 4px;"><button type="button" class="opi-tag opi-tag-naranja" ${stop} title="La ficha volvió a Diseño: estas OP no se deben enviar hasta que vuelva a Producción">OP en revisión · no enviar</button></div>`;
  return `<div style="margin:2px 0 4px;"><button type="button" class="opi-tag opi-tag-ok" ${stop} title="OP por parte revisadas${o.revisada_por ? ' por ' + opiEsc(o.revisada_por) : ''}: toca para verlas, bajar el PDF o enviarlas por WhatsApp">OP por parte${n ? ' (' + n + ')' : ''} ✓</button></div>`;
}

/* ---------- Disparadores al mover la ficha (los llama avisarSiPasaAEntregar del Hub, por donde pasan las 3 formas de mover) ---------- */
function opiAlCambiarColumna(f, anterior, nueva){
  if(!f || f.origen === 'b2c' || anterior === nueva || !opiDisponible) return;
  if(nueva === 'preparacion') setTimeout(() => opiAlLlegarProduccion(f.id), 60);
  else if(anterior === 'preparacion' && (nueva === 'diseno' || nueva === 'aprobada')) opiMarcarEnRevision(f.id);
}
async function opiAlLlegarProduccion(fichaId){
  const f = (typeof db_kanban !== 'undefined') ? db_kanban.find(x => x.id === fichaId) : null; if(!f) return;
  try{
    const { data, error } = await tacticalSupabase.from('ordenes_impresion').select('*').eq('ficha_id', f.id).maybeSingle();
    if(error){ if(opiErrTabla(error)){ opiDisponible = false; console.warn('Falta correr supabase/migracion_ordenes_impresion.sql (OP por parte).'); } else console.warn(error); return; }
    if(data){
      if(data.estado !== 'en_revision') return;   // ya existen y no hubo vuelta a Diseño: no se toca nada
      const actualizar = confirm('La ficha «' + opiLimpio(f.titulo || f.nombreCli || '') + '» volvió a Producción y ya tenía sus OP por parte.\n\n' +
        'Aceptar: ACTUALIZARLAS con el montaje y los datos de hoy (se pierden los cambios hechos a mano).\n' +
        'Cancelar: CONSERVARLAS como estaban.\n\nEn los dos casos quedan con el botón rojo «Revisar OP».');
      if(actualizar){ await opiCrear(f, data); return; }
      const { error: eUpd } = await tacticalSupabase.from('ordenes_impresion').update({ estado: 'pendiente', revisada_por: null, revisada_at: null, updated_at: new Date().toISOString() }).eq('id', data.id);
      if(eUpd){ console.error(eUpd); if(typeof tacticalAviso === 'function') tacticalAviso('⚠️ No se pudieron marcar las OP para revisar (revisa la conexión).', 'error'); }
      await opiAsegurar(true); if(typeof renderKanban === 'function') renderKanban();
      return;
    }
    await opiCrear(f, null);
  } catch(e){ console.error('OP por parte:', e); }
}
async function opiCrear(f, existente){
  if(typeof kanbanMontajesAsegurar === 'function') await kanbanMontajesAsegurar(true);
  const mont = (typeof kanbanMontajesDeFicha === 'function') ? (kanbanMontajesDeFicha(f)[0] || null) : null;
  const partes = await opiArmarPartes(f);
  let sinImagen = 0;
  for(let i = 0; i < partes.length; i++){
    const src = opiFuenteImagen(partes[i], i, partes, mont);
    if(!src){ sinImagen++; continue; }
    try{ partes[i].img = await opiCopiarDesdeUrl(src.url, f); }
    catch(e){ console.warn('OP por parte: imagen no copiada', e); sinImagen++; }
  }
  const cli = (typeof db_clientes !== 'undefined' && db_clientes.find(c => c.id === f.idCli)) || {};
  const fila = { ficha_id: f.id, ot: f.ot || null, cliente: cli.empresa || cli.nombre || f.nombreCli || null, partes, estado: 'pendiente',
    revisada_por: null, revisada_at: null, creado_por: opiUsuario(), editado_por: null, updated_at: new Date().toISOString() };
  const { error } = await tacticalSupabase.from('ordenes_impresion').upsert(fila, { onConflict: 'ficha_id' });
  if(error){ await opiBorrarImagenes(partes.map(p => p.img && p.img.ruta)); if(opiErrTabla(error)) opiDisponible = false; console.error('OP por parte:', error); return; }
  if(existente) await opiBorrarImagenes(opiRutasDeFila(existente));
  await opiAsegurar(true);
  if(typeof renderKanban === 'function') renderKanban();
  const n = partes.length;
  opiAviso((existente ? (n === 1 ? 'Se actualizó ' : 'Se actualizaron ') : (n === 1 ? 'Se creó ' : 'Se crearon ')) + n + ' OP por parte de «' + opiLimpio(f.titulo || '') + '». Producción debe revisarlas (botón rojo «Revisar OP»).' +
    (sinImagen ? (mont ? ' ' + sinImagen + ' quedaron sin imagen.' : ' Todavía no hay montaje guardado: quedaron sin imagen.') : ''), 'ok');
}
async function opiMarcarEnRevision(fichaId){
  try{
    const { data, error } = await tacticalSupabase.from('ordenes_impresion').update({ estado: 'en_revision', updated_at: new Date().toISOString() }).eq('ficha_id', fichaId).neq('estado', 'en_revision').select('id');
    if(error){ if(opiErrTabla(error)) opiDisponible = false; return; }
    if(data && data.length){ await opiAsegurar(true); if(typeof renderKanban === 'function') renderKanban(); opiAviso('La ficha volvió de Producción: sus OP por parte quedaron «EN REVISIÓN — NO ENVIAR».', 'info'); }
  } catch(e){ console.warn(e); }
}

/* ============================ EDITOR (ver, modificar, revisar, PDF, WhatsApp) ============================ */
async function opiAbrir(fichaId){
  const f = db_kanban.find(x => x.id === fichaId); if(!f) return;
  const prev = document.getElementById('opi-modal'); if(prev) prev.remove();
  const ov = document.createElement('div'); ov.id = 'opi-modal';
  ov.innerHTML = '<div class="opi-caja" onclick="event.stopPropagation();"><div id="opi-cuerpo">Cargando las OP por parte…</div></div>';
  ov.onclick = () => opiCerrar();
  document.body.appendChild(ov);
  opiCargarJsPDF().catch(() => {});   // se adelanta la carga para que el PDF / WhatsApp salgan rápido
  const { data, error } = await tacticalSupabase.from('ordenes_impresion').select('*').eq('ficha_id', f.id).maybeSingle();
  const cuerpo = document.getElementById('opi-cuerpo'); if(!cuerpo) return;
  if(error || !data){ cuerpo.innerHTML = `<div style="color:#b91c1c;">${error ? (opiErrTabla(error) ? 'Falta correr supabase/migracion_ordenes_impresion.sql en Supabase.' : 'No se pudieron cargar: ' + opiEsc(error.message)) : 'Esta ficha todavía no tiene OP por parte (se crean solas al pasar a En Producción).'}</div><div style="text-align:right; margin-top:12px;"><button type="button" class="btn-action" onclick="opiCerrar(true)">Cerrar</button></div>`; return; }
  opiEd = { fila: data, f, partes: JSON.parse(JSON.stringify(data.partes || [])), cambiado: false, subidas: [], borrar: [] };
  opiRender();
}
function opiCerrar(forzar){
  if(opiEd && opiEd.cambiado && !forzar && !confirm('Hay cambios sin guardar en las OP. ¿Cerrar sin guardar?')) return;
  if(opiEd && opiEd.cambiado && opiEd.subidas.length) opiBorrarImagenes(opiEd.subidas);   // imágenes subidas que no se guardaron
  opiEd = null;
  const m = document.getElementById('opi-modal'); if(m) m.remove();
}
function opiRender(){
  const cuerpo = document.getElementById('opi-cuerpo'); if(!cuerpo || !opiEd) return;
  const { fila, f, partes } = opiEd, edita = opiPuedeEditar(), dis = edita ? '' : 'disabled';
  const estado = fila.estado;
  const banner = estado === 'pendiente'
    ? `<div class="opi-banner opi-b-rojo"><b>Sin revisar.</b> Se crearon solas al pasar a Producción. ${edita ? 'Revisa y completa los datos de cada parte y pulsa <b>Marcar revisadas</b>.' : 'Las revisa producción o administrador.'}</div>`
    : estado === 'en_revision'
      ? `<div class="opi-banner opi-b-naranja"><b>EN REVISIÓN — NO ENVIAR.</b> La ficha volvió a Diseño. Al volver a Producción se preguntará si se actualizan.</div>`
      : `<div class="opi-banner opi-b-verde">Revisadas${fila.revisada_por ? ' por <b>' + opiEsc(fila.revisada_por) + '</b>' : ''}${fila.revisada_at ? ' el ' + new Date(fila.revisada_at).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' }) : ''}.${fila.editado_por ? ' Último cambio: ' + opiEsc(fila.editado_por) + '.' : ''}</div>`;
  const tarjetas = partes.map((p, i) => {
    const pc = opiPlano(p);
    const campos = OPI_CAMPOS.map(([k, lab]) => k === 'notas'
      ? `<label class="opi-campo opi-campo-ancho"><span>${lab}</span><textarea data-i="${i}" data-k="${k}" rows="2" ${dis}>${opiEsc(p.campos[k] || '')}</textarea></label>`
      : `<label class="opi-campo${k === 'producto' ? ' opi-campo-ancho' : ''}"><span>${lab}</span><input type="${k === 'fecha' ? 'date' : 'text'}" data-i="${i}" data-k="${k}" value="${opiEsc(p.campos[k] || '')}" ${dis}></label>`).join('');
    return `<div class="opi-parte" id="opi-p-${i}">
      <div class="opi-parte-cab">
        <span class="opi-op">OP</span><input class="opi-nombre" data-i="${i}" data-k="__parte" value="${opiEsc(p.parte || '')}" ${dis} title="Nombre de la parte">
        <span style="flex:1;"></span>
        <button type="button" class="btn-action opi-b" onclick="opiPdfBajar([${i}])">PDF</button>
        <button type="button" class="btn-action opi-b opi-wa" onclick="opiWhatsApp([${i}])">WhatsApp</button>
        ${edita ? `<button type="button" class="btn-action opi-b" title="Quitar esta OP" onclick="opiQuitarParte(${i})">✕</button>` : ''}
      </div>
      <div class="opi-resumen" id="opi-res-${i}">${opiEsc(opiResumen(p, opiClienteEd()))}</div>
      <div class="opi-visual">
        <div class="opi-img">${p.img && p.img.url ? `<img src="${opiEsc(p.img.url)}" alt="" onclick="tacticalAmpliarImagen && tacticalAmpliarImagen('${opiEsc(p.img.url)}','${opiEsc((p.parte || '').replace(/'/g, ''))}')">` : '<div class="opi-sin-img">Sin imagen del montaje</div>'}
          ${edita ? `<button type="button" class="btn-action opi-b" style="margin-top:4px;" onclick="opiCambiarImagen(${i})">Cambiar imagen</button>` : ''}</div>
        <div class="opi-plano" id="opi-plano-${i}">${opiPlanoHtml(pc)}</div>
      </div>
      <div class="opi-campos">${campos}</div>
    </div>`;
  }).join('');
  cuerpo.innerHTML = `
    <div class="opi-titulo">Órdenes de impresión por parte — ${opiEsc(f.ot || '')}</div>
    <div class="opi-sub">${opiEsc(opiClienteEd())} · ${opiEsc(opiLimpio(f.titulo || ''))}</div>
    ${banner}
    ${edita ? '' : '<div class="opi-sub" style="margin:6px 0;">Solo producción y administrador pueden modificarlas.</div>'}
    <div class="opi-barra">
      ${edita ? `<button type="button" class="btn-action" style="background:#1a7d3f; color:#fff;" onclick="opiGuardar(false)">Guardar cambios</button>` : ''}
      ${edita && estado !== 'revisada' ? `<button type="button" class="btn-action" style="background:#b91c1c; color:#fff;" onclick="opiGuardar(true)">Marcar revisadas</button>` : ''}
      <button type="button" class="btn-action" onclick="opiPdfBajar(null)">PDF de todas</button>
      <button type="button" class="btn-action opi-wa" onclick="opiWhatsApp(null)">WhatsApp todas</button>
      ${edita ? `<button type="button" class="btn-action" onclick="opiAgregarParte()">+ Agregar OP</button>` : ''}
      ${edita ? `<button type="button" class="btn-action" title="Vuelve a armarlas con el montaje y la cotización de hoy (se pierden los cambios a mano)" onclick="opiRegenerar()">Actualizar desde el montaje</button>` : ''}
      <span style="flex:1;"></span>
      <button type="button" class="btn-action" onclick="opiCerrar()">Cerrar</button>
    </div>
    <div id="opi-msg" class="opi-sub" style="min-height:1em;"></div>
    ${tarjetas || '<div class="opi-sub">No hay partes. Usa «+ Agregar OP».</div>'}`;
  cuerpo.querySelectorAll('[data-k]').forEach(el => el.addEventListener('input', opiAlEditar));
}
function opiPlanoHtml(pc){
  if(!pc || typeof tacticalDibujarPlanoCorteSVG !== 'function') return '<div class="opi-sin-img" style="height:auto; padding:10px;">Sin plano de corte: escribe «Montaje» y «Pliego» (ej. 45x30 y 70x100) y se dibuja solo.</div>';
  return `<div class="opi-plano-tit">Plano de corte del papel</div>${tacticalDibujarPlanoCorteSVG(pc, 130)}<div class="opi-plano-txt">${tacticalPlanoCorteTexto(pc)}</div>`;
}
function opiAlEditar(ev){
  if(!opiEd) return;
  const el = ev.target, i = parseInt(el.dataset.i, 10), k = el.dataset.k, p = opiEd.partes[i]; if(!p) return;
  if(k === '__parte') p.parte = el.value; else p.campos[k] = el.value;
  opiEd.cambiado = true;
  if(k === 'montaje' || k === 'pliego' || k === 'pliegos'){
    const pc = opiPlano(p);
    const n = parseInt(String(p.campos.pliegos || '').replace(/\D/g, ''), 10);
    if(pc && n > 0){
      p.campos.tamanos = String(n * pc.piezasPorPliego);
      const t = document.querySelector(`#opi-p-${i} [data-k="tamanos"]`); if(t) t.value = p.campos.tamanos;
    }
    const box = document.getElementById('opi-plano-' + i); if(box) box.innerHTML = opiPlanoHtml(pc);
  }
  const res = document.getElementById('opi-res-' + i); if(res) res.textContent = opiResumen(p, opiClienteEd());
}
function opiAgregarParte(){
  if(!opiEd) return;
  const base = opiEd.partes[0] ? opiEd.partes[0].campos : {};
  opiEd.partes.push(opiParte('Nueva parte', 'pieza', { producto: base.producto || '', cantidad: base.cantidad || '' }));
  opiEd.cambiado = true; opiRender();
  const ult = document.getElementById('opi-p-' + (opiEd.partes.length - 1)); if(ult) ult.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function opiQuitarParte(i){
  if(!opiEd || !opiEd.partes[i]) return;
  if(!confirm('¿Quitar la OP «' + (opiEd.partes[i].parte || '') + '»? (se borra al guardar)')) return;
  const [p] = opiEd.partes.splice(i, 1);
  if(p.img && p.img.ruta) opiEd.borrar.push(p.img.ruta);
  opiEd.cambiado = true; opiRender();
}
async function opiRegenerar(){
  if(!opiEd) return;
  if(!confirm('¿Volver a armar las OP con el montaje guardado y la cotización de hoy?\n\nSe pierden los cambios hechos a mano y quedan otra vez para revisar.')) return;
  const f = opiEd.f, fila = opiEd.fila;
  const m = document.getElementById('opi-msg'); if(m) m.textContent = 'Actualizando…';
  if(opiEd.subidas.length) await opiBorrarImagenes(opiEd.subidas);
  opiEd.cambiado = false;
  await opiCrear(f, fila);
  opiAbrir(f.id);
}
// Cambiar la imagen de una parte: elegir otra sección del montaje guardado o subir una imagen propia.
function opiCambiarImagen(i){
  if(!opiEd) return;
  const mont = (typeof kanbanMontajesDeFicha === 'function') ? (kanbanMontajesDeFicha(opiEd.f)[0] || null) : null;
  const pm = mont && Array.isArray(mont.partes) ? mont.partes.filter(x => x && x.url) : [];
  const opciones = pm.length ? pm : (mont && mont.url_jpg ? [{ url: mont.url_jpg, titulo: 'Montaje completo' }] : []);
  const prev = document.getElementById('opi-elegir'); if(prev) prev.remove();
  const ov = document.createElement('div'); ov.id = 'opi-elegir';
  ov.onclick = () => ov.remove();
  ov.innerHTML = `<div class="opi-caja" style="max-width:640px;" onclick="event.stopPropagation();">
    <div class="opi-titulo" style="font-size:1rem;">Imagen para «${opiEsc(opiEd.partes[i].parte || '')}»</div>
    ${opciones.length ? `<div class="opi-sub" style="margin:4px 0 8px;">Elige una sección del montaje guardado:</div><div class="opi-galeria">${opciones.map((o, j) => `<button type="button" class="opi-mini" onclick="opiUsarImagen(${i}, ${j})"><img src="${opiEsc(o.url)}" alt=""><span>${opiEsc(o.titulo || '')}</span></button>`).join('')}</div>` : '<div class="opi-sub">No hay montaje guardado para esta OT.</div>'}
    <div style="display:flex; gap:8px; margin-top:12px; align-items:center;">
      <input type="file" accept="image/*" id="opi-file" style="display:none;" onchange="opiSubirPropia(${i}, this)">
      <button type="button" class="btn-action" onclick="document.getElementById('opi-file').click()">Subir una imagen</button>
      ${opiEd.partes[i].img ? `<button type="button" class="btn-action" onclick="opiQuitarImagen(${i})">Dejar sin imagen</button>` : ''}
      <span style="flex:1;"></span><button type="button" class="btn-action" onclick="document.getElementById('opi-elegir').remove()">Cancelar</button>
    </div><div id="opi-elegir-msg" class="opi-sub"></div></div>`;
  ov._opciones = opciones;
  document.body.appendChild(ov);
}
async function opiPonerImagen(i, promesa){
  const msg = document.getElementById('opi-elegir-msg'); if(msg) msg.textContent = 'Guardando la imagen…';
  try{
    const nueva = await promesa;
    const p = opiEd.partes[i];
    if(p.img && p.img.ruta) opiEd.borrar.push(p.img.ruta);
    p.img = nueva; opiEd.subidas.push(nueva.ruta); opiEd.cambiado = true;
    const ov = document.getElementById('opi-elegir'); if(ov) ov.remove();
    opiRender();
  } catch(e){ if(msg){ msg.style.color = '#b91c1c'; msg.textContent = 'No se pudo: ' + (e.message || e); } }
}
function opiUsarImagen(i, j){ const ov = document.getElementById('opi-elegir'); const o = ov && ov._opciones && ov._opciones[j]; if(o) opiPonerImagen(i, opiCopiarDesdeUrl(o.url, opiEd.f)); }
function opiSubirPropia(i, input){ const file = input.files && input.files[0]; if(file) opiPonerImagen(i, opiSubirImagen(file, opiEd.f)); }
function opiQuitarImagen(i){
  const p = opiEd.partes[i]; if(p.img && p.img.ruta) opiEd.borrar.push(p.img.ruta);
  p.img = null; opiEd.cambiado = true;
  const ov = document.getElementById('opi-elegir'); if(ov) ov.remove();
  opiRender();
}
async function opiGuardar(revisar){
  if(!opiEd || !opiPuedeEditar()) return;
  const m = document.getElementById('opi-msg'); if(m){ m.style.color = '#1e3a5f'; m.textContent = 'Guardando…'; }
  const cambios = { partes: opiEd.partes, editado_por: opiUsuario(), updated_at: new Date().toISOString() };
  if(revisar){ cambios.estado = 'revisada'; cambios.revisada_por = opiUsuario(); cambios.revisada_at = new Date().toISOString(); }
  const { data, error } = await tacticalSupabase.from('ordenes_impresion').update(cambios).eq('id', opiEd.fila.id).select('*').maybeSingle();
  if(error || !data){ if(m){ m.style.color = '#b91c1c'; m.textContent = 'No se pudo guardar: ' + ((error && error.message) || 'sin respuesta'); } return; }
  // las imágenes reemplazadas o quitadas se borran solo cuando ya quedó guardado
  const enUso = new Set(opiEd.partes.map(p => p.img && p.img.ruta).filter(Boolean));
  await opiBorrarImagenes(opiEd.borrar.filter(r => !enUso.has(r)));
  opiEd.fila = data; opiEd.partes = JSON.parse(JSON.stringify(data.partes || [])); opiEd.cambiado = false; opiEd.subidas = []; opiEd.borrar = [];
  await opiAsegurar(true);
  if(typeof renderKanban === 'function') renderKanban();
  opiRender();
  const m2 = document.getElementById('opi-msg'); if(m2){ m2.style.color = '#1a7d3f'; m2.textContent = revisar ? 'Revisadas y guardadas. Ya se pueden enviar al proveedor.' : 'Cambios guardados.'; }
}

/* ============================ PDF (media carta, una OP por página) ============================ */
let opiJsPdfPromesa = null;
function opiCargarJsPDF(){
  if(window.jspdf && window.jspdf.jsPDF) return Promise.resolve();
  if(!opiJsPdfPromesa) opiJsPdfPromesa = new Promise((ok, mal) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    s.onload = () => ok(); s.onerror = () => { opiJsPdfPromesa = null; mal(new Error('No se pudo cargar el generador de PDF (revisa internet)')); };
    document.head.appendChild(s);
  });
  return opiJsPdfPromesa;
}
async function opiImagenParaPdf(url){
  const resp = await fetch(url); if(!resp.ok) throw new Error('imagen ' + resp.status);
  const blob = await resp.blob();
  const data = await new Promise((ok, mal) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = mal; fr.readAsDataURL(blob); });
  const im = await new Promise((ok, mal) => { const x = new Image(); x.onload = () => ok(x); x.onerror = mal; x.src = data; });
  return { data, w: im.naturalWidth, h: im.naturalHeight, tipo: /png/i.test(blob.type) ? 'PNG' : 'JPEG' };
}
// El logo PNG (con transparencia) dentro de jsPDF queda SIN comprimir (~1,2 MB por página): se pasa una vez a JPG sobre blanco.
let opiLogoCache = null;
async function opiLogo(){
  if(typeof TACTICAL_LOGO_B64 === 'undefined') return null;
  if(!opiLogoCache){
    try{
      const im = await new Promise((ok, mal) => { const x = new Image(); x.onload = () => ok(x); x.onerror = mal; x.src = TACTICAL_LOGO_B64; });
      const k = Math.min(1, 600 / im.naturalWidth);
      const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      const cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height); cx.drawImage(im, 0, 0, c.width, c.height);
      opiLogoCache = { data: c.toDataURL('image/jpeg', 0.9), ratio: im.naturalWidth / im.naturalHeight };
    } catch(e){ return null; }
  }
  return opiLogoCache;
}
function opiHex(h){ const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(h || ''); return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [30, 95, 168]; }
// Plano de corte dibujado en vectores dentro del PDF (mismo dibujo que tacticalDibujarPlanoCorteSVG). Devuelve el alto usado.
function opiPlanoPdf(doc, pc, x, y, maxW, maxH){
  const esc = Math.min(maxW / pc.pliegoAncho, maxH / pc.pliegoAlto);
  const w = pc.pliegoAncho * esc, h = pc.pliegoAlto * esc;
  const azul = opiHex(typeof TACTICAL_COLOR_MONTAJE_PIEZAS !== 'undefined' ? TACTICAL_COLOR_MONTAJE_PIEZAS : '#1e5fa8');
  const rojo = opiHex(typeof TACTICAL_COLOR_CORTE_PLIEGO !== 'undefined' ? TACTICAL_COLOR_CORTE_PLIEGO : '#c0392b');
  doc.setFillColor(255, 255, 255); doc.rect(x, y, w, h, 'F');
  const grid = (pa, pal, cols, filas, rot, ox, oy) => {
    const pw = (rot ? pal : pa) * esc, ph = (rot ? pa : pal) * esc;
    doc.setDrawColor(azul[0], azul[1], azul[2]); doc.setFillColor(238, 242, 247); doc.setLineWidth(0.2);
    for(let fi = 0; fi < filas; fi++) for(let co = 0; co < cols; co++) doc.rect(x + ox + co * pw + 0.2, y + oy + fi * ph + 0.2, Math.max(pw - 0.4, 0.2), Math.max(ph - 0.4, 0.2), 'FD');
  };
  grid(pc.piezaAncho, pc.piezaAlto, pc.columnas, pc.filas, pc.rotado, 0, 0);
  if(pc.secundaria){ const s = pc.secundaria; grid(s.piezaAncho, s.piezaAlto, s.columnas, s.filas, s.rotado, s.x * esc, s.y * esc); }
  doc.setDrawColor(rojo[0], rojo[1], rojo[2]); doc.setLineWidth(0.6); doc.rect(x, y, w, h, 'S');
  return { w, h };
}
function opiNombreArchivo(indices){
  const MES = ['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'], d = new Date();
  const fila = opiEd.fila, partes = (indices || opiEd.partes.map((_, i) => i)).map(i => opiEd.partes[i]);
  const quien = partes.length === 1 ? 'OP ' + (partes[0].parte || 'parte') : 'OP por parte';
  return [opiClienteEd(), MES[d.getMonth()] + ' ' + String(d.getDate()).padStart(2, '0'), quien, fila.ot || ''].filter(Boolean).join(' ').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() + '.pdf';
}
async function opiPdfBlob(indices){
  await opiCargarJsPDF();
  const { jsPDF } = window.jspdf;
  const W = 139.7, H = 215.9, M = 8, AN = W - 2 * M;          // media carta (5,5 x 8,5 pulgadas), vertical
  const doc = new jsPDF({ unit: 'mm', format: [W, H], orientation: 'portrait' });
  const fila = opiEd.fila, logo = await opiLogo();
  const lista = indices || opiEd.partes.map((_, i) => i);
  const fecha = new Date().toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
  for(let n = 0; n < lista.length; n++){
    const p = opiEd.partes[lista[n]]; if(!p) continue;
    if(n > 0) doc.addPage([W, H], 'portrait');
    const c = p.campos || {};
    // encabezado: logo a la izquierda, «OP CARÁTULA» en rojo a la derecha, OT y fecha
    if(logo){ const lh = 11; doc.addImage(logo.data, 'JPEG', M, M - 1, lh * logo.ratio, lh, 'opi-logo'); }   // alias: el logo va una sola vez en el archivo
    const tit = ('OP ' + (p.parte || '')).toUpperCase();
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
    const tw = Math.min(AN * 0.62, doc.getTextWidth(tit) + 8);
    doc.setFillColor(163, 37, 47); doc.rect(W - M - tw, M - 1, tw, 8, 'F');
    doc.setTextColor(255, 255, 255); doc.text(tit, W - M - tw / 2, M + 4.4, { align: 'center', maxWidth: tw - 2 });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(60, 60, 60);
    doc.text((fila.ot ? fila.ot + ' · ' : '') + fecha, W - M, M + 11, { align: 'right' });
    let y = M + 14;
    doc.setDrawColor(200, 200, 200); doc.setLineWidth(0.3); doc.line(M, y, W - M, y); y += 2;
    if(fila.estado === 'en_revision'){
      doc.setFillColor(254, 226, 226); doc.rect(M, y, AN, 7, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(185, 28, 28);
      doc.text('EN REVISIÓN — NO ENVIAR', W / 2, y + 4.8, { align: 'center' }); y += 9;
    }
    // resumen en una frase (lo que el proveedor necesita leer de un vistazo)
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.setTextColor(17, 24, 39);
    const lr = doc.splitTextToSize(opiResumen(p, opiClienteEd()), AN).slice(0, 3);
    doc.text(lr, M, y + 3.6); y += lr.length * 4.2 + 2;
    // imagen de la parte (del montaje)
    const altoImg = 64;
    if(p.img && p.img.url){
      try{
        const im = await opiImagenParaPdf(p.img.url);
        const k = Math.min(AN / im.w, altoImg / im.h), iw = im.w * k, ih = im.h * k;
        doc.addImage(im.data, im.tipo, M + (AN - iw) / 2, y, iw, ih);
        doc.setDrawColor(220, 220, 220); doc.setLineWidth(0.2); doc.rect(M + (AN - iw) / 2, y, iw, ih, 'S');
        y += ih + 3;
      } catch(e){ console.warn('OP PDF: imagen', e); }
    }
    // datos (izquierda) y plano de corte del papel (derecha)
    const colPlano = 46, colDatos = AN - colPlano - 4, yDatos = y;
    const filas = OPI_CAMPOS.filter(([k]) => k !== 'notas' && k !== 'producto' && String(c[k] || '').trim());
    if(c.producto) filas.unshift(['producto', 'Producto']);
    filas.forEach(([k, lab]) => {
      let v = String(c[k] || '').trim();
      if(k === 'fecha' && /^\d{4}-\d{2}-\d{2}$/.test(v)){ const [a, mm, dd] = v.split('-').map(Number); v = new Date(a, mm - 1, dd).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }); }
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(100, 116, 139);
      doc.text(lab, M, y + 2.6);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.setTextColor(17, 24, 39);
      const lv = doc.splitTextToSize(v, colDatos - 24).slice(0, 3);
      doc.text(lv, M + 24, y + 2.7);
      y += Math.max(1, lv.length) * 3.6 + 1.2;
    });
    const pc = opiPlano(p);
    let yPlano = yDatos;
    if(pc){
      const xP = W - M - colPlano;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(17, 24, 39);
      doc.text('Plano de corte del papel', xP, yPlano + 2.6); yPlano += 4;
      const d = opiPlanoPdf(doc, pc, xP, yPlano, colPlano, 52);
      yPlano += d.h + 3;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(60, 60, 60);
      const txt = 'Pliego ' + opiMedida(pc.pliegoAncho, pc.pliegoAlto) + ' cm: ' + pc.piezasPorPliego + ' corte(s) de ' + opiMedida(pc.piezaAncho, pc.piezaAlto) + ' cm' +
        (pc.secundaria ? ' (mezclando corte horizontal y vertical)' : ' (' + pc.columnas + 'x' + pc.filas + (pc.rotado ? ', girado' : '') + ')');
      const lt = doc.splitTextToSize(txt, colPlano); doc.text(lt, xP, yPlano + 2.4); yPlano += lt.length * 3 + 2;
    }
    y = Math.max(y, yPlano) + 2;
    if(String(c.notas || '').trim()){
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(17, 24, 39);
      const ln = doc.splitTextToSize(String(c.notas).trim(), AN - 4).slice(0, Math.max(1, Math.floor((H - 12 - y - 6) / 3.8)));
      const hN = ln.length * 3.8 + 6;
      doc.setFillColor(255, 248, 225); doc.setDrawColor(240, 217, 140); doc.setLineWidth(0.3); doc.rect(M, y, AN, hN, 'FD');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(7); doc.setTextColor(122, 91, 0); doc.text('NOTAS', M + 2, y + 3.4);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(17, 24, 39); doc.text(ln, M + 2, y + 7);
    }
    doc.setFont('helvetica', 'normal'); doc.setFontSize(6.5); doc.setTextColor(140, 140, 140);
    doc.text('Tactical Marketing · Orden de impresión' + (fila.ot ? ' · ' + fila.ot : '') + (lista.length > 1 ? ' · ' + (n + 1) + ' de ' + lista.length : ''), W / 2, H - 5, { align: 'center' });
  }
  return doc.output('blob');
}
function opiConfirmarEnvio(){
  if(!opiEd) return false;
  if(opiEd.cambiado && !confirm('Hay cambios sin guardar: el PDF sale con lo que ves en pantalla. ¿Seguir?')) return false;
  if(opiEd.fila.estado === 'en_revision') return confirm('Estas OP están EN REVISIÓN (la ficha volvió a Diseño). El PDF saldrá marcado «NO ENVIAR». ¿Generarlo igual?');
  if(opiEd.fila.estado === 'pendiente') return confirm('Estas OP todavía no están revisadas por producción. ¿Generar el PDF igual?');
  return true;
}
function opiBajarBlob(blob, nombre){
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
async function opiPdfBajar(indices){
  if(!opiConfirmarEnvio()) return;
  const m = document.getElementById('opi-msg'); if(m){ m.style.color = '#1e3a5f'; m.textContent = 'Armando el PDF…'; }
  try{ opiBajarBlob(await opiPdfBlob(indices), opiNombreArchivo(indices)); if(m) m.textContent = ''; }
  catch(e){ console.error(e); if(m){ m.style.color = '#b91c1c'; m.textContent = 'No se pudo armar el PDF: ' + (e.message || e); } }
}
// WhatsApp: en el celular (y en el PC con WhatsApp instalado) se abre «Compartir» con el PDF ya adjunto y se elige el chat del
// proveedor. Si el navegador no deja adjuntar, se descarga el PDF y se abre WhatsApp con el texto para adjuntarlo a mano.
async function opiWhatsApp(indices){
  if(!opiConfirmarEnvio()) return;
  const m = document.getElementById('opi-msg'); if(m){ m.style.color = '#1e3a5f'; m.textContent = 'Armando el PDF para WhatsApp…'; }
  try{
    const blob = await opiPdfBlob(indices), nombre = opiNombreArchivo(indices);
    const partes = (indices || opiEd.partes.map((_, i) => i)).map(i => opiEd.partes[i].parte).filter(Boolean);
    const texto = 'Orden de impresión ' + (partes.length === 1 ? partes[0] : '(' + partes.join(', ') + ')') + (opiEd.fila.ot ? ' — ' + opiEd.fila.ot : '');
    const file = new File([blob], nombre, { type: 'application/pdf' });
    if(navigator.canShare && navigator.canShare({ files: [file] })){
      try{ await navigator.share({ files: [file], text: texto }); if(m) m.textContent = ''; return; }
      catch(e){ if(e && e.name === 'AbortError'){ if(m) m.textContent = ''; return; } }
    }
    opiBajarBlob(blob, nombre);
    window.open('https://wa.me/?text=' + encodeURIComponent(texto + ' (adjunto el PDF)'), '_blank', 'noopener');
    if(m){ m.style.color = '#1a7d3f'; m.textContent = 'Se descargó «' + nombre + '»: adjúntalo en el chat de WhatsApp que se abrió.'; }
  } catch(e){ console.error(e); if(m){ m.style.color = '#b91c1c'; m.textContent = 'No se pudo: ' + (e.message || e); } }
}

/* ---------- estilos ---------- */
(function(){
  const css = `
  .opi-tag { border:none; border-radius:4px; padding:3px 9px; font-size:0.72rem; font-weight:800; cursor:pointer; letter-spacing:0.02em; }
  .opi-tag-rojo { background:#c53030; color:#fff; box-shadow:0 0 0 2px #fed7d7; }
  .opi-tag-naranja { background:#dd6b20; color:#fff; }
  .opi-tag-ok { background:#e6fffa; color:#234e52; border:1px solid #81e6d9; font-weight:700; }
  #opi-modal, #opi-elegir { position:fixed; inset:0; background:rgba(26,32,44,0.7); z-index:100000; display:flex; align-items:flex-start; justify-content:center; padding:16px; overflow:auto; }
  #opi-elegir { z-index:100001; align-items:center; }
  .opi-caja { background:#fff; border-radius:10px; max-width:860px; width:100%; padding:16px 18px; box-shadow:0 12px 40px rgba(0,0,0,.45); font-size:0.88rem; color:#1a202c; }
  .opi-titulo { font-weight:800; font-size:1.08rem; }
  .opi-sub { font-size:0.8rem; color:#64748b; }
  .opi-banner { border-radius:6px; padding:8px 12px; margin:10px 0 6px; font-size:0.84rem; }
  .opi-b-rojo { background:#fff5f5; border:1px solid #feb2b2; color:#9b2c2c; }
  .opi-b-naranja { background:#fffaf0; border:1px solid #fbd38d; color:#9c4221; }
  .opi-b-verde { background:#f0fff4; border:1px solid #9ae6b4; color:#22543d; }
  .opi-barra { display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin:8px 0 4px; }
  .opi-wa { background:#25d366 !important; color:#fff !important; border-color:#25d366 !important; }
  .opi-parte { border:1px solid #d7dee5; border-radius:8px; padding:10px 12px; margin-top:12px; }
  .opi-parte-cab { display:flex; gap:6px; align-items:center; flex-wrap:wrap; }
  .opi-op { background:#a3252f; color:#fff; font-weight:900; border-radius:4px; padding:3px 7px; font-size:0.8rem; }
  .opi-nombre { font-weight:800; font-size:0.98rem; border:1px solid transparent; border-radius:4px; padding:3px 6px; min-width:140px; color:#1a202c; background:transparent; }
  .opi-nombre:not(:disabled):hover, .opi-nombre:focus { border-color:#cbd5e0; background:#fff; }
  .opi-b { padding:4px 10px !important; font-size:0.78rem !important; }
  .opi-resumen { margin:6px 0 8px; font-weight:700; font-size:0.84rem; color:#1e3a5f; }
  .opi-visual { display:flex; gap:12px; flex-wrap:wrap; align-items:flex-start; }
  .opi-img { flex:1 1 280px; min-width:0; }
  .opi-img img { max-width:100%; max-height:260px; display:block; border:1px solid #e2e8f0; border-radius:4px; cursor:zoom-in; }
  .opi-sin-img { height:120px; display:flex; align-items:center; justify-content:center; background:#f1f5f9; color:#94a3b8; border-radius:4px; font-size:0.8rem; text-align:center; }
  .opi-plano { flex:0 1 230px; font-size:0.74rem; color:#4a5568; }
  .opi-plano-tit { font-weight:700; color:#1a202c; margin-bottom:4px; }
  .opi-plano-txt { margin-top:4px; line-height:1.3; }
  .opi-campos { display:grid; grid-template-columns:repeat(auto-fill, minmax(150px, 1fr)); gap:6px 10px; margin-top:10px; }
  .opi-campo { display:flex; flex-direction:column; font-size:0.7rem; color:#64748b; }
  .opi-campo-ancho { grid-column:1 / -1; }
  .opi-campo input, .opi-campo textarea { font-size:0.84rem; padding:5px 6px; border:1px solid #cbd5e0; border-radius:4px; color:#1a202c; font-family:inherit; margin-top:2px; }
  .opi-campo input:disabled, .opi-campo textarea:disabled { background:#f8fafc; color:#1a202c; }
  .opi-galeria { display:grid; grid-template-columns:repeat(auto-fill, minmax(140px, 1fr)); gap:8px; }
  .opi-mini { border:1px solid #cbd5e0; background:#fff; border-radius:6px; padding:4px; cursor:pointer; text-align:center; font-size:0.72rem; color:#334155; }
  .opi-mini:hover { border-color:#1e3a5f; }
  .opi-mini img { width:100%; height:90px; object-fit:contain; display:block; margin-bottom:3px; }`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();
