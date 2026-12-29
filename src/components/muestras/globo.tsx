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
}: Props) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const estado = useRef({
    rot: [centro[0], centro[1]] as LonLat,
    vuelo: null as null | { de: LonLat; a: LonLat; t0: number; ms: number },
    arrastre: null as null | { x: number; y: number; id: number },
    inercia: 0,
    pausaGiroHasta: 0,
  });
  const props = useRef({ paleta, geometria, giro, rutas, puntos, barco, fuente, arrastrable });
  useLayoutEffect(() => {
    props.current = { paleta, geometria, giro, rutas, puntos, barco, fuente, arrastrable };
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
    let visible = true;
    let raf = 0;
    let previo = performance.now();
    const proj: GeoProjection = geoOrthographic().clipAngle(90).precision(0.4);
    const ruta = geoPath(proj, ctx);

    const medir = () => {
      const caja = c.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = caja.width;
      h = caja.height;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(c);
    const io = new IntersectionObserver(([en]) => (visible = en.isIntersecting));
    io.observe(c);

    const dibujar = (ahora: number) => {
      const dt = Math.min(0.05, (ahora - previo) / 1000);
      previo = ahora;
      const P = props.current;
      const e = estado.current;
      const pal = P.paleta;

      // Rotación
      if (e.vuelo) {
        const x = Math.min(1, (ahora - e.vuelo.t0) / e.vuelo.ms);
        const k = suave(x);
        e.rot = [e.vuelo.de[0] + angulo(e.vuelo.de[0], e.vuelo.a[0]) * k, e.vuelo.de[1] + (e.vuelo.a[1] - e.vuelo.de[1]) * k];
        if (x >= 1) {
          e.vuelo = null;
          e.pausaGiroHasta = ahora + 2500;
        }
      } else if (!e.arrastre) {
        const meta = seguir?.current;
        if (meta) {
          e.rot = [e.rot[0] + angulo(e.rot[0], meta[0]) * Math.min(1, dt * 5), e.rot[1] + (meta[1] - e.rot[1]) * Math.min(1, dt * 5)];
        } else if (Math.abs(e.inercia) > 0.5) {
          e.rot[0] += e.inercia * dt;
          e.inercia *= Math.pow(0.04, dt);
        } else if (!quieto && P.giro && ahora > e.pausaGiroHasta) {
          e.rot[0] += P.giro * dt;
        }
      }

      const { cx, cy, r } = P.geometria(w, h);
      proj.scale(r).translate([cx, cy]).rotate([-e.rot[0], -e.rot[1]]);
      const vista: LonLat = [e.rot[0], e.rot[1]];
      const ve = (p: LonLat) => geoDistance(p, vista) < Math.PI / 2 - 0.03;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Esfera con sombra proyectada
      ctx.save();
      if (pal.sombra) {
        ctx.shadowColor = pal.sombra;
        ctx.shadowBlur = r * 0.18;
        ctx.shadowOffsetY = r * 0.06;
      }
      const mar = ctx.createRadialGradient(cx - r * 0.38, cy - r * 0.42, r * 0.05, cx - r * 0.1, cy - r * 0.1, r * 1.2);
      mar.addColorStop(0, pal.marClaro);
      mar.addColorStop(1, pal.marOscuro);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = mar;
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();

      // Retícula
      ctx.beginPath();
      ruta(RETICULA);
      ctx.strokeStyle = pal.reticula;
      ctx.lineWidth = 0.7;
      ctx.stroke();

      // Tierra en relieve: sombra desplazada, cuerpo y costa
      ctx.save();
      ctx.translate(r * 0.004, r * 0.009);
      ctx.beginPath();
      ruta(TIERRA);
      ctx.fillStyle = pal.tierraSombra;
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      ruta(TIERRA);
      ctx.fillStyle = pal.tierra;
      ctx.fill();
      ctx.strokeStyle = pal.costa;
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // Luz y volumen de la esfera
      const vol = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.45, 0, cx, cy, r * 1.02);
      vol.addColorStop(0, `rgba(255,255,255,${pal.luz ?? 0.22})`);
      vol.addColorStop(0.45, "rgba(255,255,255,0)");
      vol.addColorStop(0.78, "rgba(0,0,0,0)");
      vol.addColorStop(1, `rgba(0,0,0,${pal.oscuro ?? 0.28})`);
      ctx.fillStyle = vol;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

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
        ctx.beginPath();
        ruta({ type: "LineString", coordinates: hasta(d, suave(t)) });
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        if (rt.estado === "tenue") {
          ctx.setLineDash([2, 5]);
          ctx.strokeStyle = rt.color;
          ctx.globalAlpha = 0.75;
          ctx.lineWidth = (rt.ancho ?? 2) * 0.7;
        } else {
          ctx.setLineDash([]);
          ctx.strokeStyle = rt.color;
          ctx.lineWidth = rt.ancho ?? 2.4;
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.setLineDash([]);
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
              ctx.save();
              ctx.translate(a[0], a[1]);
              ctx.rotate(ang);
              ctx.fillStyle = "rgba(255,255,255,0.55)";
              ctx.beginPath();
              ctx.moveTo(-s * 3.2, -s * 0.9);
              ctx.lineTo(-s * 0.8, 0);
              ctx.lineTo(-s * 3.2, s * 0.9);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = b.color;
              ctx.strokeStyle = pal.texto;
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(s * 1.5, 0);
              ctx.lineTo(s * 0.6, -s * 0.62);
              ctx.lineTo(-s * 1.4, -s * 0.62);
              ctx.lineTo(-s * 1.4, s * 0.62);
              ctx.lineTo(s * 0.6, s * 0.62);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }
          }
        }
      }

      ctx.restore(); // fin del recorte a la esfera

      // Borde con atmósfera
      const atm = ctx.createRadialGradient(cx, cy, r * 0.97, cx, cy, r * 1.06);
      atm.addColorStop(0, pal.borde);
      atm.addColorStop(1, "rgba(255,255,255,0)");
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.06, 0, Math.PI * 2);
      ctx.arc(cx, cy, r * 0.985, 0, Math.PI * 2, true);
      ctx.fillStyle = atm;
      ctx.fill();

      // Puntos y etiquetas
      const pulso = quieto ? 0.5 : (ahora / 1600) % 1;
      for (const pt of P.puntos) {
        if (!ve(pt.lonlat)) continue;
        const a = proj(pt.lonlat);
        if (!a) continue;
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

    const ciclo = (ahora: number) => {
      if (visible && !document.hidden) dibujar(ahora);
      else previo = ahora;
      raf = requestAnimationFrame(ciclo);
    };
    raf = requestAnimationFrame(ciclo);

    // Arrastre: horizontal gira; en táctil, el desplazamiento vertical queda para la página.
    const abajo = (ev: PointerEvent) => {
      if (!props.current.arrastrable) return;
      const e = estado.current;
      e.arrastre = { x: ev.clientX, y: ev.clientY, id: ev.pointerId };
      e.vuelo = null;
      e.inercia = 0;
      c.setPointerCapture(ev.pointerId);
    };
    const mover = (ev: PointerEvent) => {
      const e = estado.current;
      if (!e.arrastre || e.arrastre.id !== ev.pointerId) return;
      const { r } = props.current.geometria(w, h);
      const dx = ev.clientX - e.arrastre.x;
      const dy = ev.clientY - e.arrastre.y;
      e.arrastre.x = ev.clientX;
      e.arrastre.y = ev.clientY;
      const grados = (px: number) => (px / r) * (180 / Math.PI);
      e.rot[0] -= grados(dx);
      if (ev.pointerType === "mouse") e.rot[1] = Math.max(-55, Math.min(55, e.rot[1] + grados(dy)));
      e.inercia = (-grados(dx) / Math.max(0.008, 1 / 60)) * 0.6;
    };
    const arriba = (ev: PointerEvent) => {
      const e = estado.current;
      if (!e.arrastre || e.arrastre.id !== ev.pointerId) return;
      e.arrastre = null;
      e.pausaGiroHasta = performance.now() + 1800;
    };
    c.addEventListener("pointerdown", abajo);
    c.addEventListener("pointermove", mover);
    c.addEventListener("pointerup", arriba);
    c.addEventListener("pointercancel", arriba);

    return () => {
      cancelAnimationFrame(raf);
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
      style={{ touchAction: arrastrable ? "pan-y" : "auto", cursor: arrastrable ? "grab" : undefined }}
    />
  );
}
