# -*- coding: utf-8 -*-
"""
ESTACIÓN DE DISEÑO — Tactical Marketing ERP
============================================
Programa pequeño que corre en el PC de diseño (Windows) y le sirve a las herramientas del ERP
(que siguen en internet) para trabajar con archivos pesados SIN subirlos a ninguna parte:

  * Crea la carpeta de cada trabajo (OT - Cliente) con originales / montaje / salida.
  * Entrega los archivos del disco a las herramientas por partes (soporta Range), así un PDF
    de 500 MB se lee sin cargarlo entero en la memoria del navegador.
  * Guarda en el disco lo que generan las herramientas (montajes, JPG del plotter) y calcula el
    nombre consecutivo del día ("17 octubre", "B 17 octubre", ...).
  * (v1.1) Optimiza PDF pesados: copia con las imágenes a 300 ppp para la prueba de impresión (PyMuPDF).
  * (v1.2) "Optimización de resolución" de Montajes: recibe el PDF del diseño y devuelve la copia con las
    fotos a 300 ppp, sin guardar nada en el disco (carpeta temporal que se borra al terminar).

El resto solo usa la biblioteca estándar de Python (PyMuPDF solo hace falta para optimizar PDF).
Solo escucha en 127.0.0.1 (este mismo computador) y solo atiende a las páginas del ERP.
"""
import json, os, re, shutil, sys, tempfile, time, threading, traceback

try:   # la consola de Windows puede no soportar todos los caracteres: nunca debe fallar una acción por un mensaje
    sys.stdout.reconfigure(errors="replace"); sys.stderr.reconfigure(errors="replace")
except Exception:
    pass
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs, unquote

VERSION = "1.2"
CARPETA_PROGRAMA = os.path.dirname(os.path.abspath(__file__))
ARCHIVO_CONFIG = os.path.join(CARPETA_PROGRAMA, "config.json")
MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
         "septiembre", "octubre", "noviembre", "diciembre"]
SUBCARPETAS = ["originales", "montaje", "salida"]

CONFIG_DEFECTO = {
    "puerto": 8793,
    "raiz": os.path.join(os.path.expanduser("~"), "Documents", "Trabajos Tactical"),
    "plotter": "",   # vacio = D:\Plotter Impresion (si no hay disco D:, <raiz>\_Plotter)
    "origenes": [
        "https://tacticalerp.github.io",
        "http://localhost:8791",
        "http://127.0.0.1:8791",
    ],
}


def cargar_config():
    cfg = dict(CONFIG_DEFECTO)
    if os.path.exists(ARCHIVO_CONFIG):
        try:
            with open(ARCHIVO_CONFIG, encoding="utf-8") as f:
                cfg.update(json.load(f))
        except Exception as e:
            print("[!] No pude leer config.json, uso los valores por defecto:", e)
    return cfg


def guardar_config(cfg):
    with open(ARCHIVO_CONFIG, "w", encoding="utf-8") as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)


CFG = cargar_config()


def raiz():
    return os.path.abspath(CFG["raiz"])


PLOTTER_DEFECTO = r"D:\Plotter Impresion"


def carpeta_plotter():
    r"""Carpeta de los JPG del plotter: D:\Plotter Impresion. Una ruta vacia, o la antigua por defecto
    (<raiz>\_Plotter, que quedo guardada en config.json de versiones anteriores), se cambia a esa.
    Si el PC no tiene disco D:, se usa <raiz>\_Plotter."""
    ruta = (CFG.get("plotter") or "").strip()
    antigua = os.path.abspath(os.path.join(raiz(), "_Plotter"))
    if not ruta or os.path.abspath(ruta).lower() == antigua.lower():
        ruta = PLOTTER_DEFECTO
    unidad = os.path.splitdrive(ruta)[0]
    if unidad and not os.path.exists(unidad + os.sep):
        ruta = antigua      # el disco configurado no existe en este PC: carpeta de respaldo
    return os.path.abspath(ruta)


def limpiar_nombre(t, largo=80):
    t = re.sub(r'[\\/:*?"<>|\r\n\t]+', " ", str(t or "")).strip(" .")
    t = re.sub(r"\s+", " ", t)
    return t[:largo].strip(" .")


def dentro_de(ruta, base):
    ruta = os.path.abspath(ruta)
    base = os.path.abspath(base)
    return ruta == base or ruta.startswith(base + os.sep)


def ruta_segura(relativa):
    """Convierte una ruta relativa a la raíz (o a la carpeta del plotter con prefijo '_Plotter/')
    en una ruta absoluta, y verifica que no se salga de las carpetas permitidas."""
    rel = unquote(relativa or "").replace("/", os.sep).lstrip(os.sep)
    if not rel:
        raise ValueError("ruta vacía")
    absoluta = os.path.abspath(os.path.join(raiz(), rel))
    if dentro_de(absoluta, raiz()) or dentro_de(absoluta, carpeta_plotter()):
        return absoluta
    raise PermissionError("ruta fuera de las carpetas de trabajo")


def espacio_libre_gb(ruta):
    try:
        carpeta = ruta
        while carpeta and not os.path.exists(carpeta):
            nueva = os.path.dirname(carpeta)
            if nueva == carpeta:
                break
            carpeta = nueva
        return round(shutil.disk_usage(carpeta).free / (1024 ** 3), 1)
    except Exception:
        return None


def hay_libreria(nombre):
    try:
        __import__(nombre)
        return True
    except Exception:
        return False


def carpeta_de_trabajo(ot, cliente):
    partes = [limpiar_nombre(ot, 30), limpiar_nombre(cliente, 50)]
    nombre = " - ".join(p for p in partes if p) or "Sin OT"
    return os.path.join(raiz(), nombre)


def nombre_plotter(fecha=None):
    """'17 octubre' y, si ya hay archivos de hoy, 'B 17 octubre', 'C 17 octubre'..."""
    t = fecha or time.localtime()
    base = "%d %s" % (t.tm_mday, MESES[t.tm_mon - 1])
    carpeta = carpeta_plotter()
    existentes = set()
    if os.path.isdir(carpeta):
        for n in os.listdir(carpeta):
            nombre = os.path.splitext(n)[0]
            nombre = re.sub(r"\s*\(parte \d+ de \d+\)\s*$", "", nombre)   # las partes cuentan como el mismo montaje
            existentes.add(nombre.lower())
    n = 0
    while True:
        candidato = base if n == 0 else "%s %s" % (chr(65 + n), base)
        if candidato.lower() not in existentes:
            return candidato, n
        n += 1
        if n > 25:
            return base + " (otro)", n


# ---------- OPTIMIZADOR DE PDF PESADOS (Conde 2026-12-02) ----------
# Un catálogo de 20 páginas llegaba a pesar 500 MB porque las imágenes traen mucha más resolución de la que la impresora puede usar
# (Ricoh Pro C5100S: las fotos no mejoran por encima de ~300 ppp; los vectores y textos no tienen resolución). Esta opción hace una COPIA
# del PDF con las imágenes a PPP_DEFECTO (y, de paso, las fotos sin pérdida -Flate- pasan a JPG), SIN tocar el texto ni los vectores
# y SIN tocar el original. La copia queda en <carpeta del archivo>\_optimizados\<nombre> 300ppp.pdf y se reutiliza mientras el original no cambie.
# Las imágenes de 1 solo color (línea, logos escaneados) no se tocan. PyMuPDF reduce por factores enteros: una imagen de 480 ppp se queda en 480
# (nunca baja de la resolución pedida).
UMBRAL_OPTIMIZAR = 8 * 1024 * 1024         # los PDF más livianos que esto no se tocan
PPP_DEFECTO, CALIDAD_DEFECTO = 300, 85
_turno_optimizar = threading.Semaphore(1)  # de a uno: gasta mucha memoria y disco


def optimizador_disponible():
    try:
        import fitz
        return hasattr(fitz.Document, "rewrite_images")
    except Exception:
        return False


_DEVICE = {1: "/DeviceGray", 3: "/DeviceRGB", 4: "/DeviceCMYK"}


def reducir_imagenes_sin_perdida(doc, ppp=PPP_DEFECTO):
    """v1.2 (Conde 2026-12-03, Montajes > Optimización de resolución: "no perder calidad pero sí bajar el peso").
    Diferente de optimizar_pdf (prueba de impresión), que recomprime TODO a JPG:
      * Solo se tocan las fotos SIN pérdida (Flate: así guarda Illustrator las imágenes) que pasan de ppp×1,5 (450): se bajan a `ppp`
        exactos (bicúbica) y se guardan otra vez SIN pérdida. Las de 450 ppp o menos, las de 1 bit y los JPG NO se tocan
        (probado 2026-12-03: MuPDF altera los colores al recomprimir JPG en CMYK).
      * MuPDF etiqueta las imágenes que reescribe con SUS perfiles (Artifex SWOP/sRGB/Gray). Se devuelven a DeviceCMYK/RGB/Gray:
        los valores de tinta son los mismos, y así la RIP no las convierte con un perfil que el diseño no traía.
    Probado con un calendario de 621 MB (CMYK): 463 MB, mismos promedios de C, M, Y y K en cada foto."""
    import fitz
    mupdf = fitz.mupdf
    perfiles_previos = set()
    for x in range(1, doc.xref_length()):
        try:
            if doc.xref_is_stream(x) and doc.xref_get_key(x, "N")[0] == "int":
                perfiles_previos.add(x)
        except Exception:
            pass
    o = mupdf.PdfImageRewriterOptions()
    for pre in ("color_lossless", "gray_lossless"):
        setattr(o, pre + "_image_subsample_method", mupdf.FZ_SUBSAMPLE_BICUBIC)
        setattr(o, pre + "_image_subsample_threshold", int(ppp * 1.5))
        setattr(o, pre + "_image_subsample_to", int(ppp))
        setattr(o, pre + "_image_recompress_method", mupdf.FZ_RECOMPRESS_LOSSLESS)
    mupdf.pdf_rewrite_images(fitz._as_pdf_document(doc), o)
    es_artifex = {}
    for x in range(1, doc.xref_length()):
        try:
            if doc.xref_get_key(x, "Subtype")[1] != "/Image":
                continue
            t, v = doc.xref_get_key(x, "ColorSpace")
            if t == "xref":
                v = doc.xref_object(int(v.split()[0]), compressed=True)
            if "ICCBased" not in v:
                continue
            ref = int(v.replace("[", " ").replace("]", " ").split()[1])
            if ref in perfiles_previos:
                continue                      # perfil que ya traía el diseño: no se toca
            if ref not in es_artifex:
                es_artifex[ref] = b"Artifex" in doc.xref_stream(ref)[:4096]
            if es_artifex[ref]:
                n = int(doc.xref_get_key(ref, "N")[1])
                if n in _DEVICE:
                    doc.xref_set_key(x, "ColorSpace", _DEVICE[n])
        except Exception:
            pass


def optimizar_pdf(rel, ppp=PPP_DEFECTO, calidad=CALIDAD_DEFECTO, umbral=UMBRAL_OPTIMIZAR):
    """Devuelve {ok, optimizado, ruta (relativa a la raíz, la que debe leerse), bytes_antes, bytes_despues, cache, motivo}."""
    origen = ruta_segura(rel)
    if not os.path.isfile(origen):
        raise ValueError("No encuentro ese archivo.")
    antes = os.path.getsize(origen)
    base_resp = {"ok": True, "optimizado": False, "ruta": rel, "bytes_antes": antes}
    if os.path.splitext(origen)[1].lower() not in (".pdf", ".ai"):
        return dict(base_resp, motivo="no es un PDF")
    if antes < umbral:
        return dict(base_resp, motivo="liviano")
    ppp = max(100, min(600, int(ppp))); calidad = max(40, min(95, int(calidad)))
    carpeta = os.path.join(os.path.dirname(origen), "_optimizados")
    nombre = "%s %dppp" % (os.path.splitext(os.path.basename(origen))[0], ppp)
    destino, marca = os.path.join(carpeta, nombre + ".pdf"), os.path.join(carpeta, nombre + ".igual")   # .igual = ya estaba bien: no repetir

    def mas_nuevo(p):
        return os.path.isfile(p) and os.path.getmtime(p) >= os.path.getmtime(origen)

    def respuesta_cache():
        if mas_nuevo(destino) and os.path.getsize(destino) > 0:
            return dict(base_resp, optimizado=True, cache=True, ruta=os.path.relpath(destino, raiz()).replace(os.sep, "/"),
                        bytes_despues=os.path.getsize(destino))
        if mas_nuevo(marca):
            return dict(base_resp, motivo="ya estaba a una resolución razonable", cache=True)
        return None

    r = respuesta_cache()
    if r:
        return r
    if not optimizador_disponible():
        raise ValueError("Falta actualizar PyMuPDF para optimizar PDF pesados: abre instalar.bat de la estación de diseño.")
    with _turno_optimizar:
        r = respuesta_cache()          # otra petición pudo haberlo terminado mientras se esperaba el turno
        if r:
            return r
        import fitz
        t0 = time.time()
        print("[..] Optimizando %s (%.0f MB) a %d ppp…" % (os.path.basename(origen), antes / 1048576, ppp))
        os.makedirs(carpeta, exist_ok=True)
        temporal = destino + ".parte"
        doc = fitz.open(origen, filetype="pdf")
        try:
            if doc.needs_pass:
                raise ValueError("El PDF tiene contraseña: no se puede optimizar.")
            doc.rewrite_images(dpi_threshold=int(ppp * 1.5), dpi_target=ppp, quality=calidad,
                               lossy=True, lossless=True, bitonal=False)
            doc.ez_save(temporal)
        finally:
            doc.close()
        despues = os.path.getsize(temporal)
        if despues >= antes * 0.9:     # casi no ahorra: se deja el original y se anota para no repetirlo
            os.remove(temporal)
            with open(marca, "w") as f:
                f.write("sin mejora: %d -> %d bytes" % (antes, despues))
            print("[OK] %s ya estaba a una resolución razonable (no se cambia)." % os.path.basename(origen))
            return dict(base_resp, motivo="ya estaba a una resolución razonable")
        os.replace(temporal, destino)
        if os.path.exists(marca):
            os.remove(marca)
        print("[OK] Optimizado: %s  %.1f MB -> %.1f MB  (%.0f s)" % (os.path.basename(origen), antes / 1048576, despues / 1048576, time.time() - t0))
        return dict(base_resp, optimizado=True, cache=False, ruta=os.path.relpath(destino, raiz()).replace(os.sep, "/"), bytes_despues=despues)


class Manejador(BaseHTTPRequestHandler):
    server_version = "EstacionDiseno/" + VERSION
    protocol_version = "HTTP/1.1"

    # ---------- utilidades ----------
    def log_message(self, formato, *args):
        pass  # silencioso: solo se imprimen los eventos importantes

    def origen_permitido(self):
        origen = self.headers.get("Origin")
        if not origen:
            return True, None            # llamadas directas (curl, el propio navegador abriendo /estado)
        return (origen in CFG["origenes"]), origen

    def cabeceras_cors(self):
        ok, origen = self.origen_permitido()
        if origen and ok:
            self.send_header("Access-Control-Allow-Origin", origen)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Tactical, Range")
            self.send_header("Access-Control-Allow-Private-Network", "true")
            self.send_header("Access-Control-Expose-Headers", "Content-Range, Accept-Ranges, Content-Length, X-Bytes-Antes")
            self.send_header("Access-Control-Max-Age", "600")

    def responder_json(self, datos, codigo=200):
        cuerpo = json.dumps(datos, ensure_ascii=False).encode("utf-8")
        self.send_response(codigo)
        self.cabeceras_cors()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(cuerpo)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(cuerpo)

    def error(self, codigo, mensaje):
        self.responder_json({"ok": False, "error": mensaje}, codigo)

    def leer_json(self):
        largo = int(self.headers.get("Content-Length") or 0)
        if largo > 5 * 1024 * 1024:
            raise ValueError("cuerpo demasiado grande")
        bruto = self.rfile.read(largo) if largo else b"{}"
        return json.loads(bruto.decode("utf-8") or "{}")

    def recibir_a_archivo(self, destino):
        """Escribe el cuerpo de la petición en disco por trozos (sirve para archivos de cientos de MB)."""
        largo = int(self.headers.get("Content-Length") or 0)
        os.makedirs(os.path.dirname(destino), exist_ok=True)
        temporal = destino + ".parte"
        restante = largo
        with open(temporal, "wb") as f:
            while restante > 0:
                trozo = self.rfile.read(min(1024 * 1024, restante))
                if not trozo:
                    break
                f.write(trozo)
                restante -= len(trozo)
        if restante > 0:
            os.remove(temporal)
            raise IOError("la subida se cortó antes de terminar")
        os.replace(temporal, destino)
        return largo

    # ---------- métodos ----------
    def do_OPTIONS(self):
        ok, origen = self.origen_permitido()
        if not ok:
            self.send_response(403)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        self.send_response(204)
        self.cabeceras_cors()
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self):
        self.atender("GET")

    def do_POST(self):
        self.atender("POST")

    def atender(self, metodo):
        ok, _ = self.origen_permitido()
        if not ok:
            self.error(403, "Esta página no está autorizada para usar la estación de diseño.")
            return
        try:
            url = urlparse(self.path)
            ruta = url.path.rstrip("/") or "/"
            q = {k: v[0] for k, v in parse_qs(url.query).items()}
            if metodo == "GET" and ruta == "/estado":
                return self.estado()
            if metodo == "GET" and ruta == "/config":
                return self.responder_json({"ok": True, "raiz": raiz(), "plotter": carpeta_plotter()})
            if metodo == "POST" and ruta == "/config":
                return self.cambiar_config()
            if metodo == "POST" and ruta == "/trabajo":
                return self.crear_trabajo()
            if metodo == "GET" and ruta == "/trabajo/archivos":
                return self.listar_archivos(q)
            if metodo == "GET" and ruta == "/archivo":
                return self.servir_archivo(q)
            if metodo == "POST" and ruta == "/guardar":
                return self.guardar_archivo(q)
            if metodo == "GET" and ruta == "/plotter/siguiente":
                nombre, n = nombre_plotter()
                return self.responder_json({"ok": True, "nombre": nombre, "consecutivo": n})
            if metodo == "POST" and ruta == "/plotter/guardar":
                return self.guardar_plotter(q)
            if metodo == "POST" and ruta == "/abrir":
                return self.abrir_carpeta()
            if metodo == "POST" and ruta == "/optimizar":
                return self.responder_json(optimizar_pdf(q.get("ruta"), q.get("ppp") or PPP_DEFECTO, q.get("calidad") or CALIDAD_DEFECTO,
                                                         int(q["umbralMb"]) * 1048576 if q.get("umbralMb") else UMBRAL_OPTIMIZAR))
            if metodo == "POST" and ruta == "/optimizar-subido":
                return self.optimizar_subido(q)
            self.error(404, "No existe esa opción.")
        except PermissionError as e:
            self.error(403, str(e))
        except ValueError as e:
            self.error(400, str(e))
        except Exception as e:
            traceback.print_exc()
            self.error(500, "Error en la estación de diseño: %s" % e)

    def optimizar_subido(self, q):
        """v1.2 (Conde 2026-12-03, Montajes > "Optimización de resolución"): "que al hacer el montaje para digital o lito se ajuste la
        calidad de las imágenes buscando no perder calidad pero sí bajar el peso del archivo montado". Recibe el PDF del diseño y
        devuelve la copia con las fotos de más de ppp×1,5 bajadas a `ppp` (ver reducir_imagenes_sin_perdida); texto, vectores, tintas
        y CMYK no se tocan. Nada queda guardado: todo pasa por una carpeta temporal que se borra al terminar. Si ahorra menos del 3 %,
        responde JSON optimizado=false (se usa el original)."""
        carpeta = tempfile.mkdtemp(prefix="tactical_optimizar_")
        try:
            origen, destino = os.path.join(carpeta, "original.pdf"), os.path.join(carpeta, "optimizado.pdf")
            antes = self.recibir_a_archivo(origen)      # se lee el cuerpo completo antes de cualquier error
            if not optimizador_disponible():
                raise ValueError("Falta actualizar PyMuPDF para optimizar: abre instalar.bat de la estación de diseño.")
            ppp = max(100, min(600, int(q.get("ppp") or PPP_DEFECTO)))
            with _turno_optimizar:
                import fitz
                t0 = time.time()
                print("[..] Optimizando diseño de Montajes (%.0f MB) a %d ppp…" % (antes / 1048576, ppp))
                doc = fitz.open(origen, filetype="pdf")
                try:
                    if doc.needs_pass:
                        raise ValueError("El PDF tiene contraseña: no se puede optimizar.")
                    reducir_imagenes_sin_perdida(doc, ppp)
                    doc.ez_save(destino)
                finally:
                    doc.close()
            despues = os.path.getsize(destino)
            if despues >= antes * 0.97:
                print("[OK] Ya estaba a una resolución razonable (no se cambia).")
                return self.responder_json({"ok": True, "optimizado": False, "bytes_antes": antes, "bytes_despues": despues,
                                            "motivo": "ya estaba a una resolución razonable"})
            print("[OK] Optimizado: %.1f MB -> %.1f MB  (%.0f s)" % (antes / 1048576, despues / 1048576, time.time() - t0))
            self.send_response(200)
            self.cabeceras_cors()
            self.send_header("Content-Type", "application/pdf")
            self.send_header("Content-Length", str(despues))
            self.send_header("X-Bytes-Antes", str(antes))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            with open(destino, "rb") as f:
                shutil.copyfileobj(f, self.wfile, 1024 * 1024)
        finally:
            shutil.rmtree(carpeta, ignore_errors=True)

    # ---------- opciones ----------
    def estado(self):
        self.responder_json({
            "ok": True, "programa": "Estación de diseño", "version": VERSION,
            "raiz": raiz(), "plotter": carpeta_plotter(),
            "espacioLibreGb": espacio_libre_gb(raiz()),
            "sistema": sys.platform, "python": sys.version.split()[0],
            "librerias": {"pymupdf": hay_libreria("fitz"), "pillow": hay_libreria("PIL")},
            "optimizador": optimizador_disponible(),   # ¿se pueden optimizar PDF pesados? (PyMuPDF reciente)
            "optimizarSubido": True,                    # v1.2: /optimizar-subido (Montajes > Optimización de resolución)
        })

    def cambiar_config(self):
        d = self.leer_json()
        nueva_raiz = (d.get("raiz") or "").strip()
        nuevo_plotter = (d.get("plotter") or "").strip()
        if nueva_raiz:
            os.makedirs(nueva_raiz, exist_ok=True)
            CFG["raiz"] = os.path.abspath(nueva_raiz)
        if "plotter" in d:
            if nuevo_plotter:
                os.makedirs(nuevo_plotter, exist_ok=True)
            CFG["plotter"] = os.path.abspath(nuevo_plotter) if nuevo_plotter else ""
        guardar_config(CFG)
        print("[OK] Carpetas actualizadas: trabajos =", raiz(), "| plotter =", carpeta_plotter())
        self.responder_json({"ok": True, "raiz": raiz(), "plotter": carpeta_plotter()})

    def crear_trabajo(self):
        d = self.leer_json()
        carpeta = carpeta_de_trabajo(d.get("ot"), d.get("cliente"))
        creada = not os.path.isdir(carpeta)
        for sub in SUBCARPETAS:
            os.makedirs(os.path.join(carpeta, sub), exist_ok=True)
        ficha = os.path.join(carpeta, "trabajo.json")
        previo = {}
        if os.path.exists(ficha):
            try:
                with open(ficha, encoding="utf-8") as f:
                    previo = json.load(f)
            except Exception:
                previo = {}
        previo.update({"ot": d.get("ot"), "cliente": d.get("cliente"), "datos": d.get("datos") or {},
                       "actualizado": time.strftime("%Y-%m-%d %H:%M:%S")})
        previo.setdefault("creado", previo["actualizado"])
        with open(ficha, "w", encoding="utf-8") as f:
            json.dump(previo, f, ensure_ascii=False, indent=2)
        if creada:
            print("[OK] Carpeta creada:", carpeta)
        rel = os.path.relpath(carpeta, raiz()).replace(os.sep, "/")
        self.responder_json({"ok": True, "ruta": carpeta, "relativa": rel, "creada": creada, "subcarpetas": SUBCARPETAS})

    def listar_archivos(self, q):
        carpeta = ruta_segura(q.get("carpeta", "")) if q.get("carpeta") else carpeta_de_trabajo(q.get("ot"), q.get("cliente"))
        sub = limpiar_nombre(q.get("sub") or "originales")
        base = os.path.join(carpeta, sub)
        if not dentro_de(base, raiz()):
            raise PermissionError("carpeta no permitida")
        archivos = []
        if os.path.isdir(base):
            for n in sorted(os.listdir(base), key=str.lower):
                p = os.path.join(base, n)
                if os.path.isfile(p) and not n.endswith(".parte"):
                    st = os.stat(p)
                    archivos.append({"nombre": n, "bytes": st.st_size, "modificado": int(st.st_mtime),
                                     "ruta": os.path.relpath(p, raiz()).replace(os.sep, "/")})
        self.responder_json({"ok": True, "carpeta": base, "existe": os.path.isdir(base), "archivos": archivos})

    def servir_archivo(self, q):
        absoluta = ruta_segura(q.get("ruta"))
        if not os.path.isfile(absoluta):
            return self.error(404, "No encuentro ese archivo.")
        tamano = os.path.getsize(absoluta)
        inicio, fin, codigo = 0, tamano - 1, 200
        rango = self.headers.get("Range")
        if rango:
            m = re.match(r"bytes=(\d*)-(\d*)", rango)
            if m:
                if m.group(1) != "":
                    inicio = int(m.group(1))
                    fin = int(m.group(2)) if m.group(2) != "" else tamano - 1
                else:                                   # bytes=-N (los últimos N)
                    inicio = max(0, tamano - int(m.group(2)))
                fin = min(fin, tamano - 1)
                if inicio > fin or inicio >= tamano:
                    self.send_response(416)
                    self.send_header("Content-Range", "bytes */%d" % tamano)
                    self.cabeceras_cors()
                    self.send_header("Content-Length", "0")
                    self.end_headers()
                    return
                codigo = 206
        largo = fin - inicio + 1
        tipos = {".pdf": "application/pdf", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".ai": "application/pdf", ".webp": "image/webp"}
        self.send_response(codigo)
        self.cabeceras_cors()
        self.send_header("Content-Type", tipos.get(os.path.splitext(absoluta)[1].lower(), "application/octet-stream"))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(largo))
        if codigo == 206:
            self.send_header("Content-Range", "bytes %d-%d/%d" % (inicio, fin, tamano))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        try:
            with open(absoluta, "rb") as f:
                f.seek(inicio)
                restante = largo
                while restante > 0:
                    trozo = f.read(min(1024 * 1024, restante))
                    if not trozo:
                        break
                    self.wfile.write(trozo)
                    restante -= len(trozo)
        except (BrokenPipeError, ConnectionResetError):
            pass    # el navegador cortó la lectura (normal al leer por partes)

    def guardar_archivo(self, q):
        rel = q.get("ruta") or ""
        destino = ruta_segura(rel)
        if os.path.exists(destino) and q.get("sobrescribir") != "1":
            base, ext = os.path.splitext(destino)
            n = 2
            while os.path.exists("%s (%d)%s" % (base, n, ext)):
                n += 1
            destino = "%s (%d)%s" % (base, n, ext)
        largo = self.recibir_a_archivo(destino)
        print("[OK] Guardado: %s (%.1f MB)" % (destino, largo / 1048576))
        self.responder_json({"ok": True, "ruta": destino, "bytes": largo})

    def guardar_plotter(self, q):
        nombre = limpiar_nombre(q.get("nombre"), 120)
        ext = re.sub(r"[^a-z0-9]", "", (q.get("ext") or "jpg").lower()) or "jpg"
        if not nombre:
            raise ValueError("falta el nombre")
        destino = os.path.join(carpeta_plotter(), "%s.%s" % (nombre, ext))
        if os.path.exists(destino) and q.get("sobrescribir") != "1":
            n = 2
            while os.path.exists(os.path.join(carpeta_plotter(), "%s (%d).%s" % (nombre, n, ext))):
                n += 1
            destino = os.path.join(carpeta_plotter(), "%s (%d).%s" % (nombre, n, ext))
        largo = self.recibir_a_archivo(destino)
        print("[OK] Plotter: %s (%.1f MB)" % (destino, largo / 1048576))
        self.responder_json({"ok": True, "ruta": destino, "bytes": largo})

    def abrir_carpeta(self):
        d = self.leer_json()
        destino = ruta_segura(d["ruta"]) if d.get("relativa") else os.path.abspath(d.get("ruta") or raiz())
        if not (dentro_de(destino, raiz()) or dentro_de(destino, carpeta_plotter())):
            raise PermissionError("carpeta no permitida")
        os.makedirs(destino, exist_ok=True) if not os.path.exists(destino) else None
        if sys.platform.startswith("win"):
            os.startfile(destino)
        elif sys.platform == "darwin":
            os.system('open "%s"' % destino)
        else:
            os.system('xdg-open "%s" >/dev/null 2>&1 &' % destino)
        self.responder_json({"ok": True})


class Servidor(ThreadingHTTPServer):
    """En Windows, 'reuse address' deja abrir dos copias en el mismo puerto; se pide uso exclusivo
    para que la segunda copia avise que ya hay una estación abierta."""
    allow_reuse_address = False

    def server_bind(self):
        if sys.platform.startswith("win"):
            import socket
            try:
                self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
            except Exception:
                pass
        super().server_bind()


def main():
    puerto = int(CFG.get("puerto") or 8793)
    os.makedirs(raiz(), exist_ok=True)
    os.makedirs(carpeta_plotter(), exist_ok=True)
    try:
        servidor = Servidor(("127.0.0.1", puerto), Manejador)
    except OSError:
        print("[X] El puerto %d ya está en uso. ¿Ya tienes abierta la estación de diseño?" % puerto)
        input("Presiona Enter para cerrar…")
        return
    servidor.daemon_threads = True
    print("=" * 60)
    print(" ESTACIÓN DE DISEÑO — Tactical Marketing  (v%s)" % VERSION)
    print("=" * 60)
    print(" Trabajos : ", raiz())
    print(" Plotter  : ", carpeta_plotter())
    print(" Escucha  :  http://127.0.0.1:%d  (solo este computador)" % puerto)
    print(" Espacio libre en disco:", espacio_libre_gb(raiz()), "GB")
    print()
    print(" Deja esta ventana abierta mientras trabajas con las herramientas del ERP.")
    print(" Para cerrar la estación: cierra esta ventana o presiona Ctrl+C.")
    print("=" * 60)
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        print("\nEstación cerrada.")


if __name__ == "__main__":
    main()
