# -*- coding: utf-8 -*-
"""Genera AF-01_ArquitecturaFinal.svg: vista integrada de síntesis de FARMASIL_APP.

Uso:  python -I generar_AF-01.py <carpeta_salida>
El SVG es la fuente versionable; el PNG se obtiene con Edge sin interfaz (ver README).
"""
import sys, os
from xml.sax.saxutils import escape

W = 1500
FONT = "Segoe UI, Arial, sans-serif"
C = {
    "tinta": "#1f2a37", "gris": "#5b6470", "marco": "#8a929c", "fondo_capa": "#f5f6f7",
    "nodo": "#eef0f2", "rf_fondo": "#efecfa", "rf_borde": "#6a5ab3", "rf_tinta": "#3b2f80",
    "tec_fondo": "#e8f4ee", "tec_borde": "#2f8a5b", "tec_tinta": "#1d5c3b",
    "rnf": "#8c1d1d", "pill_fondo": "#fbe9e7", "pill_borde": "#b04a3c",
    "trans_fondo": "#fffaf0", "trans_borde": "#a07a2c",
}
out = []

def t(x, y, s, size=13, weight="normal", fill=None, anchor="start", style=""):
    out.append(f'<text x="{x}" y="{y}" font-family="{FONT}" font-size="{size}" '
               f'font-weight="{weight}" fill="{fill or C["tinta"]}" text-anchor="{anchor}" {style}>{escape(s)}</text>')

def wrap(s, width_px, size):
    maxc = max(8, int(width_px / (size * 0.53)))
    lines, cur = [], ""
    for w in s.split(" "):
        if len(cur) + len(w) + (1 if cur else 0) > maxc:
            lines.append(cur); cur = w
        else:
            cur = (cur + " " + w) if cur else w
    if cur: lines.append(cur)
    return lines

def rect(x, y, w, h, fill, stroke, rx=8, dash=None, sw=1.4):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    out.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

def caja(x, y, w, h, titulo, lineas, tipo="rf", codigo=None, usa=None):
    f, b, tin = (C["rf_fondo"], C["rf_borde"], C["rf_tinta"]) if tipo == "rf" else (C["tec_fondo"], C["tec_borde"], C["tec_tinta"])
    rect(x, y, w, h, f, b, rx=7, sw=1.6)
    cy = y + 19
    t(x + w / 2, cy, titulo, 14, "bold", tin, "middle"); cy += 16
    if codigo:
        t(x + w / 2, cy, codigo, 12, "normal", tin, "middle"); cy += 15
    for ln in lineas:
        for l in wrap(ln, w - 16, 12):
            t(x + w / 2, cy, l, 12, "normal", C["tinta"], "middle"); cy += 15
    if usa is not None:
        t(x + w / 2, cy, ("usa: " + usa) if usa else "no usa a ningún módulo", 11.5, "normal", C["gris"], "middle",
          'font-style="italic"')

def capa(y, h, titulo, rnf):
    rect(40, y, W - 80, h, C["fondo_capa"], C["marco"], rx=10, sw=1.6)
    t(58, y + 27, titulo, 16, "bold")
    t(W - 58, y + 25, rnf, 12.5, "bold", C["rnf"], "end")

def conector(y, pill, texto, alto=44):
    x = W / 2
    out.append(f'<line x1="{x}" y1="{y}" x2="{x}" y2="{y + alto - 4}" stroke="{C["tinta"]}" stroke-width="1.6" marker-end="url(#flecha)"/>')
    pw = 14 + len(pill) * 7.4
    rect(x - pw - 14, y + alto / 2 - 11, pw, 22, C["pill_fondo"], C["pill_borde"], rx=5, sw=1.2)
    t(x - pw / 2 - 14, y + alto / 2 + 4.5, pill, 12, "bold", C["pill_borde"], "middle")
    t(x + 14, y + alto / 2 + 5, texto, 13.5, "bold", C["rnf"])

# ---------------------------------------------------------------- cabecera
y = 0
t(30, 40, "ARQUITECTURA FINAL · FARMASIL_APP · Sistema de gestión de inventarios y ventas", 24, "bold")
t(30, 66, "Vista integrada de síntesis: 13 RF (EDU) + 10 RNF + riesgos generales (RG) y de ilación (ILA-R) · capas lógicas dentro de un único equipo · "
          "no reemplaza a las Figs. 1 a 12", 13.5, fill=C["gris"])

# ---------------------------------------------------------------- usuarios
y = 88
rect(40, y, W - 80, 74, "#ffffff", C["marco"], rx=10, sw=1.4)
t(58, y + 24, "Usuarios · una persona a la vez, una sola sesión activa", 15, "bold")
t(W - 58, y + 24, "RNF-0003", 12.5, "bold", C["rnf"], "end")
t(58, y + 50, "Dueña de la farmacia → rol «Administrador»: accede a los 13 módulos, según la Matriz de Permisos.", 13)
t(760, y + 50, "Técnica en farmacia → rol «Tecnico»: mostrador; los módulos de la dueña se le muestran deshabilitados.", 13)
conector(y + 74, "E/S", "teclado y pantalla del equipo", 40)

# ---------------------------------------------------------------- nodo
NODO_Y = 206
nodo_h_placeholder = len(out)
out.append("")  # se reemplaza al final con el marco del nodo
t(40, NODO_Y + 26, "Nodo único «device» · PC de la farmacia · Windows 11 · Intel Core i5-12500 · 16 GB RAM · 1 TB · opera sin internet · "
                   "paquete autocontenido .NET 10 win-x64", 14.5, "bold", C["tec_tinta"])
t(W - 30, NODO_Y + 26, "RNF-0001 · RNF-0007 · RNF-0008", 12.5, "bold", C["rnf"], "end")

# Capa 1
y = NODO_Y + 44
capa(y, 150, "Capa 1 · Presentación · WPF: Vista (XAML) y VistaModelo · hilo de interfaz", "RNF-0002 · RNF-0005 · RNF-0006")
bw, gap = 320, 18
x0 = (W - (4 * bw + 3 * gap)) / 2
items = [
    ("Ventana principal", ["Menú persistente y una sola pantalla por módulo; cambiar de módulo no abre ventanas (GUI-01)."]),
    ("Acceso por rol en la interfaz", ["Opciones visibles pero deshabilitadas, con el motivo; la decisión final se toma en el Modelo."]),
    ("Diálogo común de mantenimiento", ["Seis módulos con los mismos estados y botones: lo aprendido en uno sirve en todos (GUI-03)."]),
    ("Validación y avisos", ["Formato de fechas, cantidades y montos por campo; aviso de remesas por vencer al iniciar."]),
]
for i, (ti, ls) in enumerate(items):
    caja(x0 + i * (bw + gap), y + 44, bw, 92, ti, ls, "tec")
conector(y + 150, "MVVM", "enlace de datos y comandos")

# Capa 2
y = y + 150 + 44
C2_H = 600
capa(y, C2_H, "Capa 2 · Modelo · servicios de los 13 módulos · C# / .NET 10 · inyección de dependencias por interfaz",
     "RNF-0003 · RNF-0005 · RNF-0006 · RNF-0010")
filas = [
    ("Nivel 4 · terminales", [
        ("Documentación tributaria", "EDU-0003", "Comprobante de cada venta", "Ventas"),
        ("Reportes de ventas", "EDU-0010", "Consolidado por periodo", "Ventas"),
        ("Alertas de vencimiento", "EDU-0004", "Remesas por vencer y retiros", "Lotes · Devoluciones"),
        ("Comparación de precios", "EDU-0017", "Cotizaciones por ítem", "Inventario · Proveedores · Reabastecimiento"),
    ]),
    ("Nivel 3 · operación", [
        ("Ventas", "EDU-0001", "Venta de varias líneas en una transacción", "Lotes · Métodos de pago · Restricciones"),
        ("Devoluciones a proveedores", "EDU-0011", "Órdenes de devolución y su detalle", "Lotes · Proveedores"),
        ("Reabastecimiento", "EDU-0016", "Lista manual y automática", "Inventario · Lotes"),
    ]),
    ("Nivel 2 · remesas y reglas", [
        ("Lotes", "EDU-0015", "Remesas, stock y condición única de vendibilidad (FEFO)", "Inventario · Proveedores"),
        ("Restricciones de venta", "EDU-0012", "Reglas de venta por medicamento", "Inventario"),
    ]),
    ("Nivel 1 · catálogo", [
        ("Inventario", "EDU-0002", "Medicamentos; el stock no es suyo sino de cada remesa", "Proveedores"),
    ]),
    ("Nivel 0 · base", [
        ("Métodos de pago", "EDU-0009", "Medios de pago aceptados", ""),
        ("Proveedores", "EDU-0014", "Datos y RUC del proveedor", ""),
        ("Usuarios · transversal", "EDU-0013", "Cuentas y roles; aporta la sesión (ISesion)", ""),
    ]),
]
LBL = 150
bw, bh, gap = 300, 86, 16
ry = y + 44
for etiqueta, mods in filas:
    t(66, ry + bh / 2 + 4, etiqueta, 12, "bold", C["gris"])
    total = len(mods) * bw + (len(mods) - 1) * gap
    xs = LBL + 40 + ((W - 80 - LBL - 20) - total) / 2
    for i, (n, cod, d, usa) in enumerate(mods):
        caja(xs + i * (bw + gap), ry, bw, bh, n, [d], "rf", codigo=cod, usa=usa)
    ry += bh + 10
# flecha de lectura de niveles
out.append(f'<line x1="54" y1="{y + 52}" x2="54" y2="{ry - 14}" stroke="{C["gris"]}" stroke-width="1.2" '
           f'stroke-dasharray="4 3" marker-end="url(#flechagris)"/>')
# servicios transversales
ty = ry + 4
rect(60, ty, W - 120, 112, C["trans_fondo"], C["trans_borde"], rx=8, dash="7 4", sw=1.5)
t(W / 2, ty + 21, "Servicios transversales · nacen de RNF-0006, RNF-0009 y RNF-0010 y de los riesgos RG-001, RG-006, RG-007 y RG-011",
  14, "bold", "#6b4f12", "middle")
cols = [
    ("Sesión y autorización (ISesion)", "Contraseña con hash PBKDF2 y sal; el servicio verifica el rol antes de cada operación; "
                                        "el id del usuario queda en cada venta, devolución y cotización."),
    ("Transacción por operación", "Cabecera, líneas y stock se confirman juntos o no se confirma nada; "
                                  "baja condicional: borrado físico y, si la base lo rechaza, baja lógica."),
    ("Procesos programados · hilo de fondo", "Evaluación de vencimientos al iniciar y cada 24 h; lista de reabastecimiento "
                                             "cada 15 días. Es la única ejecución concurrente del sistema."),
]
cw = (W - 160) / 3
for i, (h, d) in enumerate(cols):
    cx = 80 + i * cw
    t(cx, ty + 46, h, 13, "bold", "#6b4f12")
    yy = ty + 64
    for l in wrap(d, cw - 24, 12.5):
        t(cx, yy, l, 12.5); yy += 16
ny = ty + 112 + 22
t(60, ny, "Regla de dependencias: cada módulo invoca solo a los que figuran en «usa», y siempre por su interfaz (18 dependencias, Fig. 1); "
          "la flecha punteada indica que cada nivel usa solo niveles inferiores.", 12.5, fill=C["gris"])
t(60, ny + 18, "Un usuario a la vez: no hay bloqueos entre sesiones; Usuarios aporta la sesión y la autoría, pero ningún módulo le consulta reglas de negocio.",
  12.5, fill=C["gris"])
C2_H = (ny + 30) - y
# reescribir alto real de la capa 2
for k in range(len(out) - 1, -1, -1):
    if "Capa 2 · Modelo" in out[k]:
        out[k - 1] = out[k - 1].replace('height="600"', f'height="{C2_H}"')
        break
conector(y + C2_H, "IRepositorio", "interfaces de repositorio y unidad de trabajo")

# Capa 3
y = y + C2_H + 44
capa(y, 140, "Capa 3 · Persistencia · ADO.NET (Microsoft.Data.SqlClient)", "RNF-0005 · RNF-0009")
bw, gap = 430, 20
x0 = (W - (3 * bw + 2 * gap)) / 2
for i, (ti, ls) in enumerate([
    ("Repositorios por módulo", ["SQL parametrizado; cada módulo escribe solo en sus propias tablas (Fig. 10)."]),
    ("Unidad de trabajo", ["Transacción explícita; en la baja condicional, XACT_ABORT OFF y punto de guardado (Fig. 7)."]),
    ("Lecturas de verificación", ["Solo lectura de tablas ajenas, en una lista cerrada, para verificar una precondición."]),
]):
    caja(x0 + i * (bw + gap), y + 44, bw, 80, ti, ls, "tec")
conector(y + 140, "local", "memoria compartida · sin puerto de red")

# Capa 4
y = y + 140 + 44
capa(y, 140, "Capa 4 · Datos y respaldo · SQL Server 2025 Express (servicio de Windows)", "RNF-0004 · RNF-0009")
bw, gap = 560, 40
x0 = (W - (2 * bw + gap)) / 2
caja(x0, y + 44, bw, 80, "DB_FARMASIL", ["16 tablas · vistas de stock físico y vendible (de Lotes) · claves foráneas, CHECK y unicidad filtrada."], "tec")
caja(x0 + bw + gap, y + 44, bw, 80, "Programador de tareas de Windows",
     ["Script T-SQL: BACKUP DATABASE y RESTORE VERIFYONLY; la edición Express no incluye el agente de tareas."], "tec")
prog_x = x0 + bw + gap + bw / 2
nodo_fin = y + 140 + 16
out[nodo_h_placeholder] = (f'<rect x="20" y="{NODO_Y}" width="{W - 40}" height="{nodo_fin - NODO_Y}" rx="14" fill="{C["nodo"]}" '
                           f'stroke="{C["tec_borde"]}" stroke-width="2.2"/>')

# respaldo externo
y = nodo_fin
out.append(f'<line x1="{prog_x}" y1="{y - 32}" x2="{prog_x}" y2="{y + 40}" stroke="{C["tinta"]}" stroke-width="1.6" '
           f'stroke-dasharray="6 4" marker-end="url(#flecha)"/>')
t(prog_x + 12, y + 22, "archivo .bak", 12.5, "bold", C["rnf"])
y += 44
rect(W / 2 - 40, y, 700, 70, "#ffffff", C["tec_borde"], rx=8, sw=1.8)
t(W / 2 + 310, y + 22, "Almacenamiento de respaldo externo al equipo «device»", 14, "bold", C["tec_tinta"], "middle")
t(W / 2 + 310, y + 42, "DB_FARMASIL.bak · restauración en un equipo nuevo en 15 días o menos", 12.5, anchor="middle")
t(W / 2 + 310, y + 60, "Frecuencia, destino y aviso de falla: decisiones abiertas (Tabla V)", 12.5, fill=C["gris"], anchor="middle")
t(W / 2 - 52, y + 40, "RNF-0004 · RNF-0009", 12.5, "bold", C["rnf"], "end")

# ---------------------------------------------------------------- cobertura
y += 92
rect(20, y, W - 40, 150, "#ffffff", C["marco"], rx=10, sw=1.4)
t(40, y + 26, "Cobertura de los RNF · dónde se atiende cada uno", 15, "bold")
t(W - 40, y + 26, "● cubierto   ◐ cubierto, con decisiones abiertas", 12.5, "bold", C["gris"], "end")
rnfs = [
    ("RNF-0001", "Sin internet", "Nodo · C4", "●"), ("RNF-0002", "Uso sin capacitación", "C1", "●"),
    ("RNF-0003", "Un usuario por vez", "Usuarios · C2", "●"), ("RNF-0004", "Recuperación ≤ 15 días", "C4 · externo", "◐"),
    ("RNF-0005", "Venta ≤ 4 s", "C1 a C4", "●"), ("RNF-0006", "Acceso y credenciales", "C1 · C2 · C4", "●"),
    ("RNF-0007", "Equipo objetivo", "Nodo", "●"), ("RNF-0008", "Stack", "Nodo · C1 a C4", "●"),
    ("RNF-0009", "Integridad y respaldo", "C2 · C3 · C4", "◐"), ("RNF-0010", "Procesos programados", "C2 (hilo de fondo)", "●"),
]
cw, ch = (W - 80 - 4 * 12) / 5, 46
for i, (cod, nom, donde, est) in enumerate(rnfs):
    cx = 40 + (i % 5) * (cw + 12)
    cy = y + 40 + (i // 5) * (ch + 8)
    rect(cx, cy, cw, ch, "#fdf3f2", "#d9a39b", rx=6, sw=1.1)
    t(cx + 12, cy + 19, f"{est} {cod} · {nom}", 13, "bold", C["rnf"])
    t(cx + 12, cy + 37, donde, 12, fill=C["tinta"])
y += 150

# ---------------------------------------------------------------- leyenda
y += 26
rect(30, y - 13, 18, 16, C["rf_fondo"], C["rf_borde"], rx=3); t(56, y, "Requisito funcional (módulo de una educción EDU)", 12.5)
rect(400, y - 13, 18, 16, C["tec_fondo"], C["tec_borde"], rx=3); t(426, y, "Componente técnico o nodo", 12.5)
rect(640, y - 13, 18, 16, C["trans_fondo"], C["trans_borde"], rx=3, dash="4 3"); t(666, y, "Servicio transversal", 12.5)
t(840, y, "RNF-xxxx", 12.5, "bold", C["rnf"]); t(910, y, "RNF que atiende la capa o el nodo", 12.5)
t(1180, y, "C1 a C4: capas 1 a 4", 12.5, fill=C["gris"])
H = y + 24

svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">',
       '<defs><marker id="flecha" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto">'
       f'<path d="M0,0 L10,5 L0,10 z" fill="{C["tinta"]}"/></marker>'
       '<marker id="flechagris" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto">'
       f'<path d="M0,0 L9,4.5 L0,9 z" fill="{C["gris"]}"/></marker></defs>',
       f'<rect width="{W}" height="{H}" fill="#ffffff"/>'] + out + ["</svg>"]
dest = sys.argv[1] if len(sys.argv) > 1 else "."
with open(os.path.join(dest, "AF-01_ArquitecturaFinal.svg"), "w", encoding="utf-8") as f:
    f.write("\n".join(svg))
print(W, H)
