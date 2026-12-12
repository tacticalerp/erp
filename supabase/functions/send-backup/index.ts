// ==========================================================================
// TACTICAL ERP -- Backup automático semanal, viernes en la noche (Edge Function de Supabase)
// Conde 2026-08-28: "puedes programar hacer un backup cada semana? donde se
// descargaría?" -- mismo mecanismo ya desplegado y probado en
// supabase/functions/send-reports/index.ts (Edge Function + pg_cron + pg_net
// + Resend), reutilizado acá para no depender de que alguien tenga el
// navegador abierto para darle clic a "Exportar todo (backup)" en el Hub.
//
// A DÓNDE LLEGA: como archivo ADJUNTO en un correo (no se guarda dentro de
// Supabase) -- así, si algún día hay un problema con la cuenta de Supabase,
// la copia ya está afuera, en la bandeja de entrada. El adjunto es un
// tactical-erp-backup-AAAA-MM-DD.json.gz (comprimido, para no chocar con el
// límite de tamaño de los adjuntos de correo) -- para abrirlo: descomprimir
// el .gz y abrir el .json resultante con cualquier editor de texto.
//
// TABLAS (Conde 2026-12-12): además de la lista fija de abajo, le pregunta a la base cuáles tablas
// existen (función tactical_tablas_respaldo(), supabase/migracion_respaldo_todas_las_tablas.sql) y
// respalda TODAS -- así una tabla nueva nunca queda por fuera aunque nadie la agregue a la lista.
// El correo avisa cuáles se encontraron que no estaban en la lista (para agregarlas también al botón
// "Exportar todo" del Hub, TACTICAL_TABLAS_BACKUP).
//
// Se ejecuta sin sesión de usuario (cron), por eso usa la SERVICE_ROLE key
// (bypasea RLS) en vez del anon key -- igual que send-reports, ya viene
// inyectada automáticamente por Supabase en toda Edge Function.
// ==========================================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY")!;
const FROM = "Tactical ERP <reportes@tacticalmg.co>";

// Conde 2026-08-28: el backup completo incluye TODO (finanzas, clientes, costos) -- por eso llega
// solo a gerencia, no a la misma lista más amplia que los informes por rol. Si quieres que también
// le llegue a alguien más, agrégalo acá.
const DESTINATARIOS = ["gerencia@tacticalmg.co"];

const TABLAS: string[] = [
  "usuarios", "clientes", "opps", "historial_cierres", "cotizaciones_cuadernos",
  "cotizaciones_calculadoras", "prefacturas",
  "pedidos_borrador", "comparaciones_borrador", "b2c_carrito_borrador",
  "kanban_fichas", "kanban_lineas", "kanban_checklist", "kanban_fotos",
  "reprocesos", "reprocesos_items", "tareas", "proveedores",
  "documentos_venta", "documentos_venta_items", "ingresos",
  "cuentas_por_pagar", "cuentas_por_pagar_items", "egresos", "gastos_fijos_config",
  "personal", "contadores", "ot_contadores",
  "precios_override", "precios_promo_override", "sustratos_custom", "acabados_custom",
  "fototeca_items", "b2c_pedidos", "b2c_pedido_items",
  // Conde 2026-11-26: faltaban estas 13 (mismas que se agregaron al botón del Hub).
  "notas_credito", "proyectos", "montajes_cuaderno", "plotter_montajes", "plotter_sobrantes", "plotter_config", "plotter_cola", "recomendaciones_override", "historico_financiero_anual", "historico_financiero_mensual", "historico_balance_anual", "historico_ventas_cliente", "bot_fotos",
  // Conde 2026-12-12: OP por parte y Costeo de Impresión.
  "ordenes_impresion", "costeo_impresion_parametros", "costeo_impresion_historial",
];

// Todas las tablas que existen en la base (si la función todavía no está creada, solo la lista fija).
async function tablasARespaldar(): Promise<{ tablas: string[]; nuevas: string[]; aviso: string }> {
  const { data, error } = await supabase.rpc("tactical_tablas_respaldo");
  if (error || !Array.isArray(data)) {
    return { tablas: TABLAS, nuevas: [], aviso: "No se pudo pedir la lista completa de tablas (¿falta correr migracion_respaldo_todas_las_tablas.sql?): se respaldó solo la lista fija." };
  }
  const existentes = data.map((x: unknown) => typeof x === "string" ? x : (x as Record<string, string>).tabla).filter(Boolean);
  const nuevas = existentes.filter((t: string) => !TABLAS.includes(t)).sort();
  // Primero la lista fija (orden útil para restaurar: padres antes que hijas), luego las demás.
  return { tablas: [...TABLAS.filter((t) => existentes.includes(t)), ...nuevas], nuevas, aviso: "" };
}

// Conde 2026-11-26: Supabase entrega máximo 1.000 filas por consulta -- se lee por páginas para no cortar tablas grandes.
async function leerTablaCompleta(tabla: string): Promise<unknown[]> {
  const PAG = 1000;
  const filas: unknown[] = [];
  for (let desde = 0; ; desde += PAG) {
    const { data, error } = await supabase.from(tabla).select("*").range(desde, desde + PAG - 1);
    if (error) throw error;
    filas.push(...(data ?? []));
    if (!data || data.length < PAG) break;
  }
  return filas;
}

async function comprimirGzip(texto: string): Promise<Uint8Array> {
  const bytes = new TextEncoder().encode(texto);
  const cs = new CompressionStream("gzip");
  const writer = cs.writable.getWriter();
  writer.write(bytes);
  writer.close();
  const chunks: Uint8Array[] = [];
  const reader = cs.readable.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  const total = chunks.reduce((s, c) => s + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) { out.set(c, offset); offset += c.length; }
  return out;
}

function bytesABase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

Deno.serve(async (req: Request) => {
  // SEGURIDAD (Conde 2026-12-12): solo los programas (cron) que conocen CRON_SECRET pueden ejecutar esta
  // función. Sin esto, cualquiera con la clave pública podía dispararla.
  const CRON_SECRET = Deno.env.get("CRON_SECRET");
  if (!CRON_SECRET || req.headers.get("x-cron-secret") !== CRON_SECRET) {
    return new Response(JSON.stringify({ ok: false, error: "no autorizado" }), { status: 401, headers: { "Content-Type": "application/json" } });
  }

  // Conde 2026-12-12: modo "drive" -- el programa de Google Drive (Apps Script de gerencia) pide el respaldo
  // día de por medio y lo guarda en Drive; aquí solo se entrega el archivo, sin correo. Sin "modo" = correo (cron de los viernes).
  let cuerpo: { modo?: string; trigger?: string; solo?: { bucket: string; ruta: string }[] } = {};
  try { cuerpo = await req.json(); } catch (_e) { /* sin cuerpo */ }
  const paraDrive = cuerpo.modo === "drive";

  // Conde 2026-12-12: modo "archivos" -- lista de fotos/archivos de Storage (sin montajes) para que el programa de
  // Drive copie solo los nuevos. Con "solo" (lista de {bucket, ruta}) devuelve enlaces firmados de 1 hora para bajarlos
  // (sirve también para el bucket privado del bot).
  if (cuerpo.modo === "archivos") {
    const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { "Content-Type": "application/json" } });
    if (Array.isArray(cuerpo.solo)) {
      const porBucket: Record<string, string[]> = {};
      for (const x of cuerpo.solo.slice(0, 500)) {
        if (x && typeof x.bucket === "string" && typeof x.ruta === "string") (porBucket[x.bucket] ||= []).push(x.ruta);
      }
      const urls: { bucket: string; ruta: string; url: string | null }[] = [];
      for (const [bucket, rutas] of Object.entries(porBucket)) {
        const { data, error } = await supabase.storage.from(bucket).createSignedUrls(rutas, 3600);
        if (error) return json({ ok: false, error: `No se pudieron firmar los enlaces de ${bucket}: ${error.message}` }, 500);
        (data ?? []).forEach((d, i) => urls.push({ bucket, ruta: rutas[i], url: d.signedUrl ? (d.signedUrl.startsWith("http") ? d.signedUrl : Deno.env.get("SUPABASE_URL") + "/storage/v1" + d.signedUrl) : null }));
      }
      return json({ ok: true, urls });
    }
    const { data, error } = await supabase.rpc("tactical_archivos_respaldo");
    if (error) return json({ ok: false, error: "Falta correr supabase/migracion_respaldo_archivos.sql (" + error.message + ")" }, 500);
    return json({ ok: true, archivos: data ?? [] });
  }

  const { tablas: TABLAS_HOY, nuevas, aviso } = await tablasARespaldar();
  const data: Record<string, unknown[]> = {};
  const errores: string[] = [];
  for (const tabla of TABLAS_HOY) {
    try {
      data[tabla] = await leerTablaCompleta(tabla);
    } catch (error) {
      console.error(`Error respaldando tabla ${tabla}:`, error);
      errores.push(tabla);
    }
  }

  const fecha = new Date(Date.now() - 5 * 3600 * 1000).toISOString().slice(0, 10);  // fecha de Colombia (UTC-5)
  const respaldo = { version: 2, exportadoEn: new Date().toISOString(), origen: paraDrive ? "supabase (Google Drive, día de por medio)" : "supabase (cron semanal)", data };
  const json = JSON.stringify(respaldo);
  const comprimido = await comprimirGzip(json);
  if (paraDrive) {
    const totalFilasDrive = Object.values(data).reduce((s, arr) => s + arr.length, 0);
    return new Response(comprimido, {
      headers: {
        "Content-Type": "application/gzip",
        "X-Archivo": `tactical-erp-backup-${fecha}.json.gz`,
        "X-Resumen": encodeURIComponent(JSON.stringify({ tablasOk: TABLAS_HOY.length - errores.length, tablasError: errores, tablasNuevas: nuevas, totalFilas: totalFilasDrive, aviso })),
      },
    });
  }
  const base64 = bytesABase64(comprimido);

  const totalFilas = Object.values(data).reduce((s, arr) => s + arr.length, 0);
  const resumenTablas = TABLAS_HOY.map((t) => `${t}: ${data[t]?.length ?? "ERROR"}`).join(", ");

  const html = `
    <div style="font-family:Arial,sans-serif; max-width:600px; margin:0 auto;">
      <div style="background:#1e3a5f; color:#fff; padding:16px 20px;">
        <h2 style="margin:0; font-size:18px;">📦 Backup semanal -- Tactical ERP</h2>
        <p style="margin:4px 0 0; font-size:12px; color:#cbd8e8;">${
    new Date().toLocaleDateString("es-CO", { weekday: "long", year: "numeric", month: "long", day: "numeric" })
  }</p>
      </div>
      <div style="padding:20px; border:1px solid #e2e8f0; border-top:none;">
        <p>Copia completa de todos los datos guardados en Supabase, adjunta a este correo (archivo comprimido .json.gz).</p>
        <p><strong>${TABLAS_HOY.length - errores.length} de ${TABLAS_HOY.length} tablas respaldadas</strong>, ${totalFilas} registro(s) en total.</p>
        ${aviso ? `<p style="color:#c0392b;">⚠️ ${aviso}</p>` : ""}
        ${nuevas.length ? `<p style="font-size:13px; color:#7a5b00;">Tablas incluidas que no estaban en la lista fija (agregarlas también al botón del Hub): ${nuevas.join(", ")}</p>` : ""}
        ${errores.length ? `<p style="color:#c0392b;"><strong>⚠️ Fallaron estas tablas:</strong> ${errores.join(", ")}</p>` : ""}
        <p style="font-size:12px; color:#718096;">Para abrirlo: descomprime el .gz y abre el .json con cualquier editor de texto. Detalle por tabla: ${resumenTablas}.</p>
      </div>
    </div>`;

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: FROM,
      to: DESTINATARIOS,
      subject: `Tactical ERP -- Backup semanal (${fecha})`,
      html,
      attachments: [{ filename: `tactical-erp-backup-${fecha}.json.gz`, content: base64 }],
    }),
  });
  const respData = await r.json();
  if (!r.ok) console.error("Error enviando backup por correo:", respData);

  return new Response(
    JSON.stringify({ ok: r.ok, fecha, tablasOk: TABLAS_HOY.length - errores.length, tablasError: errores, tablasNuevas: nuevas, totalFilas }),
    { headers: { "Content-Type": "application/json" } },
  );
});
