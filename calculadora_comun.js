// calculadora_comun.js -- Conde 2026-12-12 (auditoría): funciones que estaban copiadas IGUALES en las 9
// calculadoras (cliente, pedido de varios productos, comparación, WhatsApp, condiciones comerciales,
// imprimir, botón Hub...). Ahora viven aquí una sola vez: un arreglo se hace en un solo lugar.
// Se carga antes del script principal de cada calculadora; usa las variables globales de la página
// (ultimoResultado, ultimoParams, db_clientes, etc.) en el momento en que se llaman.
// Al cambiar este archivo, subir ?v= en las 9 calculadoras.

// Conde 2026-08-27: "negrilla con ** no esta funcionando en todas las calculadoras" -- esta
// convención (escribir **así** en la Descripción para que salga en negrilla real en el PDF) solo
// existía en Cuadernos (Hub). Misma función, copiada a las 8 calculadoras.
function cotTextoConNegrilla(txt){
  const esc = (txt||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  return esc.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

function refrescarDatalistClientes(){
  const dlEmpresa = document.getElementById('cli-datalist');
  const dlCorreo = document.getElementById('cli-correo-datalist');
  if(!dlEmpresa || !dlCorreo) return;
  dlEmpresa.innerHTML = db_clientes.filter(c=>!c.soloB2C).map(c => `<option value="${c.empresa}${c.nombre?' -- '+c.nombre:''}">${c.nombre||''}</option>`).join('');
  dlCorreo.innerHTML = db_clientes.filter(c=>c.correo && !c.soloB2C).map(c => `<option value="${c.correo}"></option>`).join('');
}

// origen: 'empresa' | 'correo' = el campo que se está escribiendo. Cada campo busca solo por SÍ MISMO: antes, al escribir otro
// nombre de empresa, el correo del cliente anterior (que seguía en su campo) encontraba al cliente viejo y le devolvía todos
// sus datos, deshaciendo lo que se estaba escribiendo (Conde 2026-10-13, al poder agregar/actualizar clientes desde aquí).
function autocompletarCliente(origen){
  let empresaVal = document.getElementById('in-cli-empresa').value.trim();
  const correoVal = document.getElementById('in-cli-correo').value.trim();
  const nota = document.getElementById('cli-existente-nota');
  // Si el valor viene del datalist con sufijo " -- Contacto", separarlo para distinguir
  // varios contactos de la misma empresa (ej. IP7 -- Elizabeth vs IP7 -- Yanira) --
  // el <datalist> nativo no permite value duplicado y devolver el option elegido.
  let nombreVal = '';
  const sepIdx = empresaVal.indexOf(' -- ');
  if(sepIdx > -1){
    nombreVal = empresaVal.slice(sepIdx+4).trim();
    empresaVal = empresaVal.slice(0, sepIdx).trim();
  }
  // Conde 2026-08-28: "cambio la persona encargada y no me deja, toma por defecto Margarita" -- el
  // correo del CONTACTO ANTERIOR seguía en el campo cuando se elegía uno nuevo del desplegable, y
  // esa coincidencia por correo se revisaba primero -- ganaba el contacto viejo aunque sí se
  // hubiera elegido el nuevo. Si se eligió un contacto explícito ("Empresa -- Nombre"), ese manda
  // siempre; el correo solo sirve de respaldo cuando NO se eligió un contacto puntual.
  const cli = db_clientes.find(c =>
    (nombreVal && c.empresa.toLowerCase() === empresaVal.toLowerCase() && (c.nombre||'').toLowerCase() === nombreVal.toLowerCase()) ||
    (origen !== 'empresa' && !nombreVal && correoVal && c.correo && c.correo.toLowerCase() === correoVal.toLowerCase() && (!empresaVal || c.empresa.toLowerCase() === empresaVal.toLowerCase())) ||
    (origen !== 'correo' && !nombreVal && empresaVal && c.empresa.toLowerCase() === empresaVal.toLowerCase())
  );
  if(cli){
    document.getElementById('in-cli-empresa').value = cli.empresa;
    document.getElementById('in-cli-encargado').value = cli.nombre || '';
    document.getElementById('in-cli-telefono').value = cli.wp || '';
    document.getElementById('in-cli-correo').value = cli.correo || '';
    document.getElementById('in-cli-tipo').value = cli.tipo || '';
    document.getElementById('in-cli-identificacion').value = cli.identificacion || '';
    nota.style.display = 'block';
    clienteEditandoId = cli.id;
    actualizarBotonesCliente();
  } else {
    nota.style.display = 'none';
    // Si se vació el campo Cliente (se va a empezar con otro), ya no hay un cliente "cargado".
    if(!document.getElementById('in-cli-empresa').value.trim()) clienteEditandoId = null;
    actualizarBotonesCliente();
  }
}

function datosClienteForm(){
  return {
    empresa: document.getElementById('in-cli-empresa').value.trim().replace(/\s+--\s+.*$/, ''), // quita el sufijo " -- Contacto" del desplegable
    encargado: document.getElementById('in-cli-encargado').value.trim(),
    telefono: document.getElementById('in-cli-telefono').value.trim(),
    correo: document.getElementById('in-cli-correo').value.trim(),
    tipo: document.getElementById('in-cli-tipo').value,
    identificacion: document.getElementById('in-cli-identificacion').value.trim(),
  };
}

function actualizarBotonesCliente(){
  const btn = document.getElementById('btn-cli-actualizar');
  const cli = db_clientes.find(c => c.id === clienteEditandoId);
  if(!btn) return;
  if(cli){ btn.style.display = 'inline-block'; btn.textContent = 'Actualizar datos de «' + (cli.empresa.length > 28 ? cli.empresa.slice(0, 28) + '…' : cli.empresa) + '»'; }
  else btn.style.display = 'none';
}

function mensajeCliente(txt, ok){
  const el = document.getElementById('cli-guardado-msg');
  if(!el) return;
  el.style.color = ok ? 'var(--verde)' : '#c53030';
  el.textContent = txt;
}

async function actualizarClienteClick(){
  const cli = db_clientes.find(c => c.id === clienteEditandoId);
  if(!cli){ tacticalAviso('Primero elige un cliente existente de la lista para poder actualizarlo.'); return; }
  const d = datosClienteForm();
  if(!d.empresa && !d.encargado){ tacticalAviso('Escribe al menos el Cliente o el Encargado.'); return; }
  if(!confirm('¿Actualizar en el CRM los datos de «' + cli.empresa + (cli.nombre ? ' — ' + cli.nombre : '') + '» con lo que está escrito aquí?' + ((d.empresa && d.empresa !== cli.empresa) ? '\n\nEl nombre pasará a: ' + d.empresa : ''))) return;
  const nuevo = { ...cli, empresa: d.empresa || cli.empresa, nombre: d.encargado || 'Sin contacto directo', wp: d.telefono, correo: d.correo, tipo: d.tipo, identificacion: d.identificacion };
  mensajeCliente('Guardando...', true);
  const ok = await tacticalActualizarDatosCliente(nuevo);
  if(!ok){ mensajeCliente('No se pudo guardar. Revisa tu conexión e intenta de nuevo.', false); tacticalAviso('No se pudo actualizar el cliente (revisa tu conexión). No se cambió nada.'); return; }
  Object.assign(cli, nuevo);
  refrescarDatalistClientes(); actualizarBotonesCliente();
  mensajeCliente('✓ Cliente actualizado en el CRM: ' + cli.empresa, true);
}

async function crearClienteClick(){
  const d = datosClienteForm();
  if(!d.empresa && !d.encargado){ tacticalAviso('Escribe al menos el Cliente o el Encargado.'); return; }
  const empresa = d.empresa || 'Cliente Particular', nombre = d.encargado || 'Sin contacto directo';
  const existente = db_clientes.find(c => c.empresa.toLowerCase() === empresa.toLowerCase() && ((d.correo && c.correo && c.correo.toLowerCase() === d.correo.toLowerCase()) ||
    (c.nombre || '').toLowerCase() === nombre.toLowerCase()));
  if(existente){
    if(!confirm('Ya existe un cliente con ese correo o con ese nombre y contacto: «' + existente.empresa + (existente.nombre ? ' — ' + existente.nombre : '') + '».\n\n¿Quieres ACTUALIZAR sus datos en vez de crear otro?')) return;
    clienteEditandoId = existente.id; actualizarBotonesCliente();
    return actualizarClienteClick();
  }
  const cli = { id: crypto.randomUUID(), empresa, nombre, wp: d.telefono, correo: d.correo, clase: 'nuevo', ltv: 0, tipo: d.tipo, identificacion: d.identificacion };
  mensajeCliente('Guardando...', true);
  const ok = await tacticalCrearCliente(cli);
  if(!ok){ mensajeCliente('No se pudo guardar. Revisa tu conexión e intenta de nuevo.', false); tacticalAviso('No se pudo crear el cliente (revisa tu conexión). No se guardó nada.'); return; }
  db_clientes.push(cli);
  clienteEditandoId = cli.id;
  refrescarDatalistClientes(); actualizarBotonesCliente();
  mensajeCliente('✓ Cliente nuevo guardado en el CRM: ' + cli.empresa, true);
}

async function siguienteOT(){
  return await tacticalSiguienteOT();
}

function toggleCondicionesComerciales(){
  const panel = document.getElementById('condicionesComerciales-panel');
  const flecha = document.getElementById('condicionesComerciales-flecha');
  if(!panel) return;
  const abierto = panel.style.display !== 'none';
  panel.style.display = abierto ? 'none' : 'block';
  if(flecha) flecha.textContent = abierto ? '▸' : '▾';
}

function leerCondicionesComerciales(){
  const ta = document.getElementById('in-condicionesComerciales');
  if(!ta) return CONDICIONES_COMERCIALES_DEFAULT;
  const lista = ta.value.split(String.fromCharCode(10)).map(l=>l.trim()).filter(Boolean);
  return lista.length ? lista : CONDICIONES_COMERCIALES_DEFAULT;
}

// Conde 2026-09-28: "plazo de entrega a convenir, que sea predeterminado" -- mismo patrón que ya
// existía en Cuadernos (Hub), replicado a las 8 calculadoras standalone.
function leerPlazoEntrega(){
  const el = document.getElementById('in-plazoEntrega');
  return (el && el.value.trim()) || 'A convenir';
}

function fechaMasDias(fecha, dias){
  const f = new Date(fecha); f.setDate(f.getDate()+dias);
  return f.toLocaleDateString('es-CO', {year:'numeric', month:'long', day:'numeric'});
}

function compartirWhatsApp(telefono, ot, monto, nombreCli){
  const mensaje = `Hola${nombreCli?' '+nombreCli:''}! Te comparto la cotizacion *${ot}* de Tactical Marketing por un valor de ${cop(monto)}. En un momento te envio el PDF con el detalle completo. Cualquier duda me avisas.`;
  const soloDigitos = (telefono||'').replace(/[^0-9]/g,'');
  const conIndicativo = soloDigitos.length===10 ? '57'+soloDigitos : soloDigitos;
  const url = conIndicativo ? `whatsapp://send?phone=${conIndicativo}&text=${encodeURIComponent(mensaje)}` : `whatsapp://send?text=${encodeURIComponent(mensaje)}`;
  window.location.href = url;
}

// Conde 2026-11-23: "quiero que el botón de whap para enviar cotizaciones esté en todas las
// calculadoras para el formato de celular" -- la función ya existía pero ningún botón la llamaba
// (quedó huérfana desde que se escribió). Ahora además, igual que en Cuadernos (Hub): si falta
// guardar, un solo clic guarda y genera el PDF primero y RECIÉN AHÍ abre WhatsApp.
async function compartirWhatsAppClick(){
  if(!ultimoOT){
    if(!ultimoResultado){ tacticalAviso("Primero presiona 'Calcular Cotización'."); return; }
    await guardarCotizacionClick();
    if(!ultimoOT) return;   // guardarCotizacionClick ya mostró su propia alerta si algo faltaba
  }
  const telefono = document.getElementById('in-cli-telefono').value.trim();
  const empresa = document.getElementById('in-cli-empresa').value.trim() || 'Cliente Particular';
  const monto = ultimoResultado ? Math.round(ultimoResultado.precioFinalTotal) : 0;
  compartirWhatsApp(telefono, ultimoOT, monto, empresa);
}

// El diálogo de impresión/guardar-como-PDF del navegador usa el <title> de la página como
// nombre de archivo sugerido -- por eso se cambia justo antes de imprimir (cliente + N° de
// OT/cotización) y se restaura después (Conde 2026-08-12).
// Conde 2026-11-26: lo que va al cliente se muestra primero en la vista previa con zoom (precios_tactical.js); "Descargar PDF" sigue igual.
function tacticalImprimirConTitulo(nombreArchivo){
  if(typeof tacticalVistaPreviaDocumento === 'function' && tacticalUsaVistaPrevia(nombreArchivo)){
    tacticalVistaPreviaDocumento(nombreArchivo, () => tacticalImprimirConTituloDirecto(nombreArchivo));
    return;
  }
  tacticalImprimirConTituloDirecto(nombreArchivo);
}

function tacticalImprimirConTituloDirecto(nombreArchivo){
  const tituloOriginal = document.title;
  const limpio = (nombreArchivo||'').replace(/[\\/:*?"<>|]/g,'').trim();
  document.title = limpio || tituloOriginal;
  setTimeout(() => {
    window.print();
    document.getElementById('print-area').style.display = 'none';
    document.title = tituloOriginal;
  }, 100);
}

function pedidoCancelarEdicionLinea(){
  pedidoLineaEditando = null;
  const aviso = document.getElementById('pedido-edicion-linea-aviso');
  if(aviso) aviso.style.display = 'none';
}

function pedidoLineasListaHtml(pd){
  return pd.lineas.map((l,idx) => `
    <div style="display:flex; align-items:center; gap:8px; padding:4px 0; border-bottom:1px solid #d5ecd9;">
      <div style="flex:1; min-width:0;">${idx+1}. ${l.desc} — ${cop(l.monto)}</div>
      <button type="button" class="btn-action" style="flex-shrink:0;" onclick="pedidoEditarLinea(${idx})" title="Corregir esta línea sin rehacer las demás">✏️ Editar</button>
      <button type="button" class="btn-action" style="flex-shrink:0; color:var(--rojo); border-color:var(--rojo);" onclick="pedidoQuitarLinea(${idx})" title="Quitar solo esta línea del pedido">🗑️ Quitar</button>
    </div>`).join('');
}

function pedidoToggleLineas(){
  const pd = pedidoActivo(); if(!pd) return;
  const d = document.getElementById('pedido-lineas-detalle');
  const t = document.getElementById('pedido-lineas-toggle-txt');
  if(!d || !t) return;
  const abrir = d.style.display === 'none';
  d.style.display = abrir ? 'block' : 'none';
  t.textContent = abrir ? 'Ocultar productos ▴' : `Ver los ${pd.lineas.length} productos agregados ▾`;
}

function pedidoQuitarLinea(idx){
  const pd = pedidoActivo();
  if(!pd || !pd.lineas[idx]) return;
  if(!confirm(`¿Quitar la línea ${idx+1} ("${pd.lineas[idx].desc}") del pedido en curso? Las demás líneas no se tocan.`)) return;
  pd.lineas.splice(idx, 1);
  if(pedidoLineaEditando === idx) pedidoCancelarEdicionLinea();
  else if(pedidoLineaEditando !== null && idx < pedidoLineaEditando) pedidoLineaEditando--;
  window.tacticalPedidoBorradorCache = pd; tacticalGuardarPedidoBorrador(pd);
  refrescarBannerPedido();
}

function refrescarBannerPedido(){
  const pd = pedidoActivo();
  const el = document.getElementById('pedido-banner');
  if(!el) return;
  if(!pd){ el.style.display = 'none'; return; }
  const total = pd.lineas.reduce((s,l)=>s+l.monto,0);
  el.style.display = 'block';
  el.innerHTML = `📦 Pedido en curso <b>${pd.ot}</b> — ${pd.nombreCli} — ${pd.lineas.length} producto(s), ${cop(total)}<br>
    <span id="pedido-lineas-toggle-txt" style="cursor:pointer; text-decoration:underline; font-size:0.82rem;" onclick="pedidoToggleLineas()">Ver los ${pd.lineas.length} productos agregados ▾</span>
    <div id="pedido-lineas-detalle" style="display:none; margin-top:6px;">${pedidoLineasListaHtml(pd)}</div>
    <button type="button" style="margin-top:6px; background:var(--verde); color:#fff;" onclick="cerrarPedido()">✅ Cerrar pedido y guardar en CRM</button>
    <button type="button" style="margin-top:6px; background:var(--rojo); color:#fff;" onclick="cancelarPedido()">✕ Cancelar pedido</button>`;
}

function fotoPersonalPegar(event){
  const items = (event.clipboardData || window.clipboardData).items;
  for(const item of items){
    if(item.kind === 'file' && item.type.startsWith('image/')){
      event.preventDefault();
      fotoPersonalProcesar(item.getAsFile());
      return;
    }
  }
}

function fotoPersonalArchivo(inputEl){
  const file = inputEl.files && inputEl.files[0];
  if(file) fotoPersonalProcesar(file);
}

function fotoPersonalQuitar(){
  fotoPersonalizadaActual = null;
  const zona = document.getElementById('fotoPersonal-zona');
  if(zona) zona.innerHTML = '📎 Clic aquí y pega (Ctrl+V) o sube un archivo';
  const inputEl = document.getElementById('fotoPersonal-input');
  if(inputEl) inputEl.value = '';
}

function comparacionActiva(){ return window.tacticalComparacionBorradorCache || null; }
function refrescarBannerComparacion(){
  const comp = comparacionActiva();
  const el = document.getElementById('comparacion-banner');
  if(!el) return;
  if(!comp){ el.style.display = 'none'; return; }
  el.style.display = 'block';
  el.innerHTML = `🆚 Comparación en curso <b>${comp.ot}</b> — ${comp.nombreCli} — ${comp.opciones.length} opción(es)<br>
    <button type="button" style="margin-top:6px; background:var(--verde); color:#fff;" onclick="generarPDFComparativo()">✅ Generar PDF comparativo</button>
    <button type="button" style="margin-top:6px; background:var(--rojo); color:#fff;" onclick="cancelarComparacion()">✕ Cancelar comparación</button>`;
}

function refrescarBannerComparacion(){
  const comp = comparacionActiva();
  const el = document.getElementById('comparacion-banner');
  if(!el) return;
  if(!comp){ el.style.display = 'none'; return; }
  el.style.display = 'block';
  el.innerHTML = `🆚 Comparación en curso <b>${comp.ot}</b> — ${comp.nombreCli} — ${comp.opciones.length} opción(es)<br>
    <button type="button" style="margin-top:6px; background:var(--verde); color:#fff;" onclick="generarPDFComparativo()">✅ Generar PDF comparativo</button>
    <button type="button" style="margin-top:6px; background:var(--rojo); color:#fff;" onclick="cancelarComparacion()">✕ Cancelar comparación</button>`;
}

function cancelarComparacion(){
  const comp = comparacionActiva();
  if(!comp) return;
  if(!confirm(`¿Cancelar la comparación ${comp.ot} en curso? Se perderán las ${comp.opciones.length} opción(es) agregadas.`)) return;
  window.tacticalComparacionBorradorCache = null; tacticalEliminarComparacionBorrador();
  refrescarBannerComparacion();
}

function tacticalIrHub(vista){
  if(typeof showView === 'function'){
    showView(vista);
  } else {
    // Conde 2026-09-18: "cuando estoy en una calculadora y voy a regresar a otras calculadoras me
    // saca al hub" -- antes intentaba abrir/enfocar una pestaña APARTE con window.open(url,
    // 'tactical_hub') para dejar la calculadora abierta de fondo, pero en la práctica terminaba
    // reemplazando la pestaña actual de todas formas (comportamiento de ventana con nombre poco
    // predecible entre navegadores). Se cambia a navegación simple en la MISMA pestaña, igual que
    // cuando el Hub abre una calculadora (location.href), para que sea consistente en los 2
    // sentidos.
    location.href = 'TACTICAL_ERP_HUB.html#'+vista;
  }
}
