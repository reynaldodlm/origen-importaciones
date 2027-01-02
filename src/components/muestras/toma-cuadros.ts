/**
 * La toma servida como cuadros ya renderizados (trazado de rayos, fuera de línea).
 * - Apertura: 25 cuadros con la cámara fija; los mueve el dedo o el primer tramo al bajar.
 * - Resto: un cuadro por cada centésima del avance, de 0.30 a 1.00 (adentro, cierre, giro y grúa).
 * Se descargan por cercanía al cuadro actual y solo se decodifican unos cuantos a la vez,
 * porque en iPhone lo que truena es la memoria de los cuadros ya decodificados, no los KB.
 */
import { TOMA_MAPA, type CargaToma, type JuegoToma } from "./toma-mapa";

export type { CargaToma };

export const PASOS_APERTURA = 24;
export const T_INICIO = 0.3;
export const T_PASO = 0.01;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (k: number) => k * k * (3 - 2 * k);

/** Cuánto abren las puertas solas al bajar (antes de entrar al tramo de adentro). */
export const abreAlBajar = (t: number) => suave(clamp((t - 0.1) / 0.2));

/** Índice global del cuadro: 0..24 apertura, 25.. el resto de la toma. */
export function indiceDe(t: number, abre: number, nS: number) {
  if (t < T_INICIO) return Math.round(clamp(Math.max(abre, abreAlBajar(t))) * PASOS_APERTURA);
  return PASOS_APERTURA + 1 + Math.round(clamp((t - T_INICIO) / T_PASO, 0, nS - 1));
}

export type Vista = "m" | "d";
export const vistaPara = (ancho: number): Vista => (ancho >= 640 ? "d" : "m");

export function urlsDe(juego: JuegoToma, vista: Vista, ext: "avif" | "webp") {
  return [...juego.o, ...juego.s].map((n) => `/toma/sec/${vista}/${n}.${ext}?v=${juego.v}`);
}

type Opciones = { vista: Vista; carga: CargaToma; maxDecodificados: number; alDibujar?: () => void };

/** Solo maquinaria tiene su carga renderizada; lo demás abre con huacales cerrados, nunca con un motor. */
export const cargaPara = (id?: string): CargaToma => (id === "maquinaria" ? "maquinaria" : "general");

export type Medida = { descargados: number; total: number; kb: number; decodificados: number; mbDecodificados: number; atraso: number };

export class Cuadros {
  private urls: string[] = [];
  private ext: "avif" | "webp" = "avif";
  private blobs = new Map<string, Blob>();
  private pidiendo = new Set<string>();
  private bitmaps = new Map<string, ImageBitmap>();
  private decodificando = new Set<string>();
  private actual = 0;
  private dibujado = "";
  private vivo = true;
  private ctx: CanvasRenderingContext2D;
  private juego: JuegoToma;
  private kb = 0;
  private fallos = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    private o: Opciones,
  ) {
    this.juego = TOMA_MAPA[o.vista][o.carga];
    this.ctx = canvas.getContext("2d", { alpha: false })!;
    this.urls = urlsDe(this.juego, o.vista, this.ext);
    this.medir();
  }

  /** Cambia lo que va adentro. Los cuadros que comparten archivo (cerrado, giro, grúa) ya descargados se reusan. */
  cambiarCarga(carga: CargaToma) {
    if (carga === this.o.carga) return;
    this.o.carga = carga;
    this.juego = TOMA_MAPA[this.o.vista][carga];
    this.urls = urlsDe(this.juego, this.o.vista, this.ext);
    this.dibujado = "";
    this.pintar();
    this.cargar();
  }

  get nS() {
    return this.juego.s.length;
  }

  /** Empieza a descargar, primero lo más cercano al cuadro actual. */
  cargar() {
    for (let i = this.pidiendo.size; i < 4; i++) this.siguiente();
  }

  ir(indice: number) {
    this.actual = clamp(indice, 0, this.urls.length - 1);
    this.pintar();
  }

  medir() {
    const r = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(r.width * dpr));
    const h = Math.max(1, Math.round(r.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.dibujado = "";
    }
    this.pintar();
  }

  medida(): Medida {
    let bytes = 0;
    this.bitmaps.forEach((b) => (bytes += b.width * b.height * 4));
    return {
      descargados: this.blobs.size,
      total: new Set(this.urls).size,
      kb: Math.round(this.kb),
      decodificados: this.bitmaps.size,
      mbDecodificados: +(bytes / 1048576).toFixed(1),
      // qué tan lejos quedó lo que se ve de lo que pide el dedo (0 = exacto)
      atraso: this.dibujado ? Math.min(...this.urls.map((u, i) => (u === this.dibujado ? Math.abs(i - this.actual) : 1e9))) : -1,
    };
  }

  dispose() {
    this.vivo = false;
    this.bitmaps.forEach((b) => b.close());
    this.bitmaps.clear();
    this.blobs.clear();
  }

  // ── descarga ──
  private siguiente() {
    if (!this.vivo) return;
    // el más cercano al actual que falte, mirando un poco más hacia adelante
    let mejor = -1;
    let dist = Infinity;
    for (let i = 0; i < this.urls.length; i++) {
      const u = this.urls[i];
      if (this.blobs.has(u) || this.pidiendo.has(u)) continue;
      const d = i >= this.actual ? i - this.actual : (this.actual - i) * 1.6;
      if (d < dist) {
        dist = d;
        mejor = i;
      }
    }
    if (mejor < 0) return;
    const u = this.urls[mejor];
    this.pidiendo.add(u);
    fetch(u)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((b) => {
        this.pidiendo.delete(u);
        if (!this.vivo) return;
        this.blobs.set(u, b);
        this.kb += b.size / 1024;
        this.pintar();
        this.siguiente();
      })
      .catch(() => {
        this.pidiendo.delete(u);
        if (++this.fallos < 6) window.setTimeout(() => this.siguiente(), 800);
      });
  }

  // ── decodificación con ventana chica ──
  private decodificar(u: string) {
    if (this.bitmaps.has(u) || this.decodificando.has(u)) return;
    const b = this.blobs.get(u);
    if (!b) return;
    this.decodificando.add(u);
    createImageBitmap(b)
      .then((bm) => {
        this.decodificando.delete(u);
        if (!this.vivo) return bm.close();
        this.bitmaps.set(u, bm);
        this.recortar();
        this.pintar();
      })
      .catch(() => {
        this.decodificando.delete(u);
        // este navegador no abre AVIF: pasa todo a WebP
        if (this.ext === "avif") {
          this.ext = "webp";
          this.urls = urlsDe(this.juego, this.o.vista, "webp");
          this.blobs.clear();
          this.cargar();
        }
      });
  }

  private recortar() {
    if (this.bitmaps.size <= this.o.maxDecodificados) return;
    const pos = new Map<string, number>();
    this.urls.forEach((u, i) => {
      const d = Math.abs(i - this.actual);
      if (!pos.has(u) || d < pos.get(u)!) pos.set(u, d);
    });
    const orden = [...this.bitmaps.keys()].sort((a, b) => (pos.get(b) ?? 1e9) - (pos.get(a) ?? 1e9));
    while (this.bitmaps.size > this.o.maxDecodificados && orden.length) {
      const u = orden.shift()!;
      if (u === this.dibujado) continue;
      this.bitmaps.get(u)?.close();
      this.bitmaps.delete(u);
    }
  }

  // ── dibujo: el cuadro pedido o, si aún no llega, el más cercano que ya esté listo ──
  private pintar() {
    if (!this.vivo) return;
    const objetivo = this.urls[this.actual];
    this.decodificar(objetivo);
    // adelantar los vecinos
    for (const d of [1, -1, 2, 3]) {
      const u = this.urls[this.actual + d];
      if (u) this.decodificar(u);
    }
    let u: string | undefined;
    for (let d = 0; d < this.urls.length && !u; d++) {
      for (const i of [this.actual - d, this.actual + d]) {
        const c = this.urls[i];
        if (c && this.bitmaps.has(c)) {
          u = c;
          break;
        }
      }
    }
    if (!u || u === this.dibujado) return;
    const bm = this.bitmaps.get(u)!;
    const { width: cw, height: ch } = this.canvas;
    const s = Math.max(cw / bm.width, ch / bm.height);
    const w = bm.width * s;
    const h = bm.height * s;
    this.ctx.fillStyle = "#F3F1E4";
    this.ctx.fillRect(0, 0, cw, ch);
    this.ctx.imageSmoothingQuality = "high";
    this.ctx.drawImage(bm, (cw - w) / 2, (ch - h) / 2, w, h);
    this.dibujado = u;
    this.o.alDibujar?.();
  }
}
