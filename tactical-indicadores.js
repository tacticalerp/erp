/* =====================================================================================================
   INDICADORES DEL NEGOCIO (Reportes) -- Conde 2026-11-28
   "No soy contador, soy diseñador gráfico: ten eso muy en cuenta en la forma de mostrar los indicadores."
   Cada indicador es una PREGUNTA, con un dibujo simple, un semáforo (verde / amarillo / rojo) y una frase
   de "qué hacer". Solo lee datos que el ERP ya tiene (no pide digitar nada nuevo). Lo usa solo el Hub
   (TACTICAL_ERP_HUB.html) y se dibuja al final de renderReportes() con los mismos filtros de arriba.
   Aquí NO hay datos del negocio: solo código.
   ===================================================================================================== */

(function inyectarEstilosIndicadores(){
  if (document.getElementById('ind-estilos')) return;
  const st = document.createElement('style');
  st.id = 'ind-estilos';
  st.textContent = `
  .ind-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:14px}
  .ind-card{background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;display:flex;flex-direction:column;gap:9px;min-width:0}
  .ind-card.ind-ancha{grid-column:1/-1}
  .ind-head{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}
  .ind-q{font-size:1.02rem;font-weight:700;color:#1a202c;line-height:1.3;text-wrap:balance}
  .ind-chip{font-size:.68rem;color:#64748b;border:1px solid #e2e8f0;border-radius:999px;padding:2px 8px;white-space:nowrap;flex-shrink:0}
  .ind-sub{font-size:.8rem;color:#5f6e84;line-height:1.45}
  .ind-hacer{font-size:.82rem;background:#f7fafc;border:1px solid #edf2f7;border-radius:8px;padding:8px 10px;color:#2d3748;line-height:1.45;display:flex;gap:7px;align-items:flex-start}
  .ind-hacer svg{flex-shrink:0;margin-top:1px}
  .ind-fila{display:grid;grid-template-columns:minmax(92px,150px) minmax(0,1fr) auto;gap:8px;align-items:center;font-size:.82rem;margin:4px 0}
  .ind-fila>span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#2d3748}
  .ind-pista{background:#f1f5f9;border-radius:0 4px 4px 0;height:12px}
  .ind-barra{height:12px;border-radius:0 4px 4px 0;background:#2b6cb0;min-width:2px}
  .ind-pill{font-size:.72rem;padding:2px 8px;border-radius:999px;white-space:nowrap;font-weight:600;display:inline-block}
  .ind-ok{background:#e6f4ea;color:#276738}.ind-mid{background:#fef3c7;color:#8a5a00}.ind-bad{background:#fde8e8;color:#a61b1b}.ind-neu{background:#edf2f7;color:#4a5568}
  .ind-big{font-size:1.65rem;font-weight:800;color:#1a202c;line-height:1.15;font-variant-numeric:tabular-nums}
  .ind-big small{font-size:.8rem;font-weight:500;color:#5f6e84}
  .ind-vacio{font-size:.82rem;color:#64748b;font-style:italic;line-height:1.5}
  .ind-lf{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid #edf2f7;font-size:.83rem}
  .ind-lf:last-child{border-bottom:none}
  .ind-lf .ind-n{min-width:0;overflow:hidden;text-overflow:ellipsis}
  .ind-dots{display:inline-flex;gap:3px;vertical-align:middle}.ind-dot{width:10px;height:10px;border-radius:50%;background:#e2e8f0;display:inline-block}.ind-dot.on{background:#38a169}
  .ind-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
  .ind-tile{background:#f7fafc;border:1px solid #edf2f7;border-radius:8px;padding:10px 12px;min-width:0}
  .ind-tile .t{font-size:.76rem;color:#5f6e84;line-height:1.3}
  .ind-tile .v{font-size:1.35rem;font-weight:800;color:#1a202c;margin:3px 0 2px;font-variant-numeric:tabular-nums;line-height:1.15}
  .ind-tile .d{font-size:.74rem;line-height:1.35}
  .ind-leyenda{display:flex;flex-wrap:wrap;gap:12px;font-size:.74rem;color:#4a5568}
  .ind-leyenda i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;vertical-align:-1px}
  .ind-btn{font-size:.74rem;padding:3px 8px;border:1px solid #cbd5e0;border-radius:6px;background:#fff;color:#2d3748;cursor:pointer;white-space:nowrap;text-decoration:none;display:inline-block}
  .ind-btn:hover{background:#f7fafc}
  .ind-stack{display:flex;height:22px;border-radius:6px;overflow:hidden;gap:2px;font-size:.7rem}
  .ind-stack>div{display:flex;align-items:center;justify-content:center;white-space:nowrap;overflow:hidden;padding:0 4px}
  .ind-svg{width:100%;height:auto;display:block}
  @media(max-width:600px){.ind-grid{grid-template-columns:1fr}.ind-fila{grid-template-columns:minmax(70px,105px) minmax(0,1fr) auto}.ind-big{font-size:1.4rem}}
  `;
  document.head.appendChild(st);
})();

/* ---------- utilidades de dibujo ---------- */
function indEsc(t){ return String(t == null ? '' : t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
// Plata en corto y fácil de leer: "$48,2 M", "$850 mil", "$9.500".
function indM(v){
  v = Math.round(v || 0); const a = Math.abs(v), s = v < 0 ? '-' : '';
  if (a >= 1e6) return s + '$' + (a / 1e6).toLocaleString('es-CO', { maximumFractionDigits: a >= 1e8 ? 0 : 1 }) + ' M';
  if (a >= 1e4) return s + '$' + Math.round(a / 1e3).toLocaleString('es-CO') + ' mil';
  return s + '$' + a.toLocaleString('es-CO');
}
function indPill(txt, nivel){ return `<span class="ind-pill ind-${nivel || 'neu'}">${txt}</span>`; }
function indIcono(n, tam){ return (typeof ticon === 'function') ? ticon(n, { size: tam || 15, noMargin: true }) : ''; }
function indCard(o){
  return `<div class="ind-card${o.ancha ? ' ind-ancha' : ''}">
    <div class="ind-head"><div class="ind-q">${o.q}</div>${o.chip ? `<span class="ind-chip">${o.chip}</span>` : ''}</div>
    ${o.sub ? `<div class="ind-sub">${o.sub}</div>` : ''}
    <div>${o.cuerpo || ''}</div>
    ${o.hacer ? `<div class="ind-hacer">${indIcono('bulb')}<span>${o.hacer}</span></div>` : ''}
  </div>`;
}
// Filas de barras horizontales: [{nombre, valor, der, color, titulo}]
function indBarras(items){
  const max = Math.max(1, ...items.map(i => Math.abs(i.valor) || 0));
  return items.map(i => `<div class="ind-fila" ${i.titulo ? `title="${indEsc(i.titulo)}"` : ''}><span title="${indEsc(i.nombre)}">${indEsc(i.nombre)}</span>
    <div class="ind-pista"><div class="ind-barra" style="width:${Math.max(1, Math.round((Math.abs(i.valor) || 0) / max * 100))}%;background:${i.color || '#2b6cb0'};"></div></div>
    <span>${i.der || ''}</span></div>`).join('');
}
function indDiezPuntos(n){ let h = '<span class="ind-dots">'; for (let i = 0; i < 10; i++) h += `<span class="ind-dot${i < n ? ' on' : ''}"></span>`; return h + '</span>'; }
function indTile(t, v, d, colorD){ return `<div class="ind-tile"><div class="t">${t}</div><div class="v">${v}</div>${d ? `<div class="d" style="color:${colorD || '#5f6e84'};">${d}</div>` : ''}</div>`; }
// 12 columnas (una por mes) con una raya gris de referencia (año anterior). valores/ref: arrays de 12 (null = sin dato).
function indColumnasMeses(valores, ref, colorBarra){
  const W = 600, H = 170, base = 140, alto = 118, ancho = 30, paso = 48, x0 = 18;
  const max = Math.max(1, ...valores.map(v => v || 0), ...ref.map(v => v || 0));
  const L = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  let h = `<svg class="ind-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ventas por mes">`;
  h += `<line x1="8" x2="${W - 8}" y1="${base}" y2="${base}" stroke="#cbd5e0" stroke-width="1"/>`;
  for (let i = 0; i < 12; i++){
    const x = x0 + i * paso, v = valores[i], r = ref[i];
    const tip = `${L[i]}: ${v != null ? indM(v) : 'sin dato'}${r != null ? ' (año anterior: ' + indM(r) + ')' : ''}`;
    if (v != null && v > 0){ const hh = v / max * alto; h += `<rect x="${x}" y="${base - hh}" width="${ancho}" height="${hh}" rx="3" fill="${colorBarra || '#2b6cb0'}"><title>${tip}</title></rect>`; }
    else h += `<rect x="${x}" y="${base - 2}" width="${ancho}" height="2" fill="#e2e8f0"><title>${tip}</title></rect>`;
    if (r != null && r > 0){ const y = base - r / max * alto; h += `<line x1="${x - 4}" x2="${x + ancho + 4}" y1="${y}" y2="${y}" stroke="#4a5568" stroke-width="2.5" stroke-linecap="round"><title>${tip}</title></line>`; }
    h += `<text x="${x + ancho / 2}" y="${base + 16}" text-anchor="middle" font-size="12" fill="#718096">${L[i]}</text>`;
  }
  return h + '</svg>';
}
// Columnas dobles por mes (entró / salió).
function indColumnasDobles(a, b, colorA, colorB){
  const W = 600, H = 170, base = 140, alto = 118, paso = 48, x0 = 14, an = 15;
  const max = Math.max(1, ...a.map(v => v || 0), ...b.map(v => v || 0));
  const L = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  let h = `<svg class="ind-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Lo que entró y lo que salió cada mes">`;
  h += `<line x1="8" x2="${W - 8}" y1="${base}" y2="${base}" stroke="#cbd5e0" stroke-width="1"/>`;
  for (let i = 0; i < 12; i++){
    const x = x0 + i * paso;
    const tip = `${L[i]}: entró ${indM(a[i] || 0)} · salió ${indM(b[i] || 0)} · quedó ${indM((a[i] || 0) - (b[i] || 0))}`;
    const ha = (a[i] || 0) / max * alto, hb = (b[i] || 0) / max * alto;
    h += `<rect x="${x}" y="${base - ha}" width="${an}" height="${Math.max(ha, 1)}" rx="2" fill="${colorA}"><title>${tip}</title></rect>`;
    h += `<rect x="${x + an + 2}" y="${base - hb}" width="${an}" height="${Math.max(hb, 1)}" rx="2" fill="${colorB}"><title>${tip}</title></rect>`;
    h += `<text x="${x + an}" y="${base + 16}" text-anchor="middle" font-size="12" fill="#718096">${L[i]}</text>`;
  }
  return h + '</svg>';
}

/* ---------- datos ---------- */
const IND_DIA = 86400000;
function indFecha(s){ if (!s) return null; const t = String(s); const d = t.length <= 10 ? new Date(t + 'T00:00:00') : new Date(t); return isNaN(d) ? null : d; }
function indNombreLinea(l){ if (l === 'b2c') return 'Rompecabezas personalizados'; return (typeof NOMBRES_LINEA_PRODUCTO !== 'undefined' && NOMBRES_LINEA_PRODUCTO[l]) || l || 'Sin clasificar'; }
function indCliente(id){ return (db_clientes || []).find(c => c.id === id) || null; }
function indPedidosB2CAprobados(inicio, fin){
  return (typeof db_b2cPedidos !== 'undefined' ? db_b2cPedidos : []).filter(p => {
    if (p.estado !== 'aprobado') return false;
    const d = new Date(p.fechaAprobado || p.fecha);
    return !isNaN(d) && (!inicio || d >= inicio) && (!fin || d < fin);
  });
}

// Costo guardado de cada cotización de las 8 calculadoras (solo 3 números por cotización, para gastar poco internet).
let indCostosCalc = null, indCostosCalcCargando = null;
function indCargarCostosCalc(){
  if (indCostosCalc) return Promise.resolve(indCostosCalc);
  if (indCostosCalcCargando) return indCostosCalcCargando;
  indCostosCalcCargando = (async () => {
    const porOpp = {}, porOt = {};
    try {
      for (let d = 0; ; d += 1000){
        const { data, error } = await tacticalSupabase.from('cotizaciones_calculadoras')
          .select('opp_id,ot,v:resultado->precioVentaTotal,g:resultado->gananciaTotal,s:resultado->subtotal')
          .order('created_at').range(d, d + 999);
        if (error){ console.warn('Indicadores: no se pudieron leer los costos de las calculadoras', error); break; }
        (data || []).forEach(r => { const o = { precioVentaTotal: r.v, gananciaTotal: r.g, subtotal: r.s }; if (r.opp_id) porOpp[r.opp_id] = o; if (r.ot) porOt[r.ot] = o; });
        if (!data || data.length < 1000) break;
      }
    } catch (e) { console.warn('Indicadores: costos de calculadoras', e); }
    indCostosCalc = { porOpp, porOt };
    return indCostosCalc;
  })();
  return indCostosCalcCargando;
}
// Venta (sin IVA) y ganancia estimada de un resultado de calculadora. Ganancia = precio de venta - costo (antes de comisión y gastos fijos).
function indVentaYGanancia(res){
  if (!res) return null;
  const v = Number(res.precioVentaTotal) || 0; if (!v) return null;
  let g = res.gananciaTotal;
  if (g == null && res.subtotal != null) g = v - Number(res.subtotal);
  if (g == null || isNaN(Number(g))) return null;
  return { v, g: Number(g) };
}
// Partes de una venta ganada, cada una con su línea, su venta sin IVA y su ganancia (null = no hay costo guardado, ej. Producto libre).
function indPartesVenta(g){
  const costos = indCostosCalc || { porOpp: {}, porOt: {} };
  if (g.lineas && g.lineas.length){
    return g.lineas.map(l => {
      const r = indVentaYGanancia(l.resultado);
      const ln = lineaPorPalabraClave(l.linea, l.desc);
      return { linea: ln, venta: r ? r.v : (Number(l.monto) || 0) / 1.19, gan: r ? r.g : null, cantidad: Number(l.cantidad) || 0 };
    });
  }
  let res = g.cotResultado || null;
  if (!res){
    if (g.linea === 'cuadernos'){
      const c = (db_cotizaciones || []).find(c => c.idOpp === g.id) || (g.ot ? (db_cotizaciones || []).find(c => c.ot === g.ot) : null);
      res = c && c.resultado;
    } else res = costos.porOpp[g.id] || (g.ot ? costos.porOt[g.ot] : null);
  }
  const r = indVentaYGanancia(res);
  return [{ linea: lineaPorPalabraClave(g.linea, g.desc), venta: r ? r.v : montoNetoSinIva(g), gan: r ? r.g : null, cantidad: Number(g.cantidad) || 0 }];
}
function indNivelMargen(pct){ return pct >= 30 ? 'ok' : (pct >= 22 ? 'mid' : 'bad'); }

/* ---------- 1. ¿Qué producto me deja más plata? ---------- */
function indProductos(ctx){
  const por = {};
  ctx.ganadas.forEach(g => indPartesVenta(g).forEach(p => {
    if (ctx.linea && p.linea !== ctx.linea) return;
    const o = por[p.linea] = por[p.linea] || { venta: 0, gan: 0, sinCosto: 0 };
    if (p.gan != null){ o.venta += p.venta; o.gan += p.gan; } else o.sinCosto += p.venta;
  }));
  if (!ctx.linea || ctx.linea === 'rompecabezas'){
    const b2c = indPedidosB2CAprobados(ctx.inicio, ctx.fin).filter(p => !ctx.vend || (typeof rpMesComercialDe === 'function' ? rpMesComercialDe(p) : p.vendedor) === ctx.vend);
    const o = { venta: 0, gan: 0, sinCosto: 0 };
    b2c.forEach(p => { const c = typeof tacticalCostoPedidoRompecabezasB2C === 'function' ? tacticalCostoPedidoRompecabezasB2C(p) : null; if (c && (p.total || 0) > 0){ o.venta += p.total; o.gan += p.total - c.total; } else o.sinCosto += p.total || 0; });
    if (o.venta > 0) o.gan -= indPautaB2CPeriodo(ctx);   // la pauta de Meta también es costo de vender personalizados
    if (o.venta > 0 || o.sinCosto > 0) por.b2c = o;
  }
  const conCosto = Object.keys(por).filter(l => por[l].venta > 0).sort((a, b) => por[b].gan - por[a].gan);
  const sinCosto = Object.keys(por).filter(l => por[l].sinCosto > 0);
  let cuerpo;
  if (!conCosto.length) cuerpo = '<div class="ind-vacio">Todavía no hay ventas aprobadas con costo guardado en este periodo.</div>';
  else {
    cuerpo = indBarras(conCosto.map(l => {
      const pct = Math.round(por[l].gan / por[l].venta * 100);
      return { nombre: indNombreLinea(l), valor: por[l].gan, color: '#2b6cb0', titulo: `Vendiste ${indM(por[l].venta)} sin IVA y te quedaron ${indM(por[l].gan)}`, der: `<span style="color:#4a5568;margin-right:6px;">${indM(por[l].gan)}</span>${indPill('$' + pct + ' de $100', indNivelMargen(pct))}` };
    }));
  }
  if (sinCosto.length){
    cuerpo += `<div class="ind-sub" style="margin-top:8px;">Sin costo guardado (no se puede saber cuánto dejan): ${sinCosto.map(l => `${indEsc(indNombreLinea(l))} ${indM(por[l].sinCosto)}`).join(' · ')}.</div>`;
  }
  let hacer = '';
  const relevantes = conCosto.filter(l => por[l].venta >= 0.05 * conCosto.reduce((s, x) => s + por[x].venta, 0));
  if (relevantes.length >= 2){
    const pct = l => por[l].gan / por[l].venta;
    const mejor = relevantes.slice().sort((a, b) => pct(b) - pct(a))[0], peor = relevantes.slice().sort((a, b) => pct(a) - pct(b))[0];
    hacer = `<strong>${indEsc(indNombreLinea(mejor))}</strong> es la que más deja por cada venta: vale la pena empujarla. <strong>${indEsc(indNombreLinea(peor))}</strong> es la que menos deja: revisa precio, proveedor o desperdicio.`;
  } else if (relevantes.length === 1) hacer = `Por ahora casi todo lo que tiene costo guardado es ${indEsc(indNombreLinea(relevantes[0]))}.`;
  if (por.b2c && por.b2c.venta > 0) hacer += (hacer ? ' ' : '') + 'El costo de los rompecabezas personalizados es estimado con los valores del Panel de Precios (plotter, base, corte, limpieza, diseño, empaque y tiempo del comercial).';
  return indCard({ q: '¿Qué producto me deja más plata?', chip: 'Periodo elegido',
    sub: 'Barra = lo que te quedó (venta sin IVA menos el costo de la cotización). El número de la derecha: de cada $100 vendidos, cuántos quedan antes de comisión y gastos fijos (arriendo, nómina...).',
    cuerpo, hacer });
}

/* ---------- 1b. ¿Cuánto me deja cada rompecabezas personalizado? ---------- */
// Gastos MENSUALES de la línea en el periodo: pauta de Meta + el % del costo de la comercial (cubre también a quienes no compran).
// $/mes x meses, contando solo desde el primer pedido personalizado que tiene el ERP y hasta hoy.
function indMesesB2CPeriodo(ctx){
  const fechas = (typeof db_b2cPedidos !== 'undefined' ? db_b2cPedidos : []).filter(p => p.estado === 'aprobado').map(p => new Date(p.fechaAprobado || p.fecha)).filter(d => !isNaN(d));
  if (!fechas.length) return 0;
  const primero = new Date(Math.min(...fechas));
  const desde = new Date(Math.max(primero, ctx.inicio || primero)), hasta = new Date(Math.min(Date.now(), ctx.fin ? ctx.fin.getTime() : Date.now()));
  return Math.max(0, (hasta - desde) / (IND_DIA * 30.44));
}
function indGastosMesB2C(){
  if (typeof PRECIOS_B2C === 'undefined') return { pauta: 0, comercial: 0 };
  return { pauta: PRECIOS_B2C.b2cPautaMes || 0, comercial: (PRECIOS_B2C.b2cComercialSueldoMes || 0) * (PRECIOS_B2C.b2cComercialPct || 0) / 100 };
}
function indPautaB2CPeriodo(ctx){ const g = indGastosMesB2C(); return (g.pauta + g.comercial) * indMesesB2CPeriodo(ctx); }
function indRompecabezasPersonalizados(ctx){
  if (typeof tacticalCostoUnidadRompecabezasB2C !== 'function') return '';
  const peds = indPedidosB2CAprobados(ctx.inicio, ctx.fin).filter(p => !ctx.vend || (typeof rpMesComercialDe === 'function' ? rpMesComercialDe(p) : p.vendedor) === ctx.vend);
  const porTam = {}; let venta = 0, costo = 0;
  const comercial = PRECIOS_B2C.b2cComercialMinPedido * PRECIOS_B2C.b2cComercialMinuto;
  peds.forEach(p => {
    const items = p.items || []; const nUnd = items.reduce((s, it) => s + Math.max(1, Number(it.cantidad) || 1), 0) || 1;
    items.forEach(it => {
      const n = Math.max(1, Number(it.cantidad) || 1);
      const c = tacticalCostoUnidadRompecabezasB2C(it.fichas, it.medida);
      const k = (it.fichas || '?') + ' fichas · ' + (it.medida || '?') + ' cm';
      const o = porTam[k] = porTam[k] || { und: 0, venta: 0, costo: 0, det: c, fichas: Number(it.fichas) || 0 };
      const v = Number(it.total) || (Number(it.precioUnitario) || 0) * n;
      const cs = (c.total - c.diseno) * n + c.diseno + comercial * n / nUnd;
      o.und += n; o.venta += v; o.costo += cs; venta += v; costo += cs;
    });
  });
  const ks = Object.keys(porTam).filter(k => porTam[k].venta > 0).sort((a, b) => porTam[b].venta - porTam[a].venta);
  if (!ks.length) return indCard({ q: '¿Cuánto me deja cada rompecabezas personalizado?', chip: 'Periodo elegido', cuerpo: '<div class="ind-vacio">No hay pedidos personalizados aprobados en este periodo.</div>' });
  const pctT = venta ? Math.round((venta - costo) / venta * 100) : 0;
  const pauta = indPautaB2CPeriodo(ctx), pctP = venta ? Math.round((venta - costo - pauta) / venta * 100) : 0;
  let cuerpo = `<div class="ind-tiles" style="margin-bottom:10px;">
      ${indTile('Vendiste', indM(venta), peds.length + (peds.length === 1 ? ' pedido' : ' pedidos'))}
      ${indTile('Te queda antes de pauta', indM(venta - costo), '$' + pctT + ' de cada $100', '#5f6e84')}
      ${pauta ? indTile('Te queda después de pauta y comercial', indM(venta - costo - pauta), '$' + pctP + ' de cada $100 · pauta ' + indM(indGastosMesB2C().pauta * indMesesB2CPeriodo(ctx)) + ' · comercial ' + indM(indGastosMesB2C().comercial * indMesesB2CPeriodo(ctx)), pctP >= 30 ? '#276738' : (pctP >= 15 ? '#8a5a00' : '#a61b1b')) : ''}
    </div>`;
  cuerpo += indBarras(ks.slice(0, 8).map(k => { const o = porTam[k]; const pct = Math.round((o.venta - o.costo) / o.venta * 100);
    return { nombre: k, valor: o.venta - o.costo, color: '#805ad5', titulo: `${o.und} und · precio prom. ${indM(o.venta / o.und)} · costo prom. ${indM(o.costo / o.und)}`, der: `<span style="color:#4a5568;margin-right:6px;">${o.und} und</span>${indPill('$' + pct + ' de $100', indNivelMargen(pct))}` }; }));
  // de qué está hecho el costo del tamaño que más se vende
  const top = porTam[ks[0]].det, partes = [['Plotter', top.impresion], ['Base', top.base], ['Corte', top.corte], ['Limpieza', top.limpieza], ['Diseño', top.diseno], ['Bolsa, caja y moño', top.empaque]];
  const tot = partes.reduce((s, x) => s + x[1], 0) || 1;
  const colores = ['#2b6cb0', '#3182ce', '#805ad5', '#38a169', '#d69e2e', '#dd6b20'];
  cuerpo += `<div class="ind-sub" style="margin:10px 0 4px;">Así se reparte el costo de uno de ${indEsc(ks[0])} (${indM(top.total)} por unidad):</div><div class="ind-stack">` +
    partes.map((x, i) => `<div style="flex:${Math.max(6, Math.round(x[1] / tot * 100))};background:${colores[i]};color:#fff;" title="${x[0]}: ${indM(x[1])}">${x[0]} ${indM(x[1])}</div>`).join('') + '</div>';
  const flojo = ks.filter(k => (porTam[k].venta - porTam[k].costo) / porTam[k].venta < 0.22)[0];
  const pautaPorPedido = peds.length && pauta ? pauta / peds.length : 0;
  const hacer = (pautaPorPedido ? `Cada pedido cargó en promedio ${indM(pautaPorPedido)} de pauta y tiempo comercial: vender más pedidos con la misma pauta y la misma comercial es lo que más sube la ganancia. ` : '') +
    (flojo ? `El de <strong>${indEsc(flojo)}</strong> deja poco: revisa su precio o el tiempo de corte y limpieza.` : 'Los costos se ajustan en Panel de Precios → Rompecabezas personalizados.');
  return indCard({ q: '¿Cuánto me deja cada rompecabezas personalizado?', chip: 'Periodo elegido',
    sub: 'Precio cobrado menos el costo estimado de cada tamaño: plotter (impresión y laminado), base de poliestireno, corte láser, limpieza (tiempo + alcohol y trapos), diseño, bolsa + caja + moño. Luego se restan los gastos mensuales de la línea: la pauta de Meta y el % del costo de la comercial (también atiende a quienes no compran). Sin luz, arriendo ni depreciación.', cuerpo, hacer });
}

/* ---------- 2. ¿Qué clientes me dejan más plata? ---------- */
function indClientesRentables(ctx){
  const por = {};
  ctx.ganadas.forEach(g => {
    if (!g.idCli) return;
    indPartesVenta(g).forEach(p => {
      if (p.gan == null) return;
      if (ctx.linea && p.linea !== ctx.linea) return;
      const o = por[g.idCli] = por[g.idCli] || { venta: 0, gan: 0, n: 0 };
      o.venta += p.venta; o.gan += p.gan;
    });
    if (por[g.idCli]) por[g.idCli].n++;
  });
  const ids = Object.keys(por).filter(id => por[id].venta > 0);
  if (!ids.length) return indCard({ q: '¿Qué clientes me dejan más plata?', chip: 'Periodo elegido', cuerpo: '<div class="ind-vacio">Sin ventas con costo guardado en este periodo.</div>' });
  const nombre = id => { const c = indCliente(id); return c ? c.empresa : 'Cliente eliminado'; };
  const top = ids.slice().sort((a, b) => por[b].gan - por[a].gan).slice(0, 6);
  let cuerpo = indBarras(top.map(id => { const pct = Math.round(por[id].gan / por[id].venta * 100); return { nombre: nombre(id), valor: por[id].gan, color: '#2f855a', titulo: `${por[id].n} venta(s): vendiste ${indM(por[id].venta)} sin IVA`, der: `<span style="color:#4a5568;margin-right:6px;">${indM(por[id].gan)}</span>${indPill('$' + pct + ' de $100', indNivelMargen(pct))}` }; }));
  const totalV = ids.reduce((s, id) => s + por[id].venta, 0);
  const flojos = ids.filter(id => por[id].venta >= totalV * 0.03 && por[id].gan / por[id].venta < 0.22).sort((a, b) => por[a].gan / por[a].venta - por[b].gan / por[b].venta).slice(0, 3);
  if (flojos.length){
    cuerpo += `<div class="ind-sub" style="margin:10px 0 2px;">Compran, pero te dejan poco:</div>` + flojos.map(id => `<div class="ind-lf"><span class="ind-n">${indEsc(nombre(id))}</span>${indPill('$' + Math.round(por[id].gan / por[id].venta * 100) + ' de $100', 'bad')}</div>`).join('');
  }
  const hacer = flojos.length ? `Con <strong>${indEsc(nombre(flojos[0]))}</strong> revisa precios en la próxima cotización: compra, pero el margen es bajo.` : `Cuida a <strong>${indEsc(nombre(top[0]))}</strong>: es el cliente que más plata te deja en este periodo.`;
  return indCard({ q: '¿Qué clientes me dejan más plata?', chip: 'Periodo elegido', sub: 'No es quién compra más, sino quién deja más ganancia (venta sin IVA menos costo).', cuerpo, hacer });
}

/* ---------- 3. ¿Cuánto me quedó cada mes? ---------- */
function indCajaMeses(ctx){
  const Y = ctx.anio, hoy = new Date();
  const entro = Array(12).fill(0), salio = Array(12).fill(0);
  (db_ingresos || []).forEach(i => { const d = indFecha(i.fecha); if (d && d.getFullYear() === Y) entro[d.getMonth()] += i.valor || 0; });
  (db_egresos || []).forEach(e => { const d = indFecha(e.fecha); if (d && d.getFullYear() === Y) salio[d.getMonth()] += e.monto || 0; });
  const hayDatos = entro.some(v => v) || salio.some(v => v);
  if (!hayDatos) return indCard({ q: '¿Cuánto me quedó cada mes?', chip: 'Año ' + Y, ancha: true, cuerpo: '<div class="ind-vacio">No hay cobros ni pagos registrados en Contabilidad para este año.</div>' });
  const mesRef = Y === hoy.getFullYear() ? hoy.getMonth() : 11;
  const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  const quedo = entro[mesRef] - salio[mesRef];
  // ganancia estimada del mes: lo facturado sin IVA x lo que deja en promedio cada venta - gastos fijos configurados
  let facturado = 0;
  (db_docventa || []).forEach(d => { const f = indFecha(d.fecha); if (f && f.getFullYear() === Y && f.getMonth() === mesRef) facturado += d.valorBruto || 0; });
  (typeof db_notasCredito !== 'undefined' ? db_notasCredito : []).forEach(n => { const f = indFecha(n.fecha); if (f && f.getFullYear() === Y && f.getMonth() === mesRef) facturado -= n.valorBruto || 0; });
  let sv = 0, sg = 0;
  (db_historial_cierres || []).filter(h => h.estado === 'ganado').forEach(g => indPartesVenta(g).forEach(p => { if (p.gan != null){ sv += p.venta; sg += p.gan; } }));
  const margen = sv > 0 ? sg / sv : null;
  const fijos = (typeof db_gastosFijos !== 'undefined' ? db_gastosFijos : []).reduce((s, g) => s + (g.monto || 0), 0);
  const ganEst = margen != null ? facturado * margen - fijos : null;
  const tiles = `<div class="ind-tiles" style="margin-bottom:10px;">
    ${indTile('Entró en ' + MESES[mesRef] + ' (te pagaron)', indM(entro[mesRef]))}
    ${indTile('Salió en ' + MESES[mesRef] + ' (pagaste)', indM(salio[mesRef]))}
    ${indTile('Quedó en caja', indM(quedo), quedo >= 0 ? 'Entró más de lo que salió' : 'Salió más de lo que entró', quedo >= 0 ? '#276738' : '#a61b1b')}
    ${ganEst != null ? indTile('Ganancia estimada del mes', indM(ganEst), `Facturaste ${indM(facturado)} sin IVA; de cada $100 quedan ~$${Math.round(margen * 100)}, menos ${indM(fijos)} de gastos fijos`, ganEst >= 0 ? '#276738' : '#a61b1b') : ''}
  </div>`;
  const cuerpo = tiles + `<div class="ind-leyenda" style="margin-bottom:4px;"><span><i style="background:#38a169"></i>Entró (cobros)</span><span><i style="background:#e53e3e"></i>Salió (pagos)</span></div>` + indColumnasDobles(entro, salio, '#38a169', '#e53e3e');
  const malos = entro.map((v, i) => v - salio[i]).map((v, i) => ({ v, i })).filter(x => x.i <= mesRef && x.v < 0);
  const hacer = malos.length ? `En ${malos.map(x => MESES[x.i]).join(', ')} salió más plata de la que entró. Mira en Contabilidad qué pagos grandes hubo esos meses y si coincide con cartera sin cobrar.` : 'Todos los meses del año entró más de lo que salió. Sigue vigilando la cartera para que no se frene la caja.';
  return indCard({ q: '¿Cuánto me quedó cada mes?', chip: 'Año ' + Y, ancha: true,
    sub: '"Entró" es lo que los clientes te pagaron; "salió" es lo que pagaste (proveedores, nómina, arriendo...). Es la plata real que se movió, no lo facturado.', cuerpo, hacer });
}

/* ---------- 4. ¿Quién me paga tarde? ---------- */
function indCartera(){
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const hace365 = new Date(hoy.getTime() - 365 * IND_DIA);
  const pagosDe = id => (db_ingresos || []).filter(i => i.idDocVenta === id || (i.idsDocVenta || []).includes(id));
  const porCli = {}; let sumDias = 0, sumPeso = 0;
  const tramos = [0, 0, 0, 0]; let vencido = 0;
  (db_docventa || []).forEach(d => {
    const fd = indFecha(d.fecha); if (!fd) return;
    const valor = d.totalCobrar || d.totalDocumento || 0; if (valor <= 0) return;
    const o = porCli[d.idCli] = porCli[d.idCli] || { dias: 0, peso: 0, saldo: 0, vencido: 0 };
    if ((d.saldoPendiente || 0) <= 1){
      if (fd < hace365) return;
      const fechas = pagosDe(d.id).map(i => indFecha(i.fecha)).filter(Boolean);
      if (!fechas.length) return;
      const ult = new Date(Math.max(...fechas));
      const dias = Math.max(0, Math.round((ult - fd) / IND_DIA));
      o.dias += dias * valor; o.peso += valor; sumDias += dias * valor; sumPeso += valor;
    } else {
      const edad = Math.round((hoy - fd) / IND_DIA);
      tramos[edad <= 30 ? 0 : edad <= 60 ? 1 : edad <= 90 ? 2 : 3] += d.saldoPendiente;
      o.saldo += d.saldoPendiente;
      const fv = indFecha(d.fechaVencimiento);
      if (fv && fv < hoy){ o.vencido += d.saldoPendiente; vencido += d.saldoPendiente; }
      // lo pendiente también cuenta en el promedio con los días que lleva
      o.dias += edad * d.saldoPendiente; o.peso += d.saldoPendiente;
    }
  });
  const dso = sumPeso ? Math.round(sumDias / sumPeso) : null;
  const totalPend = tramos.reduce((s, v) => s + v, 0);
  const ids = Object.keys(porCli).filter(id => porCli[id].peso > 0 && indCliente(id));
  const lista = ids.map(id => ({ id, cli: indCliente(id), dias: Math.round(porCli[id].dias / porCli[id].peso), saldo: porCli[id].saldo, vencido: porCli[id].vencido }))
    .sort((a, b) => (b.vencido - a.vencido) || (b.dias - a.dias)).slice(0, 7);
  const nivel = d => d <= 30 ? 'ok' : (d <= 60 ? 'mid' : 'bad');
  const etiqueta = d => d <= 30 ? 'al día' : (d <= 60 ? 'recordar' : 'pedir anticipo');
  let cuerpo = `<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-end;margin-bottom:8px;">
      <div><div class="ind-big">${dso != null ? dso + ' días' : '—'}</div><div class="ind-sub">tardan en promedio en pagarte (último año)</div></div>
      <div><div class="ind-big" style="color:${vencido > 0 ? '#a61b1b' : '#276738'};">${indM(vencido)}</div><div class="ind-sub">te deben y ya se venció</div></div>
    </div>`;
  if (totalPend > 0){
    const pct = v => Math.max(v > 0 ? 8 : 0, Math.round(v / totalPend * 100));
    const cols = [['#e6f4ea', '#276738', 'Hasta 1 mes'], ['#fef3c7', '#8a5a00', '1 a 2 meses'], ['#fde2cc', '#9a4a00', '2 a 3 meses'], ['#fde8e8', '#a61b1b', 'Más de 3 meses']];
    cuerpo += `<div class="ind-sub" style="margin-bottom:4px;">Lo que te deben (${indM(totalPend)}), según cuánto hace que se facturó:</div><div class="ind-stack">` +
      tramos.map((v, i) => v > 0 ? `<div style="flex:${pct(v)};background:${cols[i][0]};color:${cols[i][1]};" title="${cols[i][2]}: ${indM(v)}">${cols[i][2]} · ${indM(v)}</div>` : '').join('') + '</div>';
  }
  if (lista.length){
    cuerpo += '<div style="margin-top:10px;">' + lista.map(x => `<div class="ind-lf"><span class="ind-n">${indEsc(x.cli.empresa)}${x.saldo > 0 ? ` <span style="color:#64748b;font-size:.76rem;">· debe ${indM(x.saldo)}</span>` : ''}</span>${indPill(x.dias + ' días · ' + etiqueta(x.dias), nivel(x.dias))}</div>`).join('') + '</div>';
  } else cuerpo += '<div class="ind-vacio">Todavía no hay facturas pagadas para calcular cuánto tardan los clientes.</div>';
  const peor = lista.find(x => x.dias > 60);
  const hacer = peor ? `<strong>${indEsc(peor.cli.empresa)}</strong> tarda ${peor.dias} días en pagar: en el próximo pedido pide anticipo o un plazo más corto.` : (vencido > 0 ? 'Hay plata vencida: que la asistente llame esta semana empezando por los montos más grandes.' : 'Tus clientes pagan a tiempo. Lo sano es que tarden menos de 30 días.');
  return indCard({ q: '¿Quién me paga tarde?', chip: 'Hoy', sub: 'Días desde la factura hasta el pago. Verde: menos de 30 días. Amarillo: 1 a 2 meses. Rojo: más de 2 meses.', cuerpo, hacer });
}

/* ---------- 5. ¿Cuándo se vende más en el año? ---------- */
function indEstacionalidad(ctx){
  const Y = ctx.anio, hoy = new Date();
  const ventaMes = (a, m) => { const t = thIngresosPeriodo(a, m, m, 'tactical'), p = thIngresosPeriodo(a, m, m, 'personalizado'); return (t == null && p == null) ? null : (t || 0) + (p || 0); };
  const v = [], r = [];
  for (let m = 1; m <= 12; m++){ v.push(ventaMes(Y, m)); r.push(ventaMes(Y - 1, m)); }
  if (!v.some(x => x) && !r.some(x => x)) return indCard({ q: '¿Cuándo se vende más en el año?', chip: 'Año ' + Y, ancha: true, cuerpo: '<div class="ind-vacio">No hay ventas por mes cargadas para este año.</div>' });
  const mesFin = Y === hoy.getFullYear() ? hoy.getMonth() + 1 : 12;
  let a = 0, b = 0;
  for (let m = 0; m < mesFin; m++){ if (v[m] != null && r[m] != null){ a += v[m]; b += r[m]; } }
  const cambio = b > 0 ? Math.round((a / b - 1) * 100) : null;
  // meses fuertes: promedio de los años con dato (hasta 5 años atrás)
  const prom = [];
  for (let m = 1; m <= 12; m++){ let s = 0, n = 0; for (let y = Y - 5; y <= Y - 1; y++){ const x = ventaMes(y, m); if (x){ s += x; n++; } } prom.push(n ? s / n : 0); }
  const L = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  const fuertes = prom.map((x, i) => ({ x, i })).filter(o => o.x > 0).sort((p, q) => q.x - p.x).slice(0, 2);
  const cuerpo = `<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-end;margin-bottom:6px;">
      <div><div class="ind-big">${indM(a)}</div><div class="ind-sub">vendido ${mesFin < 12 ? 'de enero a ' + L[mesFin - 1] : 'en el año'} ${Y}</div></div>
      ${cambio != null ? `<div>${indPill((cambio >= 0 ? '+' : '') + cambio + '% contra ' + (Y - 1) + (mesFin < 12 ? ' (mismos meses)' : ''), cambio >= 5 ? 'ok' : (cambio >= -5 ? 'mid' : 'bad'))}</div>` : ''}
    </div>
    <div class="ind-leyenda" style="margin-bottom:2px;"><span><i style="background:#2b6cb0"></i>${Y}</span><span><i style="background:#4a5568;height:3px;vertical-align:3px;"></i>${Y - 1} (raya)</span></div>` + indColumnasMeses(v, r, '#2b6cb0');
  const hacer = fuertes.length ? `Tus meses fuertes suelen ser <strong>${fuertes.map(o => L[o.i]).join(' y ')}</strong>: compra papel y prepara campañas un mes antes (${fuertes.map(o => L[(o.i + 11) % 12]).join(' y ')}).` : '';
  return indCard({ q: '¿Cuándo se vende más en el año?', chip: 'Año ' + Y + ' contra ' + (Y - 1), ancha: true,
    sub: 'Facturado por mes (Tactical + personalizados). La barra es este año; la raya gris es el mismo mes del año anterior: si la barra pasa la raya, vendiste más.', cuerpo, hacer });
}

/* ---------- 6 y 7. Clientes: vuelven a comprar / a quién llamar ---------- */
// Une las ventas por cliente de SIIGO (años cerrados) con lo vendido en el ERP (por NIT o por nombre).
function indComprasPorCliente(){
  const norm = s => (typeof thNormalizarNombre === 'function' ? thNormalizarNombre(s) : String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
  const hist = typeof db_historicoVentasCliente !== 'undefined' ? db_historicoVentasCliente : [];
  const maxSiigo = hist.reduce((m, r) => Math.max(m, r.anio || 0), 0);
  const mapa = {}, porNombre = {};
  const clave = (nit, nombre) => { const n = String(nit || '').replace(/[^0-9]/g, ''); return n.length >= 6 ? 'n' + n.slice(0, 9) : 'm' + norm(nombre); };
  hist.forEach(r => {
    const k = clave(r.nit, r.nombreCliente);
    porNombre[norm(r.nombreCliente)] = k;
    const o = mapa[k] = mapa[k] || { nombre: r.nombreCliente, cli: null, anios: {}, ultima: null, lineas: {} };
    o.anios[r.anio] = (o.anios[r.anio] || 0) + (r.valor || 0);
    const fin = new Date(r.anio, 11, 31); if (!o.ultima || fin > o.ultima){ o.ultima = fin; o.ultimaSoloAnio = true; }
  });
  (db_historial_cierres || []).filter(h => h.estado === 'ganado' && h.idCli).forEach(g => {
    const cli = indCliente(g.idCli); if (!cli) return;
    const f = fechaDeRegistro(g); if (!f) return;
    const nitK = clave(cli.identificacion, ''), nomK = porNombre[norm(cli.empresa)];
    const k = (nitK[0] === 'n' && mapa[nitK]) ? nitK : (nomK || (nitK[0] === 'n' ? nitK : 'm' + norm(cli.empresa)));
    const o = mapa[k] = mapa[k] || { nombre: cli.empresa, cli: null, anios: {}, ultima: null, lineas: {} };
    o.cli = cli; o.nombre = cli.empresa;
    const y = f.getFullYear();
    if (y > maxSiigo) o.anios[y] = (o.anios[y] || 0) + montoNetoSinIva(g);
    else o.anios[y] = o.anios[y] || 0.0001;   // ya está en SIIGO: solo marca que compró ese año
    if (!o.ultima || f > o.ultima){ o.ultima = f; o.ultimaSoloAnio = false; }
    indPartesVenta(g).forEach(p => { o.lineas[p.linea] = (o.lineas[p.linea] || 0) + p.venta; });
  });
  // los clientes del CRM que salen en SIIGO por nombre, enlazados para el botón de WhatsApp
  Object.values(mapa).forEach(o => { if (!o.cli && typeof thBuscarClienteCrm === 'function') o.cli = thBuscarClienteCrm(o.nombre); });
  return mapa;
}
function indRecompra(ctx, mapa){
  const Y = ctx.anio, cur = new Date().getFullYear();
  const clientes = Object.values(mapa);
  const compro = (o, y) => (o.anios[y] || 0) > 0;
  const base = clientes.filter(o => compro(o, Y - 1));
  const volvieron = base.filter(o => compro(o, Y));
  const deY = clientes.filter(o => compro(o, Y));
  const nuevos = deY.filter(o => !Object.keys(o.anios).some(a => +a < Y && o.anios[a] > 0));
  const recurrentes = deY.length - nuevos.length;
  const vNuevos = nuevos.reduce((s, o) => s + (o.anios[Y] || 0), 0), vRec = deY.reduce((s, o) => s + (o.anios[Y] || 0), 0) - vNuevos;
  if (!base.length && !deY.length) return indCard({ q: '¿Mis clientes vuelven a comprar?', chip: 'Año ' + Y, cuerpo: '<div class="ind-vacio">No hay ventas por cliente para estos años.</div>' });
  const de10 = base.length ? Math.round(volvieron.length / base.length * 10) : 0;
  // 4 años: nuevos vs recurrentes (cantidad de clientes)
  const anios = [Y - 3, Y - 2, Y - 1, Y];
  const filas = anios.map(y => { const c = clientes.filter(o => compro(o, y)); const n = c.filter(o => !Object.keys(o.anios).some(a => +a < y && o.anios[a] > 0)).length; return { y, n, r: c.length - n }; }).filter(f => f.n + f.r > 0);
  const maxC = Math.max(1, ...filas.map(f => f.n + f.r));
  const barrasAnios = filas.map(f => `<div class="ind-fila"><span>${f.y}${f.y === cur ? ' (en curso)' : ''}</span><div style="display:flex;height:12px;gap:2px;"><div style="width:${f.r / maxC * 100}%;background:#2b6cb0;border-radius:2px;" title="${f.r} recurrentes"></div><div style="width:${f.n / maxC * 100}%;background:#ed8936;border-radius:2px;" title="${f.n} nuevos"></div></div><span style="font-size:.76rem;color:#4a5568;">${f.r} + ${f.n}</span></div>`).join('');
  const cuerpo = (base.length ? `<div style="margin-bottom:8px;"><div class="ind-big">${de10} de cada 10 <small>clientes de ${Y - 1} ya volvieron a comprar en ${Y}${Y === cur ? ' (el año va en curso)' : ''}</small></div><div style="margin-top:6px;">${indDiezPuntos(de10)}</div></div>` : '') +
    `<div class="ind-tiles" style="margin:6px 0 10px;">${indTile('Clientes nuevos en ' + Y, nuevos.length, indM(vNuevos) + ' en ventas')}${indTile('Clientes que repiten en ' + Y, recurrentes, indM(vRec) + ' en ventas')}</div>
    <div class="ind-leyenda" style="margin-bottom:2px;"><span><i style="background:#2b6cb0"></i>Repiten</span><span><i style="background:#ed8936"></i>Nuevos</span></div>` + barrasAnios;
  const hacer = de10 <= 4 ? 'Menos de la mitad vuelve a comprar: la lista de "¿A qué clientes vuelvo a llamar?" es la tarea más rentable para la gerente comercial.' : 'Buena fidelidad: más de la mitad vuelve. Mantén el contacto con un mensaje cada 2-3 meses.';
  return indCard({ q: '¿Mis clientes vuelven a comprar?', chip: 'Año ' + Y, sub: 'Cuenta clientes (no plata). Usa las ventas por cliente de SIIGO de años anteriores y las ventas aprobadas en el ERP.', cuerpo, hacer });
}
function indWhatsAppUrl(tel){
  let d = String(tel || '').replace(/\D/g, ''); if (!d) return '';
  if (d.length === 10) d = '57' + d;
  return 'https://wa.me/' + d;
}
function indDormidos(mapa){
  const hoy = new Date();
  const lista = Object.values(mapa).map(o => {
    const total = Object.values(o.anios).reduce((s, v) => s + v, 0);
    return { ...o, total, dias: o.ultima ? Math.round((hoy - o.ultima) / IND_DIA) : 9999 };
  }).filter(o => o.dias >= 180 && o.total > 0).sort((a, b) => b.total - a.total).slice(0, 8);
  if (!lista.length) return indCard({ q: '¿A qué clientes vuelvo a llamar?', chip: 'Hoy', cuerpo: '<div class="ind-vacio">No hay clientes importantes sin comprar en los últimos 6 meses.</div>' });
  const cuerpo = lista.map(o => {
    const cuando = o.ultimaSoloAnio ? 'última compra en ' + o.ultima.getFullYear() : 'hace ' + Math.round(o.dias / 30) + ' meses';
    const linea = Object.keys(o.lineas || {}).sort((a, b) => o.lineas[b] - o.lineas[a])[0];
    const wa = o.cli && indWhatsAppUrl(o.cli.wp);
    return `<div class="ind-lf"><span class="ind-n"><strong>${indEsc(o.nombre)}</strong><br><span style="color:#64748b;font-size:.76rem;">compró ${indM(o.total)} · ${cuando}${linea ? ' · ' + indEsc(indNombreLinea(linea)) : ''}</span></span>
      <span style="display:flex;gap:4px;flex-shrink:0;">${wa ? `<a class="ind-btn" href="${wa}" target="_blank" rel="noopener">${indIcono('messageCircle', 13)} WhatsApp</a>` : ''}${o.cli ? `<button type="button" class="ind-btn" onclick="radarIrACliente('${o.cli.id}')">Ver</button>` : ''}</span></div>`;
  }).join('');
  return indCard({ q: '¿A qué clientes vuelvo a llamar?', chip: 'Hoy', sub: 'Compraron bien antes y llevan más de 6 meses sin comprar. Ordenados por cuánto han comprado en total.', cuerpo,
    hacer: 'Escríbeles con una novedad o una idea de producto para su temporada. Empieza por los de arriba: son los que más compraban.' });
}

/* ---------- 8. ¿Cuánto vale cada venta? ---------- */
function indTicket(ctx){
  const por = {};
  ctx.ganadas.forEach(g => {
    const partes = indPartesVenta(g);
    const lineas = [...new Set(partes.map(p => p.linea))];
    lineas.forEach(l => { if (ctx.linea && l !== ctx.linea) return; const o = por[l] = por[l] || { s: 0, n: 0 }; o.s += partes.filter(p => p.linea === l).reduce((s, p) => s + p.venta, 0); o.n++; });
  });
  const b2c = indPedidosB2CAprobados(ctx.inicio, ctx.fin);
  const emp = ctx.ganadas.filter(g => { const c = indCliente(g.idCli); return !c || c.tipo !== 'personalizado'; });
  const tEmp = emp.length ? emp.reduce((s, g) => s + montoNetoSinIva(g), 0) / emp.length : null;
  const tB2c = b2c.length ? b2c.reduce((s, p) => s + (p.total || 0), 0) / b2c.length : null;
  const ls = Object.keys(por).filter(l => por[l].n).sort((a, b) => por[b].s / por[b].n - por[a].s / por[a].n);
  let cuerpo = `<div class="ind-tiles" style="margin-bottom:10px;">${indTile('Venta promedio a empresas', tEmp != null ? indM(tEmp) : '—', emp.length + ' ventas, sin IVA')}${indTile('Pedido promedio personalizado', tB2c != null ? indM(tB2c) : '—', b2c.length + (b2c.length === 1 ? ' pedido' : ' pedidos') + ' de rompecabezas')}</div>`;
  cuerpo += ls.length ? indBarras(ls.map(l => ({ nombre: indNombreLinea(l), valor: por[l].s / por[l].n, color: '#805ad5', der: `<span style="color:#4a5568;">${indM(por[l].s / por[l].n)}</span> <span style="color:#94a3b8;font-size:.74rem;">(${por[l].n})</span>` }))) : '<div class="ind-vacio">Sin ventas aprobadas en este periodo.</div>';
  const hacer = ls.length ? `Las ventas de <strong>${indEsc(indNombreLinea(ls[0]))}</strong> son las más grandes. Para subir el promedio en las demás, ofrece un complemento (empaque, segunda referencia, kit).` : '';
  return indCard({ q: '¿Cuánto vale cada venta?', chip: 'Periodo elegido', sub: 'Promedio de cada venta aprobada, sin IVA. Entre paréntesis, cuántas ventas hubo.', cuerpo, hacer });
}

/* ---------- 9. ¿De cada 10 cotizaciones, cuántas ganas? ---------- */
function indCierre(ctx){
  const cerr = ctx.historialF.filter(h => h.estado === 'ganado' || (h.estado === 'perdido' && !repEsRuidoPerdida(h, ctx.historialF)));
  const grupo = (claveFn) => { const o = {}; cerr.forEach(h => [...new Set(claveFn(h))].forEach(k => { const x = o[k] = o[k] || { g: 0, t: 0 }; x.t++; if (h.estado === 'ganado') x.g++; })); return o; };
  const lineasDe = h => (h.lineas && h.lineas.length) ? h.lineas.map(l => lineaPorPalabraClave(l.linea, l.desc)) : [lineaPorPalabraClave(h.linea, h.desc)];
  const porLinea = grupo(lineasDe), porVend = grupo(h => [h.vendedor || 'Sin asignar']);
  const fila = (nombre, x) => { const d = Math.round(x.g / x.t * 10); return `<div class="ind-lf"><span class="ind-n">${indEsc(nombre)} <span style="color:#94a3b8;font-size:.74rem;">(${x.g} de ${x.t})</span></span><span style="display:flex;align-items:center;gap:8px;">${indDiezPuntos(d)}<strong style="min-width:40px;text-align:right;">${d} de 10</strong></span></div>`; };
  const ls = Object.keys(porLinea).filter(k => porLinea[k].t >= 3).sort((a, b) => porLinea[b].g / porLinea[b].t - porLinea[a].g / porLinea[a].t);
  const vs = Object.keys(porVend).filter(k => porVend[k].t >= 3).sort((a, b) => porVend[b].g / porVend[b].t - porVend[a].g / porVend[a].t);
  if (!ls.length && !vs.length) return indCard({ q: '¿De cada 10 cotizaciones, cuántas ganas?', chip: 'Periodo elegido', cuerpo: '<div class="ind-vacio">Hacen falta al menos 3 cotizaciones cerradas (ganadas o perdidas) para mostrar este dato.</div>' });
  const cuerpo = (ls.length ? '<div class="ind-sub" style="margin-bottom:2px;">Por producto</div>' + ls.map(k => fila(indNombreLinea(k), porLinea[k])).join('') : '') +
    (vs.length ? '<div class="ind-sub" style="margin:10px 0 2px;">Por comercial</div>' + vs.map(k => fila(k, porVend[k])).join('') : '');
  const peor = ls.length ? ls[ls.length - 1] : null;
  const hacer = peor && porLinea[peor].g / porLinea[peor].t < 0.3 ? `En <strong>${indEsc(indNombreLinea(peor))}</strong> se gana poco: mira en "¿Por qué se pierden las ventas?" si es por precio o por tiempo de entrega.` : 'Solo cuentan las cotizaciones ya cerradas (ganadas o perdidas de verdad); las versiones reemplazadas no bajan el número.';
  return indCard({ q: '¿De cada 10 cotizaciones, cuántas ganas?', chip: 'Periodo elegido', sub: 'Cada punto verde es una venta ganada de cada 10 cotizaciones que ya tuvieron respuesta.', cuerpo, hacer });
}

/* ---------- 10. ¿Cuánto tardan en decir sí? ---------- */
function indTiempoCierre(ctx){
  const dias = ctx.ganadas.map(g => { const a = indFecha(g.fecha), b = indFecha(g.fechaCierre); return (a && b) ? Math.max(0, Math.round((b - a) / IND_DIA)) : null; }).filter(d => d != null).sort((a, b) => a - b);
  if (dias.length < 3) return indCard({ q: '¿Cuánto tardan en decir sí?', chip: 'Periodo elegido', cuerpo: '<div class="ind-vacio">Hacen falta al menos 3 ventas aprobadas en el periodo.</div>' });
  const q = p => dias[Math.min(dias.length - 1, Math.floor(p * (dias.length - 1)))];
  const med = q(0.5), p80 = Math.max(q(0.8), 1);
  const tramos = [['El mismo día a 3 días', 0, 3], ['4 a 7 días', 4, 7], ['1 a 2 semanas', 8, 15], ['2 semanas a 1 mes', 16, 30], ['Más de 1 mes', 31, 99999]];
  const cuerpo = `<div style="margin-bottom:8px;"><div class="ind-big">${med} días <small>tarda la mitad de los clientes en aprobar</small></div></div>` +
    indBarras(tramos.map(([n, a, b]) => { const c = dias.filter(d => d >= a && d <= b).length; return { nombre: n, valor: c, color: '#3182ce', der: `<span style="color:#4a5568;">${c} venta${c === 1 ? '' : 's'}</span>` }; }));
  const hoyMs = Date.now();
  const abiertasViejas = (db_opps || []).filter(o => { const f = indFecha(o.fecha); return f && (hoyMs - f) / IND_DIA > p80; }).length;
  const hacer = `8 de cada 10 ventas se aprueban antes de <strong>${p80} días</strong>. Si una cotización pasa ese tiempo sin respuesta, llama o dala por perdida.` + (abiertasViejas ? ` Hoy tienes <strong>${abiertasViejas}</strong> cotizaciones abiertas que ya pasaron ese tiempo.` : '');
  return indCard({ q: '¿Cuánto tardan en decir sí?', chip: 'Periodo elegido', sub: 'Días desde que se hizo la cotización hasta que el cliente la aprobó.', cuerpo, hacer });
}

/* ---------- 11. ¿Qué se compra junto? ---------- */
function indCompraJunto(){
  const pares = {};
  const sumar = set => { const a = [...set].filter(l => l && l !== 'otro' && l !== 'manual').sort(); for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++){ const k = a[i] + '|' + a[j]; pares[k] = (pares[k] || 0) + 1; } };
  const porCli = {};
  (db_historial_cierres || []).filter(h => h.estado === 'ganado').forEach(g => {
    const lineas = new Set(indPartesVenta(g).map(p => p.linea));
    if (lineas.size >= 2){ sumar(lineas); return; }
    if (g.idCli){ const f = fechaDeRegistro(g); if (f) (porCli[g.idCli] = porCli[g.idCli] || []).push({ f, l: [...lineas][0] }); }
  });
  // compras distintas del mismo cliente con menos de 7 días de diferencia también cuentan como "juntas"
  Object.values(porCli).forEach(ventas => {
    ventas.sort((a, b) => a.f - b.f);
    let grupo = [];
    ventas.forEach(v => { if (grupo.length && (v.f - grupo[0].f) / IND_DIA > 7){ if (grupo.length > 1) sumar(new Set(grupo.map(x => x.l))); grupo = []; } grupo.push(v); });
    if (grupo.length > 1) sumar(new Set(grupo.map(x => x.l)));
  });
  const top = Object.keys(pares).sort((a, b) => pares[b] - pares[a]).slice(0, 6);
  const cuerpo = top.length ? top.map(k => { const [a, b] = k.split('|'); return `<div class="ind-lf"><span class="ind-n">${indEsc(indNombreLinea(a))} <span style="color:#94a3b8;">+</span> ${indEsc(indNombreLinea(b))}</span>${indPill(pares[k] + ' pedido' + (pares[k] === 1 ? '' : 's'), 'neu')}</div>`; }).join('')
    : '<div class="ind-vacio">Todavía hay pocos pedidos con varios productos para encontrar parejas.</div>';
  return indCard({ q: '¿Qué se compra junto?', chip: 'Todo el historial', sub: 'Productos que un mismo cliente pidió en el mismo pedido o con menos de una semana de diferencia.', cuerpo,
    hacer: top.length ? 'Arma un kit o una oferta con la pareja de arriba y ofrécelo a los clientes que hoy solo compran uno de los dos.' : '' });
}

/* ---------- 12. ¿Dónde están los pedidos hoy? ---------- */
function indPedidosHoy(){
  const hoy = Date.now();
  const activos = (db_kanban || []).filter(f => f.columna !== 'postventa');
  if (!activos.length) return indCard({ q: '¿Dónde están los pedidos hoy?', chip: 'Hoy', cuerpo: '<div class="ind-vacio">No hay fichas activas en el Kanban.</div>' });
  const desde = f => { const h = Array.isArray(f.historialColumnas) ? f.historialColumnas.filter(x => x.c === f.columna).pop() : null; return indFecha((h && h.f) || f.fechaCreacion); };
  const cols = (typeof KANBAN_COLUMNAS !== 'undefined' ? KANBAN_COLUMNAS : []).filter(c => c !== 'postventa');
  const items = cols.map(c => { const fs = activos.filter(f => f.columna === c); const d = fs.map(f => { const x = desde(f); return x ? (hoy - x) / IND_DIA : 0; }); return { c, n: fs.length, prom: d.length ? Math.round(d.reduce((s, v) => s + v, 0) / d.length) : 0 }; }).filter(x => x.n);
  const nombreCol = c => (typeof KANBAN_COLUMNA_NOMBRE !== 'undefined' && KANBAN_COLUMNA_NOMBRE[c]) || c;
  let cuerpo = indBarras(items.map(x => ({ nombre: nombreCol(x.c), valor: x.n, color: x.prom > 10 ? '#dd6b20' : '#4a5568', der: `<span style="color:#4a5568;">${x.n} ficha${x.n === 1 ? '' : 's'}</span> ${indPill('~' + x.prom + ' días ahí', x.prom > 10 ? 'mid' : 'neu')}` })));
  const viejas = activos.map(f => ({ f, d: Math.round((hoy - (indFecha(f.fechaCreacion) || new Date())) / IND_DIA) })).sort((a, b) => b.d - a.d).slice(0, 3);
  cuerpo += '<div class="ind-sub" style="margin:10px 0 2px;">Las que llevan más tiempo desde que se aprobaron:</div>' +
    viejas.map(x => `<div class="ind-lf"><span class="ind-n">${indEsc(x.f.nombreCli || '-')} · ${indEsc((typeof kanbanTituloConCantidad === 'function' ? kanbanTituloConCantidad(x.f) : x.f.titulo || '').slice(0, 45))}</span>${indPill(x.d + ' días · ' + nombreCol(x.f.columna), x.d > 20 ? 'bad' : 'mid')}</div>`).join('');
  const atasco = items.slice().sort((a, b) => b.prom - a.prom)[0];
  return indCard({ q: '¿Dónde están los pedidos hoy?', chip: 'Hoy', sub: 'Fichas del Kanban que todavía no se entregan, por columna, y cuántos días llevan en promedio.',
    cuerpo, hacer: atasco && atasco.prom > 7 ? `Las fichas se están quedando en <strong>${indEsc(nombreCol(atasco.c))}</strong> (~${atasco.prom} días). Revisa qué las frena.` : 'El flujo va al día: ninguna columna acumula fichas por mucho tiempo.' });
}

/* ---------- 13. ¿Entregamos a tiempo? ---------- */
function indEntregas(){
  const fichas = db_kanban || [];
  const sinColumna = fichas.length && fichas.every(f => f.historialColumnas == null);
  if (sinColumna) return indCard({ q: '¿Entregamos a tiempo?', chip: 'Nuevo',
    cuerpo: '<div class="ind-vacio">Para empezar a medirlo falta un paso de una sola vez: correr <code>supabase/migracion_kanban_historial_columnas.sql</code> en Supabase. Desde ese momento el ERP anota solo la fecha cada vez que una ficha cambia de columna.</div>' });
  const entregadas = fichas.map(f => { const e = (f.historialColumnas || []).find(x => x.c === 'postventa'); return e ? { f, fe: indFecha(e.f) } : null; }).filter(Boolean);
  if (!entregadas.length) return indCard({ q: '¿Entregamos a tiempo?', chip: 'Se mide desde que se activó',
    cuerpo: '<div class="ind-vacio">Ya se está midiendo. La primera ficha que pase a Postventa dará el primer dato.</div>' });
  const conFecha = entregadas.filter(x => x.f.fechaEntrega);
  const aTiempo = conFecha.filter(x => x.fe <= new Date(x.f.fechaEntrega + 'T23:59:59')).length;
  const pct = conFecha.length ? Math.round(aTiempo / conFecha.length * 100) : null;
  const duraciones = entregadas.map(x => { const a = indFecha(x.f.fechaCreacion); return a ? (x.fe - a) / IND_DIA : null; }).filter(d => d != null);
  const prom = duraciones.length ? Math.round(duraciones.reduce((s, v) => s + v, 0) / duraciones.length) : null;
  // tiempo promedio en cada columna (solo tramos completos)
  const porCol = {};
  fichas.forEach(f => {
    const h = (f.historialColumnas || []).map(x => ({ c: x.c, t: indFecha(x.f) })).filter(x => x.t);
    for (let i = 0; i < h.length - 1; i++){ const o = porCol[h[i].c] = porCol[h[i].c] || { s: 0, n: 0 }; o.s += (h[i + 1].t - h[i].t) / IND_DIA; o.n++; }
  });
  const nombreCol = c => (typeof KANBAN_COLUMNA_NOMBRE !== 'undefined' && KANBAN_COLUMNA_NOMBRE[c]) || c;
  const cols = Object.keys(porCol).filter(c => c !== 'postventa');
  let cuerpo = `<div class="ind-tiles" style="margin-bottom:8px;">
    ${indTile('Entregadas a tiempo', pct != null ? pct + '%' : '—', conFecha.length ? aTiempo + ' de ' + conFecha.length + ' con fecha prometida' : 'sin fecha prometida', pct == null ? '' : (pct >= 90 ? '#276738' : pct >= 70 ? '#8a5a00' : '#a61b1b'))}
    ${indTile('De aprobado a entregado', prom != null ? prom + ' días' : '—', 'promedio')}
  </div>`;
  if (cols.length) cuerpo += '<div class="ind-sub" style="margin-bottom:2px;">Días promedio en cada columna:</div>' + indBarras(cols.map(c => ({ nombre: nombreCol(c), valor: porCol[c].s / porCol[c].n, color: '#718096', der: `<span style="color:#4a5568;">${Math.round(porCol[c].s / porCol[c].n * 10) / 10} días</span>` })));
  return indCard({ q: '¿Entregamos a tiempo?', chip: 'Se mide desde que se activó', sub: 'Una ficha cuenta como entregada cuando pasa a Postventa; se compara con la fecha de entrega prometida.', cuerpo,
    hacer: pct != null && pct < 90 ? 'Si más de 1 de cada 10 llega tarde, promete fechas con más margen o mira en qué columna se demoran.' : '' });
}

/* ---------- dibujo de todo el módulo ---------- */
let indUltimoCtx = null;
function indRender(ctx){
  const cont = document.getElementById('ind-contenido'); if (!cont) return;
  indUltimoCtx = ctx;
  if (!indCostosCalc){
    cont.innerHTML = '<div class="ind-vacio">Cargando los costos de las cotizaciones…</div>';
    indCargarCostosCalc().then(() => { if (indUltimoCtx) indRender(indUltimoCtx); });
    return;
  }
  const bloques = [];
  const intentar = (fn) => { try { bloques.push(fn()); } catch (e) { console.error('Indicador con error:', fn.name, e); } };
  let mapa = null; try { mapa = indComprasPorCliente(); } catch (e) { console.error('Indicadores (clientes):', e); }
  const grupos = [
    ['Plata: qué deja y qué entra', [() => indProductos(ctx), () => indRompecabezasPersonalizados(ctx), () => indClientesRentables(ctx), () => indCartera(), () => indCajaMeses(ctx)]],
    ['Ventas y clientes', [() => indEstacionalidad(ctx), () => mapa ? indRecompra(ctx, mapa) : '', () => mapa ? indDormidos(mapa) : '', () => indTicket(ctx), () => indCierre(ctx), () => indTiempoCierre(ctx), () => indCompraJunto()]],
    ['Producción', [() => indPedidosHoy(), () => indEntregas()]],
  ];
  let html = '';
  grupos.forEach(([titulo, fns]) => {
    bloques.length = 0; fns.forEach(intentar);
    html += `<div style="font-size:.78rem;font-weight:700;color:#4a5568;text-transform:uppercase;letter-spacing:.05em;margin:16px 0 8px;">${titulo}</div><div class="ind-grid">${bloques.join('')}</div>`;
  });
  cont.innerHTML = html;
  const res = document.getElementById('rep-res-ind');
  if (res){
    let sv = 0, sg = 0;
    ctx.ganadas.forEach(g => indPartesVenta(g).forEach(p => { if (p.gan != null){ sv += p.venta; sg += p.gan; } }));
    res.textContent = sv > 0 ? `de cada $100 vendidos te quedan ~$${Math.round(sg / sv * 100)}` : '';
  }
}
