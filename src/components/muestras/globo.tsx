"use client";

import { geoDistance, geoGraticule10, geoInterpolate, geoOrthographic, geoPath, type GeoProjection } from "d3-geo";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import land110 from "world-atlas/land-110m.json";
import { useEffect, useImperativeHandle, useRef, type Ref, type RefObject, useLayoutEffect } from "react";
import type { LonLat } from "@/lib/rutas-ejemplo";

/**
 * El mundo de las portadas: costas reales (Natural Earth 1:110 m) dibujadas en canvas.
 * Gira solo, se puede arrastrar, vuela a un punto y dibuja rutas de ejemplo con un barco.
 * Con "reducir movimiento" queda quieto.
 */

const topo = land110 as unknown as Topology<{ land: GeometryCollection }>;
const TIERRA = feature(topo, topo.objects.land);
const RETICULA = geoGraticule10();
const RAD = Math.PI / 180;

export type Paleta = {
  marClaro: string;
  marOscuro: string;
  tierra: string;
  tierraSombra: string;
  costa: string;
  reticula: string;
  borde: string;
  /** Sombra que proyecta la esfera sobre el fondo. */
  sombra?: string;
  luz?: number;
  oscuro?: number;
  texto: string;
  etiquetaFondo: string;
};

export type Ruta = { id: string; coords: LonLat[]; color: string; ancho?: number; estado: "activa" | "tenue" | "oculta" };
export type Punto = { lonlat: LonLat; etiqueta?: string; color: string; lado?: "der" | "izq" };
export type Geometria = (w: number, h: number) => { cx: number; cy: number; r: number };

export type GloboApi = { volarA: (centro: LonLat, ms?: number) => void };

type Props = {
  paleta: Paleta;
  geometria: Geometria;
  centro: LonLat;
  /** Grados por segundo. */
  giro?: number;
  arrastrable?: boolean;
  rutas?: Ruta[];
  puntos?: Punto[];
  barco?: { rutaId: string; segundos: number; color: string } | null;
  /** Si trae valor, el globo lo sigue con suavidad (sirve para moverlo con el scroll). */
  seguir?: RefObject<LonLat | null>;
  fuente?: string;
  className?: string;
  etiquetaAria?: string;
  ref?: Ref<GloboApi>;
  /** Avisa una vez, cuando el mundo ya quedó pintado (sirve para quitar la imagen fija que lo precede). */
  alDibujar?: () => void;
  /** Toque (sin arrastre) sobre un punto: recibe su posición en la lista y dónde quedó, en pixeles del lienzo. */
  alTocarPunto?: (i: number, x: number, y: number) => void;
  /** Avisa la primera vez que la persona gira el mundo con el dedo o el ratón. */
  alGirar?: () => void;
};

type Densa = { pts: LonLat[]; acum: number[]; total: number };

function densificar(coords: LonLat[]): Densa {
  const pts: LonLat[] = [coords[0]];
  for (let i = 1; i < coords.length; i++) {
    const a = coords[i - 1];
    const b = coords[i];
    const d = geoDistance(a, b);
    const n = Math.max(2, Math.ceil(d / (1.2 * RAD)));
    const f = geoInterpolate(a, b);
    for (let k = 1; k <= n; k++) pts.push(f(k / n) as LonLat);
  }
  const acum = [0];
  for (let i = 1; i < pts.length; i++) acum.push(acum[i - 1] + geoDistance(pts[i - 1], pts[i]));
  return { pts, acum, total: acum[acum.length - 1] };
}

function hasta(d: Densa, t: number): LonLat[] {
  if (t >= 1) return d.pts;
  const meta = d.total * Math.max(0, t);
  let i = 1;
  while (i < d.pts.length && d.acum[i] < meta) i++;
  if (i >= d.pts.length) return d.pts;
  const f = (meta - d.acum[i - 1]) / Math.max(1e-9, d.acum[i] - d.acum[i - 1]);
  const p = geoInterpolate(d.pts[i - 1], d.pts[i])(f) as LonLat;
  return [...d.pts.slice(0, i), p];
}

const angulo = (de: number, a: number) => ((((a - de + 180) % 360) + 360) % 360) - 180;
const suave = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

export function Globo({
  paleta,
  geometria,
  centro,
  giro = 0,
  arrastrable = false,
  rutas = [],
  puntos = [],
  barco = null,
  seguir,
  fuente = "system-ui, sans-serif",
  className,
  etiquetaAria = "Globo terráqueo con rutas de ejemplo",
  ref,
  alDibujar,
  alTocarPunto,
  alGirar,
}: Props) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const estado = useRef({
    rot: [centro[0], centro[1]] as LonLat,
    vuelo: null as null | { de: LonLat; a: LonLat; t0: number; ms: number },
    arrastre: null as null | { x: number; y: number; id: number },
    inercia: 0,
    pausaGiroHasta: 0,
  });
  const props = useRef({ paleta, geometria, giro, rutas, puntos, barco, fuente, arrastrable, alDibujar, alTocarPunto, alGirar });
  const marcar = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    props.current = { paleta, geometria, giro, rutas, puntos, barco, fuente, arrastrable, alDibujar, alTocarPunto, alGirar };
    marcar.current();
  });
  const densas = useRef(new Map<string, Densa>());
  const progreso = useRef(new Map<string, { t: number; t0: number }>());

  // Dibujo progresivo cuando una ruta pasa a activa.
  useEffect(() => {
    const ahora = performance.now();
    for (const r of rutas) {
      if (!densas.current.has(r.id)) densas.current.set(r.id, densificar(r.coords));
      const p = progreso.current.get(r.id);
      if (r.estado === "activa" && (!p || p.t0 < 0)) progreso.current.set(r.id, { t: 0, t0: ahora + 500 });
      if (r.estado !== "activa") progreso.current.set(r.id, { t: 1, t0: -1 });
    }
  }, [rutas]);

  useImperativeHandle(ref, () => ({
    volarA(a, ms = 1200) {
      const e = estado.current;
      const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      e.vuelo = { de: [...e.rot] as LonLat, a, t0: performance.now(), ms: quieto ? 1 : ms };
      e.inercia = 0;
      e.pausaGiroHasta = performance.now() + 1e9;
      marcar.current();
    },
  }));

  useEffect(() => {
    const c = lienzo.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let visible = false;
    let raf = 0;
    let previo = performance.now();
    let ultimo = 0;
    const proj: GeoProjection = geoOrthographic().clipAngle(90).precision(0.6);
    const ruta = geoPath(proj, ctx);
    const cadena = geoPath(proj);

    // Capas guardadas: solo se rehacen cuando cambia el tamaño (fondo y luz) o cuando el mundo gira
    // lo suficiente para notarse (tierra). Cada cuadro solo copia las capas y dibuja rutas y puntos.
    type Capa = { c: HTMLCanvasElement; x: CanvasRenderingContext2D };
    const nueva = (): Capa => {
      const el = document.createElement("canvas");
      return { c: el, x: el.getContext("2d")! };
    };
    const fondo = nueva();
    const tierra = nueva();
    const luz = nueva();
    const escena = nueva();
    const rutaEscena = geoPath(proj, escena.x);
    let escenaLista = false;
    let claveEscena: unknown = null;
    let clave = "";
    let caja = { x: 0, y: 0, w: 0, h: 0 };
    let rotTierra: LonLat | null = null;
    let tTierra = 0;
    // Dónde quedó cada punto en el último cuadro, para saber si un toque cayó sobre él.
    let ubicados: { i: number; x: number; y: number }[] = [];

    const medir = () => {
      const r = c.getBoundingClientRect();
      // En pantallas de 3x, 2x basta para que se vea nítido y cuesta la mitad de pixeles.
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width;
      h = r.height;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      clave = "";
    };
    medir();

    const preparar = (cx: number, cy: number, r: number, pal: Paleta) => {
      const k = [cx, cy, r, w, h, dpr].map((n) => Math.round(n * 10)).join() + JSON.stringify(pal);
      if (k === clave) return;
      clave = k;
      rotTierra = null;
      escenaLista = false;
      const m = r * 1.3;
      const x0 = Math.max(0, Math.floor(cx - m));
      const y0 = Math.max(0, Math.floor(cy - m));
      const x1 = Math.min(w, Math.ceil(cx + m));
      const y1 = Math.min(h, Math.ceil(cy + m));
      caja = { x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) };
      for (const L of [fondo, tierra, luz, escena]) {
        L.c.width = Math.round(caja.w * dpr);
        L.c.height = Math.round(caja.h * dpr);
        L.x.setTransform(dpr, 0, 0, dpr, -caja.x * dpr, -caja.y * dpr);
      }

      // Esfera con sombra proyectada
      const f = fondo.x;
      f.save();
      if (pal.sombra) {
        f.shadowColor = pal.sombra;
        f.shadowBlur = r * 0.18;
        f.shadowOffsetY = r * 0.06;
      }
      const mar = f.createRadialGradient(cx - r * 0.38, cy - r * 0.42, r * 0.05, cx - r * 0.1, cy - r * 0.1, r * 1.2);
      mar.addColorStop(0, pal.marClaro);
      mar.addColorStop(1, pal.marOscuro);
      f.beginPath();
      f.arc(cx, cy, r, 0, Math.PI * 2);
      f.fillStyle = mar;
      f.fill();
      f.restore();

      // Borde con atmósfera
      const l = luz.x;
      const atm = l.createRadialGradient(cx, cy, r * 0.97, cx, cy, r * 1.06);
      atm.addColorStop(0, pal.borde);
      atm.addColorStop(1, "rgba(255,255,255,0)");
      l.beginPath();
      l.arc(cx, cy, r * 1.06, 0, Math.PI * 2);
      l.arc(cx, cy, r * 0.985, 0, Math.PI * 2, true);
      l.fillStyle = atm;
      l.fill();
    };

    const pintarTierra = (cx: number, cy: number, r: number, pal: Paleta) => {
      const t = tierra.x;
      t.save();
      t.setTransform(1, 0, 0, 1, 0, 0);
      t.clearRect(0, 0, tierra.c.width, tierra.c.height);
      t.restore();
      t.save();
      t.beginPath();
      t.arc(cx, cy, r, 0, Math.PI * 2);
      t.clip();
      t.beginPath();
      t.strokeStyle = pal.reticula;
      t.lineWidth = 0.7;
      t.stroke(new Path2D(cadena(RETICULA) ?? ""));
      // Tierra en relieve: se proyecta una sola vez y se pinta sombra, cuerpo y costa.
      const forma = new Path2D(cadena(TIERRA) ?? "");
      t.save();
      t.translate(r * 0.004, r * 0.009);
      t.fillStyle = pal.tierraSombra;
      t.fill(forma);
      t.restore();
      t.fillStyle = pal.tierra;
      t.fill(forma);
      t.strokeStyle = pal.costa;
      t.lineWidth = 0.8;
      t.stroke(forma);
      // Luz y volumen de la esfera
      const vol = t.createRadialGradient(cx - r * 0.4, cy - r * 0.45, 0, cx, cy, r * 1.02);
      vol.addColorStop(0, `rgba(255,255,255,${pal.luz ?? 0.22})`);
      vol.addColorStop(0.45, "rgba(255,255,255,0)");
      vol.addColorStop(0.78, "rgba(0,0,0,0)");
      vol.addColorStop(1, `rgba(0,0,0,${pal.oscuro ?? 0.28})`);
      t.fillStyle = vol;
      t.fillRect(cx - r, cy - r, r * 2, r * 2);
      t.restore();
    };

    const dibujar = (ahora: number) => {
      const dt = Math.min(0.05, (ahora - previo) / 1000);
      previo = ahora;
      const P = props.current;
      const e = estado.current;
      const pal = P.paleta;

      // Rotación
      let rapido = false;
      if (e.vuelo) {
        rapido = true;
        const x = Math.min(1, (ahora - e.vuelo.t0) / e.vuelo.ms);
        const k = suave(x);
        e.rot = [e.vuelo.de[0] + angulo(e.vuelo.de[0], e.vuelo.a[0]) * k, e.vuelo.de[1] + (e.vuelo.a[1] - e.vuelo.de[1]) * k];
        if (x >= 1) {
          e.vuelo = null;
          e.pausaGiroHasta = ahora + 2500;
        }
      } else if (e.arrastre) {
        rapido = true;
      } else {
        const meta = seguir?.current;
        if (meta) {
          rapido = Math.abs(angulo(e.rot[0], meta[0])) > 0.05 || Math.abs(meta[1] - e.rot[1]) > 0.05;
          e.rot = [e.rot[0] + angulo(e.rot[0], meta[0]) * Math.min(1, dt * 5), e.rot[1] + (meta[1] - e.rot[1]) * Math.min(1, dt * 5)];
        } else if (Math.abs(e.inercia) > 0.5) {
          rapido = true;
          e.rot[0] += e.inercia * dt;
          e.inercia *= Math.pow(0.04, dt);
        } else if (!quieto && P.giro && ahora > e.pausaGiroHasta) {
          e.rot[0] += P.giro * dt;
        }
      }

      const { cx, cy, r } = P.geometria(w, h);
      preparar(cx, cy, r, pal);

      // La tierra se rehace cuando se movió al menos medio pixel en la orilla, o de inmediato si hay vuelo o arrastre.
      let repintada = false;
      const movido = rotTierra ? Math.max(Math.abs(angulo(rotTierra[0], e.rot[0])), Math.abs(e.rot[1] - rotTierra[1])) * RAD * r : Infinity;
      if (movido > 0.5 && (rapido || movido === Infinity || ahora - tTierra > 60)) {
        proj.scale(r).translate([cx, cy]).rotate([-e.rot[0], -e.rot[1]]);
        rotTierra = [e.rot[0], e.rot[1]];
        tTierra = ahora;
        repintada = true;
        pintarTierra(cx, cy, r, pal);
      }
      // Rutas y puntos usan la misma rotación que la tierra pintada, para que no se despeguen.
      proj
        .scale(r)
        .translate([cx, cy])
        .rotate([-(rotTierra ?? e.rot)[0], -(rotTierra ?? e.rot)[1]]);
      const vista: LonLat = rotTierra ?? [e.rot[0], e.rot[1]];
      const ve = (p: LonLat) => geoDistance(p, vista) < Math.PI / 2 - 0.03;

      // Rutas y barco, sobre la tierra y dentro de la esfera.
      const vectores = (g: CanvasRenderingContext2D, trazo: typeof ruta) => {
        g.save();
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.clip();
        // Rutas
        for (const rt of P.rutas) {
          if (rt.estado === "oculta") continue;
          const d = densas.current.get(rt.id) ?? densificar(rt.coords);
          densas.current.set(rt.id, d);
          let t = 1;
          const pr = progreso.current.get(rt.id);
          if (rt.estado === "activa" && pr && pr.t0 > 0) {
            t = quieto ? 1 : Math.max(0, Math.min(1, (ahora - pr.t0) / 1800));
            pr.t = t;
          }
          g.beginPath();
          trazo({ type: "LineString", coordinates: hasta(d, suave(t)) });
          g.lineCap = "round";
          g.lineJoin = "round";
          if (rt.estado === "tenue") {
            g.setLineDash([2, 5]);
            g.strokeStyle = rt.color;
            g.globalAlpha = 0.75;
            g.lineWidth = (rt.ancho ?? 2) * 0.7;
          } else {
            g.setLineDash([]);
            g.strokeStyle = rt.color;
            g.lineWidth = rt.ancho ?? 2.4;
          }
          g.stroke();
          g.globalAlpha = 1;
          g.setLineDash([]);
        }

        // Barco
        const b = P.barco;
        const rb = b && P.rutas.find((x) => x.id === b.rutaId && x.estado === "activa");
        if (b && rb) {
          const d = densas.current.get(rb.id);
          const pr = progreso.current.get(rb.id);
          if (d && (!pr || pr.t >= 1 || quieto)) {
            const t = quieto ? 0.55 : ((ahora / 1000) % b.segundos) / b.segundos;
            const camino = hasta(d, t);
            const p = camino[camino.length - 1];
            const q = camino[Math.max(0, camino.length - 3)];
            if (ve(p)) {
              const a = proj(p);
              const z = proj(q);
              if (a && z) {
                const ang = Math.atan2(a[1] - z[1], a[0] - z[0]);
                const s = Math.max(5, r * 0.018);
                g.save();
                g.translate(a[0], a[1]);
                g.rotate(ang);
                g.fillStyle = "rgba(255,255,255,0.55)";
                g.beginPath();
                g.moveTo(-s * 3.2, -s * 0.9);
                g.lineTo(-s * 0.8, 0);
                g.lineTo(-s * 3.2, s * 0.9);
                g.closePath();
                g.fill();
                g.fillStyle = b.color;
                g.strokeStyle = pal.texto;
                g.lineWidth = 1.2;
                g.beginPath();
                g.moveTo(s * 1.5, 0);
                g.lineTo(s * 0.6, -s * 0.62);
                g.lineTo(-s * 1.4, -s * 0.62);
                g.lineTo(-s * 1.4, s * 0.62);
                g.lineTo(s * 0.6, s * 0.62);
                g.closePath();
                g.fill();
                g.stroke();
                g.restore();
              }
            }
          }
        }
        g.restore();
      };

      // Sin nada que se mueva dentro de la esfera (ni barco ni ruta dibujándose), todo se junta en una sola capa
      // que solo se rehace cuando gira la tierra; cada cuadro copia esa capa y pinta los puntos.
      const dinamico = !!P.barco || [...progreso.current.values()].some((x) => x.t0 > 0 && x.t < 1);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (!dinamico) {
        if (repintada || claveEscena !== P.rutas || !escenaLista) {
          const g = escena.x;
          g.save();
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.clearRect(0, 0, escena.c.width, escena.c.height);
          g.restore();
          g.drawImage(fondo.c, caja.x, caja.y, caja.w, caja.h);
          g.drawImage(tierra.c, caja.x, caja.y, caja.w, caja.h);
          vectores(g, rutaEscena);
          g.drawImage(luz.c, caja.x, caja.y, caja.w, caja.h);
          claveEscena = P.rutas;
          escenaLista = true;
        }
        ctx.drawImage(escena.c, caja.x, caja.y, caja.w, caja.h);
      } else {
        escenaLista = false;
        ctx.drawImage(fondo.c, caja.x, caja.y, caja.w, caja.h);
        ctx.drawImage(tierra.c, caja.x, caja.y, caja.w, caja.h);
        vectores(ctx, ruta);
        ctx.drawImage(luz.c, caja.x, caja.y, caja.w, caja.h);
      }

      // Puntos y etiquetas
      const pulso = quieto ? 0.5 : (ahora / 1600) % 1;
      ubicados = [];
      for (const [i, pt] of P.puntos.entries()) {
        if (!ve(pt.lonlat)) continue;
        const a = proj(pt.lonlat);
        if (!a) continue;
        ubicados.push({ i, x: a[0], y: a[1] });
        const s = Math.max(4, Math.min(8, r * 0.014));
        ctx.beginPath();
        ctx.arc(a[0], a[1], s + pulso * s * 3, 0, Math.PI * 2);
        ctx.strokeStyle = pt.color;
        ctx.globalAlpha = 1 - pulso;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(a[0], a[1], s, 0, Math.PI * 2);
        ctx.fillStyle = pt.color;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = pal.texto;
        ctx.stroke();
        if (pt.etiqueta) {
          const tam = Math.max(12, Math.min(15, r * 0.032));
          ctx.font = `500 ${tam}px ${P.fuente}`;
          const tw = ctx.measureText(pt.etiqueta).width;
          const izq = pt.lado === "izq";
          const x = izq ? a[0] - s - 10 - tw - 20 : a[0] + s + 10;
          const y = a[1] - tam * 0.95;
          const hh = tam * 1.9;
          ctx.fillStyle = pal.etiquetaFondo;
          ctx.beginPath();
          ctx.roundRect(x, y, tw + 20, hh, hh / 2);
          ctx.fill();
          ctx.fillStyle = pal.texto;
          ctx.textBaseline = "middle";
          ctx.fillText(pt.etiqueta, x + 10, y + hh / 2 + 0.5);
        }
      }
    };

    // Solo corre mientras se ve. Quieto (sin vuelo, arrastre ni ruta dibujándose) basta con 30 cuadros por segundo;
    // con "reducir movimiento" solo se dibuja cuando algo cambia.
    let sucio = true;
    let pintado = false;
    const ocupado = () => {
      const e = estado.current;
      if (e.vuelo || e.arrastre || Math.abs(e.inercia) > 0.5) return true;
      for (const p of progreso.current.values()) if (p.t0 > 0 && p.t < 1) return true;
      return false;
    };
    const ciclo = (ahora: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const rapido = ocupado();
      const P = props.current;
      const anima = !quieto && (P.giro || P.puntos.length || P.barco || seguir?.current);
      if (sucio || rapido || (anima && ahora - ultimo >= 32)) {
        sucio = false;
        ultimo = ahora;
        dibujar(ahora);
        if (!pintado) {
          pintado = true;
          props.current.alDibujar?.();
        }
      }
      if (rapido || anima) raf = requestAnimationFrame(ciclo);
    };
    const arrancar = () => {
      if (!raf && visible && !document.hidden) {
        previo = performance.now();
        raf = requestAnimationFrame(ciclo);
      }
    };
    marcar.current = () => {
      sucio = true;
      arrancar();
    };
    const ro = new ResizeObserver(() => {
      medir();
      marcar.current();
    });
    ro.observe(c);
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible) marcar.current();
    });
    io.observe(c);
    const alCambiarVista = () => marcar.current();
    document.addEventListener("visibilitychange", alCambiarVista);

    // Arrastre: horizontal gira; en táctil, el desplazamiento vertical queda para la página.
    let inicio = { x: 0, y: 0, recorrido: 0 };
    let giroAvisado = false;
    const abajo = (ev: PointerEvent) => {
      if (!props.current.arrastrable) return;
      const e = estado.current;
      inicio = { x: ev.clientX, y: ev.clientY, recorrido: 0 };
      e.arrastre = { x: ev.clientX, y: ev.clientY, id: ev.pointerId };
      e.vuelo = null;
      e.inercia = 0;
      c.setPointerCapture(ev.pointerId);
      marcar.current();
    };
    const mover = (ev: PointerEvent) => {
      const e = estado.current;
      if (!e.arrastre || e.arrastre.id !== ev.pointerId) return;
      const { r } = props.current.geometria(w, h);
      const dx = ev.clientX - e.arrastre.x;
      const dy = ev.clientY - e.arrastre.y;
      e.arrastre.x = ev.clientX;
      e.arrastre.y = ev.clientY;
      inicio.recorrido += Math.abs(dx) + Math.abs(dy);
      if (!giroAvisado && inicio.recorrido > 24) {
        giroAvisado = true;
        props.current.alGirar?.();
      }
      const grados = (px: number) => (px / r) * (180 / Math.PI);
      e.rot[0] -= grados(dx);
      if (ev.pointerType === "mouse") e.rot[1] = Math.max(-55, Math.min(55, e.rot[1] + grados(dy)));
      e.inercia = (-grados(dx) / Math.max(0.008, 1 / 60)) * 0.6;
      marcar.current();
    };
    const arriba = (ev: PointerEvent) => {
      const e = estado.current;
      if (!e.arrastre || e.arrastre.id !== ev.pointerId) return;
      e.arrastre = null;
      e.pausaGiroHasta = performance.now() + 1800;
      const tocar = props.current.alTocarPunto;
      if (tocar && inicio.recorrido < 10 && ev.type === "pointerup") {
        e.inercia = 0;
        const caja = c.getBoundingClientRect();
        const x = ev.clientX - caja.left;
        const y = ev.clientY - caja.top;
        let mejor: (typeof ubicados)[number] | null = null;
        let dist = 34;
        for (const u of ubicados) {
          const d = Math.hypot(u.x - x, u.y - y);
          if (d < dist) {
            dist = d;
            mejor = u;
          }
        }
        if (mejor) tocar(mejor.i, mejor.x, mejor.y);
      }
    };
    c.addEventListener("pointerdown", abajo);
    c.addEventListener("pointermove", mover);
    c.addEventListener("pointerup", arriba);
    c.addEventListener("pointercancel", arriba);

    return () => {
      cancelAnimationFrame(raf);
      marcar.current = () => {};
      document.removeEventListener("visibilitychange", alCambiarVista);
      ro.disconnect();
      io.disconnect();
      c.removeEventListener("pointerdown", abajo);
      c.removeEventListener("pointermove", mover);
      c.removeEventListener("pointerup", arriba);
      c.removeEventListener("pointercancel", arriba);
    };
  }, [seguir]);

  return (
    <canvas
      ref={lienzo}
      role="img"
      aria-label={etiquetaAria}
      className={className}
      // Capa propia para que pintar el mundo no obligue a repintar lo que tiene encima.
      style={{ touchAction: arrastrable ? "pan-y" : "auto", cursor: arrastrable ? "grab" : undefined, transform: "translateZ(0)" }}
    />
  );
}
