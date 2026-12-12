// Conde 2026-08-24: miniatura de pestaña (favicon) para las 10 herramientas -- "ERP" en blanco,
// fuente condensada y pesada, dentro de un recuadro rojo corporativo (var(--primary) = #cc0000 en
// el CSS de cada página, repetido acá literal porque este script corre antes de que exista el
// <style> de la página). SVG inline (sin archivo aparte que pedir/mantener) -- se inyecta una sola
// vez acá porque este archivo se carga en las 10 herramientas, así no hay que repetir el <link> en
// cada una ni arriesgarse a que alguna quede desactualizada.
(function tacticalInyectarFavicon(){
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'>`
    + `<rect width='64' height='64' rx='12' fill='%23cc0000'/>`
    + `<text x='32' y='42' font-family='Arial Narrow,Helvetica Neue,Arial,sans-serif' font-weight='900' `
    + `font-size='25' letter-spacing='-1' fill='white' text-anchor='middle'>ERP</text></svg>`;
  let link = document.querySelector("link[rel~='icon']");
  if(!link){ link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link); }
  link.type = 'image/svg+xml';
  link.href = 'data:image/svg+xml,' + svg;
})();
// Conde 2026-08-28: "solucionar todo lo que pueda fallar en silencio... no quiero tener a toda
// hora un registro de error" -- las ~50 funciones de guardado/borrado de tactical-supabase.js
// solo dejaban el error en la consola (nadie se enteraba hasta que algo dependía de ese dato
// después, como pasó con "editar cotización"). En vez de agregar una alerta a cada una de las 50
// (habría que tocar decenas de botones distintos en 10 archivos), esto centraliza el aviso: un
// toast chico que se autodesvanece, se puede cerrar con un clic, y NO se repite si el mismo error
// vuelve a pasar dentro de los siguientes 15 segundos (para que una caída real de internet no
// tapice la pantalla de toasts idénticos uno detrás de otro).
let tacticalUltimoAvisoErrorGuardado = { msg: '', ts: 0 };
function tacticalAvisoErrorGuardado(mensaje){
  const ahora = Date.now();
  if(tacticalUltimoAvisoErrorGuardado.msg === mensaje && (ahora - tacticalUltimoAvisoErrorGuardado.ts) < 15000) return;
  tacticalUltimoAvisoErrorGuardado = { msg: mensaje, ts: ahora };
  let cont = document.getElementById('tactical-toast-errores');
  if(!cont){
    cont = document.createElement('div');
    cont.id = 'tactical-toast-errores';
    cont.style.cssText = 'position:fixed; bottom:16px; left:50%; transform:translateX(-50%); z-index:999999; display:flex; flex-direction:column-reverse; gap:6px; align-items:center; pointer-events:none;';
    document.body.appendChild(cont);
  }
  const toast = document.createElement('div');
  toast.style.cssText = 'background:#7c2d12; color:#fff; padding:10px 16px; border-radius:8px; font-size:0.82rem; font-family:"Segoe UI",Tahoma,sans-serif; box-shadow:0 4px 16px rgba(0,0,0,0.35); max-width:min(420px,90vw); text-align:center; pointer-events:auto; cursor:pointer;';
  toast.innerHTML = `⚠️ ${mensaje}. Revisa tu conexión o avisa a soporte si se repite.<br><span style="opacity:0.75; font-size:0.75rem;">(clic para cerrar)</span>`;
  toast.onclick = () => toast.remove();
  cont.appendChild(toast);
  setTimeout(() => { if(toast.parentNode) toast.remove(); }, 9000);
}
// ==========================================
// Conde 2026-08-21: "se están aprobando y se omite la fecha" -- el prompt() de texto libre para la
// fecha de entrega de la Orden de Producción se podía cancelar o dejar vacío sin darse cuenta
// (quedaba "Por definir" en silencio). Ventana FLOTANTE obligatoria: sin click afuera para cerrar,
// sin tecla Escape, "Confirmar" no deja pasar sin una fecha válida -- la única salida es "Cancelar"
// (que aborta TODA la acción, no genera nada sin fecha). Se usa en las 8 calculadoras + el Hub
// porque este archivo se carga en todas. Devuelve una Promesa: la fecha "AAAA-MM-DD" elegida, o
// null si se canceló (quien llama debe entonces detenerse, no seguir con un valor vacío).
function tacticalPedirFechaFlotante(titulo){
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed; inset:0; background:rgba(26,32,44,0.6); z-index:99999; display:flex; align-items:center; justify-content:center; padding:20px;';
    overlay.innerHTML = `
      <div style="background:#fff; border-radius:10px; padding:24px; max-width:360px; width:100%; box-shadow:0 12px 40px rgba(0,0,0,0.35); text-align:center; font-family:'Segoe UI', Tahoma, sans-serif;">
        <div style="font-size:2rem; margin-bottom:4px;">📅</div>
        <div style="font-weight:800; font-size:1.05rem; color:#1a202c; margin-bottom:4px;">${titulo}</div>
        <div style="font-size:0.85rem; color:#5f6e84; margin-bottom:16px;">Dato obligatorio — sin fecha no se genera el documento.</div>
        <input type="date" id="tactical-fecha-flotante-input" style="width:100%; box-sizing:border-box; font-size:1.1rem; padding:10px; border:2px solid #cbd5e0; border-radius:6px; margin-bottom:6px;">
        <div id="tactical-fecha-flotante-error" style="color:#c0392b; font-size:0.8rem; min-height:1.2em; margin-bottom:10px;"></div>
        <div style="display:flex; gap:8px;">
          <button type="button" id="tactical-fecha-flotante-cancelar" style="flex:1; padding:10px; border:1px solid #cbd5e0; background:#fff; color:#4a5568; border-radius:6px; font-weight:700; cursor:pointer;">Cancelar</button>
          <button type="button" id="tactical-fecha-flotante-confirmar" style="flex:1; padding:10px; border:none; background:#cc0000; color:#fff; border-radius:6px; font-weight:700; cursor:pointer;">Confirmar</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    const input = overlay.querySelector('#tactical-fecha-flotante-input');
    const errorEl = overlay.querySelector('#tactical-fecha-flotante-error');
    setTimeout(() => input.focus(), 0);
    function cerrar(valor){ overlay.remove(); resolve(valor); }
    overlay.querySelector('#tactical-fecha-flotante-cancelar').onclick = () => cerrar(null);
    overlay.querySelector('#tactical-fecha-flotante-confirmar').onclick = () => {
      if(!input.value){ errorEl.textContent = 'Elige el día, mes y año antes de continuar.'; return; }
      cerrar(input.value);
    };
  });
}

// Conde 2026-09-10: "un boton... que refresque las calculadoras pues hago una cotizacion y debo
// salir y entrar para que quede en blanco y generar una nueva cotizacion". Recarga la página
// quitando cualquier ?ot=/?otedit= de la URL (para no volver a abrir la cotización que se estaba
// editando) pero conservando el # de la vista -- en el Hub eso hace que vuelva al cotizador de
// Cuadernos y no a la pantalla de inicio. Es "salir y entrar" en un clic. Un pedido de varios
// productos en curso NO se pierde: vive en localStorage y se restaura solo al recargar.
function tacticalNuevaCotizacion(hashDestino){
  const _okNueva = confirm('¿Empezar una cotización nueva? Se borra lo que tengas en pantalla (cliente, producto y resultado). Lo que ya guardaste en el CRM no se toca, y un pedido de varios productos en curso tampoco.');
  if(!_okNueva) return;
  if(typeof tacticalMarcarGuardado === 'function') tacticalMarcarGuardado();   // ya lo confirmó: no volver a preguntar al recargar
  // hashDestino: en el Hub se pasa 'cotizador' para que al recargar vuelva al cotizador de
  // Cuadernos (irAVistaDesdeHash lo lee) -- las 8 calculadoras standalone no pasan nada y quedan
  // en su misma página sin ?ot=.
  const hash = hashDestino ? ('#' + hashDestino) : window.location.hash;
  const destino = window.location.pathname + hash;
  // Conde 2026-09-15: "da el aviso que se limpia todo pero en realidad no sucede, sigue con los
  // datos en las casillas" -- cuando la cotización en pantalla nunca se abrió con ?ot=/?otedit=
  // (el caso más común: una cotización nueva desde cero), la URL actual YA es idéntica a "destino"
  // (mismo pathname, mismo hash, sin query string) -- asignar location.href a una URL IDÉNTICA a
  // la actual es un no-op en la mayoría de navegadores, no recarga nada. Se compara primero: si
  // de verdad hay algo que quitar (venía de editar una cotización, o cambia de hash), se navega
  // normal; si no cambia nada, se fuerza un reload real con location.reload().
  const actual = window.location.pathname + window.location.search + window.location.hash;
  if(actual === destino) window.location.reload();
  else window.location.href = destino;
}
// Conde 2026-08-28 (módulo Comercial): "que se aclare para evitar aprobaciones erradas" -- ventana
// flotante genérica de sí/no, mismo patrón visual que tacticalPedirFechaFlotante de arriba. Usada
// para los botones ✓/✕ de aprobar/cancelar una cotización directo desde la tabla (evita que un
// clic accidental en botones chicos y cercanos dispare la aprobación/pérdida de un negocio real).
// opts: {titulo, mensaje, color, textoBoton, icono} -- icono es una clave de TACTICAL_SVG_ICONOS
// (ver ticon() más abajo). Devuelve una Promesa<boolean> -- true si confirmó, false si canceló.
function tacticalConfirmarFlotante(opts){
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed; inset:0; background:rgba(26,32,44,0.6); z-index:99999; display:flex; align-items:center; justify-content:center; padding:20px;';
    overlay.innerHTML = `
      <div style="background:#fff; border-radius:10px; padding:24px; max-width:380px; width:100%; box-shadow:0 12px 40px rgba(0,0,0,0.35); text-align:center; font-family:'Segoe UI', Tahoma, sans-serif;">
        <div style="display:flex; justify-content:center; margin-bottom:10px; color:${opts.color};">${ticon(opts.icono, {size:42, noMargin:true})}</div>
        <div style="font-weight:800; font-size:1.05rem; color:#1a202c; margin-bottom:6px;">${opts.titulo}</div>
        <div style="font-size:0.85rem; color:#5f6e84; margin-bottom:18px;">${opts.mensaje||''}</div>
        <div style="display:flex; gap:8px;">
          <button type="button" id="tactical-confirmar-flotante-no" style="flex:1; padding:10px; border:1px solid #cbd5e0; background:#fff; color:#4a5568; border-radius:6px; font-weight:700; cursor:pointer;">${opts.textoBotonNo||'Cancelar'}</button>
          <button type="button" id="tactical-confirmar-flotante-si" style="flex:1; padding:10px; border:none; background:${opts.color}; color:#fff; border-radius:6px; font-weight:700; cursor:pointer;">${opts.textoBoton||'Confirmar'}</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    function cerrar(valor){ overlay.remove(); resolve(valor); }
    overlay.querySelector('#tactical-confirmar-flotante-no').onclick = () => cerrar(false);
    overlay.querySelector('#tactical-confirmar-flotante-si').onclick = () => cerrar(true);
  });
}
// Conde 2026-08-28 (módulo Comercial): "en la casilla de observaciones aparezca 1 SEP al iniciar
// la casilla" -- código corto día+mes (sin año, sin ceros a la izquierda) para la fecha de
// seguimiento elegida con el ícono de reloj. Compartido porque tanto el Hub como (a futuro)
// cualquier calculadora podrían necesitar el mismo formato.
// Conde 2026-08-28: "en Todas las Cotizaciones, un botón de cambio para cambiar de comercial" --
// ventana flotante genérica de un solo select (mismo patrón visual que las de arriba). Devuelve el
// vendedor elegido, o null si canceló o no cambió nada.
function tacticalElegirVendedorFlotante(actual){
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed; inset:0; background:rgba(26,32,44,0.6); z-index:99999; display:flex; align-items:center; justify-content:center; padding:20px;';
    overlay.innerHTML = `
      <div style="background:#fff; border-radius:10px; padding:24px; max-width:340px; width:100%; box-shadow:0 12px 40px rgba(0,0,0,0.35); font-family:'Segoe UI', Tahoma, sans-serif;">
        <div style="font-weight:800; font-size:1.05rem; color:#1a202c; margin-bottom:14px;">¿A qué comercial se lo asignas?</div>
        <select id="tactical-vendedor-flotante-select" style="width:100%; box-sizing:border-box; padding:10px; border:2px solid #cbd5e0; border-radius:6px; margin-bottom:16px; font-size:0.95rem;">
          ${Object.keys(VENDEDORES).map(v=>`<option value="${v}" ${v===actual?'selected':''}>${v}</option>`).join('')}
        </select>
        <div style="display:flex; gap:8px;">
          <button type="button" id="tactical-vendedor-flotante-cancelar" style="flex:1; padding:10px; border:1px solid #cbd5e0; background:#fff; color:#4a5568; border-radius:6px; font-weight:700; cursor:pointer;">Cancelar</button>
          <button type="button" id="tactical-vendedor-flotante-confirmar" style="flex:1; padding:10px; border:none; background:#2563eb; color:#fff; border-radius:6px; font-weight:700; cursor:pointer;">Confirmar</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    function cerrar(valor){ overlay.remove(); resolve(valor); }
    overlay.querySelector('#tactical-vendedor-flotante-cancelar').onclick = () => cerrar(null);
    overlay.querySelector('#tactical-vendedor-flotante-confirmar').onclick = () => {
      const val = overlay.querySelector('#tactical-vendedor-flotante-select').value;
      cerrar(val === actual ? null : val);
    };
  });
}
function tacticalFormatoDiaMes(fechaISO){
  if(!fechaISO) return '';
  const MESES = ['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'];
  const [anio, mes, dia] = fechaISO.split('-').map(Number);
  if(!anio || !mes || !dia) return '';
  return `${dia} ${MESES[mes-1]}`;
}
// Inserta/actualiza el código de fecha al INICIO de un texto de Observaciones ya existente, sin
// duplicarlo si ya había uno puesto por una fecha de seguimiento anterior (lo reemplaza).
function tacticalAplicarCodigoFechaSeguimiento(textoActual, fechaISO){
  const codigo = tacticalFormatoDiaMes(fechaISO);
  const limpio = (textoActual || '').replace(/^\d{1,2} [A-ZÁÉÍÓÚÑ]{3}\s*-?\s*/, '').trim();
  return limpio ? `${codigo} - ${limpio}` : codigo;
}
// Conde 2026-08-28: "ese módulo está pensado en simplicidad visual" -- el botón ✕ de Comercial
// obligaba a saltar a la vista de CRM para ver el panel de "¿por qué se perdió?" (vivía como un
// <div> fijo dentro de esa vista, no como ventana flotante). Se convierte al mismo patrón de
// tacticalConfirmarFlotante -- ahora funciona igual sin importar en qué vista esté parado quien
// lo llama. Devuelve el motivo (string) elegido, o null si canceló.
// Conde 2026-11-28: el "Motivo de pérdida" casi no servía para analizar por qué no compran (de 28 pérdidas, 13 decían
// "razón no especificada" y ~9 eran ruido: prueba, repetida, se recotizó). Ahora es una lista de UN toque con las razones reales
// (sin opción preseleccionada: hay que elegir), con un detalle opcional. Lo que se guarda en `motivo` es la categoría
// (+ " — detalle"); tacticalClasificarMotivoPerdida() lee tanto lo nuevo como los textos viejos. Las categorías marcadas
// `ruido` (otra versión, duplicada o prueba) NO cuentan como pérdida comercial en la tasa de cierre.
const TACTICAL_MOTIVOS_PERDIDA = [
  { cat: 'Precio', ayuda: 'les pareció caro o la competencia fue más barata' },
  { cat: 'No aprobaron / sin presupuesto', ayuda: 'no lo aprobaron, sin presupuesto o lo aplazaron' },
  { cat: 'Tiempo de entrega', ayuda: 'nuestro plazo era muy largo para ellos' },
  { cat: 'Tardamos en cotizar', ayuda: 'la cotización les llegó tarde' },
  { cat: 'Compró en otro lado', ayuda: 'se fue con otro proveedor' },
  { cat: 'Producto o medida que no manejamos', ayuda: 'pedían algo fuera de lo que hacemos' },
  { cat: 'Cambió de idea', ayuda: 'ya no lo necesita o cambió el proyecto' },
  { cat: 'No respondió', ayuda: 'cotizó y se quedó en silencio' },
  { cat: 'Se hizo otra versión', ayuda: 'se recotizó: esta quedó reemplazada', ruido: true },
  { cat: 'Duplicada o de prueba', ayuda: 'se creó por error o era una prueba', ruido: true },
  { cat: 'Otra', ayuda: 'cualquier otra razón (escríbela)' },
];
// Conde 2026-11-28: "no quiero formatos con muchas opciones, no se llenan" -> la ventana muestra solo 5 botones y se puede
// confirmar SIN elegir (el análisis deduce la causa de los datos). Las demás categorías las asigna el sistema.
const TACTICAL_MOTIVOS_PERDIDA_UI = ['Precio', 'No aprobaron / sin presupuesto', 'No respondió', 'Se hizo otra versión', 'Otra'];
// Devuelve { cat, ruido } para un motivo guardado (nuevo o texto libre antiguo).
function tacticalClasificarMotivoPerdida(motivo){
  const t = String(motivo || '').trim();
  const base = t.split(' — ')[0].trim();
  const exacta = TACTICAL_MOTIVOS_PERDIDA.find(m => m.cat.toLowerCase() === base.toLowerCase());
  if(exacta) return { cat: exacta.cat, ruido: !!exacta.ruido };
  const n = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if(!n || /^razon no especificada$|^sin motivo|^otra razon/.test(n)) return { cat: 'Sin motivo registrado', ruido: false };
  if(/prueba|repetid|duplic|transcrit|por error|doble/.test(n)) return { cat: 'Duplicada o de prueba', ruido: true };
  if(/recotiz|nueva version|cambio la cantidad|la cambio|cambio otra vez|reemplaz|se hizo otra/.test(n)) return { cat: 'Se hizo otra versión', ruido: true };
  if(/tiempo cotizacion|tardamos|cotizacion tardo/.test(n)) return { cat: 'Tardamos en cotizar', ruido: false };
  if(/tiempo producto|tiempo de entrega|plazo|demora|urgen/.test(n)) return { cat: 'Tiempo de entrega', ruido: false };
  if(/no respond|sin respuesta|no contest|silencio|no volvio/.test(n)) return { cat: 'No respondió', ruido: false };
  if(/precio|caro|costos|barat|econom|competencia|descuento/.test(n)) return { cat: 'Precio', ruido: false };
  if(/otro proveedor|otro lado|compro en|ya compro|le salio/.test(n)) return { cat: 'Compró en otro lado', ruido: false };
  if(/aprob|presupuesto|aplaz|suspend|no la dio|no lo dio|no se dio/.test(n)) return { cat: 'No aprobaron / sin presupuesto', ruido: false };
  if(/tamano|medida|no hacemos|no manej|fuera de|material|pad/.test(n)) return { cat: 'Producto o medida que no manejamos', ruido: false };
  if(/ya no|cambio de idea|desist|cancel|no lo necesit|proyecto/.test(n)) return { cat: 'Cambió de idea', ruido: false };
  return { cat: 'Otra', ruido: false };
}
function tacticalPedirMotivoPerdidaFlotante(){
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed; inset:0; background:rgba(26,32,44,0.6); z-index:99999; display:flex; align-items:center; justify-content:center; padding:20px;';
    const botones = TACTICAL_MOTIVOS_PERDIDA.filter(m => TACTICAL_MOTIVOS_PERDIDA_UI.includes(m.cat)).map((m, i) => `
      <button type="button" data-cat="${m.cat}" class="tactical-mp-op" style="text-align:left; padding:9px 12px; border:2px solid #e2e8f0; background:#fff; border-radius:8px; cursor:pointer; font-family:inherit;">
        <div style="font-weight:700; font-size:0.92rem; color:#1a202c;">${m.cat}</div>
        <div style="font-size:0.76rem; color:#718096;">${m.ayuda}</div>
      </button>`).join('');
    overlay.innerHTML = `
      <div style="background:#fff; border-radius:10px; padding:20px; max-width:420px; width:100%; max-height:92vh; overflow:auto; box-shadow:0 12px 40px rgba(0,0,0,0.35); font-family:'Segoe UI', Tahoma, sans-serif;">
        <div style="font-weight:800; font-size:1.05rem; color:#1a202c; margin-bottom:4px;">¿Por qué se perdió este negocio?</div>
        <div style="font-size:0.8rem; color:#718096; margin-bottom:12px;">Un toque si la sabes; si no, confirma sin elegir (el sistema lo deduce de los datos).</div>
        <div style="display:grid; gap:6px;">${botones}</div>
        <input type="text" id="tactical-motivo-perdida-detalle" maxlength="120" placeholder="Detalle (opcional)" style="width:100%; box-sizing:border-box; padding:10px; border:2px solid #cbd5e0; border-radius:6px; margin:12px 0 6px; font-size:0.9rem;">
        <div style="display:flex; gap:8px; margin-top:6px;">
          <button type="button" id="tactical-motivo-perdida-cancelar" style="flex:1; padding:10px; border:1px solid #cbd5e0; background:#fff; color:#4a5568; border-radius:6px; font-weight:700; cursor:pointer;">Cancelar</button>
          <button type="button" id="tactical-motivo-perdida-confirmar" style="flex:1; padding:10px; border:none; background:#cc0000; color:#fff; border-radius:6px; font-weight:700; cursor:pointer;">Confirmar Cierre Perdido</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    let elegido = null;
    const conf = overlay.querySelector('#tactical-motivo-perdida-confirmar');
    const detalle = overlay.querySelector('#tactical-motivo-perdida-detalle');
    overlay.querySelectorAll('.tactical-mp-op').forEach(b => {
      b.onclick = () => {
        elegido = b.dataset.cat;
        overlay.querySelectorAll('.tactical-mp-op').forEach(x => { x.style.borderColor = '#e2e8f0'; x.style.background = '#fff'; });
        b.style.borderColor = '#cc0000'; b.style.background = '#fff5f5';
        if(elegido === 'Otra') detalle.placeholder = 'Escribe la razón…'; else detalle.placeholder = 'Detalle (opcional)';
      };
    });
    function cerrar(valor){ overlay.remove(); resolve(valor); }
    overlay.querySelector('#tactical-motivo-perdida-cancelar').onclick = () => cerrar(null);
    conf.onclick = () => {
      const det = detalle.value.trim().replace(/\s+/g, ' ');
      if(!elegido) return cerrar(det ? `Sin motivo registrado — ${det}` : 'Sin motivo registrado');
      cerrar(det ? `${elegido} — ${det}` : elegido);
    };
  });
}
// Conde 2026-09-03: "al tocar la imagen del kanban se pueda ampliar... por ubicación es cuadrada
// y varias son horizontales o verticales y se pierde el detalle que esté fuera del cuadro" -- las
// miniaturas (ficha, tarjeta compacta, galería de referencia) usan object-fit:cover en un cuadro
// fijo para verse parejas en la grilla, lo que recorta fotos que no son cuadradas. Esta ventana
// flotante muestra la imagen completa (object-fit:contain, sin recorte) al tocarla. Compartida
// (no solo Kanban) por si otra pantalla necesita lo mismo a futuro.
function tacticalAmpliarImagen(url, etiqueta){
  if(!url) return;
  const overlay = document.createElement('div');
  overlay.style.cssText = 'position:fixed; inset:0; background:rgba(26,32,44,0.88); z-index:100000; display:flex; align-items:center; justify-content:center; padding:24px; cursor:zoom-out;';
  overlay.innerHTML = `
    <div style="max-width:92vw; max-height:92vh; display:flex; flex-direction:column; align-items:center; cursor:default;" onclick="event.stopPropagation();">
      <img src="${url}" alt="${etiqueta||''}" style="max-width:92vw; max-height:82vh; object-fit:contain; border-radius:6px; box-shadow:0 12px 40px rgba(0,0,0,0.5); display:block;">
      ${etiqueta ? `<div style="color:#fff; font-size:0.85rem; margin-top:10px; text-align:center;">${etiqueta}</div>` : ''}
    </div>
    <button type="button" title="Cerrar" style="position:absolute; top:16px; right:20px; background:rgba(255,255,255,0.15); border:none; color:#fff; width:36px; height:36px; border-radius:50%; font-size:1.3rem; cursor:pointer; line-height:1;">×</button>`;
  overlay.onclick = () => overlay.remove();
  overlay.querySelector('button').onclick = () => overlay.remove();
  document.body.appendChild(overlay);
}

// precios_tactical.js
// Fuente única de precios de insumos compartidos entre las 8 herramientas de Tactical ERP.
// Se carga con <script src="precios_tactical.js"></script> ANTES del script principal de
// cada archivo. Los valores base de aquí abajo son los ya validados en el motor del hub
// (TACTICAL_ERP_HUB.html). Conde puede sobreescribirlos sin tocar código desde el
// Panel de Precios del hub (vista "precios") — esos cambios quedan en localStorage bajo
// la clave tactical_precios_override_v1 y tienen prioridad sobre los valores base.
// ==========================================

// Vendedores de la empresa -- compartido entre el hub y las 8 calculadoras, para poder filtrar
// Reportes por vendedor sin importar desde qué herramienta se hizo la cotización (Conde 2026-08-13).
const VENDEDORES = {
  "Norely Sarmiento": { correo: "contacto@tacticalmg.co", telefono: "311 222 8871" },
  "Helver Conde": { correo: "gerencia@tacticalmg.co", telefono: "320 840 1643" },
};

// Conde 2026-10-21: comerciales que atienden Rompecabezas personalizados (B2C): "hay 2 vendedores de rompecabezas, Norely y Yasmid".
// Se eligen al crear el pedido en Montajes B2C y salen como pestaña en el tablero Comercial del Hub. Aparte de VENDEDORES a propósito:
// Yasmid todavía no aparece en las calculadoras (ni en los PDF, que necesitan su correo y teléfono). Para agregar a alguien: ponerlo aquí.
const VENDEDORES_ROMPECABEZAS = ["Norely Sarmiento", "Yasmid"];

function tacticalLeerOverridesPrecios(){
  try{ return JSON.parse(localStorage.getItem('tactical_precios_override_v1')) || {}; }
  catch(e){ return {}; }
}
const TACTICAL_PRECIOS_OVERRIDE = tacticalLeerOverridesPrecios();

// Papeles agregados por Conde desde el Panel de Precios (no forman parte del catálogo fijo de
// PRECIOS_BASE_SUSTRATOS de abajo). Cada uno lleva su propia lista de calculadoras donde debe
// aparecer, elegida a mano por Conde al crearlo (2026-08-19: "Eliges en cuáles calculadoras").
function tacticalLeerSustratosCustom(){
  try{ return JSON.parse(localStorage.getItem('tactical_sustratos_custom_v1')) || []; }
  catch(e){ return []; }
}
const TACTICAL_SUSTRATOS_CUSTOM = tacticalLeerSustratosCustom();
// Calculadoras que ofrecen selección de sustrato/papel (Promocionales y Cotización Manual no aplican).
const TACTICAL_CALCULADORAS_SUSTRATOS = [
  {id:'cuadernos', label:'Cuadernos (Hub)'},
  {id:'bolsas', label:'Bolsas'},
  {id:'cajas', label:'Cajas'},
  {id:'carpetas', label:'Carpetas'},
  {id:'volantes', label:'Volantes/Afiches/Plegables'},
  {id:'universal', label:'Calculadora Universal'},
  {id:'rompecabezas', label:'Rompecabezas'},
  {id:'cubo_rubik', label:'Cubo Rubik'},
];

function tacticalMergeNivel1(base, ov){ return Object.assign({}, base, ov||{}); }
function tacticalMergeNivel2(base, ov){
  const out = {};
  for(const k in base) out[k] = Object.assign({}, base[k], (ov && ov[k]) || {});
  return out;
}

/* ---- PAPEL / SUSTRATOS (tabla maestra completa; cada calculadora toma el subconjunto que le aplica) ---- */
const PRECIOS_BASE_SUSTRATOS = {
  "Bond__60": {p6090:177.30, p70100:229.50},
  "Bond__70": {p6090:206.10, p70100:267.30},
  "Bond__75": {p6090:221.40, p70100:287.10},
  "Bond__90": {p6090:265.50, p70100:343.80},
  "Bond__115": {p6090:null, p70100:459.00},
  "Propalcote__80": {p6090:null, p70100:308.70},
  "Propalcote__90": {p6090:267.30, p70100:348.30},
  "Propalcote__115": {p6090:343.80, p70100:448.20},
  "Propalcote__150": {p6090:472.50, p70100:612.90},
  "Propalcote__200": {p6090:603.90, p70100:810.00},
  "Propalcote__240": {p6090:807.00, p70100:1050.00},
  "Propalcote__300": {p6090:910.80, p70100:1182.60},
  "Propalcote__350": {p6090:null, p70100:1381.50},
  "Cartulina C11__190": {p6090:null, p70100:684.00},
  "Cartulina C12__205": {p6090:580.50, p70100:753.30},
  "Cartulina C14__225": {p6090:637.20, p70100:826.20},
  "Cartulina C16__255": {p6090:722.70, p70100:936.90},
  "Cartulina C18__275": {p6090:779.40, p70100:1009.80},
  "Cartulina C20__305": {p6090:864.00, p70100:1120.50},
  "Cartulina C22__330": {p6090:null, p70100:1212.30},
  "Eart Pact__70": {p6090:218.49, p70100:277.31},
  "Bristol Color__150": {p6090:null, p70100:613.45},
  "Bristol Blanca__140": {p6090:null, p70100:554.62},
  "Kraft Cartón__335": {p6090:null, p70100:924.37},
  "Kraft__98": {p6090:null, p70100:352.94},
  "Kraft__120": {p6090:null, p70100:369.75},
  "Book Cream__56.2": {p6090:184.87, p70100:218.49},
  "Adhesivo Ritrama - Corriente__160": {p6090:null, p70100:1596.64},
  "Adhesivo Ritrama - Seguridad__160": {p6090:null, p70100:1915.97},
  "Adhesivo Ritrama - Vinilo Blanco__220": {p6090:null, p70100:5007.56},
  "Adhesivo Ritrama - Transparente__160": {p6090:null, p70100:5007.56},
  "Adhesivo Ritrama - Polipropileno__220": {p6090:null, p70100:4484.03},
  "Adhesivo Ritrama - Bond__160": {p6090:null, p70100:2147.06},
  "Adhesivo Arclad - PXH K80__160": {p6090:null, p70100:1478.99},
  "Adhesivo Arclad - Corriente P3__160": {p6090:null, p70100:1672.27},
  "Adhesivo Arclad - Hotmelt__160": {p6090:null, p70100:2012.61},
  "Adhesivo Arclad - P4__160": {p6090:null, p70100:2268.91},
};
const PRECIOS_SUSTRATOS_MAESTRO = tacticalMergeNivel2(PRECIOS_BASE_SUSTRATOS, TACTICAL_PRECIOS_OVERRIDE.sustratos);
function tacticalSeleccionarSustratos(claves, calculadoraId){
  const out = {};
  claves.forEach(k => { out[k] = PRECIOS_SUSTRATOS_MAESTRO[k] || {p6090:null, p70100:null}; });
  if(calculadoraId){
    TACTICAL_SUSTRATOS_CUSTOM.forEach(s => {
      if(!(s.calculadoras||[]).includes(calculadoraId)) return;
      const clave = s.nombre + '__' + s.gramaje;
      const ov = (TACTICAL_PRECIOS_OVERRIDE.sustratos && TACTICAL_PRECIOS_OVERRIDE.sustratos[clave]) || {};
      out[clave] = {
        p6090: ov.p6090 !== undefined ? ov.p6090 : s.p6090,
        p70100: ov.p70100 !== undefined ? ov.p70100 : s.p70100,
      };
    });
  }
  return out;
}

/* ---- IMPRESIÓN OFFSET ---- */
const PRECIOS_OFFSET_CTP_COP = tacticalMergeNivel1({medio_pliego:22000, cuarto:11000, octavo:9000}, TACTICAL_PRECIOS_OVERRIDE.offsetCtp);
const PRECIOS_OFFSET_MILLAR_COP = tacticalMergeNivel1({medio_pliego_color:25000, medio_pliego_policromia_4x0:100000, cuarto:17000, octavo:12000}, TACTICAL_PRECIOS_OVERRIDE.offsetMillar);
const PRECIOS_OFFSET_RECARGO_FONDO_PLENO_COP = tacticalMergeNivel1({medio_pliego:90000, cuarto:50000, octavo:50000}, TACTICAL_PRECIOS_OVERRIDE.offsetRecargoFondoPleno);
// Conde 2026-10-20: lista de precios de CARTÓN CORRUGADO (proveedor MIC, lista 2026). Precio por HOJA, en pesos, MÁS IVA; la medida es de la hoja en cm.
// Solo se anexaron el Calibre C-620K y el Microcorrugado (lo demás de la lista -- doble pared, C-930K, C-790K, C-720K, C-540K, B-540K y cajas -- no se usa).
// Se editan desde el Panel de Precios (mismo mecanismo que el resto: override en TACTICAL_PRECIOS_OVERRIDE). Todavía ninguna calculadora los consume.
const PRECIOS_BASE_CARTON_C620K = {
  "204x157":18600, "205x123":14600, "205x103":12200, "204x94":11000, "194x150":16800, "187x112":12200, "163x122":11500,
  "164x196":18600, "167x110":10600, "155x87":7800, "146x196":16600, "146x155":13000, "147x86":7400, "142x103":8500,
  "133x196":15000, "132x164":12000, "138x98":7800, "125x125":9000, "106x85":5200, "100x78":4500, "105x67":3800,
};
const PRECIOS_BASE_CARTON_MICRO = {
  "Micro Blanco 110x145":12000, "Micro Kraft 125x125":8000, "Micro Kraft 85x142":6200, "Micro Kraft 126x83":5500,
  "Micro Kraft 126x111":7300, "Micro Kraft 100x107":5600,
};
const PRECIOS_CARTON_C620K_COP = tacticalMergeNivel1(PRECIOS_BASE_CARTON_C620K, TACTICAL_PRECIOS_OVERRIDE.cartonC620K);
const PRECIOS_CARTON_MICRO_COP = tacticalMergeNivel1(PRECIOS_BASE_CARTON_MICRO, TACTICAL_PRECIOS_OVERRIDE.cartonMicro);
const tacticalEtiquetasCarton = (obj, prefijo) => Object.fromEntries(Object.keys(obj).map(k => [k, prefijo + k.replace(/(\d)x(\d)/g, '$1 × $2') + ' cm']));
const PRECIOS_OFFSET_TOLERANCIA_MERMA_MILLAR = (TACTICAL_PRECIOS_OVERRIDE.offsetToleranciaMerma != null) ? TACTICAL_PRECIOS_OVERRIDE.offsetToleranciaMerma : 180;

/* ---- IMPRESIÓN DIGITAL ---- Conde 2026-11-13: un solo tarifario para TODAS las calculadoras (el de
   Cuadernos, con pliego máximo color a $1.130). Se conservan las dos claves porque cada calculadora
   lee la suya y el Panel de Precios guarda los ajustes por separado; los valores base son iguales. */
const PRECIOS_DIGITAL_CLIC_CUADERNOS = tacticalMergeNivel2({ carta:{color:750, negro:350}, octavo:{color:900, negro:450}, pliego_max:{color:1130, negro:550} }, TACTICAL_PRECIOS_OVERRIDE.digitalClicCuadernos);
const PRECIOS_DIGITAL_CLIC_OTRAS_LINEAS = tacticalMergeNivel2({ carta:{color:750, negro:350}, octavo:{color:900, negro:450}, pliego_max:{color:1130, negro:550} }, TACTICAL_PRECIOS_OVERRIDE.digitalClicOtrasLineas);

/* ---- ACABADOS ---- */
const PRECIOS_PLASTIFICADO_COP_M2 = (TACTICAL_PRECIOS_OVERRIDE.plastificadoM2 != null) ? TACTICAL_PRECIOS_OVERRIDE.plastificadoM2 : 950;
const PRECIOS_PLASTIFICADO_PISO_COP = (TACTICAL_PRECIOS_OVERRIDE.plastificadoPiso != null) ? TACTICAL_PRECIOS_OVERRIDE.plastificadoPiso : 30000;
const PRECIOS_COLAMINADO_COP_M2 = (TACTICAL_PRECIOS_OVERRIDE.colaminadoM2 != null) ? TACTICAL_PRECIOS_OVERRIDE.colaminadoM2 : 900;

// ---- ACABADOS ADICIONALES (creados por Conde desde el Panel de Precios, 2026-08-19) ----
// Igual que los papeles custom: se cobran por m² (área de la pieza × cantidad), igual que
// Plastificado/Colaminado de arriba, y cada uno lleva su propia lista de calculadoras donde
// aparece como checkbox opcional. El precio se puede reeditar después desde el Panel de Precios
// -- el override vive en TACTICAL_PRECIOS_OVERRIDE.acabadosCustom, mismo patrón que los papeles.
function tacticalLeerAcabadosCustom(){
  try{ return JSON.parse(localStorage.getItem('tactical_acabados_custom_v1')) || []; }
  catch(e){ return []; }
}
const TACTICAL_ACABADOS_CUSTOM = tacticalLeerAcabadosCustom();
function tacticalAcabadosDisponibles(calculadoraId){
  return TACTICAL_ACABADOS_CUSTOM.filter(a => (a.calculadoras||[]).includes(calculadoraId)).map(a => {
    const ov = TACTICAL_PRECIOS_OVERRIDE.acabadosCustom && TACTICAL_PRECIOS_OVERRIDE.acabadosCustom[a.id];
    return { id: a.id, nombre: a.nombre, precioM2: (ov != null) ? ov : a.precioM2 };
  });
}
function tacticalRenderAcabadosCustomHtml(calculadoraId, prefijoId){
  const lista = tacticalAcabadosDisponibles(calculadoraId);
  if(lista.length === 0) return '';
  return `<div class="fila" style="flex-direction:column; align-items:flex-start; gap:6px;">
    <label style="font-weight:bold;">Acabados adicionales (opcional):</label>
    ${lista.map(a => `<label style="font-weight:normal; display:flex; align-items:center; gap:6px; margin:0;">
      <input type="checkbox" id="${prefijoId}-${a.id}">
      ${a.nombre} ($${Math.round(a.precioM2).toLocaleString('es-CO')}/m²)
    </label>`).join('')}
  </div>`;
}
function tacticalLeerAcabadosSeleccionados(calculadoraId, prefijoId){
  return tacticalAcabadosDisponibles(calculadoraId).filter(a => {
    const el = document.getElementById(`${prefijoId}-${a.id}`);
    return el && el.checked;
  });
}
function tacticalCostoAcabadosCustom(seleccionados, areaM2, cantidad){
  let costoTotal = 0;
  const lineas = seleccionados.map(a => {
    const costo = areaM2*cantidad*a.precioM2;
    costoTotal += costo;
    return { nombre: a.nombre, costo };
  });
  return { costoTotal, lineas };
}

/* ---- IMANES (Volantes) -- lámina Imán C5 100x60cm de la que se cortan las piezas,
   y corte por láser (Conde 2026-08-14, precio de corte láser aún sin definir por Conde
   -- placeholder editable en el Panel de Precios hasta que él lo ajuste). ---- */
const PRECIOS_IMAN_C5_LAMINA_COP = (TACTICAL_PRECIOS_OVERRIDE.imanC5Lamina != null) ? TACTICAL_PRECIOS_OVERRIDE.imanC5Lamina : 12000;
const PRECIOS_CORTE_LASER_IMAN_COP = (TACTICAL_PRECIOS_OVERRIDE.corteLaserIman != null) ? TACTICAL_PRECIOS_OVERRIDE.corteLaserIman : 500;

/* ---- ROMPECABEZAS PERSONALIZADOS (venta directa, B2C) -- Conde 2026-11-28 ----
   Costo por unidad para el indicador "¿Cuánto me deja cada rompecabezas personalizado?". Valores dados por Conde; los que no
   dio (costo del minuto de diseño y comercial) arrancan en la mano de obra de planta del ERP ($125/min). Editables en el Panel. */
const PRECIOS_B2C = {
  b2cBaseLamina: (TACTICAL_PRECIOS_OVERRIDE.b2cBaseLamina != null) ? TACTICAL_PRECIOS_OVERRIDE.b2cBaseLamina : 14000,
  b2cMermaPct: (TACTICAL_PRECIOS_OVERRIDE.b2cMermaPct != null) ? TACTICAL_PRECIOS_OVERRIDE.b2cMermaPct : 10,
  b2cCorteMinuto: (TACTICAL_PRECIOS_OVERRIDE.b2cCorteMinuto != null) ? TACTICAL_PRECIOS_OVERRIDE.b2cCorteMinuto : 480,
  b2cCorteMinimo: (TACTICAL_PRECIOS_OVERRIDE.b2cCorteMinimo != null) ? TACTICAL_PRECIOS_OVERRIDE.b2cCorteMinimo : 3000,
  b2cCorteMin1000: (TACTICAL_PRECIOS_OVERRIDE.b2cCorteMin1000 != null) ? TACTICAL_PRECIOS_OVERRIDE.b2cCorteMin1000 : 30,
  b2cLimpiezaMin30: (TACTICAL_PRECIOS_OVERRIDE.b2cLimpiezaMin30 != null) ? TACTICAL_PRECIOS_OVERRIDE.b2cLimpiezaMin30 : 4,
  b2cLimpiezaMin1000: (TACTICAL_PRECIOS_OVERRIDE.b2cLimpiezaMin1000 != null) ? TACTICAL_PRECIOS_OVERRIDE.b2cLimpiezaMin1000 : 30,
  b2cManoObraMinuto: (TACTICAL_PRECIOS_OVERRIDE.b2cManoObraMinuto != null) ? TACTICAL_PRECIOS_OVERRIDE.b2cManoObraMinuto : 300,
  b2cDisenoMinChico: (TACTICAL_PRECIOS_OVERRIDE.b2cDisenoMinChico != null) ? TACTICAL_PRECIOS_OVERRIDE.b2cDisenoMinChico : 5,
  b2cDisenoMinGrande: (TACTICAL_PRECIOS_OVERRIDE.b2cDisenoMinGrande != null) ? TACTICAL_PRECIOS_OVERRIDE.b2cDisenoMinGrande : 10,
  b2cDisenoMinuto: (TACTICAL_PRECIOS_OVERRIDE.b2cDisenoMinuto != null) ? TACTICAL_PRECIOS_OVERRIDE.b2cDisenoMinuto : 300,
  b2cComercialMinPedido: (TACTICAL_PRECIOS_OVERRIDE.b2cComercialMinPedido != null) ? TACTICAL_PRECIOS_OVERRIDE.b2cComercialMinPedido : 0,
  b2cComercialMinuto: (TACTICAL_PRECIOS_OVERRIDE.b2cComercialMinuto != null) ? TACTICAL_PRECIOS_OVERRIDE.b2cComercialMinuto : 300,
  b2cBolsa: (TACTICAL_PRECIOS_OVERRIDE.b2cBolsa != null) ? TACTICAL_PRECIOS_OVERRIDE.b2cBolsa : 2500,
  b2cCaja: (TACTICAL_PRECIOS_OVERRIDE.b2cCaja != null) ? TACTICAL_PRECIOS_OVERRIDE.b2cCaja : 2500,
  b2cMono: (TACTICAL_PRECIOS_OVERRIDE.b2cMono != null) ? TACTICAL_PRECIOS_OVERRIDE.b2cMono : 600,
  b2cInsumosLimpieza30: (TACTICAL_PRECIOS_OVERRIDE.b2cInsumosLimpieza30 != null) ? TACTICAL_PRECIOS_OVERRIDE.b2cInsumosLimpieza30 : 500,
  b2cInsumosLimpieza1000: (TACTICAL_PRECIOS_OVERRIDE.b2cInsumosLimpieza1000 != null) ? TACTICAL_PRECIOS_OVERRIDE.b2cInsumosLimpieza1000 : 2000,
  b2cPautaMes: (TACTICAL_PRECIOS_OVERRIDE.b2cPautaMes != null) ? TACTICAL_PRECIOS_OVERRIDE.b2cPautaMes : 600000,
  b2cComercialSueldoMes: (TACTICAL_PRECIOS_OVERRIDE.b2cComercialSueldoMes != null) ? TACTICAL_PRECIOS_OVERRIDE.b2cComercialSueldoMes : 1400000,
  b2cComercialPct: (TACTICAL_PRECIOS_OVERRIDE.b2cComercialPct != null) ? TACTICAL_PRECIOS_OVERRIDE.b2cComercialPct : 30,
};
// Costo de hacer UNA unidad de un rompecabezas personalizado (sin comercial, que va por pedido). medida = "30x40" (cm).
function tacticalCostoUnidadRompecabezasB2C(fichas, medida){
  const P = PRECIOS_B2C, f = Math.max(1, Number(fichas) || 0);
  const m = String(medida || '').match(/([\d.,]+)\s*x\s*([\d.,]+)/i);
  const w = m ? parseFloat(m[1].replace(',', '.')) : 0, h = m ? parseFloat(m[2].replace(',', '.')) : 0;
  const areaReal = w * h / 10000;
  const areaM2 = areaReal * (1 + (P.b2cMermaPct || 0) / 100);
  const entre = (a, b) => a + (b - a) * Math.min(1, Math.max(0, (f - 30) / 970));   // de 30 a 1.000 fichas, en línea recta
  // Conde 2026-11-30: "actualiza esos precios para calcular el precio de los rompecabezas personalizados" -- la impresión + laminado en
  // plotter ya no es un valor fijo ($20.000/m²): sale del costo REAL de gran formato (vinilo laminado: uso de máquina + material +
  // laminado, que ya incluye su desperdicio de rollo). Una sola fuente: si cambia algo del plotter en el Panel, cambia aquí también.
  const impresion = areaReal * tacticalCostoGranFormatoM2('viniloLaminado').total;
  const base = areaM2 / 0.66 * P.b2cBaseLamina;
  const corte = Math.max(P.b2cCorteMinimo, P.b2cCorteMin1000 * f / 1000 * P.b2cCorteMinuto);
  // limpieza = tiempo de la persona + alcohol y trapos (Conde: ~$500 en los pequeños, ~$2.000 en los grandes)
  const limpieza = entre(P.b2cLimpiezaMin30, P.b2cLimpiezaMin1000) * P.b2cManoObraMinuto + entre(P.b2cInsumosLimpieza30 || 0, P.b2cInsumosLimpieza1000 || 0);
  const diseno = entre(P.b2cDisenoMinChico, P.b2cDisenoMinGrande) * P.b2cDisenoMinuto;
  const empaque = P.b2cBolsa + P.b2cCaja + P.b2cMono;
  return { impresion, base, corte, limpieza, diseno, empaque, total: impresion + base + corte + limpieza + diseno + empaque, sinMedida: !areaM2 };
}
// Costo de un pedido completo: cada ítem x su cantidad (el diseño se hace una vez por ítem) + el tiempo del comercial (una vez por pedido).
function tacticalCostoPedidoRompecabezasB2C(pedido){
  const items = (pedido && pedido.items && pedido.items.length) ? pedido.items : [];
  let total = 0, sinMedida = false;
  items.forEach(it => {
    const c = tacticalCostoUnidadRompecabezasB2C(it.fichas, it.medida);
    const n = Math.max(1, Number(it.cantidad) || 1);
    total += (c.total - c.diseno) * n + c.diseno;
    if(c.sinMedida) sinMedida = true;
  });
  if(!items.length) return null;
  total += PRECIOS_B2C.b2cComercialMinPedido * PRECIOS_B2C.b2cComercialMinuto;
  return { total, sinMedida };
}

/* ---- GRAN FORMATO (plotter ecosolvente 1,80 m, 4 tintas) -- Conde 2026-11-30 ----
   "Quiero que tengas los precios en los costos para la calculadora que se creará de gran formato: maneja ese precio base y luego
   generamos el incremento según el producto." Aquí solo vive el COSTO por m² (sin margen); la calculadora de gran formato (por
   construir) le pondrá el margen por producto. Datos de Conde: plotter $19 M, cabezal $1,5 M, ~60 m²/mes, tinta $100.000/L, se
   prende ~1 h al día, lo opera la diseñadora ($2.500.000/mes). Supuestos míos (editables): vida 5 años, cabezal cada 24 meses,
   mantenimiento $80.000/mes, 8 ml de tinta por m², 5 min de operario por m², materiales y laminado del mercado. Con los valores
   base: uso de máquina $10.381/m²; costo banner y vinilo blanco $15.556/m²; vinilo laminado $21.740/m². */
const PRECIOS_GRAN_FORMATO = {
  gfPlotterPrecio: (TACTICAL_PRECIOS_OVERRIDE.gfPlotterPrecio != null) ? TACTICAL_PRECIOS_OVERRIDE.gfPlotterPrecio : 19000000,
  gfPlotterVidaMeses: (TACTICAL_PRECIOS_OVERRIDE.gfPlotterVidaMeses != null) ? TACTICAL_PRECIOS_OVERRIDE.gfPlotterVidaMeses : 60,
  gfCabezalPrecio: (TACTICAL_PRECIOS_OVERRIDE.gfCabezalPrecio != null) ? TACTICAL_PRECIOS_OVERRIDE.gfCabezalPrecio : 1500000,
  gfCabezalMeses: (TACTICAL_PRECIOS_OVERRIDE.gfCabezalMeses != null) ? TACTICAL_PRECIOS_OVERRIDE.gfCabezalMeses : 24,
  gfMantenimientoMes: (TACTICAL_PRECIOS_OVERRIDE.gfMantenimientoMes != null) ? TACTICAL_PRECIOS_OVERRIDE.gfMantenimientoMes : 80000,
  gfLuzMes: (TACTICAL_PRECIOS_OVERRIDE.gfLuzMes != null) ? TACTICAL_PRECIOS_OVERRIDE.gfLuzMes : 33000,
  gfLimpiezasMes: (TACTICAL_PRECIOS_OVERRIDE.gfLimpiezasMes != null) ? TACTICAL_PRECIOS_OVERRIDE.gfLimpiezasMes : 17600,
  gfM2Mes: (TACTICAL_PRECIOS_OVERRIDE.gfM2Mes != null) ? TACTICAL_PRECIOS_OVERRIDE.gfM2Mes : 60,
  gfTintaLitro: (TACTICAL_PRECIOS_OVERRIDE.gfTintaLitro != null) ? TACTICAL_PRECIOS_OVERRIDE.gfTintaLitro : 100000,
  gfTintaMlM2: (TACTICAL_PRECIOS_OVERRIDE.gfTintaMlM2 != null) ? TACTICAL_PRECIOS_OVERRIDE.gfTintaMlM2 : 8,
  gfOperarioSueldoMes: (TACTICAL_PRECIOS_OVERRIDE.gfOperarioSueldoMes != null) ? TACTICAL_PRECIOS_OVERRIDE.gfOperarioSueldoMes : 2500000,
  gfOperarioHorasMes: (TACTICAL_PRECIOS_OVERRIDE.gfOperarioHorasMes != null) ? TACTICAL_PRECIOS_OVERRIDE.gfOperarioHorasMes : 192,
  gfOperarioMinM2: (TACTICAL_PRECIOS_OVERRIDE.gfOperarioMinM2 != null) ? TACTICAL_PRECIOS_OVERRIDE.gfOperarioMinM2 : 5,
  gfMermaPct: (TACTICAL_PRECIOS_OVERRIDE.gfMermaPct != null) ? TACTICAL_PRECIOS_OVERRIDE.gfMermaPct : 15,
  gfBannerM2: (TACTICAL_PRECIOS_OVERRIDE.gfBannerM2 != null) ? TACTICAL_PRECIOS_OVERRIDE.gfBannerM2 : 4500,
  gfViniloBlancoM2: (TACTICAL_PRECIOS_OVERRIDE.gfViniloBlancoM2 != null) ? TACTICAL_PRECIOS_OVERRIDE.gfViniloBlancoM2 : 4500,
  gfLaminadoM2: (TACTICAL_PRECIOS_OVERRIDE.gfLaminadoM2 != null) ? TACTICAL_PRECIOS_OVERRIDE.gfLaminadoM2 : 5000,
  gfLaminarMinM2: (TACTICAL_PRECIOS_OVERRIDE.gfLaminarMinM2 != null) ? TACTICAL_PRECIOS_OVERRIDE.gfLaminarMinM2 : 2,
};
// Costo por m² de un material de gran formato. material: 'banner' | 'vinilo' | 'viniloLaminado'. Devuelve el desglose.
function tacticalCostoGranFormatoM2(material){
  const G = PRECIOS_GRAN_FORMATO;
  const m2Mes = Math.max(1, G.gfM2Mes || 1);
  const minutoOperario = (G.gfOperarioSueldoMes || 0) / Math.max(1, G.gfOperarioHorasMes || 1) / 60;
  const fijoMes = (G.gfPlotterPrecio || 0) / Math.max(1, G.gfPlotterVidaMeses || 1) + (G.gfCabezalPrecio || 0) / Math.max(1, G.gfCabezalMeses || 1)
    + (G.gfMantenimientoMes || 0) + (G.gfLuzMes || 0) + (G.gfLimpiezasMes || 0);
  const fijoM2 = fijoMes / m2Mes;
  const tinta = (G.gfTintaMlM2 || 0) / 1000 * (G.gfTintaLitro || 0);
  const operario = (G.gfOperarioMinM2 || 0) * minutoOperario;
  const maquina = fijoM2 + tinta + operario;
  const merma = 1 + (G.gfMermaPct || 0) / 100;
  const base = material === 'banner' ? G.gfBannerM2 : G.gfViniloBlancoM2;
  const materialM2 = (base || 0) * merma;
  const laminado = material === 'viniloLaminado' ? (G.gfLaminadoM2 || 0) * merma + (G.gfLaminarMinM2 || 0) * minutoOperario : 0;
  return { fijoMes, fijoM2, tinta, operario, maquina, material: materialM2, laminado, total: maquina + materialM2 + laminado, minutoOperario };
}

/* ---- COSTOS GENERALES (aplican a toda cotización) ---- */
const PRECIOS_DISENO_COSTO_NORMAL = (TACTICAL_PRECIOS_OVERRIDE.disenoNormal != null) ? TACTICAL_PRECIOS_OVERRIDE.disenoNormal : 40000;
const PRECIOS_DISENO_COSTO_REDUCIDO = (TACTICAL_PRECIOS_OVERRIDE.disenoReducido != null) ? TACTICAL_PRECIOS_OVERRIDE.disenoReducido : 20000;
const PRECIOS_ESCUDO_BAJOS_MONTOS_UMBRAL = (TACTICAL_PRECIOS_OVERRIDE.escudoUmbral != null) ? TACTICAL_PRECIOS_OVERRIDE.escudoUmbral : 150000;
const PRECIOS_FONDO_SEGURIDAD_TRAMOS = TACTICAL_PRECIOS_OVERRIDE.fondoSeguridad || [[500000,0.09],[1000000,0.07],[3000000,0.05],[Infinity,0.03]];

/* ---- TROQUELADO (Conde 2026-12-12, auditoría: antes estaba escrito a mano en cada calculadora; ahora se edita en el Panel) ---- */
function preciosOverrideNum(clave, base){ return (TACTICAL_PRECIOS_OVERRIDE[clave] != null) ? TACTICAL_PRECIOS_OVERRIDE[clave] : base; }
const PRECIOS_TROQUELADO_COP_MILLAR = preciosOverrideNum('troqueladoMillar', 35000);   // Bolsas, Cajas, Carpetas, Cubo Rubik: por millar o fracción
const PRECIOS_TROQUELADO_ROMPECABEZAS = {
  minimo: preciosOverrideNum('troqRompeMinimo', 60000),
  millar: preciosOverrideNum('troqRompeMillar', 80000),             // 31-69 fichas
  millarChico: preciosOverrideNum('troqRompeMillarChico', 40000),   // <=30 fichas: tarifa y piso
  millarGrande: preciosOverrideNum('troqRompeMillarGrande', 100000), // >=70 fichas (línea Macro)
};

/* ---- Metadatos para el Panel de Precios (hub) ---- */
const PRECIOS_CAMPOS_PANEL = [
  {grupo:"Papel / Sustratos", tipo:"sustratos", clave:"sustratos", base:PRECIOS_BASE_SUSTRATOS},
  {grupo:"Impresión Offset — Plancha (CTP)", tipo:"nivel1", clave:"offsetCtp", base:{medio_pliego:22000, cuarto:11000, octavo:9000}, etiquetas:{medio_pliego:"Medio pliego", cuarto:"Cuarto de pliego", octavo:"Octavo de pliego"}},
  {grupo:"Impresión Offset — Millar (tiro)", tipo:"nivel1", clave:"offsetMillar", base:{medio_pliego_color:25000, medio_pliego_policromia_4x0:100000, cuarto:17000, octavo:12000}, etiquetas:{medio_pliego_color:"Medio pliego (1-2 tintas)", medio_pliego_policromia_4x0:"Medio pliego policromía 4x0", cuarto:"Cuarto de pliego", octavo:"Octavo de pliego"}},
  {grupo:"Impresión Offset — Recargo fondo pleno", tipo:"nivel1", clave:"offsetRecargoFondoPleno", base:{medio_pliego:90000, cuarto:50000, octavo:50000}, etiquetas:{medio_pliego:"Medio pliego", cuarto:"Cuarto de pliego", octavo:"Octavo de pliego"}},
  {grupo:"Impresión Digital — Cuadernos ($/clic)", tipo:"nivel2", clave:"digitalClicCuadernos", base:{ carta:{color:750, negro:350}, octavo:{color:900, negro:450}, pliego_max:{color:1130, negro:550} }},
  {grupo:"Impresión Digital — Otras líneas ($/clic)", tipo:"nivel2", clave:"digitalClicOtrasLineas", base:{ carta:{color:750, negro:350}, octavo:{color:900, negro:450}, pliego_max:{color:1130, negro:550} }},
  {grupo:"Acabados", tipo:"simple", customAcabados:true, campos:[
    {clave:"plastificadoM2", etiqueta:"Plastificado ($/m²)", base:950},
    {clave:"plastificadoPiso", etiqueta:"Plastificado (piso mínimo OT)", base:30000},
    {clave:"colaminadoM2", etiqueta:"Colaminado ($/m²)", base:900},
  ]},
  {grupo:"Troquelado", tipo:"simple", campos:[
    {clave:"troqueladoMillar", etiqueta:"Troquelado Bolsas, Cajas, Carpetas y Cubo Rubik ($ por millar o fracción)", base:35000},
    {clave:"troqRompeMinimo", etiqueta:"Rompecabezas: troquelado mínimo por trabajo ($, de 31 fichas en adelante)", base:60000},
    {clave:"troqRompeMillar", etiqueta:"Rompecabezas 31-69 fichas ($ por millar)", base:80000},
    {clave:"troqRompeMillarChico", etiqueta:"Rompecabezas hasta 30 fichas ($ por millar, también es el mínimo)", base:40000},
    {clave:"troqRompeMillarGrande", etiqueta:"Rompecabezas 70 fichas o más, línea Macro ($ por millar)", base:100000},
  ]},
  {grupo:"Cartón corrugado C-620K (lista MIC 2026 — $ por hoja, + IVA)", tipo:"nivel1", clave:"cartonC620K", base:PRECIOS_BASE_CARTON_C620K, etiquetas:tacticalEtiquetasCarton(PRECIOS_BASE_CARTON_C620K, 'C-620K — ')},
  {grupo:"Cartón microcorrugado (lista MIC 2026 — $ por hoja, + IVA)", tipo:"nivel1", clave:"cartonMicro", base:PRECIOS_BASE_CARTON_MICRO, etiquetas:tacticalEtiquetasCarton(PRECIOS_BASE_CARTON_MICRO, '')},
  {grupo:"Imanes (Volantes)", tipo:"simple", campos:[
    {clave:"imanC5Lamina", etiqueta:"Lámina Imán C5 100x60cm ($/lámina)", base:12000},
    {clave:"corteLaserIman", etiqueta:"Corte láser imán ($/pieza -- AJUSTAR con proveedor real)", base:500},
  ]},
  {grupo:"Rompecabezas personalizados (costo por unidad, para saber cuánto deja cada uno) -- la impresión + laminado en plotter sale del grupo Gran formato", tipo:"simple", campos:[
    {clave:"b2cBaseLamina", etiqueta:"Base poliestireno: lámina 100x66 cm ($, antes de IVA)", base:14000},
    {clave:"b2cMermaPct", etiqueta:"Desperdicio de material (% extra sobre el tamaño del rompecabezas)", base:10},
    {clave:"b2cCorteMinuto", etiqueta:"Corte láser ($/minuto) -- $800 comercial menos 40%", base:480},
    {clave:"b2cCorteMinimo", etiqueta:"Corte: mínimo por rompecabezas ($)", base:3000},
    {clave:"b2cCorteMin1000", etiqueta:"Corte: minutos de uno de 1.000 fichas", base:30},
    {clave:"b2cLimpiezaMin30", etiqueta:"Limpieza: minutos de uno de 30 fichas", base:4},
    {clave:"b2cLimpiezaMin1000", etiqueta:"Limpieza: minutos de uno de 1.000 fichas", base:30},
    {clave:"b2cManoObraMinuto", etiqueta:"Limpieza: mano de obra ($/minuto)", base:300},
    {clave:"b2cDisenoMinChico", etiqueta:"Diseño (ajuste e impresión): minutos de uno pequeño (30 fichas)", base:5},
    {clave:"b2cDisenoMinGrande", etiqueta:"Diseño (ajuste e impresión): minutos de uno grande (1.000 fichas)", base:10},
    {clave:"b2cDisenoMinuto", etiqueta:"Diseño: costo del minuto ($)", base:300},
    {clave:"b2cComercialMinPedido", etiqueta:"Comercial: minutos por pedido (déjalo en 0: el tiempo comercial ya va en el % del sueldo de abajo)", base:0},
    {clave:"b2cComercialMinuto", etiqueta:"Comercial: costo del minuto ($)", base:300},
    {clave:"b2cBolsa", etiqueta:"Bolsa ($/unidad)", base:2500},
    {clave:"b2cCaja", etiqueta:"Caja ($/unidad)", base:2500},
    {clave:"b2cMono", etiqueta:"Moño ($/unidad)", base:600},
    {clave:"b2cInsumosLimpieza30", etiqueta:"Insumos de limpieza (alcohol, trapos): uno de 30 fichas ($)", base:500},
    {clave:"b2cInsumosLimpieza1000", etiqueta:"Insumos de limpieza (alcohol, trapos): uno de 1.000 fichas ($)", base:2000},
    {clave:"b2cPautaMes", etiqueta:"Pauta en Meta para personalizados ($ al mes)", base:600000},
    {clave:"b2cComercialSueldoMes", etiqueta:"Costo mensual de la comercial (Conde: gana $1.400.000 y trabaja el 70% del tiempo)", base:1400000},
    {clave:"b2cComercialPct", etiqueta:"% del tiempo de la comercial dedicado a rompecabezas (incluye a quienes no compran)", base:30},
  ]},
  {grupo:"Gran formato: costo por m² (plotter 1,80 m ecosolvente) -- base para la futura calculadora; banner y vinilo blanco ~$15.556/m², vinilo laminado ~$21.740/m²", tipo:"simple", campos:[
    {clave:"gfPlotterPrecio", etiqueta:"Plotter: precio de compra ($) -- chino 1,80 m, comprado hace ~3 años", base:19000000},
    {clave:"gfPlotterVidaMeses", etiqueta:"Plotter: meses en que se paga (vida útil)", base:60},
    {clave:"gfCabezalPrecio", etiqueta:"Cabezal de repuesto ($)", base:1500000},
    {clave:"gfCabezalMeses", etiqueta:"Cabezal: meses que dura (supuesto)", base:24},
    {clave:"gfMantenimientoMes", etiqueta:"Mantenimiento: líquido de limpieza, esponjas, filtros ($ al mes, supuesto)", base:80000},
    {clave:"gfLuzMes", etiqueta:"Luz del plotter ($ al mes; se prende ~1 h al día)", base:33000},
    {clave:"gfLimpiezasMes", etiqueta:"Tinta de las limpiezas al prender ($ al mes)", base:17600},
    {clave:"gfM2Mes", etiqueta:"m² impresos al mes (todo lo del plotter, incluidos rompecabezas)", base:60},
    {clave:"gfTintaLitro", etiqueta:"Tinta ecosolvente 4 colores ($ por litro)", base:100000},
    {clave:"gfTintaMlM2", etiqueta:"Tinta: ml por m² impreso", base:8},
    {clave:"gfOperarioSueldoMes", etiqueta:"Quien opera el plotter: costo mensual ($) -- diseñadora", base:2500000},
    {clave:"gfOperarioHorasMes", etiqueta:"Quien opera el plotter: horas de trabajo al mes", base:192},
    {clave:"gfOperarioMinM2", etiqueta:"Minutos de operario por m² (archivo, cargar rollo, vigilar, bajar y cortar)", base:5},
    {clave:"gfMermaPct", etiqueta:"Desperdicio de material (% extra: márgenes, pruebas, puntas de rollo)", base:15},
    {clave:"gfBannerM2", etiqueta:"Banner 13 oz ($ por m² de material)", base:4500},
    {clave:"gfViniloBlancoM2", etiqueta:"Vinilo blanco ($ por m² de material)", base:4500},
    {clave:"gfLaminadoM2", etiqueta:"Laminado frío ($ por m² de material, supuesto)", base:5000},
    {clave:"gfLaminarMinM2", etiqueta:"Minutos de operario para laminar 1 m²", base:2},
  ]},
  {grupo:"Costos generales", tipo:"simple", campos:[
    {clave:"disenoNormal", etiqueta:"Diseño (costo normal)", base:40000},
    {clave:"disenoReducido", etiqueta:"Diseño (costo reducido)", base:20000},
    {clave:"escudoUmbral", etiqueta:"Umbral escudo bajos montos", base:150000},
    {clave:"offsetToleranciaMerma", etiqueta:"Tolerancia de merma por millar (unidades)", base:180},
  ]},
];

/* ---- NUMERACIÓN DE COTIZACIONES / ÓRDENES DE PRODUCCIÓN (OT) ----
   Formato: OT-AAMM-CC (año 2 dígitos + mes 2 dígitos + consecutivo, mínimo 2 dígitos, sin tope).
   El consecutivo NO se reinicia cada mes -- sigue sumando durante todo el año y solo vuelve a 01
   el 1 de enero. Ej: primera cotización de agosto 2026 -> OT-2608-01; si en septiembre ya van 15
   -> OT-2609-16; primera cotización de 2027 -> OT-2701-01. Compartido por las 8 calculadoras + el
   hub para que el número de OT/cotización sea el mismo consecutivo único en todo el ERP (Conde
   2026-08-12).
   Migrado a Supabase 2026-08-20 (Conde: "falta migrar algo más?" -> este era el hueco real que
   quedaba): antes cada navegador contaba por su cuenta en localStorage -- dos personas en
   dispositivos distintos el mismo mes podían generar el mismo número de OT sin darse cuenta. Ahora
   usa el RPC atómico `siguiente_ot()` (ya existe en Supabase desde el arreglo de Contabilidad,
   mismo criterio que siguiente_numero() para FV/CC/etc., ver schema.sql) -- un solo consecutivo
   real por año, sin importar cuántos dispositivos lo pidan al mismo tiempo. Por eso ahora es
   asíncrona (antes no lo era) -- todo el que la llama debe usar await. Si por algún motivo la
   llamada a Supabase falla (sin internet, etc.) cae de respaldo al contador local viejo, para no
   dejar a alguien sin poder generar su Orden de Producción en ese momento. */
async function tacticalSiguienteOT(fecha){
  try{
    const { data, error } = await tacticalSupabase.rpc('siguiente_ot');
    if(error) throw error;
    return data;
  } catch(e){
    console.error('No se pudo generar el número de OT desde Supabase, se usó el contador local de respaldo:', e);
    fecha = fecha || new Date();
    const anio = fecha.getFullYear();
    const yy = String(anio).slice(-2);
    const mm = String(fecha.getMonth()+1).padStart(2,'0');
    const counterKey = 'tactical_ot_counter_' + anio;
    const n = (parseInt(localStorage.getItem(counterKey)||'0', 10) || 0) + 1;
    localStorage.setItem(counterKey, String(n));
    const cc = String(n).padStart(2,'0');
    return `OT-${yy}${mm}-${cc}`;
  }
}

/* ==========================================
   TABLA "PRODUCTOS COTIZADOS" DEL PDF DE COTIZACIÓN (Conde 2026-11-07)
   "optimizar espacio: para varios productos la cotización queda enorme" -- UNA sola copia compartida por las 8 calculadoras +
   Producto Libre + Hub (antes estaba copiada 9 veces). Cambios:
   A) títulos de una línea (Cant. · Unitario · Subtotal · IVA · Total) con la nota "Unitario y subtotal sin IVA".
   B) cada producto en 2 filas: arriba el nombre corto y los números; abajo el detalle en letra pequeña a TODO el ancho. La foto se conserva
      (56px, a la izquierda de las 2 filas) -- Conde: "la foto déjala, es muy importante".
   IVA: si el cliente es Personalizado (Cuenta de Cobro, aplicaIva=false) NO se calcula IVA por línea: sin columnas Subtotal/IVA y el unitario
   es monto/cantidad (antes se dividía entre 1,19 igual y mostraba un precio por unidad más bajo del real).
   lineas: [{desc, cantidad, monto (total de la línea, con IVA si aplica), precioUnitario (sin IVA, opcional), fotoUrl, videoUrl}]
   opts: { aplicaIva (default true), fmt (formato de pesos de cada herramienta), negrilla (cotTextoConNegrilla) }
   ========================================== */
function tacticalPdfPartirDescripcion(desc){
  const t = String(desc == null ? '' : desc).trim();
  const impar = s => ((s.match(/\*\*/g) || []).length % 2) === 1;     // **negrilla** cortada a la mitad: no se parte
  let tit = t, det = '';
  const i = t.indexOf(':');
  if(i > 0 && i <= 70){ tit = t.slice(0, i); det = t.slice(i + 1).trim(); }
  else if(t.length > 70){
    // sin dos puntos: el nombre llega hasta la primera coma (ej. '100 CUADERNOS tamaño 24 x 17 cms, tapa dura…'). 2026-11-26: la coma
    // decimal de una medida ('20,5 x 16,5 cm') NO cuenta -- antes partía el título en 'Rompecabezas de 12 fichas 20' / '5 x 16,5 cm…'.
    const mComa = /(?<!\d),|,(?!\d)/.exec(t);
    const coma = mComa ? mComa.index : -1;
    if(coma >= 15 && coma <= 70){ tit = t.slice(0, coma); det = t.slice(coma + 1).trim(); }
    else {
      const corte = t.lastIndexOf(' ', 60);
      const c = corte > 20 ? corte : 60;
      tit = t.slice(0, c).trim(); det = t.slice(c).trim();
    }
  }
  if(impar(tit) || impar(det)) return [t, ''];
  return [tit, det];
}
function tacticalPdfTablaProductosHtml(lineas, opts){
  opts = opts || {};
  const aplicaIva = opts.aplicaIva !== false;
  const fmt = opts.fmt || (n => '$' + Math.round(n).toLocaleString('es-CO'));
  const neg = opts.negrilla || (t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'));
  lineas = lineas || [];
  const hayFoto = lineas.some(l => l.fotoUrl);
  const anchos = aplicaIva ? (hayFoto ? [11, 30, 7, 12, 13, 11, 16] : [41, 7, 12, 13, 11, 16]) : (hayFoto ? [11, 43, 8, 18, 20] : [56, 8, 18, 20]);
  const nCols = anchos.length;
  const th = 'style="font-size:0.68rem; padding:2px 6px; white-space:nowrap;"';
  const thR = 'style="font-size:0.68rem; padding:2px 6px; white-space:nowrap; text-align:right;"';
  const cabecera = '<tr>' + (hayFoto ? `<th ${th} colspan="2">Descripción</th>` : `<th ${th}>Descripción</th>`) +
    `<th ${thR}>Cant.</th><th ${thR}>Unitario</th>` + (aplicaIva ? `<th ${thR}>Subtotal</th><th ${thR}>IVA</th>` : '') + `<th ${thR}>Total</th></tr>`;
  const tdN = 'style="text-align:right; white-space:nowrap;"';
  const filas = lineas.map(l => {
    const cant = l.cantidad || 1;
    const unitario = l.precioUnitario != null ? l.precioUnitario : (l.monto / cant / (aplicaIva ? 1.19 : 1));
    const subtotal = unitario * cant;
    const ivaLinea = aplicaIva ? l.monto - subtotal : 0;
    const [tit, det] = tacticalPdfPartirDescripcion(l.desc);
    const dosFilas = !!det || !!l.videoUrl;
    const video = l.videoUrl ? `<a href="${l.videoUrl}" style="color:#cc0000; text-decoration:none; font-size:0.65rem; font-weight:bold;">▶ Ver video del producto</a>` : '';
    const foto = hayFoto
      ? `<td rowspan="${dosFilas ? 2 : 1}" style="text-align:center; vertical-align:middle; padding:3px;">${l.fotoUrl ? `<img src="${l.fotoUrl}" style="width:56px; height:56px; object-fit:contain; background:#f8fafc; border:1px solid #d7dee5; border-radius:4px;">` : ''}</td>`
      : '';
    const numeros = `<td ${tdN}>${l.cantidad || '-'}</td><td ${tdN}>${fmt(unitario)}</td>` + (aplicaIva ? `<td ${tdN}>${fmt(subtotal)}</td><td ${tdN}>${fmt(ivaLinea)}</td>` : '') + `<td ${tdN}>${fmt(l.monto)}</td>`;
    const celdaTit = dosFilas ? `<td style="font-weight:700; line-height:1.25; border-bottom:none;">${neg(tit)}</td>` : `<td style="line-height:1.25;">${neg(tit)}</td>`;
    let html = `<tr>${foto}${celdaTit}${numeros}</tr>`;
    if(dosFilas) html += `<tr><td colspan="${nCols - (hayFoto ? 1 : 0)}" style="font-size:0.72rem; line-height:1.3; color:#4a5568; border-top:none; padding-top:0;">${neg(det)}${det && video ? '<br>' : ''}${video}</td></tr>`;
    return html;
  }).join('');
  const nota = aplicaIva ? '<div style="font-size:0.66rem; color:#5f6e84; margin:0 0 3px;">Unitario y subtotal sin IVA.</div>' : '';
  return nota + `<table class="doc-table" style="table-layout:fixed;"><colgroup>${anchos.map(a => `<col style="width:${a}%;">`).join('')}</colgroup>${cabecera}${filas}</table>`;
}

// Título corto para CRM/Kanban: siempre arranca con el formato corto automático (cantidad +
// producto + referencia) para que las fichas de producción sean escaneables de un vistazo; si el
// usuario escribió una descripción propia en el campo editable, se agrega después del guion, visible
// solo al expandir la tarjeta (Conde 2026-08-13).
// Conde 2026-11-23: "si se edita la descripción del producto, borra el predeterminado (235 Producto 70x50cm...) porque confunde al
// cliente". Ahora: si la persona escribió su propia descripción se usa SOLO esa (PDF, CRM y Kanban); si el campo quedó vacío o igual
// al texto automático, se usa el automático.
function tacticalTituloCorto(auto, textoLargo){
  const largo = (textoLargo||'').trim();
  return (largo && largo !== auto) ? largo : auto;
}

/* ---- VISTA PREVIA CON ZOOM antes del PDF (Conde 2026-11-26: "en la previsualización del pdf de la cotización quiero un zoom para ver
   de manera clara la descripción del producto"). La ventana de impresión de Chrome no admite zoom, así que primero se muestra la hoja
   dentro del ERP (copia de #print-area, misma hoja carta) con − / + / Ajustar / 100%, Ctrl+rueda y clic para acercar donde se toca.
   "Descargar PDF" abre la ventana de Chrome igual que antes. No se usa para Órdenes de Producción ni planos de corte (esos ya tienen su
   propia vista o no la necesitan). ---- */
function tacticalVistaPreviaDocumento(nombreArchivo, alDescargar){
  const area = document.getElementById('print-area');
  if(!area){ alDescargar(); return; }
  const viejo = document.getElementById('tactical-vp-overlay'); if(viejo) viejo.remove();
  if(!document.getElementById('tactical-vp-estilos')){
    const st = document.createElement('style'); st.id = 'tactical-vp-estilos';
    st.textContent = `
      #tactical-vp-overlay{ position:fixed; inset:0; z-index:2147483000; background:#334155; display:flex; flex-direction:column; }
      #tactical-vp-barra{ display:flex; align-items:center; gap:6px; flex-wrap:wrap; padding:8px 12px; background:#1e293b; color:#fff; font:14px -apple-system,Segoe UI,Roboto,Arial,sans-serif; }
      #tactical-vp-barra .vp-titulo{ flex:1 1 180px; min-width:0; font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      #tactical-vp-barra button{ min-width:40px; height:38px; padding:0 12px; border-radius:6px; border:1px solid #475569; background:#334155; color:#fff; font-size:15px; font-weight:600; cursor:pointer; }
      #tactical-vp-barra button:hover{ background:#475569; }
      #tactical-vp-barra button.vp-pdf{ background:#cc0000; border-color:#cc0000; }
      #tactical-vp-barra button.vp-pdf:hover{ background:#a30000; }
      #tactical-vp-barra .vp-pct{ min-width:52px; text-align:center; font-variant-numeric:tabular-nums; }
      #tactical-vp-scroll{ flex:1; overflow:auto; padding:20px; -webkit-overflow-scrolling:touch; }
      #tactical-vp-sizer{ overflow:hidden; box-shadow:0 10px 40px rgba(0,0,0,.45); }
      #tactical-vp-hoja{ width:794px; box-sizing:border-box; margin:0; background:#fff; color:#1a202c; padding:20px;
        font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif; cursor:zoom-in; transform-origin:0 0; }
      #tactical-vp-hoja.vp-cerca{ cursor:zoom-out; }
      #tactical-vp-ayuda{ color:#cbd5e1; background:#1e293b; font:12px -apple-system,Segoe UI,Roboto,Arial,sans-serif; text-align:center; padding:0 8px 6px; }
      @media print{ #tactical-vp-overlay{ display:none !important; } }
    `;
    document.head.appendChild(st);
  }
  const ov = document.createElement('div'); ov.id = 'tactical-vp-overlay';
  ov.innerHTML = `<div id="tactical-vp-barra">
      <span class="vp-titulo">Vista previa: ${String(nombreArchivo||'Cotización').replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))}</span>
      <button type="button" data-ui="none" data-vp="menos" title="Alejar" aria-label="Alejar">−</button>
      <span class="vp-pct" id="tactical-vp-pct">100%</span>
      <button type="button" data-ui="none" data-vp="mas" title="Acercar" aria-label="Acercar">+</button>
      <button type="button" data-ui="none" data-vp="ajustar" title="Ver la hoja completa a lo ancho">Ajustar</button>
      <button type="button" data-ui="none" data-vp="cien" title="Tamaño real">100%</button>
      <button type="button" data-ui="none" data-vp="pdf" class="vp-pdf">Descargar PDF</button>
      <button type="button" data-ui="none" data-vp="cerrar" title="Cerrar (Esc)" aria-label="Cerrar">✕</button>
    </div>
    <div id="tactical-vp-ayuda">Toca o haz clic sobre la hoja para acercar esa parte (otro toque vuelve) · también con − / + o Ctrl + rueda del mouse</div>
    <div id="tactical-vp-scroll"><div id="tactical-vp-sizer"><div id="tactical-vp-hoja"></div></div></div>`;
  document.body.appendChild(ov);
  const hoja = ov.querySelector('#tactical-vp-hoja'), sizer = ov.querySelector('#tactical-vp-sizer'), scroll = ov.querySelector('#tactical-vp-scroll');
  hoja.innerHTML = area.innerHTML;
  const ANCHO = 794;
  let zoom = 1;
  // celular con página de atrás más ancha que la pantalla: la capa se ajusta al ancho visible para no quedar cortada a la derecha
  if(window.visualViewport && window.visualViewport.width + 1 < ov.clientWidth){ ov.style.right = 'auto'; ov.style.width = window.visualViewport.width + 'px'; }
  // en celular se usa el ancho VISIBLE (visualViewport): si la página de atrás es más ancha que la pantalla, la capa fija también lo es
  const anchoVisible = () => Math.min(scroll.clientWidth, (window.visualViewport && window.visualViewport.width) || Infinity, document.documentElement.clientWidth || Infinity);
  const ajustado = () => Math.min(1.25, Math.max(0.3, (anchoVisible() - 40) / ANCHO));
  function aplicar(z, fx, fy){
    // fx/fy: punto (en px de la hoja sin zoom) que debe quedar en el mismo lugar de la pantalla
    const antes = zoom; zoom = Math.min(4, Math.max(0.3, z));
    hoja.style.transform = 'scale(' + zoom + ')';
    sizer.style.width = (ANCHO * zoom) + 'px'; sizer.style.height = (hoja.offsetHeight * zoom) + 'px';
    sizer.style.margin = '0 auto';
    ov.querySelector('#tactical-vp-pct').textContent = Math.round(zoom * 100) + '%';
    hoja.classList.toggle('vp-cerca', zoom > ajustado() + 0.05);
    if(fx != null){
      const r = scroll.getBoundingClientRect();
      const offX = sizer.offsetLeft, offY = sizer.offsetTop;
      scroll.scrollLeft = offX + fx * zoom - (fx * antes + offX - scroll.scrollLeft);
      scroll.scrollTop = offY + fy * zoom - (fy * antes + offY - scroll.scrollTop);
    }
  }
  function cerrar(){ ov.remove(); document.removeEventListener('keydown', teclas); area.style.display = 'none'; }
  function teclas(e){
    if(e.key === 'Escape') cerrar();
    else if((e.key === '+' || e.key === '=') && !e.ctrlKey) aplicar(zoom * 1.25);
    else if(e.key === '-' && !e.ctrlKey) aplicar(zoom / 1.25);
  }
  document.addEventListener('keydown', teclas);
  ov.querySelector('#tactical-vp-barra').addEventListener('click', e => {
    const b = e.target.closest('button'); if(!b) return;
    const cx = scroll.scrollLeft + scroll.clientWidth / 2 - sizer.offsetLeft, cy = scroll.scrollTop + scroll.clientHeight / 2 - sizer.offsetTop;
    const acc = b.dataset.vp;
    if(acc === 'mas') aplicar(zoom * 1.25, cx / zoom, cy / zoom);
    else if(acc === 'menos') aplicar(zoom / 1.25, cx / zoom, cy / zoom);
    else if(acc === 'ajustar') aplicar(ajustado());
    else if(acc === 'cien') aplicar(1, cx / zoom, cy / zoom);
    else if(acc === 'cerrar') cerrar();
    else if(acc === 'pdf'){ ov.remove(); document.removeEventListener('keydown', teclas); alDescargar(); }
  });
  hoja.addEventListener('click', e => {
    if(e.target.closest('a')) return;
    const r = hoja.getBoundingClientRect();
    const fx = (e.clientX - r.left) / zoom, fy = (e.clientY - r.top) / zoom;
    const fit = ajustado();
    aplicar(zoom > fit + 0.05 ? fit : Math.max(2, fit * 2), fx, fy);
  });
  scroll.addEventListener('wheel', e => {
    if(!e.ctrlKey) return;
    e.preventDefault();
    const r = hoja.getBoundingClientRect();
    aplicar(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), (e.clientX - r.left) / zoom, (e.clientY - r.top) / zoom);
  }, { passive: false });
  // las imágenes (logo, fotos de producto) pueden tardar: al cargar se recalcula el alto
  hoja.querySelectorAll('img').forEach(im => { if(!im.complete) im.addEventListener('load', () => aplicar(zoom), { once: true }); });
  aplicar(ajustado());
  setTimeout(() => aplicar(zoom), 60);   // por si las fuentes/estilos cambian el alto justo después de abrir
}
// Documentos que se muestran primero en la vista previa con zoom: todo lo que va al cliente (cotización, comparativa, cuenta de cobro,
// notas). Se excluyen las Órdenes de Producción (" - OP") y los planos de corte.
function tacticalUsaVistaPrevia(nombreArchivo){
  const n = String(nombreArchivo || '');
  return !/ - OP$/.test(n) && !/^Plan de corte/.test(n);
}

// Fototeca de Productos: foto fija de referencia por línea (o variante), subida una sola vez
// desde el hub (vista "Fototeca") y reutilizada automáticamente en el PDF de cada cotización
// de esa línea, sin que el usuario tenga que hacer nada por cotización (Conde 2026-08-12).
// Desde 2026-08-19 vive en Supabase (tabla fototeca_items) -- se lee de "tacticalFototecaCache"
// (precargada en memoria al iniciar sesión, ver tactical-supabase.js), no de localStorage,
// porque esta función se llama de forma síncrona justo al generar un PDF.
function tacticalObtenerFotoProducto(clave){
  return (typeof tacticalFototecaCache !== 'undefined' && tacticalFototecaCache[clave]) ? tacticalFototecaCache[clave].foto : null;
}
// Link de video (YouTube) opcional por ficha de la Fototeca -- cada foto puede o no tener video,
// independiente de la foto misma (Conde 2026-08-13).
function tacticalObtenerVideoProducto(clave){
  return (typeof tacticalFototecaCache !== 'undefined' && tacticalFototecaCache[clave]) ? tacticalFototecaCache[clave].video : null;
}

// Líneas base para etiquetar fichas nuevas de la Fototeca (variantes: "Cuaderno con inserto",
// "Cuaderno con caucho", etc.) -- así cada calculadora puede listar solo las variantes que le
// corresponden, sin mezclar las de otras líneas (Conde 2026-08-13).
const TACTICAL_LINEAS_BASE = [
  {clave:'cuadernos', label:'Cuadernos'},
  {clave:'carpetas', label:'Carpetas'},
  {clave:'cajas', label:'Cajas'},
  {clave:'bolsas', label:'Bolsas'},
  {clave:'volantes', label:'Volantes / Afiches / Plegables'},
  {clave:'universal', label:'Calculadora Universal'},
  {clave:'rompecabezas', label:'Rompecabezas (B2B)'},
  {clave:'cubo_rubik', label:'Cubo Rubik'},
];
// Migrado a Supabase 2026-08-20: esta función leía una clave de localStorage
// (tactical_fototeca_custom_v1) que ya nadie llenaba desde que Fototeca se migró a Supabase
// 2026-08-19 -- siempre devolvía [] en silencio (bug latente, encontrado en una auditoría general,
// no reportado por Conde). Ahora lee de tacticalFototecaCache (tactical-supabase.js), la misma
// cache en memoria precargada al login que ya usa tacticalObtenerFotoProducto/VideoProducto.
function tacticalListarVariantesFoto(lineaBase){
  const cache = (typeof tacticalFototecaCache !== 'undefined') ? tacticalFototecaCache : {};
  return Object.keys(cache)
    .filter(clave => cache[clave].esCustom && cache[clave].lineaBase === lineaBase)
    .map(clave => ({ clave, label: cache[clave].label }));
}

// Compresión adaptativa de imágenes subidas/pegadas (Fototeca, galería del Kanban, etc.): recorta
// resolución y baja calidad JPEG hasta que el resultado pese menos de maxBytes, para que una foto
// en alta resolución no infle localStorage (límite típico del navegador: 5-10MB por sitio, y hay
// muchas imágenes acumulándose entre Fototeca + galerías de fichas). 400KB es un tope razonable
// por imagen -- deja margen para decenas de fotos sin acercarse al límite (Conde 2026-08-13).
const TACTICAL_IMG_MAX_BYTES = 200 * 1024;
function tacticalComprimirImagen(img, maxBytes){
  maxBytes = maxBytes || TACTICAL_IMG_MAX_BYTES;
  let dim = 900;
  let calidad = 0.82;
  let dataUrl;
  for(let intento=0; intento<9; intento++){
    const scale = Math.min(1, dim/Math.max(img.width, img.height));
    const cw = Math.max(1, Math.round(img.width*scale)), ch = Math.max(1, Math.round(img.height*scale));
    const c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    c.getContext('2d').drawImage(img, 0, 0, cw, ch);
    dataUrl = c.toDataURL('image/jpeg', calidad);
    const bytesAprox = dataUrl.length * 0.75;
    if(bytesAprox <= maxBytes) break;
    if(calidad > 0.4) calidad -= 0.12;
    else dim = Math.round(dim*0.82);
  }
  return dataUrl;
}

/* ==========================================
   ASISTENTE DE AYUDA (chat de preguntas frecuentes, sin IA) -- RETIRADO 2026-09-04
   Conde: "unifica el bot con el boton de preguntas que solo exista un boton" -- esta base de
   conocimiento se fusionó dentro de Bot Tactical (ver DATOS_TECNICOS_REALES en
   supabase/functions/bot-tactical/index.ts), que ahora responde estas mismas preguntas con
   lenguaje natural en vez de necesitar la palabra clave exacta. El botón "?" y su buscador de
   este archivo ya no se usan en ningún HTML -- se deja este bloque comentado (no borrado) por si
   hace falta volver a consultar el texto original de alguna respuesta.
   ========================================== */
/*
const TACTICAL_AYUDA_KB_RETIRADO = [
  { id:'cuadernos_tapa_troquelada', titulo:'Carátula troquelada (Cuadernos)',
    keywords:['caratula','tapa','troquelada','troquelado','troquel','ventana','calado','cuaderno'],
    respuesta:'En el Cotizador de Cuadernos, en la sección de datos de la tapa, marca la casilla <b>"Troquelado"</b> dentro de "Acabados de tapa" (junto a Plastificado, UV Parcial, Estampado, Colaminado, Fondo Pleno). El sistema suma automáticamente el costo de troquel por millar al total. Puedes combinar el troquelado con otros acabados marcando varias casillas a la vez.' },
  { id:'cuadernos_tapa_dura_blanda', titulo:'Tapa dura vs tapa blanda (Cuadernos)',
    keywords:['tapa','dura','blanda','semidura','cuaderno','portada'],
    respuesta:'Al elegir la línea del cuaderno puedes seleccionar el tipo de tapa (dura, blanda o semidura). Si eliges línea "Escolar" la opción de tapa dura se oculta automáticamente (esa línea solo maneja semidura/blanda). Para cuadernos con tapa dura y más de 100 unidades, el sistema activa solo automáticamente la impresión de respaldo si aplica.' },
  { id:'cuadernos_insertos', titulo:'Insertos (con caucho / intercalados)',
    keywords:['insertos','caucho','intercalados','seguidos','cuaderno'],
    respuesta:'En el Cotizador de Cuadernos hay una opción para agregar insertos "intercalados" o "seguidos". Si eliges intercalados, el sistema suma automáticamente +50% de alce al costo porque implica más operaciones de armado.' },
  { id:'pedido_vs_comparacion', titulo:'¿Pedido o Comparación? ¿Cuál uso?',
    keywords:['pedido','comparacion','comparar','diferencia','varios','productos','opciones','sumar','elegir'],
    respuesta:'Usa <b>"📦 Agregar a un pedido"</b> cuando el cliente va a comprar VARIOS productos distintos y quieres UN SOLO total que los sume todos (ej: cuadernos + carpetas para el mismo cliente).<br>Usa <b>"🆚 Agregar como opción a comparar"</b> cuando el cliente todavía no decide y quiere ver 2 o más opciones del MISMO pedido con precios SEPARADOS para elegir una (ej: cuaderno con insertos vs sin insertos). No se suman entre sí.' },
  { id:'como_comparar', titulo:'Cómo armar una cotización comparativa (2+ opciones)',
    keywords:['comparar','comparativa','opciones','cliente','elige','varias'],
    respuesta:'1. Calcula la primera opción y presiona <b>"🆚 Agregar como opción a comparar"</b>.<br>2. Cambia los datos (ej: quita los insertos, cambia cantidad) y vuelve a presionar el mismo botón para agregar la segunda opción.<br>3. Cuando tengas todas las opciones, presiona <b>"✅ Generar PDF comparativo"</b> en el panel morado que aparece arriba. El PDF muestra cada opción con su precio por separado para que el cliente elija.' },
  { id:'aprobar_opcion_ganadora', titulo:'Aprobar solo 1 opción de una comparativa (producción)',
    keywords:['aprobar','ganado','ganador','elegir','opcion','produccion','kanban','orden'],
    respuesta:'Cuando el cliente ya eligió, busca el negocio en el CRM (Embudo de Ventas) y presiona el botón <b>"Ganado"</b>. Si la cotización tenía varias opciones comparativas, se abre un panel para que elijas cuál ganó. Al confirmar, el sistema crea la ficha de Kanban y la Orden de Producción SOLO con los datos de esa opción elegida (no de las demás).' },
  { id:'generar_ot_produccion', titulo:'Cómo generar la OP General (Orden de Producción)',
    keywords:['orden','produccion','ot','generar'],
    respuesta:'La OP General (Orden de Producción) se genera al presionar <b>"💾 Guardar y Generar PDF Cliente"</b> (crea el número de OT) o al <b>"Cerrar pedido"</b>/marcar <b>"Ganado"</b> un negocio del CRM. Desde ahí puedes reimprimir la OP General desde el Kanban o desde el buscador de cotizaciones. Al pasar la ficha a «En Producción» se crean solas las OP por parte (OP Carátula, OP Taco…), con el botón rojo «Revisar OP».' },
  { id:'condiciones_comerciales', titulo:'Cambiar las condiciones comerciales de una cotización',
    keywords:['condiciones','comerciales','pago','plazo','editar','terminos'],
    respuesta:'En la sección "7. Condiciones Comerciales" del cotizador hay un cuadro de texto editable con las condiciones por defecto ya escritas. Puedes borrar, agregar o cambiar cualquier línea (ej: forma de pago) ANTES de guardar la cotización — cada cotización guarda sus propias condiciones, no afecta a las demás.' },
  { id:'eliminar_cotizacion', titulo:'Eliminar una cotización guardada',
    keywords:['eliminar','borrar','quitar','cotizacion','registro','error'],
    respuesta:'En el buscador de "Todas las Cotizaciones" (dentro del CRM), cada fila tiene un botón 🗑️ junto al de "Ver PDF". Al presionarlo se elimina esa cotización del registro y de la ficha del CRM.' },
  { id:'kanban_mover_reordenar', titulo:'Mover o reordenar fichas del Kanban',
    keywords:['kanban','mover','arrastrar','ordenar','reordenar','columna','ficha'],
    respuesta:'Puedes arrastrar cualquier ficha del Kanban con el cursor: si la sueltas sobre otra columna, cambia de estado; si la sueltas sobre otra ficha de la MISMA columna, se reordena (sube o baja) en esa posición.' },
  { id:'kanban_foto_video', titulo:'Foto y video en una ficha del Kanban',
    keywords:['foto','imagen','video','kanban','ficha','miniatura'],
    respuesta:'Cada ficha del Kanban puede tener varias fotos: pégalas con Ctrl+V o súbelas como archivo dentro de la ficha expandida. La primera foto cargada se usa automáticamente como miniatura de la tarjeta. Si el producto tiene un video (YouTube) cargado en la Fototeca, el botón "▶ Ver video" aparece solo en el PDF.' },
  { id:'fototeca_video', titulo:'Agregar un video (YouTube) a un producto',
    keywords:['video','youtube','link','fototeca','producto'],
    respuesta:'En el Hub, entra a "Fototeca de Productos". Cada ficha de línea tiene un campo para pegar el link de YouTube del video, independiente de la foto. Ese video aparece automáticamente como botón "▶ Ver video del producto" en los PDF de esa línea.' },
  { id:'fototeca_variante', titulo:'Variante de foto por línea (ej: 4 tipos de cuaderno)',
    keywords:['variante','tipo de foto','fototeca','linea','insertos','caucho'],
    respuesta:'En la Fototeca puedes crear fichas nuevas con "Crear nueva ficha", ponerles un nombre (ej: "Cuaderno con caucho") y asignarlas a la línea que corresponda. Luego, en el cotizador de esa línea, aparece un selector "Variante de foto" donde eliges cuál variante usar para esa cotización específica.' },
  { id:'foto_personalizada', titulo:'Foto personalizada solo para una cotización',
    keywords:['foto','personalizada','muestra','especial','unica','puntual','cotizacion'],
    respuesta:'Debajo de la descripción para el cliente hay una zona "Foto personalizada para esta cotización": puedes pegar (Ctrl+V) o subir una imagen que se usará SOLO en esa cotización puntual (no se guarda en la Fototeca ni afecta otras cotizaciones). Tiene prioridad sobre la variante de foto y sobre la foto automática de la línea.' },
  { id:'buscar_cliente', titulo:'Buscar o autocompletar un cliente existente',
    keywords:['cliente','buscar','autocompletar','existente','identificacion'],
    respuesta:'Al escribir el nombre o la identificación del cliente en el formulario, aparece una lista de sugerencias (datalist) con los clientes ya guardados. Al seleccionarlo se autocompletan sus datos de contacto.' },
  { id:'vendedor_asignar', titulo:'Asignar el vendedor a cargo de una cotización',
    keywords:['vendedor','asignar','comercial','encargado'],
    respuesta:'En el formulario de cada cotizador hay un campo "Vendedor a cargo" con la lista de vendedores de la empresa. Ese dato queda guardado en la cotización y permite filtrar el Dashboard y los Reportes por vendedor.' },
  { id:'dashboard_periodo', titulo:'Ver el Dashboard por mes, trimestre o año',
    keywords:['dashboard','periodo','mensual','trimestral','semestral','anual','historico','inteligencia','ventas'],
    respuesta:'En "Inteligencia de Ventas (Dashboard)" hay un selector de periodo (Mensual/Trimestral/Semestral/Anual) con flechas ◀ ▶ para navegar meses o periodos anteriores sin perder el histórico. Los KPIs (pipeline, ganadas, tasa de cierre) se recalculan según el periodo elegido.' },
  { id:'pedido_multiproducto', titulo:'Un pedido con varios productos distintos',
    keywords:['pedido','multiproducto','varios','productos','combinar','junto'],
    respuesta:'Calcula el primer producto y presiona "📦 Agregar a un pedido". Ve a otra calculadora (o la misma) y calcula el siguiente producto para el MISMO cliente, y vuelve a presionar "Agregar a un pedido". Cuando tengas todos, presiona "✅ Cerrar pedido y guardar en CRM" para generar UN solo total, UNA OT y una ficha de Kanban con todas las líneas.' },
  { id:'panel_precios', titulo:'Cambiar precios de insumos sin tocar código',
    keywords:['precio','precios','panel','actualizar','insumo','papel','material'],
    respuesta:'En el Hub entra a "Panel de Precios". Ahí puedes editar el valor de papeles, materiales y otros insumos base — el cambio aplica automáticamente a las 8 calculadoras porque todas leen del mismo archivo de precios compartido.' },
  { id:'rompecabezas_multitamano', titulo:'Un pedido de rompecabezas con varios tamaños',
    keywords:['rompecabezas','tamano','tamanos','varios','carrito','pedido'],
    respuesta:'En el módulo de Rompecabezas, configura el primer rompecabezas y presiona "➕ Agregar otro rompecabezas a este pedido" para sumar otro tamaño o forma distinta (ej: 2 de 50x33 y 1 de 66x50) al mismo carrito. Al guardar el pedido, todos quedan en una sola orden con una línea de Kanban por cada tamaño.' },
  { id:'rompecabezas_aprobar_pedido', titulo:'Aprobar un pedido de Rompecabezas (B2C)',
    keywords:['aprobar','pago','confirmar','pedido','rompecabezas','b2c'],
    respuesta:'En la pestaña "Buscar / Aprobar Pedidos" busca al cliente (por nombre, celular o correo) y presiona <b>"✅ Aprobar (pagó)"</b> en su fila. Esto crea automáticamente la ficha de Kanban del pedido y calcula la fecha de entrega. Solo comercial y administrador ven esta pestaña.' },
  { id:'rompecabezas_buscar_pedido', titulo:'Buscar un pedido de Rompecabezas ya guardado',
    keywords:['buscar','pedido','rompecabezas','cliente','historico'],
    respuesta:'En la pestaña "Buscar / Aprobar Pedidos", el buscador filtra por nombre, celular o correo del cliente. Sin escribir nada, solo se muestran los pedidos de los últimos 45 días — escribe algo para buscar en todo el histórico.' },
  { id:'cubo_rubik_caja_tintas', titulo:'Cubo Rubik: caja y tintas',
    keywords:['cubo','rubik','caja','tintas','con caja','sin caja'],
    respuesta:'En la calculadora de Cubo Rubik puedes marcar si el pedido lleva caja o no ("con caja"/"sin caja") y seleccionar las tintas de impresión de la caja. El precio y la foto de referencia se ajustan automáticamente según esa elección.' },
  { id:'bolsas_caras', titulo:'Bolsas: caras iguales o diferentes',
    keywords:['bolsas','caras','iguales','diferentes','frente','atras'],
    respuesta:'En la calculadora de Bolsas puedes indicar si el diseño de ambas caras es igual o diferente. Si son diferentes, el sistema calcula el material y los pliegos necesarios para cada cara por separado.' },
  { id:'acceso_rapido', titulo:'Moverme entre herramientas sin perder lo que estoy haciendo',
    keywords:['navegar','moverme','otra','herramienta','acceso','rapido','menu'],
    respuesta:'Usa el botón redondo ☰ flotante en la esquina inferior derecha: abre un menú para ir al Hub Principal, Cotizador, Kanban, CRM, Reportes o Contabilidad sin cerrar lo que tengas abierto.' },
];

function tacticalNormalizarTexto(s){
  return (s||'').toString().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
}

function tacticalBuscarAyuda(pregunta){
  const q = tacticalNormalizarTexto(pregunta);
  const palabras = q.split(/[^a-z0-9]+/).filter(w=>w.length>2);
  if(!palabras.length) return [];
  const resultados = TACTICAL_AYUDA_KB.map(entry=>{
    let score = 0;
    const kwNorm = entry.keywords.map(k=>tacticalNormalizarTexto(k));
    for(const p of palabras){
      for(const k of kwNorm){
        if(k===p) score += 3;
        else if(k.length>3 && (k.includes(p) || p.includes(k))) score += 1;
      }
    }
    if(tacticalNormalizarTexto(entry.titulo).includes(q)) score += 2;
    return {entry, score};
  }).filter(r=>r.score>0).sort((a,b)=>b.score-a.score);
  return resultados.slice(0,3).map(r=>r.entry);
}
*/

/* ==========================================
   EDITAR UNA LÍNEA DE UN PEDIDO MULTI-PRODUCTO (Conde 2026-09-04: "necesito poder editar las
   cotizaciones que son de varios productos, no me lo permite")
   Un pedido armado con "Agregar a un pedido" (linea:'multi') no tiene una sola calculadora dueña,
   así que no se puede reabrir con el mecanismo de siempre (?ot=..., que busca en la tabla
   cotizaciones_calculadoras -- ahí nunca se guardó nada porque el pedido junta líneas de varias
   calculadoras distintas). En vez de eso, el Buscador manda a la calculadora de esa línea
   puntual ?otedit=<idDelPedido>&lineaidx=<N> -- este helper busca esa línea dentro del pedido
   guardado (columna JSON "lineas" de opps, o snapshot.lineas si ya está en el histórico de
   cierres) y arma el mismo objeto "cot" que ya espera cargarCotizacionGuardada() de cada
   calculadora (mismo patrón que la edición de una cotización normal). Devuelve null si esa línea
   es de antes de que la calculadora guardara params/resultado por línea -- no hay nada que
   reabrir, hay que avisarlo con honestidad en vez de abrir un formulario vacío.
   ========================================== */
async function tacticalCargarLineaPedidoParaEditar(idPedido, lineaIdx){
  let lineas = null, ot = null, vendedor = null, idCliente = null, nombreCliFallback = '';
  const { data: opp } = await tacticalSupabase.from('opps').select('*').eq('id', idPedido).maybeSingle();
  if(opp){
    lineas = opp.lineas; ot = opp.ot; vendedor = opp.vendedor; idCliente = opp.id_cliente; nombreCliFallback = opp.nombre_cli||'';
  } else {
    const { data: hist } = await tacticalSupabase.from('historial_cierres').select('snapshot').eq('snapshot->>id', idPedido).maybeSingle();
    if(hist && hist.snapshot){
      lineas = hist.snapshot.lineas; ot = hist.snapshot.ot; vendedor = hist.snapshot.vendedor;
      idCliente = hist.snapshot.idCli; nombreCliFallback = hist.snapshot.nombreCli||'';
    }
  }
  if(!Array.isArray(lineas) || !lineas[lineaIdx]) return null;
  const linea = lineas[lineaIdx];
  if(!linea.params || !linea.resultado) return null;

  let cliente = {empresa: nombreCliFallback, encargado:'', telefono:'', correo:''};
  if(idCliente){
    const { data: cli } = await tacticalSupabase.from('clientes').select('*').eq('id', idCliente).maybeSingle();
    if(cli) cliente = {empresa: cli.empresa||'', encargado: cli.nombre||'', telefono: cli.telefono||'', correo: cli.correo||''};
  }
  return {
    // id sintético (no corresponde a ninguna fila real) -- guardarCotizacionClick() de cada
    // calculadora ya sabe seguir funcionando aunque no encuentre este id en db_opps, cae de
    // respaldo al OT original (cotEditandoOtOriginal) para armar la versión nueva.
    id: idPedido+'__linea'+lineaIdx, ot, cliente, vendedor,
    desc: linea.desc, params: linea.params, resultado: linea.resultado, condicionesComerciales: null,
  };
}

/* ==========================================
   PLANO DE CORTE (diagrama de cuadrícula para la Orden de Producción)
   Toma el objeto planoCorte que ya devuelve costoMaterialPliegos() en cada motor
   ({piezaAncho, piezaAlto, pliegoAncho, pliegoAlto, columnas, filas, rotado, piezasPorPliego})
   y lo dibuja como SVG proporcional -- compartido para no repetir el dibujo en cada
   herramienta (Conde 2026-08-14, pidió letra chica y máxima densidad de información). ---- */
// Conde 2026-08-20: "un color marcará el corte a 50x70 y otro color las 8 páginas en tamaño
// 50x70" -- dos colores separados: ROJO para el corte del pliego a su tamaño final (el
// contorno exterior), AZUL para el montaje de impresión (la cuadrícula de piezas dentro de
// ese mismo pliego). Antes ambos usaban el mismo color oscuro y no se distinguían.
const TACTICAL_COLOR_CORTE_PLIEGO = '#c0392b';
const TACTICAL_COLOR_MONTAJE_PIEZAS = '#1e5fa8';
// Conde 2026-08-21: revisando una cotización real notó que se armaba TODO el pliego en una sola
// orientación (ej. pieza 42x28cm en un pliego 100x70cm daba 4 piezas), cuando mezclando corte
// horizontal y vertical en el mismo pliego caben más (5 en ese mismo ejemplo -- confirmado que es
// exactamente lo que ilustraba la calculadora de pliegos que mandó). tacticalMejorLayoutPliego()
// prueba una sola orientación Y 4 variantes de "franja principal + sobrante en la otra
// orientación" (por ancho o por alto, empezando sin rotar o rotado), y devuelve la que más piezas
// saque. El resultado ya no es un solo grid -- puede tener una "secundaria" (la franja sobrante).
function tacticalMejorLayoutPliego(pa, pal, pw, ph){
  function grid(pw_, ph_, x, y, boxW, boxH, rotado){
    const cols = Math.floor(boxW/pw_), filas = Math.floor(boxH/ph_);
    return { x, y, piezaAncho:pa, piezaAlto:pal, columnas:cols, filas, rotado, piezas:cols*filas };
  }
  const candidatos = [];
  // Sin mezclar: toda la hoja en una sola orientación (como antes).
  candidatos.push({ total: grid(pa,pal,0,0,pw,ph,false).piezas, principal: grid(pa,pal,0,0,pw,ph,false), secundaria: null });
  candidatos.push({ total: grid(pal,pa,0,0,pw,ph,true).piezas, principal: grid(pal,pa,0,0,pw,ph,true), secundaria: null });
  // Mezclando: franja principal ocupa cols*ancho (o filas*alto), el sobrante se llena con la
  // pieza en la OTRA orientación.
  [[pa,pal,false],[pal,pa,true]].forEach(([bw,bh,rot])=>{
    const principal = grid(bw,bh,0,0,pw,ph,rot);
    const usadoAncho = principal.columnas*bw;
    const sobranteAncho = pw - usadoAncho;
    const otroW = rot?pa:pal, otroH = rot?pal:pa;
    const secundaria = grid(otroW,otroH,usadoAncho,0,sobranteAncho,ph,!rot);
    candidatos.push({ total: principal.piezas+secundaria.piezas, principal, secundaria: secundaria.piezas>0?secundaria:null });

    const principal2 = grid(bw,bh,0,0,pw,ph,rot);
    const usadoAlto = principal2.filas*bh;
    const sobranteAlto = ph - usadoAlto;
    const secundaria2 = grid(otroW,otroH,0,usadoAlto,pw,sobranteAlto,!rot);
    candidatos.push({ total: principal2.piezas+secundaria2.piezas, principal: principal2, secundaria: secundaria2.piezas>0?secundaria2:null });
  });
  candidatos.sort((x,y)=>y.total-x.total);
  return candidatos[0];
}
// Conde 2026-08-24: "la maquina puede alimentar desde 24x17 hasta 50x25... y todos los
// intermedios" -- confirmó que cada máquina litográfica NO imprime solo su tamaño máximo de
// catálogo (octavo/cuarto/medio pliego), sino cualquier medida intermedia dentro de un rango.
// Antes, el material se cortaba SIEMPRE al tamaño máximo de la máquina aunque la pieza real fuera
// mucho más chica (ej. un volante de 36x23cm en máquina "cuarto" -- 35x50cm -- solo aprovechaba
// una pequeña parte de esa hoja, el resto se desperdiciaba: con el pliego madre de 70x100cm eso
// eran 4 piezas de 35x50cm por pliego, cuando cortando SOLO lo que la pieza necesita (24x36.5cm,
// con el mismo margen de pinza de esa máquina) caben 6 -- 34% menos papel para el mismo trabajo,
// mismas pasadas de máquina). tacticalCorteMontajeOffset() calcula esa medida ajustada: envuelve
// justo las piezas de esa pasada (ya calculadas por planoImpresionOffset de cada calculadora) más
// el margen de pinza real de esa máquina (la diferencia entre su tamaño completo y su área
// imprimible, YA definida por calculadora en OFFSET_FORMATOS_CM/OFFSET_FORMATOS_IMPRESION_CM --
// no es un margen inventado nuevo, es el mismo que ya se usaba), sin bajar del mínimo real que esa
// máquina puede alimentar ni pasarse de su máximo de catálogo.
const TACTICAL_OFFSET_MINIMO_CM = { octavo: [14, 21], cuarto: [17, 24], medio_pliego: [25, 35] };
function tacticalCorteMontajeOffset(fraccion, plano, formatosCm, formatosImpresionCm){
  function ordenar2(a, b){ return a <= b ? [a, b] : [b, a]; }
  const anchoUtil = plano.columnas * (plano.rotado ? plano.piezaAlto : plano.piezaAncho);
  const altoUtil = plano.filas * (plano.rotado ? plano.piezaAncho : plano.piezaAlto);
  const [fChico, fGrande] = ordenar2(...formatosCm[fraccion]);
  const [fiChico, fiGrande] = ordenar2(...formatosImpresionCm[fraccion]);
  const margenChico = fChico - fiChico, margenGrande = fGrande - fiGrande;
  const [utilChico, utilGrande] = ordenar2(anchoUtil, altoUtil);
  const [minChico, minGrande] = TACTICAL_OFFSET_MINIMO_CM[fraccion];
  const anchoCorte = Math.min(fChico, Math.max(utilChico + margenChico, minChico));
  const altoCorte = Math.min(fGrande, Math.max(utilGrande + margenGrande, minGrande));
  return [anchoCorte, altoCorte];
}
// planoCorte = {piezaAncho, piezaAlto, pliegoAncho, pliegoAlto, columnas, filas, rotado,
// piezasPorPliego, secundaria?:{x,y,piezaAncho,piezaAlto,columnas,filas,rotado}} -- "secundaria"
// es opcional (solo aparece cuando mezclar orientaciones sacó más piezas que una sola).
function tacticalDibujarPlanoCorteSVG(pc, maxAnchoPx){
  if(!pc || !pc.pliegoAncho || !pc.pliegoAlto || !pc.columnas || !pc.filas) return '';
  maxAnchoPx = maxAnchoPx || 170;
  const escala = maxAnchoPx / Math.max(pc.pliegoAncho, pc.pliegoAlto);
  const w = pc.pliegoAncho*escala, h = pc.pliegoAlto*escala;
  function dibujarGrid(piezaAncho, piezaAlto, columnas, filas, rotado, offX, offY){
    const piezaW = (rotado ? piezaAlto : piezaAncho)*escala;
    const piezaH = (rotado ? piezaAncho : piezaAlto)*escala;
    let rects = '';
    for(let fila=0; fila<filas; fila++){
      for(let col=0; col<columnas; col++){
        const x = offX + col*piezaW, y = offY + fila*piezaH;
        rects += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(piezaW-1.2,0.5).toFixed(1)}" height="${Math.max(piezaH-1.2,0.5).toFixed(1)}" fill="#eef2f7" stroke="${TACTICAL_COLOR_MONTAJE_PIEZAS}" stroke-width="1"/>`;
      }
    }
    return rects;
  }
  let rects = dibujarGrid(pc.piezaAncho, pc.piezaAlto, pc.columnas, pc.filas, pc.rotado, 0, 0);
  if(pc.secundaria){
    const s = pc.secundaria;
    rects += dibujarGrid(s.piezaAncho, s.piezaAlto, s.columnas, s.filas, s.rotado, s.x*escala, s.y*escala);
    // Línea punteada marcando dónde se divide el pliego entre las 2 franjas mezcladas.
    if(s.x>0) rects += `<line x1="${(s.x*escala).toFixed(1)}" y1="0" x2="${(s.x*escala).toFixed(1)}" y2="${h.toFixed(1)}" stroke="${TACTICAL_COLOR_MONTAJE_PIEZAS}" stroke-width="0.8" stroke-dasharray="2,1.5"/>`;
    if(s.y>0) rects += `<line x1="0" y1="${(s.y*escala).toFixed(1)}" x2="${w.toFixed(1)}" y2="${(s.y*escala).toFixed(1)}" stroke="${TACTICAL_COLOR_MONTAJE_PIEZAS}" stroke-width="0.8" stroke-dasharray="2,1.5"/>`;
  }
  // El contorno del pliego (corte) se dibuja al final, encima de la cuadrícula, para que se vea
  // claro incluso donde coincide con el borde de las piezas de las orillas.
  const contornoCorte = `<rect x="0.9" y="0.9" width="${Math.max(w-1.8,0.5).toFixed(1)}" height="${Math.max(h-1.8,0.5).toFixed(1)}" fill="none" stroke="${TACTICAL_COLOR_CORTE_PLIEGO}" stroke-width="1.8"/>`;
  return `<svg width="${w.toFixed(0)}" height="${h.toFixed(0)}" viewBox="0 0 ${w.toFixed(1)} ${h.toFixed(1)}" style="background:#fff; display:block;">${rects}${contornoCorte}</svg>`;
}
function tacticalPlanoCorteTexto(pc){
  if(!pc) return '';
  const franjaTxt = pc.secundaria
    ? ` — franja 1: ${pc.columnas}x${pc.filas}${pc.rotado?' rotado':''}, franja 2: ${pc.secundaria.columnas}x${pc.secundaria.filas}${pc.secundaria.rotado?' rotado':''} (mezclando corte horizontal y vertical)`
    : ` (${pc.columnas}x${pc.filas}${pc.rotado?', rotado':''})`;
  return `<span style="color:${TACTICAL_COLOR_CORTE_PLIEGO}; font-weight:bold;">■</span> Corte del pliego: ${pc.pliegoAncho}x${pc.pliegoAlto}cm<br><span style="color:${TACTICAL_COLOR_MONTAJE_PIEZAS}; font-weight:bold;">■</span> Montaje: ${pc.piezasPorPliego} pieza(s) de ${pc.piezaAncho}x${pc.piezaAlto}cm${franjaTxt}`;
}

/* ==========================================
   NOMBRE DE MÁQUINA (fracción de pliego offset, o digital)
   Mismo mapeo usado en el Hub (COT_NOMBRE_MAQUINA) -- compartido para que las demás
   calculadoras muestren el mismo texto en su Orden de Producción (Conde 2026-08-18). ---- */
const TACTICAL_NOMBRE_MAQUINA = { octavo:"Octavo", cuarto:"Cuarto", medio_pliego:"Medio Pliego", digital:"Digital (Konica)" };

/* ==========================================
   ORDEN DE PRODUCCIÓN -- documento interno reutilizable (compartido entre las calculadoras
   de línea única: Bolsas, Cajas, Carpetas, Volantes, Rompecabezas, Cubo Rubik, Producto Libre).
   Mismo layout de 2 columnas (texto + plano de corte) y Recomendaciones al final que ya se usa
   en el Hub (Cuadernos) y en la Orden de Producción del Kanban, para que Conde vea siempre el
   mismo formato sin importar de qué línea venga (Conde 2026-08-18: "faltan los demás productos").
   cfg = {
     logoB64, ot, tipoDocTexto (default "ORDEN DE PRODUCCIÓN"), cliente, fechaEntrega,
     filasTabla: [[label, value], [label, value], ...] -- 2 por fila, se agrupan de a 2 automáticamente,
     bloques: [{ titulo, lineasTexto: ['Máquina: <strong>..</strong> — ...', ...], planoCorte }, ...],
     piePagina (opcional, string HTML libre -- ej. armado/encuadernación),
     recomendaciones: [texto, ...] (opcional),
   } ---- */
// Conde 2026-08-20: 15px seguía viéndose desproporcionado impreso en hoja completa, y el
// documento se estaba yendo a 4 páginas para un producto de una sola línea -- pidió 12.5px fijo
// Y una plantilla más compacta (paddings/márgenes/imágenes más chicos) para que cualquier
// producto, aunque tenga varias partes (Cuadernos: Carátula+Taco+Guardas), quepa en 1 hoja.
const TACTICAL_OP_FONT_SIZE = '12.5px';
function tacticalOPDocumentoHtml(cfg){
  const F = TACTICAL_OP_FONT_SIZE;
  const filas = cfg.filasTabla || [];
  let filasHtml = '';
  for(let i=0; i<filas.length; i+=2){
    const [l1,v1] = filas[i];
    const par2 = filas[i+1];
    filasHtml += `<tr><th style="padding:3px 8px;">${l1}</th><td style="padding:3px 8px;"${!par2?' colspan="3"':''}><strong>${v1}</strong></td>${par2?`<th style="padding:3px 8px;">${par2[0]}</th><td style="padding:3px 8px;"><strong>${par2[1]}</strong></td>`:''}</tr>`;
  }
  const bloquesHtml = (cfg.bloques||[]).map(b => {
    const pc = b.planoCorte;
    return `
      <div style="border:1px solid #d7dee5; border-radius:3px; padding:4px 9px; margin-bottom:6px; break-inside:avoid; display:flex; gap:9px; align-items:center; font-size:${F};">
        <div style="flex:1; min-width:0;">
          <div style="font-weight:bold; line-height:1.2;">${b.titulo||''}</div>
          ${(b.lineasTexto||[]).map(txt=>`<div style="color:#4a5568; line-height:1.25;">${txt}</div>`).join('')}
        </div>
        ${pc ? `<div style="flex-shrink:0; display:flex; gap:8px; align-items:center;">${tacticalDibujarPlanoCorteSVG(pc,85)}<div style="color:#4a5568; max-width:150px; line-height:1.2;">${tacticalPlanoCorteTexto(pc)}</div></div>` : ''}
      </div>`;
  }).join('');
  const recomendaciones = cfg.recomendaciones || [];
  const recsHtml = recomendaciones.length ? `
    <div class="doc-section-title" style="font-size:${F}; padding:3px 9px; margin:6px 0 4px;">⚠️ Recomendaciones de Producción</div>
    ${recomendaciones.map(txt=>`<div style="background:#fff3cd; color:#7a5b00; border:1px solid #f0d98c; border-radius:4px; padding:4px 9px; font-size:${F}; margin-bottom:4px;">${txt}</div>`).join('')}
  ` : '';
  return `
    <div class="doc-header" style="padding-bottom:4px; margin-bottom:4px; font-size:${F};">
      <div><img src="${cfg.logoB64}" style="height:36px; margin-bottom:2px; display:block;" alt="Tactical Marketing"><div class="doc-tipo" style="background:var(--secondary,#4a5568); font-size:${F}; padding:2px 9px;">${cfg.tipoDocTexto||'OP GENERAL'} ${cfg.ot||''} — USO INTERNO</div></div>
      <div class="doc-empresa-datos" style="font-size:${F};">${new Date().toLocaleDateString('es-CO',{year:'numeric',month:'long',day:'numeric'})}</div>
    </div>
    <table class="doc-table" style="font-size:${F}; margin-bottom:4px;">
      <tr><th style="padding:3px 8px;">N° de OT</th><td style="font-weight:bold; padding:3px 8px;">${cfg.ot||'-'}</td><th style="padding:3px 8px;">Cliente</th><td style="padding:3px 8px;"><strong>${cfg.cliente||'-'}</strong></td></tr>
      ${filasHtml}
      <tr><th style="padding:3px 8px;">Entrega</th><td colspan="3" style="padding:3px 8px;"><strong>${cfg.fechaEntrega||'Por definir'}</strong></td></tr>
    </table>
    <div class="doc-section-title" style="font-size:${F}; padding:3px 9px; margin:4px 0 4px;">Insumos, montajes y plano de corte</div>
    ${bloquesHtml}
    ${cfg.piePagina ? `<div class="doc-section-title" style="font-size:${F}; padding:3px 9px; margin:4px 0 4px;">Armado / Terminado</div><p style="font-size:${F}; margin:2px 0;">${cfg.piePagina}</p>` : ''}
    ${recsHtml}
  `;
}

/* ==========================================
   ÍCONOS DE LÍNEA (Conde 2026-08-27): "quiero que los iconos que usas en todo el ERP los
   reemplaces por iconos de este tipo de diseño" -- trazo delgado, sin relleno, un solo color
   (hereda el color del texto donde se ponga). Se arranca por el directorio de Clientes como piloto
   -- si el estilo te gusta, se sigue con el resto del ERP (son cientos de emojis regados en las 10
   herramientas, mejor confirmar el look en un lugar chico antes de cambiar todo).
   Uso: ticon('trash') o ticon('trash', {size:18, color:'#c53030'}) -- ver TACTICAL_SVG_ICONOS abajo
   para los nombres disponibles.
   ========================================== */
const TACTICAL_SVG_ICONOS = {
  trash: '<polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line>',
  edit: '<path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"></path>',
  mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline>',
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>',
  idcard: '<rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>',
  clipboard: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>',
  target: '<circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="2"></circle>',
  dollar: '<line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>',
  palette: '<path d="M12 21a9 9 0 1 1 0-18c4.97 0 9 3.58 9 7.5 0 2.1-1.57 3.5-3.5 3.5H16a1.5 1.5 0 0 0-1 2.6c.36.36.5.86.5 1.4 0 1.11-.9 2-2 2z"></path><circle cx="7.5" cy="10.5" r="1.2"></circle><circle cx="10.5" cy="7" r="1.2"></circle><circle cx="15" cy="7.5" r="1.2"></circle>',
  check: '<polyline points="20 6 9 17 4 12"></polyline>',
  alert: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>',
  package: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line>',
  x: '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>',
  arrowRight: '<line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline>',
  paperclip: '<path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"></path>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline>',
  factory: '<path d="M2 20h20"></path><path d="M4 20V10l6 4v-4l6 4V6l4 3v11"></path>',
  home: '<path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"></path>',
  search: '<circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line>',
  fileText: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line>',
  puzzle: '<path d="M4 7h3.5a1.5 1.5 0 0 0 0-3A1.5 1.5 0 0 1 9 2.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5A1.5 1.5 0 0 1 13.5 1a1.5 1.5 0 0 1 0 3H17a1 1 0 0 1 1 1v3.5a1.5 1.5 0 0 1-3 0A1.5 1.5 0 0 0 13.5 10a1.5 1.5 0 0 0 0 3 1.5 1.5 0 0 1 1.5 1.5V18a1 1 0 0 1-1 1h-3.5a1.5 1.5 0 0 1 0-3A1.5 1.5 0 0 0 9 14.5 1.5 1.5 0 0 0 7.5 16a1.5 1.5 0 0 1-3 0V13a1 1 0 0 1 1-1h1.5a1.5 1.5 0 0 0 0-3H5a1 1 0 0 1-1-1V7z"></path>',
  printer: '<polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect>',
  settings: '<circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>',
  camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>',
  barChart: '<line x1="12" y1="20" x2="12" y2="10"></line><line x1="18" y1="20" x2="18" y2="4"></line><line x1="6" y1="20" x2="6" y2="16"></line>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line>',
  folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path>',
  shoppingBag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path>',
  bulb: '<path d="M9 18h6"></path><path d="M10 22h4"></path><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z"></path>',
  truck: '<rect x="1" y="3" width="15" height="13"></rect><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon><circle cx="5.5" cy="18.5" r="2.5"></circle><circle cx="18.5" cy="18.5" r="2.5"></circle>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path>',
  calculator: '<rect x="4" y="2" width="16" height="20" rx="2"></rect><line x1="8" y1="6" x2="16" y2="6"></line><line x1="8" y1="11" x2="8" y2="11"></line><line x1="12" y1="11" x2="12" y2="11"></line><line x1="16" y1="11" x2="16" y2="11"></line><line x1="8" y1="15" x2="8" y2="15"></line><line x1="12" y1="15" x2="12" y2="15"></line><line x1="16" y1="15" x2="16" y2="19"></line><line x1="8" y1="19" x2="8" y2="19"></line><line x1="12" y1="19" x2="12" y2="19"></line>',
  trendingUp: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline>',
  cpu: '<rect x="4" y="4" width="16" height="16" rx="2"></rect><rect x="9" y="9" width="6" height="6"></rect><line x1="9" y1="1" x2="9" y2="4"></line><line x1="15" y1="1" x2="15" y2="4"></line><line x1="9" y1="20" x2="9" y2="23"></line><line x1="15" y1="20" x2="15" y2="23"></line><line x1="20" y1="9" x2="23" y2="9"></line><line x1="20" y1="14" x2="23" y2="14"></line><line x1="1" y1="9" x2="4" y2="9"></line><line x1="1" y1="14" x2="4" y2="14"></line>',
  messageCircle: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>',
  gift: '<polyline points="20 12 20 22 4 22 4 12"></polyline><rect x="2" y="7" width="20" height="5"></rect><line x1="12" y1="22" x2="12" y2="7"></line><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"></path><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"></path>',
  award: '<circle cx="12" cy="8" r="7"></circle><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline>',
  refresh: '<polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path><line x1="4" y1="22" x2="4" y2="15"></line>',
  recycle: '<path d="M7 19H4.815a1.83 1.83 0 0 1-1.57-.881 1.785 1.785 0 0 1-.004-1.784L7.196 9.5"></path><path d="M11 19h8.203a1.83 1.83 0 0 0 1.556-.89 1.784 1.784 0 0 0 0-1.775l-1.226-2.12"></path><path d="m14 16-3 3 3 3"></path><path d="M8.293 13.596 7.196 9.5 3.1 10.598"></path><path d="m9.344 5.811 1.093-1.892A1.83 1.83 0 0 1 12.001 3a1.784 1.784 0 0 1 1.563.892l3.821 6.62"></path><path d="m13.378 9.633 4.096 1.098 1.097-4.096"></path>',
  creditCard: '<rect x="1" y="4" width="22" height="16" rx="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L2 19l3 3 7.3-7.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-3-3z"></path>',
  chevronUp: '<polyline points="18 15 12 9 6 15"></polyline>',
  chevronDown: '<polyline points="6 9 12 15 18 9"></polyline>',
  mic: '<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>',
  handshake: '<path d="m11 17 2 2a1 1 0 1 0 3-3"></path><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"></path><path d="m21 3 1 11h-2"></path><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"></path><path d="M3 4h8"></path>',
  film: '<rect x="2" y="2" width="20" height="20" rx="2.18"></rect><line x1="7" y1="2" x2="7" y2="22"></line><line x1="17" y1="2" x2="17" y2="22"></line><line x1="2" y1="12" x2="22" y2="12"></line><line x1="2" y1="7" x2="7" y2="7"></line><line x1="2" y1="17" x2="7" y2="17"></line><line x1="17" y1="17" x2="22" y2="17"></line><line x1="17" y1="7" x2="22" y2="7"></line>',
  slash: '<circle cx="12" cy="12" r="10"></circle><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line>',
  building: '<rect x="4" y="2" width="16" height="20"></rect><line x1="9" y1="6" x2="9.01" y2="6"></line><line x1="15" y1="6" x2="15.01" y2="6"></line><line x1="9" y1="10" x2="9.01" y2="10"></line><line x1="15" y1="10" x2="15.01" y2="10"></line><line x1="9" y1="14" x2="9.01" y2="14"></line><line x1="15" y1="14" x2="15.01" y2="14"></line><path d="M10 22v-4h4v4"></path>',
  // Conde 2026-08-28: reemplaza el ícono genérico de "libro" para Cuadernos -- cuaderno de espiral
  // reconocible (tapa + argollas), redibujado en el mismo estilo de línea delgada del resto.
  notebook: '<rect x="7" y="2" width="15" height="20" rx="1"></rect><circle cx="4" cy="5" r="1.2"></circle><circle cx="4" cy="9" r="1.2"></circle><circle cx="4" cy="13" r="1.2"></circle><circle cx="4" cy="17" r="1.2"></circle><circle cx="4" cy="21" r="1.2"></circle>',
  // Reloj -- botón de "programar seguimiento" en Comercial.
  clock: '<circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline>',
  // Conde 2026-09-01: burbuja de chat con carita de robot -- botón flotante de Bot Tactical.
  // Pidió explícitamente un ícono "más sencillo" en vez del emoji 🤖, mismo estilo de línea delgada.
  botChat: '<path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-4 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"></path><line x1="12" y1="4" x2="12" y2="1.5"></line><circle cx="12" cy="1" r="0.6"></circle><circle cx="9" cy="10" r="1"></circle><circle cx="15" cy="10" r="1"></circle><line x1="9" y1="14" x2="15" y2="14"></line>',
};
function ticon(nombre, opts){
  opts = opts || {};
  const p = TACTICAL_SVG_ICONOS[nombre];
  if(!p) return '';
  const size = opts.size || 14;
  const color = opts.color || 'currentColor';
  const margin = opts.noMargin ? '' : 'margin-right:4px;';
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px; flex-shrink:0; ${margin}">${p}</svg>`;
}

/* ==========================================
   CAMPOS NUMÉRICOS CON SEPARADOR DE MILES (Conde 2026-08-20: "en este momento 1000 es asi
   quiero que sea 1.000 para asi evitar errores"). <input type="number"> del navegador NO puede
   mostrar puntos de miles (los rechaza), así que estos campos son type="text" con estas 2
   funciones: tacticalFormatearMiles(this) se pone en oninput para reformatear mientras se
   escribe, y tacticalLeerNumeroFormateado(id) se usa en vez de parseFloat(...value) para leerlo
   de vuelta (le quita los puntos antes de convertir a número -- parseFloat("1.000") solo daría 1
   si no se le quitan primero). ---- */
function tacticalFormatearMiles(input){
  const cursorDesdeElFinal = input.value.length - input.selectionStart;
  const soloDigitos = input.value.replace(/[^\d]/g, '');
  const numero = soloDigitos === '' ? '' : parseInt(soloDigitos, 10).toLocaleString('es-CO');
  input.value = numero;
  const nuevaPos = Math.max(0, input.value.length - cursorDesdeElFinal);
  input.setSelectionRange(nuevaPos, nuevaPos);
}
function tacticalLeerNumeroFormateado(id){
  const el = document.getElementById(id);
  if(!el) return 0;
  return parseFloat(String(el.value).replace(/\./g,'')) || 0;
}

/* ==========================================
   RECOMENDACIONES DE PRODUCCIÓN -- editables desde el Panel de Precios (Conde 2026-08-20).
   Cada calculadora sigue definiendo su propio RECOMENDACIONES_PRODUCCION (array de
   {id, aplica, texto}) tal como ya existía -- esta función solo se intercala justo antes del
   .filter(reg=>reg.aplica(r)) de cada una, para (a) reemplazar el texto de una recomendación
   existente si Conde le puso un override por su id, y (b) agregar las recomendaciones nuevas que
   Conde haya creado para esa línea (siempre se muestran, sin condición -- más simple que dejarlo
   crear condiciones propias). Las entradas cuyo "texto" es una función (ej. el aviso dinámico de
   Cajas que depende de r.troquel.nota) no se pueden sobreescribir con un texto fijo -- se dejan
   igual, el override solo aplica a texto=string. */
function tacticalAplicarRecomendacionesOverride(lista, calculadoraId){
  const cache = (typeof tacticalRecomendacionesCache !== 'undefined') ? tacticalRecomendacionesCache : {overrides:{}, custom:[]};
  const overrides = cache.overrides || {};
  const conOverride = lista.map(reg => {
    if(!reg.id || typeof reg.texto !== 'string') return reg;
    const textoNuevo = overrides[reg.id];
    return textoNuevo ? {...reg, texto: textoNuevo} : reg;
  });
  const customDeEstaCalculadora = (cache.custom||[])
    .filter(c => c.calculadora === calculadoraId)
    .map(c => ({ id: c.id, aplica: () => true, texto: c.texto }));
  return [...conOverride, ...customDeEstaCalculadora];
}

/* ==========================================
   DICTADO POR VOZ + ORTOGRAFÍA (Conde 2026-08-24): un botón "🎤 Dictar por voz" que agrega, al
   final de lo ya escrito, lo que se diga en voz alta -- usa el reconocimiento de voz nativo del
   navegador (Web Speech API), sin servidor ni costo aparte. Solo funciona en Chrome (Android o
   escritorio) -- Safari/iPhone no lo soporta; si el navegador no lo tiene, simplemente no aparece
   el botón (el campo se sigue escribiendo a mano normal, no se rompe nada). También activa el
   corrector ortográfico nativo del navegador (spellcheck) en el mismo campo -- eso sí funciona en
   cualquier navegador. Se activa solo, en todo campo con class="tactical-campo-dictado" -- no hace
   falta llamarlo a mano en cada calculadora, corre una vez al cargar la página.
   ========================================== */
// CSS del botón inyectado por JS (una sola vez) en vez de pedirle a las 10 herramientas que
// agreguen las mismas reglas cada una en su <style> -- todo el feature queda autocontenido aquí.
(function tacticalInyectarEstiloDictado(){
  const style = document.createElement('style');
  style.textContent = `
    .tactical-dictado-btn{ display:inline-flex; align-items:center; gap:4px; margin-top:4px; padding:4px 10px; border-radius:14px; border:1px solid #cbd5e0; background:#f7fafc; color:#4a5568; font-size:11.5px; cursor:pointer; font-family:inherit; }
    .tactical-dictado-btn:hover{ background:#edf2f7; }
    .tactical-dictado-btn.escuchando{ background:#fde8e8; border-color:#c53030; color:#c53030; animation: tactical-dictado-pulso 1s infinite; }
    @keyframes tactical-dictado-pulso{ 0%{opacity:1;} 50%{opacity:0.55;} 100%{opacity:1;} }
  `;
  document.head.appendChild(style);
})();
function tacticalInicializarDictado(){
  const RecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
  document.querySelectorAll('.tactical-campo-dictado').forEach(campo => {
    campo.setAttribute('spellcheck', 'true');
    if(!RecognitionCtor || campo.dataset.dictadoListo) return;
    campo.dataset.dictadoListo = '1';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tactical-dictado-btn';
    btn.title = 'Dictar por voz (agrega al final de lo que ya está escrito)';
    btn.textContent = '🎤 Dictar por voz';
    campo.insertAdjacentElement('afterend', btn);

    const rec = new RecognitionCtor();
    rec.lang = 'es-CO';
    rec.continuous = false;
    rec.interimResults = false;
    let escuchando = false;

    btn.addEventListener('click', () => {
      if(escuchando){ rec.stop(); return; }
      try{ rec.start(); } catch(e){ /* ya estaba corriendo -- se ignora, onstart/onend resuelven el estado */ }
    });
    rec.onstart = () => { escuchando = true; btn.classList.add('escuchando'); btn.textContent = '🔴 Escuchando... (toca para detener)'; };
    rec.onend = () => { escuchando = false; btn.classList.remove('escuchando'); btn.textContent = '🎤 Dictar por voz'; };
    rec.onerror = (e) => {
      escuchando = false; btn.classList.remove('escuchando'); btn.textContent = '🎤 Dictar por voz';
      if(e.error !== 'no-speech' && e.error !== 'aborted') console.error('Error de dictado por voz:', e.error);
    };
    rec.onresult = (e) => {
      const texto = e.results[0][0].transcript;
      const actual = campo.value;
      const necesitaEspacio = actual && !/[\s\n]$/.test(actual);
      campo.value = actual + (necesitaEspacio ? ' ' : '') + texto;
      campo.dispatchEvent(new Event('input', {bubbles:true}));
      campo.focus();
    };
  });
}
document.addEventListener('DOMContentLoaded', tacticalInicializarDictado);

/* ==========================================
   EDITAR COTIZACIÓN GUARDADA (Conde 2026-08-27): al editar y volver a guardar, NUNCA se pisa ni se
   borra la cotización original -- se crea una nueva con el mismo OT + una letra de versión ("OT-
   2608-34" -> "OT-2608-34-B" -> "...-C", etc.). Mismo criterio que ya usaba Cuadernos (Hub) para su
   propio cotOtBase/cotSiguienteSufijoOT -- se comparten acá con nombre distinto (prefijo "tactical")
   para que las 8 calculadoras los reusen sin duplicar la lógica, sin chocar con las funciones del
   Hub (que se queda con las suyas, intactas).
   ========================================== */
function tacticalCotOtBase(ot){
  const m = /^(.*)-([A-Z])$/.exec(ot||'');
  return m ? m[1] : (ot||'');
}
// Revisa TODAS las oportunidades (activas y cerradas) que compartan el mismo OT base, y devuelve la
// letra de versión siguiente a la más alta ya usada (empieza en "B" -- la original, sin letra, es
// implícitamente "A"). dbOpps/dbHistorial: los arrays db_opps/db_historial_cierres de la calculadora.
function tacticalCotSiguienteSufijoOT(otBase, dbOpps, dbHistorial){
  let maxCode = 'A'.charCodeAt(0);
  [...(dbOpps||[]), ...(dbHistorial||[])].forEach(o => {
    if(!o.ot || o.ot === otBase) return;
    const m = new RegExp('^' + otBase.replace(/[.*+?^${}()|[\]\\]/g,'\\$&') + '-([A-Z])$').exec(o.ot);
    if(m) maxCode = Math.max(maxCode, m[1].charCodeAt(0));
  });
  return String.fromCharCode(maxCode + 1);
}

/* ==========================================
   DÍAS HÁBILES DE COLOMBIA (Conde 2026-10-09)
   "En los días que se restan para entregas no tengas en cuenta sábados, domingos ni festivos" -- ej. hoy
   viernes 9 de octubre, la entrega del martes 13 está a 1 día (el lunes 12 es festivo), no a 4.
   Festivos: Ley Emiliani (varios pasan al lunes siguiente) + Semana Santa sobre la Pascua real.
   Nombres con prefijo tacticalHabil* a propósito: modulo_montajes_rompecabezas.html ya tiene sus propias
   tacticalFestivosColombia/tacticalEsHabilColombia (para SUMAR días hábiles) y no deben chocar.
   ========================================== */
function tacticalHabilPascua(anio){
  const a = anio % 19, b = Math.floor(anio/100), c = anio % 100;
  const d = Math.floor(b/4), e = b % 4, f = Math.floor((b+8)/25), g = Math.floor((b-f+1)/3);
  const h = (19*a + b - d - g + 15) % 30, i = Math.floor(c/4), k = c % 4;
  const l = (32 + 2*e + 2*i - h - k) % 7, m = Math.floor((a + 11*h + 22*l)/451);
  const mes = Math.floor((h + l - 7*m + 114)/31), dia = ((h + l - 7*m + 114) % 31) + 1;
  return new Date(anio, mes - 1, dia);
}
function tacticalHabilLunes(fecha){ const d = new Date(fecha); const dow = d.getDay(); if(dow !== 1) d.setDate(d.getDate() + ((8 - dow) % 7 || 7)); return d; }
function tacticalHabilMas(fecha, n){ const d = new Date(fecha); d.setDate(d.getDate() + n); return d; }
const _tacticalHabilFestivos = {};
function tacticalHabilClave(d){ return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }
function tacticalHabilFestivos(anio){
  if(_tacticalHabilFestivos[anio]) return _tacticalHabilFestivos[anio];
  const P = tacticalHabilPascua(anio);
  const f = [
    new Date(anio,0,1), tacticalHabilLunes(new Date(anio,0,6)), tacticalHabilLunes(new Date(anio,2,19)),
    tacticalHabilMas(P,-3), tacticalHabilMas(P,-2), new Date(anio,4,1),
    tacticalHabilLunes(tacticalHabilMas(P,39)), tacticalHabilLunes(tacticalHabilMas(P,60)), tacticalHabilLunes(tacticalHabilMas(P,68)),
    tacticalHabilLunes(new Date(anio,5,29)), new Date(anio,6,20), new Date(anio,7,7),
    tacticalHabilLunes(new Date(anio,7,15)), tacticalHabilLunes(new Date(anio,9,12)), tacticalHabilLunes(new Date(anio,10,1)),
    tacticalHabilLunes(new Date(anio,10,11)), new Date(anio,11,8), new Date(anio,11,25),
  ];
  return (_tacticalHabilFestivos[anio] = new Set(f.map(tacticalHabilClave)));
}
function tacticalEsDiaHabil(fecha){
  const dow = fecha.getDay();
  if(dow === 0 || dow === 6) return false;
  return !tacticalHabilFestivos(fecha.getFullYear()).has(tacticalHabilClave(fecha));
}
// Días HÁBILES que faltan hasta fechaStr ('AAAA-MM-DD'): >0 faltan, 0 = hoy, <0 = atraso (en días hábiles).
// Se cuenta desde mañana hasta la fecha de entrega inclusive. Si la fecha cae en fin de semana/festivo y no hay
// ningún día hábil en medio, se muestra 1 (no 0, para no decir "HOY" de algo que aún no llega).
function tacticalDiasHabilesHasta(fechaStr, desde){
  const hoy = desde ? new Date(desde) : new Date(); hoy.setHours(0,0,0,0);
  const meta = new Date(fechaStr + 'T00:00:00');
  if(isNaN(meta)) return 0;
  if(meta.getTime() === hoy.getTime()) return 0;
  const adelante = meta > hoy;
  const ini = adelante ? hoy : meta, fin = adelante ? meta : hoy;
  let n = 0; const d = new Date(ini);
  while(d < fin){ d.setDate(d.getDate() + 1); if(tacticalEsDiaHabil(d)) n++; }
  if(n === 0) n = 1;
  return adelante ? n : -n;
}

/* ==========================================
   APROBAR ROMPECABEZAS PERSONALIZADO: ¿diseño o impresión? (Conde 2026-10-13)
   Al aprobar un rompecabezas personalizado (Montajes B2C o pedido del bot de WhatsApp) se pregunta:
   - "Requiere diseño"  -> tarea en Diseño "Diseño rompecabezas — nombre — fichas — tamaño"  + ficha del Kanban en "Cotización Aprobada"
   - "Solo impresión"   -> tarea en Diseño "Impresión rompecabezas — nombre — fichas — tamaño" + ficha del Kanban en "Diseño"
   ========================================== */
function tacticalPreguntarDisenoOImpresion(nombre, resumenItems){
  return new Promise(resolve => {
    const esc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const ov = document.createElement('div');
    ov.style.cssText = 'position:fixed; inset:0; background:rgba(26,32,44,0.6); z-index:999999; display:flex; align-items:center; justify-content:center; padding:20px;';
    ov.innerHTML = `<div role="dialog" aria-modal="true" style="background:#fff; border-radius:10px; padding:22px; max-width:420px; width:100%; box-shadow:0 12px 40px rgba(0,0,0,0.35); font-family:'Segoe UI', Tahoma, sans-serif;">
      <div style="font-weight:800; font-size:1.05rem; color:#1a202c; margin-bottom:6px;">¿Este rompecabezas requiere diseño?</div>
      <div style="font-size:0.88rem; color:#4a5568; margin-bottom:16px; line-height:1.4;"><strong>${esc(nombre)}</strong><br>${esc(resumenItems)}</div>
      <div style="display:flex; flex-direction:column; gap:8px;">
        <button type="button" data-r="diseno" style="padding:12px; border:none; border-radius:6px; background:#cc0000; color:#fff; font-weight:700; font-size:0.95rem; cursor:pointer;">Requiere diseño<br><span style="font-weight:400; font-size:0.78rem;">Ficha en Cotización Aprobada + tarea de diseño</span></button>
        <button type="button" data-r="impresion" style="padding:12px; border:none; border-radius:6px; background:#2d3748; color:#fff; font-weight:700; font-size:0.95rem; cursor:pointer;">Solo impresión<br><span style="font-weight:400; font-size:0.78rem;">Ficha en Diseño + tarea de impresión</span></button>
        <button type="button" data-r="" style="padding:10px; border:1px solid #cbd5e0; border-radius:6px; background:#fff; color:#4a5568; font-weight:700; cursor:pointer;">Cancelar (no aprobar todavía)</button>
      </div></div>`;
    const cerrar = (r) => { document.removeEventListener('keydown', alTeclear); ov.remove(); resolve(r || null); };
    const alTeclear = (e) => { if(e.key === 'Escape') cerrar(null); };
    ov.querySelectorAll('button').forEach(b => b.addEventListener('click', () => cerrar(b.dataset.r)));
    document.addEventListener('keydown', alTeclear);
    document.body.appendChild(ov);
  });
}
// items: [{fichas, medida, cantidad}] -> "30 fichas 32x24cm + 2x 80 fichas 32x24cm"
function tacticalResumenItemsRompecabezas(items){
  return (items || []).map(it => ((it.cantidad || 1) > 1 ? it.cantidad + 'x ' : '') + it.fichas + ' fichas ' + it.medida + 'cm').join(' + ');
}
// Crea la tarea en el área Diseño del Plan de Tareas. En el Hub usa crearTareaAutomatica (la fila aparece al instante);
// desde Montajes (otra página) solo se guarda en Supabase y aparece en el Plan de Tareas al abrirlo/recargarlo.
function tacticalCrearTareaRompecabezas(tipo, nombre, items){
  const desc = (tipo === 'diseno' ? 'Diseño' : 'Impresión') + ' rompecabezas — ' + nombre + ' — ' + tacticalResumenItemsRompecabezas(items);
  if(typeof crearTareaAutomatica === 'function'){ crearTareaAutomatica('diseno', desc); return desc; }
  tacticalSyncTarea({ id: crypto.randomUUID(), area: 'diseno', desc, espec: '', emp: [], status: 'pendiente', aclaracion: '', fechaOrigen: new Date().toISOString(), orden: Date.now() });
  return desc;
}

// Conde 2026-10-16: "al guardar la cotización de todas las calculadoras salga un aviso que diga que ya quedó guardada".
// Un solo aviso para las 8 calculadoras + Cuadernos. Solo dice "guardada" si Supabase lo confirmó (ok === true); si no, avisa
// que NO se guardó para que la persona no crea que quedó registrada. extra = texto opcional (ej. el desglose no se guardó).
function tacticalAnunciarCotizacionGuardada(ok, ot, cliente, total, extra, etiqueta){
  const que = etiqueta || 'Cotización';
  if(!ok){
    tacticalAviso('⚠️ ' + que + ' ' + (ot || '') + ' NO se pudo guardar en el CRM (revisa tu conexión a internet).\n\nVuelve a presionar Guardar para intentarlo de nuevo.');
    return;
  }
  if(typeof tacticalMarcarGuardado === 'function') tacticalMarcarGuardado();
  const monto = (typeof total === 'number' && isFinite(total)) ? '\nTotal: $' + Math.round(total).toLocaleString('es-CO') : '';
  tacticalAviso('✅ ' + que + ' guardada — ' + (ot || '') + '\nCliente: ' + (cliente || '') + monto + (extra ? '\n\n' + extra : ''));
}


/* ======================= ANILLO DOBLE O: CALIBRE Y LOOPS (fuente única) =======================
   Conde 2026-10-16: el cálculo del anillo vive acá para que lo usen igual el módulo "Montaje de Cuaderno"
   y las Órdenes de Producción (desde el cotizador y desde la ficha del Kanban). Tablas del proveedor
   (foto del calibrador): capacidad en HOJAS por diámetro, perforado 3x1 / 2x1 y loops por cm de lomo.
   Valores aproximados del proveedor; papeles distintos de bond 75 g se convierten por gramaje (estimado). */
const TACTICAL_ANILLO_DIAMETROS = [6,8,9,11,12,14,16,19,22,25,28,32];
// [carátula normal, tapa dura 1,5 mm] -- columna Bond 75 g
const TACTICAL_ANILLO_CAP75 = { 6:[15,5], 8:[30,15], 9:[45,30], 11:[60,35], 12:[75,50], 14:[90,65], 16:[105,80], 19:[120,100], 22:[145,120], 25:[170,145], 28:[200,165], 32:[225,185] };
const TACTICAL_ANILLO_CAP60 = { 6:[20,5], 8:[40,20], 9:[55,35], 11:[75,45], 12:[90,60], 14:[110,80], 16:[130,100], 19:[150,120], 22:[180,150], 25:[215,180], 28:[250,205], 32:[280,230] };
// Loops según el largo del lomo en cm (5 a 52). 3x1 = 3 huecos por pulgada (calibres 6-14 mm); 2x1 = 2 por pulgada (16-32 mm).
const TACTICAL_ANILLO_LOOPS_3X1 = [5,7,8,9,10,11,12,14,15,16,17,18,19,21,22,23, 24,25,27,28,29,30,31,32,34,35,36,37,38,40,41,42, 43,44,46,47,48,49,50,51,53,54,55,56,57,59,60,61];
const TACTICAL_ANILLO_LOOPS_2X1 = [4,4,5,6,7,8,8,9,10,11,12,13,13,14,15,16, 16,17,18,19,20,20,21,21,23,24,24,25,26,27,28,28, 29,30,31,31,32,33,34,35,35,36,37,38,39,39,40,40];
// Sobrante de tiras al pedir el anillo: poco, porque en pedidos grandes no se compra un 10% extra (Conde 2026-10-16)
const TACTICAL_ANILLO_SOBRANTE_PCT = 0.02, TACTICAL_ANILLO_SOBRANTE_MIN = 10;
const TACTICAL_ANILLO_PASO_CM = { '3x1': 2.54/3, '2x1': 2.54/2 };
function tacticalAnilloPerforado(mm){ return mm <= 14 ? '3x1' : '2x1'; }
function tacticalAnilloLoopsPorLargo(largoCm, perforado){
  const tabla = perforado==='3x1' ? TACTICAL_ANILLO_LOOPS_3X1 : TACTICAL_ANILLO_LOOPS_2X1, porCm = perforado==='3x1' ? 3/2.54 : 2/2.54;
  if(largoCm < 5 || largoCm > 52) return Math.max(1, Math.floor(largoCm*porCm));
  const i = Math.floor(largoCm), f = largoCm - i;
  const a = tabla[i-5], b = i<52 ? tabla[i-4] : a;
  return Math.round(a + (b-a)*f);
}
// Agujeros (loops) que lleva la carátula: el anillo deja libre una zona arriba y abajo (12 mm por defecto) y en el resto va a paso real.
// Las hojas interiores llevan los MISMOS agujeros (quedan 5 mm más cortas pero el anillo no se sale).
function tacticalAnilloAgujeros(largoCm, perforado, margenLibreCm){
  const paso = TACTICAL_ANILLO_PASO_CM[perforado], zona = largoCm - 2*margenLibreCm;
  return Math.max(1, Math.floor(zona/paso + 1e-6));
}
// cfg: { tapaTipo:'dura'|'semidura'|'blanda', cartonCal, hojasTaco, gramTaco, hojasIns, gramIns, hojasGuar, gramGuar, largoLomo, cantidad, calibreManual }
function tacticalAnilloCalcular(cfg){
  const dura = cfg.tapaTipo==='dura';
  const eq = ((cfg.hojasTaco||0)*(cfg.gramTaco||75) + (cfg.hojasIns||0)*(cfg.gramIns||150) + (cfg.hojasGuar||0)*(cfg.gramGuar||150)) / 75;
  const extraCarton = dura ? Math.max(0, (cfg.cartonCal||1.5) - 1.5) * 2 / 0.10 : 0;   // cartón más grueso que 1,5 mm come capacidad
  const necesarias = eq + extraCarton;
  const cap = mm => TACTICAL_ANILLO_CAP75[mm][dura ? 1 : 0];
  const D = TACTICAL_ANILLO_DIAMETROS;
  const minimo = D.find(mm=>cap(mm) >= necesarias) || null;
  const recomendado = D.find(mm=>cap(mm) >= necesarias*1.1) || null;
  const elegido = cfg.calibreManual ? cfg.calibreManual : (recomendado || minimo);
  const perforado = elegido ? tacticalAnilloPerforado(elegido) : '3x1';
  const margenLibre = (cfg.margenLibreCm != null) ? cfg.margenLibreCm : 1.2;
  const loops = tacticalAnilloAgujeros(cfg.largoLomo, perforado, margenLibre);
  const loopsTabla = tacticalAnilloLoopsPorLargo(cfg.largoLomo, perforado);   // referencia: tabla del proveedor sin zona libre
  const cant = parseInt(String(cfg.cantidad==null?'':cfg.cantidad).replace(/\D/g,''),10) || 0;
  return { dura, eq, extraCarton, necesarias, minimo, recomendado, elegido, perforado, paso: TACTICAL_ANILLO_PASO_CM[perforado], largoLomo: cfg.largoLomo,
    loops, loopsTabla, margenLibre, cant, capElegido: elegido ? cap(elegido) : null,
    // Se pide en TIRAS: una tira por cuaderno (con los loops de ese lomo) + sobrante. Sobrante por defecto: 2% de la cantidad con mínimo de 10 tiras (100 cuadernos -> 10; 1.000 -> 20).
    tiras: cant, sobrante: (cfg.sobrante != null && cfg.sobrante !== '') ? Math.max(0, parseInt(cfg.sobrante,10)||0) : (cant ? Math.max(TACTICAL_ANILLO_SOBRANTE_MIN, Math.ceil(cant*TACTICAL_ANILLO_SOBRANTE_PCT)) : 0),
    get tirasTotal(){ return this.tiras + this.sobrante; }, get loopsTotal(){ return (this.tiras + this.sobrante) * this.loops; } };
}
// Arma la configuración desde los parámetros guardados de una cotización de Cuadernos (null si no lleva anillo doble O)
function tacticalAnilloCfgDeParams(p){
  if(!p || p.encuadernacionTipo !== 'anillo_doble_o') return null;
  const lineas = p.lineasImpresion || [];
  const taco = lineas.find(l=>l.rol==='taco'), ins = lineas.filter(l=>l.rol==='inserto');
  const hojasIns = ins.reduce((a,l)=>a+(l.hojasPorCuaderno||0),0);
  const gramIns = hojasIns ? ins.reduce((a,l)=>a+(l.hojasPorCuaderno||0)*((l.sustrato&&l.sustrato.gramaje)||150),0)/hojasIns : 150;
  const lados = [p.anchoCm||0, p.altoCm||0];
  // cuaderno anillado: lomo en el lado largo (anillado lateral); libreta: anillo arriba, en el lado corto
  const largoLomo = p.lineaProducto==='libretas' ? Math.min(...lados) : Math.max(...lados);
  return { tapaTipo: p.tapaTipo, cartonCal: p.cartonCalibreMm || 1.5,
    hojasTaco: p.tacoHojas || (taco && taco.hojasPorCuaderno) || 0, gramTaco: (taco && taco.sustrato && taco.sustrato.gramaje) || 75,
    hojasIns, gramIns, hojasGuar: p.guardasCantidad != null ? p.guardasCantidad : (p.tapaTipo==='dura' ? 2 : 0),
    gramGuar: (p.guardasSustrato && p.guardasSustrato.gramaje) || 150, largoLomo, cantidad: p.cantidad, calibreManual: 0, sobrante: null };
}
// Bloque HTML para la Orden de Producción ('' si el cuaderno no lleva anillo doble O)
function tacticalAnilloBloqueOP(p, fontSize){
  const cfg = tacticalAnilloCfgDeParams(p); if(!cfg) return '';
  const r = tacticalAnilloCalcular(cfg), fmt = n => Number(n).toLocaleString('es-CO');
  const fs = fontSize || '12.5px';
  if(!r.minimo) return `<div style="border:1px solid #f0d98c; background:#fff3cd; color:#7a5b00; border-radius:4px; padding:4px 9px; margin:4px 0; font-size:${fs};"><strong>Anillo doble O:</strong> ⚠ ${fmt(cfg.hojasTaco+cfg.hojasIns+cfg.hojasGuar)} hojas superan el calibre más grande de la tabla (32 mm). Consultar al proveedor.</div>`;
  const partes = [
    `Calibre <strong>${r.elegido} mm</strong>${r.recomendado && r.recomendado!==r.minimo ? ` (mínimo ${r.minimo} mm)` : ''}`,
    `perforado <strong>${r.perforado}</strong> (paso ${(r.paso*10).toFixed(1)} mm)`,
    `lomo ${Math.round(r.largoLomo*10)/10} cm con ${Math.round(r.margenLibre*10)} mm libres arriba y abajo → 1 tira de <strong>${r.loops} loops</strong> por cuaderno`,
  ];
  const compra = r.cant ? `Solicitar: <strong>${fmt(r.tirasTotal)} tiras de ${r.loops} loops</strong> de ${r.elegido} mm (${fmt(r.tiras)} + ${fmt(r.sobrante)} de sobrante) = ${fmt(r.loopsTotal)} loops` : '';
  const hojas = cfg.hojasTaco + cfg.hojasIns + cfg.hojasGuar;
  const dos = p.anilladoDosSecciones ? ' — anillado en 2 secciones (tramos parciales): confirmar con el proveedor cuántas tiras y de cuántos loops' : '';
  return `<div style="border:1px solid #bfdbfe; background:#eff6ff; border-radius:4px; padding:4px 9px; margin:4px 0; font-size:${fs}; color:#1e3a5f; line-height:1.3;">
    <div><strong>Anillo doble O:</strong> ${partes.join(' — ')}${dos}</div>
    ${compra ? `<div>${compra}</div>` : ''}
    <div style="color:#64748b; font-size:calc(${fs} - 1.5px);">${fmt(hojas)} hojas dentro del anillo (≈ ${fmt(Math.round(r.eq))} de bond 75 g), tapa ${r.dura ? 'dura' : (cfg.tapaTipo==='semidura'?'semidura':'blanda')}. Valores aproximados de la tabla del proveedor (la tabla, sin zona libre, daría ${r.loopsTabla} loops).</div>
  </div>`;
}

/* Botón flotante "Volver al Hub" en TODAS las herramientas (incluidas las futuras): este archivo lo carga solo.
   El código está en tactical-hub-btn.js (no hace nada en el Hub, ni si la página ya trae su propio botón). */
(function(){
  if(window.__tacticalHubBtn || document.getElementById('tactical-hub-btn-js')) return;
  const s = document.createElement('script'); s.id = 'tactical-hub-btn-js'; s.src = 'tactical-hub-btn.js?v=20261114a'; document.head.appendChild(s);
})();

/* ============ DUPLICAR COTIZACIÓN (Conde 2026-10-21) ============
   "algunos clientes piden exactamente el mismo trabajo o con cambios muy mínimos; la idea no es hacer la cotización de nuevo desde cero" y
   "no quiero que se cambie algún dato de algo que se aprobó". Duplicar abre la calculadora con TODO cargado y editable, pero NO es una
   edición: sin versión (-B), al guardar sale con un número (OT) NUEVO y la cotización original (aunque esté ganada) no se toca.
   Se activa con ?dup=<id del negocio> en la URL de cada calculadora (o desde el Hub en Cuadernos). */
function tacticalCopTxt(n){ return '$' + Math.round(n).toLocaleString('es-CO'); }
function tacticalBannerDuplicarHtml(ot, antes, ahora){
  let cmp = '';
  if(typeof antes === 'number' && typeof ahora === 'number' && antes > 0){
    const pct = (ahora - antes) / antes * 100;
    cmp = ' Precio de la original: <strong>' + tacticalCopTxt(antes) + '</strong> · precio con los valores de hoy: <strong>' + tacticalCopTxt(ahora) + '</strong> (' + (pct >= 0 ? '+' : '') + pct.toFixed(1).replace('.', ',') + '%).';
  }
  return '📄 Duplicando <strong>' + (ot || '') + '</strong> -- al guardar se crea una cotización <strong>NUEVA con número nuevo</strong>; la original no se toca.' + cmp +
    ' Cambia lo que haga falta (incluso el cliente) y vuelve a calcular. <button type="button" class="btn-action" onclick="cotCancelarEdicion()">Cancelar</button>';
}
// params de la cotización nueva, con la referencia a la original (queda en el JSON de params, sin cambios de base de datos)
function tacticalParamsConDuplicado(p){
  return window.tacticalDuplicadaDe ? Object.assign({}, p, { duplicadaDe: window.tacticalDuplicadaDe }) : p;
}

/* =====================================================================================
   SELECTOR DE TROQUEL (Conde 2026-11-07)
   Reemplaza el <select> simple de troqueles ("BOLS-001 — anch 33cm, alt 25cm, fon 13cm — Por 2")
   por una lista visual: el NOMBRE real del producto en negrilla, el prefijo (BOLS-001) pequeño y gris
   a la derecha, filas en cebra, encabezados por grupo, etiquetas grises (Por 2, Admite marco...) y buscador.
   El <select> original se conserva oculto (sigue siendo la fuente del valor: select.value, disabled y su
   onchange), así el resto de cada calculadora no cambia. Tras asignar select.value por código, llamar a
   tacticalTroquelPickerSync(selectId) para refrescar lo que se ve.
   items: [{id, nombre (HTML: <b>..</b> para lo importante), grupo?, tags?:[texto], titulo?}]
   ===================================================================================== */
function tacticalTroquelNum(n){ return String(n).replace('.', ','); }
// Conde 2026-11-13: "que los troqueles indique cual medida es horizontal y cual vertical" -- antes
// "33 x 25" no decía cuál de los dos números era cuál al armar el montaje. tacticalTroquelHV() es
// para el campo `nombre` (admite HTML, letra chica gris); tacticalTroquelHVTxt() es para `tags`
// (texto plano, tacticalTroquelPicker lo escapa, no admite HTML).
function tacticalTroquelHV(ancho, alto){
  return tacticalTroquelNum(ancho) + '<small style="color:#94a3b8; font-weight:400;"> h</small> x ' + tacticalTroquelNum(alto) + '<small style="color:#94a3b8; font-weight:400;"> v</small>';
}
function tacticalTroquelHVTxt(ancho, alto){
  return tacticalTroquelNum(ancho) + 'h x ' + tacticalTroquelNum(alto) + 'v';
}
function tacticalTroquelEsc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
(function(){
  const reg = {};   // selectId -> {items, wrap}
  function inyectarEstilos(){
    if(document.getElementById('tq-estilos')) return;
    const st = document.createElement('style'); st.id = 'tq-estilos';
    st.textContent = `
      .tq-pick{ position:relative; width:100%; }
      .tq-btn{ width:100%; box-sizing:border-box; display:flex; align-items:center; gap:10px; text-align:left; padding:9px 12px; border:1px solid #cbd5e0; border-radius:6px; background:#fff; cursor:pointer; font:inherit; color:#1a202c; min-height:40px; }
      .tq-btn:hover{ border-color:#94a3b8; }
      .tq-btn[disabled]{ opacity:.55; cursor:default; }
      .tq-btn .tq-nom{ flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .tq-btn .tq-cod, .tq-it .tq-cod{ font-size:.72rem; color:#64748b; letter-spacing:.3px; white-space:nowrap; }
      .tq-btn .tq-flecha{ color:#5f6e84; font-size:.7rem; }
      .tq-panel{ display:none; position:absolute; left:0; right:0; top:calc(100% + 4px); z-index:9000; background:#fff; border:1px solid #cbd5e0; border-radius:8px; box-shadow:0 10px 28px rgba(0,0,0,.18); overflow:hidden; }
      .tq-pick.tq-abierto .tq-panel{ display:block; }
      .tq-buscar{ width:100%; box-sizing:border-box; border:0; border-bottom:1px solid #e2e8f0; padding:10px 12px; font:inherit; outline:none; }
      .tq-lista{ max-height:340px; overflow-y:auto; }
      .tq-gr{ background:#e2e8f0; color:#334155; font-size:.74rem; font-weight:700; letter-spacing:.4px; text-transform:uppercase; padding:6px 12px; position:sticky; top:0; }
      .tq-it{ display:flex; align-items:center; gap:10px; padding:8px 12px; cursor:pointer; }
      .tq-it.tq-z{ background:#f4f6f9; }
      .tq-it:hover{ background:#fde8e8; }
      .tq-it.tq-sel{ box-shadow:inset 3px 0 0 #cc0000; }
      .tq-it .tq-nom{ flex:1; min-width:0; color:#1a202c; }
      .tq-it .tq-nom b, .tq-btn .tq-nom b{ font-weight:700; }
      .tq-tags{ display:flex; gap:4px; flex-wrap:wrap; justify-content:flex-end; }
      .tq-tag{ font-size:.68rem; color:#475569; background:#e8edf3; border-radius:9px; padding:1px 8px; white-space:nowrap; }
      .tq-vacio{ padding:14px; color:#64748b; font-style:italic; }
    `;
    document.head.appendChild(st);
  }
  function cerrarTodos(salvo){ Object.keys(reg).forEach(function(k){ const w = reg[k].wrap; if(w !== salvo) w.classList.remove('tq-abierto'); }); }
  function pintarLista(selectId, filtro){
    const r = reg[selectId], sel = document.getElementById(selectId);
    const lista = r.wrap.querySelector('.tq-lista'); const f = (filtro || '').trim().toLowerCase();
    let html = '', z = 0, grupoActual = null;
    r.items.forEach(function(it){
      const plano = (it.nombre.replace(/<[^>]*>/g, '') + ' ' + it.id + ' ' + (it.tags || []).join(' ') + ' ' + (it.grupo || '')).toLowerCase();
      if(f && plano.indexOf(f) < 0) return;
      if(it.grupo && it.grupo !== grupoActual){ html += '<div class="tq-gr">' + tacticalTroquelEsc(it.grupo) + '</div>'; grupoActual = it.grupo; z = 0; }
      const tags = (it.tags || []).map(function(t){ return '<span class="tq-tag">' + tacticalTroquelEsc(t) + '</span>'; }).join('');
      html += '<div class="tq-it' + (z % 2 ? ' tq-z' : '') + (sel.value === it.id ? ' tq-sel' : '') + '" data-id="' + tacticalTroquelEsc(it.id) + '" title="' + tacticalTroquelEsc(it.titulo || '') + '">'
        + '<span class="tq-nom">' + it.nombre + '</span><span class="tq-tags">' + tags + '</span><span class="tq-cod">' + tacticalTroquelEsc(it.id) + '</span></div>';
      z++;
    });
    lista.innerHTML = html || '<div class="tq-vacio">Ningún troquel coincide con la búsqueda.</div>';
  }
  window.tacticalTroquelPickerSync = function(selectId){
    const r = reg[selectId]; if(!r) return;
    const sel = document.getElementById(selectId); if(!sel) return;
    const it = r.items.find(function(x){ return x.id === sel.value; });
    const btn = r.wrap.querySelector('.tq-btn');
    btn.querySelector('.tq-nom').innerHTML = it ? it.nombre : '<span style="color:#64748b;">Elige un troquel…</span>';
    btn.querySelector('.tq-cod').textContent = it ? it.id : '';
    btn.disabled = !!sel.disabled;
    if(sel.disabled) r.wrap.classList.remove('tq-abierto');
  };
  window.tacticalTroquelPicker = function(selectId, items){
    inyectarEstilos();
    const sel = document.getElementById(selectId); if(!sel) return;
    // el select original: se llena con las mismas opciones (texto plano) y se oculta
    sel.innerHTML = items.map(function(it){ return '<option value="' + tacticalTroquelEsc(it.id) + '">' + tacticalTroquelEsc(it.id + ' — ' + it.nombre.replace(/<[^>]*>/g, '')) + '</option>'; }).join('');
    sel.style.display = 'none';
    if(reg[selectId] && reg[selectId].wrap.parentNode) reg[selectId].wrap.parentNode.removeChild(reg[selectId].wrap);
    const wrap = document.createElement('div'); wrap.className = 'tq-pick';
    wrap.innerHTML = '<button type="button" class="tq-btn"><span class="tq-nom"></span><span class="tq-cod"></span><span class="tq-flecha">▼</span></button>'
      + '<div class="tq-panel"><input type="text" class="tq-buscar" placeholder="Buscar troquel (nombre, medida o código)…" autocomplete="off"><div class="tq-lista"></div></div>';
    sel.parentNode.insertBefore(wrap, sel.nextSibling);
    reg[selectId] = {items: items, wrap: wrap};
    const btn = wrap.querySelector('.tq-btn'), buscar = wrap.querySelector('.tq-buscar'), lista = wrap.querySelector('.tq-lista');
    function elegir(id){
      sel.value = id; wrap.classList.remove('tq-abierto'); window.tacticalTroquelPickerSync(selectId);
      sel.dispatchEvent(new Event('change', {bubbles:true}));
    }
    btn.addEventListener('click', function(){
      if(sel.disabled) return;
      const abrir = !wrap.classList.contains('tq-abierto'); cerrarTodos(wrap);
      wrap.classList.toggle('tq-abierto', abrir);
      if(abrir){ buscar.value = ''; pintarLista(selectId, ''); buscar.focus(); const s = lista.querySelector('.tq-sel'); if(s) lista.scrollTop = Math.max(0, s.offsetTop - 80); }
    });
    buscar.addEventListener('input', function(){ pintarLista(selectId, buscar.value); });
    buscar.addEventListener('keydown', function(e){
      if(e.key === 'Escape'){ wrap.classList.remove('tq-abierto'); btn.focus(); }
      if(e.key === 'Enter'){ e.preventDefault(); const p = lista.querySelector('.tq-it'); if(p) elegir(p.dataset.id); }
    });
    lista.addEventListener('click', function(e){ const it = e.target.closest('.tq-it'); if(it) elegir(it.dataset.id); });
    window.tacticalTroquelPickerSync(selectId);
  };
  document.addEventListener('click', function(e){ if(!e.target.closest || !e.target.closest('.tq-pick')) cerrarTodos(null); });
})();

/* =====================================================================================
   MEJORAS DE USABILIDAD COMPARTIDAS (Conde 2026-11-07, auditoría de usabilidad)
   1) Avisos NO bloqueantes: window.tacticalAviso() ahora muestra un aviso flotante arriba (rojo = error, verde = listo, azul = info)
      que se cierra solo; los largos (como "Cotización guardada") esperan a que los cierres. confirm() sigue siendo nativo.
      window.alertBloqueante() = el alert nativo, solo para los casos donde el aviso debe verse ANTES de cambiar de página.
   2) Aviso al salir con una cotización sin guardar (beforeunload).
   3) tacticalDescTroquel(): descripción para el cliente con la medida/nombre real, sin el código del troquel (BOLS-001...).
   4) Selector de vendedor sin vendedor por defecto + validación (tacticalExigirVendedor).
   ===================================================================================== */
(function(){
  const nativo = window.alert.bind(window);
  window.alertBloqueante = nativo;
  let cont = null;
  function contenedor(){
    if(cont && cont.isConnected) return cont;
    cont = document.createElement('div'); cont.id = 'tactical-toasts';
    cont.style.cssText = 'position:fixed; top:14px; left:50%; transform:translateX(-50%); z-index:100000; display:flex; flex-direction:column; gap:8px; width:min(560px, calc(100vw - 24px)); pointer-events:none;';
    (document.body || document.documentElement).appendChild(cont);
    return cont;
  }
  function tipoDe(msg){
    if(/^\s*(⚠|❌|🚫)|no se pudo|no se encontr|no puede|no tienes|no hay |debe |escribe|ingresa|elige|selecciona|primero|solo (el )?administrador|solo administrador|falta|error|inv[aá]lid|ya existe|bloque[oó]|sin permiso|no coincide|no existe/i.test(msg)) return 'error';
    if(/^\s*(✅|✔)|guardad[oa]|agregad[oa]|actualizad[oa]|copiad[oa]|creado|listo|enviad[oa]|registrad[oa]|restaurad[oa]/i.test(msg)) return 'ok';
    return 'info';
  }
  window.tacticalAviso = function(msg, tipo){
    msg = String(msg == null ? '' : msg);
    tipo = tipo || tipoDe(msg);
    const col = {error:['#fef2f2','#dc2626','#7f1d1d'], ok:['#f0fdf4','#16a34a','#14532d'], info:['#eff6ff','#2563eb','#1e3a8a']}[tipo] || ['#eff6ff','#2563eb','#1e3a8a'];
    const c = contenedor();
    while(c.children.length >= 4) c.removeChild(c.firstChild);
    const t = document.createElement('div');
    t.setAttribute('role', tipo === 'error' ? 'alert' : 'status');
    t.style.cssText = 'pointer-events:auto; background:' + col[0] + '; border:1px solid ' + col[1] + '; border-left:5px solid ' + col[1] + '; color:' + col[2] + '; border-radius:8px; padding:11px 36px 11px 14px; box-shadow:0 8px 24px rgba(0,0,0,.28); font:600 0.92rem/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif; white-space:pre-line; position:relative; cursor:pointer;';
    t.textContent = msg;
    const x = document.createElement('span'); x.textContent = '×'; x.setAttribute('aria-label', 'Cerrar');
    x.style.cssText = 'position:absolute; top:6px; right:11px; font-size:1.3rem; line-height:1; opacity:.6;';
    t.appendChild(x);
    function quitar(){ if(t.parentNode) t.parentNode.removeChild(t); }
    t.addEventListener('click', quitar);
    c.appendChild(t);
    if(tipo === 'ok' && /guardad[oa]/i.test(msg) && typeof window.tacticalMarcarGuardado === 'function') window.tacticalMarcarGuardado();
    const largo = msg.length > 180 || msg.split('\n').length >= 3;
    if(!largo) setTimeout(quitar, tipo === 'error' ? 9000 : tipo === 'ok' ? 6000 : 7000);
  };
  window.alert = function(m){ window.tacticalAviso(m); };
})();

/* ---- Aviso al salir con una cotización sin guardar ---- */
(function(){
  let sucio = false;
  const esCalculadora = /calculadora_[a-z_]+\.html/i.test(location.pathname);
  function cuenta(el){
    if(!el || !el.closest) return false;
    if(el.closest('#tactical-login-overlay, .tq-pick, [data-sin-aviso]')) return false;
    if(el.type === 'search' || /^(search|buscar|filtro)/i.test(el.id || '') || /^(buscar|🔍)/i.test(el.placeholder || '')) return false;
    if(esCalculadora) return true;
    return !!el.closest('#view-cotizador');   // en el Hub solo cuenta el cotizador de Cuadernos
  }
  function marcar(e){ if(e.isTrusted && cuenta(e.target)) sucio = true; }
  document.addEventListener('input', marcar, true);
  document.addEventListener('change', marcar, true);
  window.tacticalMarcarGuardado = function(){ sucio = false; };
  window.addEventListener('beforeunload', function(e){ if(sucio){ e.preventDefault(); e.returnValue = ''; return ''; } });
})();

/* ---- Descripción para el cliente: nombre/medida real, no el código del troquel ---- */
function tacticalDescTroquel(linea, t){
  if(!t) return '';
  const n = v => String(v).replace('.', ',');
  if(linea === 'bolsas' || linea === 'cajas'){
    const c = t.profundo != null ? t.profundo : t.largo;
    if(t.ancho == null || t.alto == null) return '';
    return ' de ' + n(t.ancho) + ' x ' + n(t.alto) + (c != null ? ' x ' + n(c) : '') + ' cm';
  }
  if(linea === 'carpetas'){
    if(!t.bolsillos) return '';
    return ' con ' + t.bolsillos + ' bolsillo' + (t.bolsillos > 1 ? 's' : '') + ' de ' + n(t.profundidadBolsillo) + ' cm';
  }
  if(linea === 'rompecabezas'){
    if(!t.fichas) return '';
    return ' de ' + t.fichas + ' fichas';
  }
  return '';
}

/* ---- Vendedor: sin vendedor por defecto; si quien entró es uno de la lista, se preselecciona ---- */
function tacticalIniciarSelectorVendedor(selectId){
  const s = document.getElementById(selectId); if(!s) return;
  s.innerHTML = '<option value="">— Elige vendedor —</option>' + Object.keys(VENDEDORES).map(v => '<option value="' + v + '">' + v + '</option>').join('');
  let n = 0;
  const t = setInterval(function(){
    n++;
    const p = window.tacticalUsuarioPerfil;
    if(p && p.nombre){
      clearInterval(t);
      if(!s.value){
        const nom = String(p.nombre).toLowerCase();
        const k = Object.keys(VENDEDORES).find(v => nom.indexOf(v.toLowerCase()) >= 0 || v.toLowerCase().indexOf(nom) >= 0);
        if(k) s.value = k;
      }
    } else if(n > 60) clearInterval(t);
  }, 500);
}
function tacticalExigirVendedor(selectId){
  const s = document.getElementById(selectId);
  if(s && !s.value){
    tacticalAviso('Elige el vendedor a cargo antes de guardar.', 'error');
    s.style.outline = '2px solid #dc2626';
    try{ s.scrollIntoView({block:'center'}); s.focus(); }catch(e){}
    s.addEventListener('change', function(){ s.style.outline = ''; }, {once:true});
    return false;
  }
  return true;
}
