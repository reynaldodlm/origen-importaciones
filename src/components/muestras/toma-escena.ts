/**
 * La toma del contenedor: un solo contenedor de 20 pies hecho en código (three.js),
 * el mismo en todos los cuadros. Sin archivos que descargar: todo se arma aquí.
 *
 * Se dibuja solo cuando algo cambia (puertas, avance al bajar, tamaño o producto).
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type Carga = "ropa" | "hogar" | "tecnologia" | "maquinaria" | "muebles" | "general";

export type EstadoToma = {
  /** 0 cerrado, 1 abierto. */
  abre: number;
  /** Avance de la toma al bajar, de 0 a 1. */
  t: number;
  carga: Carga;
};

export type Escena = {
  set: (e: Partial<EstadoToma>) => void;
  /** Dónde cae en pantalla (px) el centro de la boca del contenedor. */
  boca: () => { x: number; y: number; visible: boolean };
  dispose: () => void;
};

// Medidas reales de un contenedor de 20 pies (metros).
const L = 6.058;
const W = 2.438;
const H = 2.591;

const FONDO = new THREE.Color("#F3F1E4");
const PINTURA = "#BF5428";
const PINTURA_MARCO = "#A84A22";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const tramo = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const suave = (x: number) => x * x * (3 - 2 * x);
const mezcla = (a: number, b: number, k: number) => a + (b - a) * k;

/* ───────────── Texturas hechas en el momento (sin descargar nada) ───────────── */

function lienzo(w: number, h: number, dibujar: (c: CanvasRenderingContext2D) => void, color = true) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  dibujar(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function azar(semilla: number) {
  let s = semilla;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function texturaMadera(base: string, vetas: string, semilla: number) {
  const r = azar(semilla);
  return lienzo(256, 256, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 70; i++) {
      c.strokeStyle = vetas;
      c.globalAlpha = 0.08 + r() * 0.12;
      c.lineWidth = 0.6 + r() * 1.6;
      const y = r() * 256;
      c.beginPath();
      c.moveTo(0, y);
      c.bezierCurveTo(80, y + (r() - 0.5) * 8, 170, y + (r() - 0.5) * 8, 256, y);
      c.stroke();
    }
    c.globalAlpha = 1;
  });
}

/** Cara de caja de madera: tablas horizontales con su marco de refuerzo. */
function texturaCajaMadera() {
  const r = azar(31);
  return lienzo(256, 256, (c) => {
    c.fillStyle = "#C7A176";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 6; i++) {
      const y = i * 42.7;
      const v = 185 + Math.floor(r() * 30);
      c.fillStyle = `rgb(${v},${v - 38},${v - 80})`;
      c.fillRect(0, y + 1.5, 256, 40);
      for (let k = 0; k < 14; k++) {
        c.strokeStyle = `rgba(90,60,30,${0.08 + r() * 0.1})`;
        c.lineWidth = 0.8;
        const yy = y + 4 + r() * 34;
        c.beginPath();
        c.moveTo(0, yy);
        c.bezierCurveTo(90, yy + (r() - 0.5) * 5, 170, yy + (r() - 0.5) * 5, 256, yy);
        c.stroke();
      }
      c.fillStyle = "rgba(50,30,15,0.55)";
      c.fillRect(0, y, 256, 1.5);
    }
    c.fillStyle = "#B88C5C";
    c.fillRect(0, 0, 256, 22);
    c.fillRect(0, 234, 256, 22);
    c.fillRect(0, 0, 22, 256);
    c.fillRect(234, 0, 22, 256);
    c.strokeStyle = "rgba(50,30,15,0.5)";
    c.lineWidth = 1.5;
    c.strokeRect(22, 22, 212, 212);
    c.strokeRect(1, 1, 254, 254);
    c.fillStyle = "rgba(40,40,40,0.7)";
    for (const [x, y] of [
      [11, 11],
      [245, 11],
      [11, 245],
      [245, 245],
      [128, 11],
      [128, 245],
      [11, 128],
      [245, 128],
    ])
      c.fillRect(x - 1.5, y - 1.5, 3, 3);
  });
}

/** Plástico de embalaje: bandas y arrugas suaves. */
function texturaPlayo() {
  const r = azar(41);
  return lienzo(256, 256, (c) => {
    c.fillStyle = "#f2f1ec";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9; i++) {
      c.fillStyle = `rgba(190,185,175,${0.08 + r() * 0.08})`;
      c.fillRect(0, i * 29 + r() * 6, 256, 2 + r() * 3);
    }
    for (let i = 0; i < 60; i++) {
      c.strokeStyle = `rgba(160,155,145,${0.05 + r() * 0.08})`;
      c.lineWidth = 0.6 + r();
      const x = r() * 256;
      const y = r() * 256;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 20 + r() * 40, y + (r() - 0.5) * 14);
      c.stroke();
    }
  });
}

function texturaCarton() {
  const r = azar(23);
  return lienzo(256, 256, (c) => {
    c.fillStyle = "#B99570";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2500; i++) {
      c.fillStyle = `rgba(${r() > 0.5 ? "255,240,220" : "90,60,30"},${0.03 + r() * 0.04})`;
      c.fillRect(r() * 256, r() * 256, 1, 1 + r() * 3);
    }
    // cinta al centro
    c.fillStyle = "rgba(228,204,166,0.8)";
    c.fillRect(110, 0, 36, 256);
    c.strokeStyle = "rgba(90,60,30,0.35)";
    c.lineWidth = 2;
    c.strokeRect(1, 1, 254, 254);
  });
}

/* ───────────── Geometría ───────────── */

/** Lámina corrugada trapezoidal: el perfil corre a lo largo de x y se extruye hacia arriba. Crestas hacia -z. */
function corrugada(largo: number, alto: number, paso = 0.278, hondo = 0.036) {
  const s = new THREE.Shape();
  const n = Math.max(2, Math.round(largo / paso));
  const p = largo / n;
  s.moveTo(-largo / 2, 0);
  for (let i = 0; i < n; i++) {
    const x = -largo / 2 + i * p;
    s.lineTo(x + p * 0.1, 0);
    s.lineTo(x + p * 0.28, hondo);
    s.lineTo(x + p * 0.62, hondo);
    s.lineTo(x + p * 0.8, 0);
    s.lineTo(x + p, 0);
  }
  s.lineTo(largo / 2, -0.004);
  s.lineTo(-largo / 2, -0.004);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: alto, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -alto / 2, 0);
  g.computeVertexNormals();
  return g;
}

function caja(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, sombra = true) {
  // cantos redondeados: atrapan la luz como el acero real
  const r = Math.min(0.012, w / 4, h / 4, d / 4);
  const me = new THREE.Mesh(r > 0.003 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), m);
  me.position.set(x, y, z);
  me.castShadow = sombra;
  me.receiveShadow = true;
  return me;
}

function cilindro(r: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const me = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 12), m);
  me.position.set(x, y, z);
  me.castShadow = true;
  return me;
}

type Mats = ReturnType<typeof materiales>;

/** Sombreado de lámina corrugada para las paredes de adentro (crestas verticales). */
function texturaOnda() {
  const t = lienzo(256, 8, (c) => {
    const g = c.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0, "#d9d2c4");
    g.addColorStop(0.22, "#f2ede2");
    g.addColorStop(0.42, "#cfc7b8");
    g.addColorStop(0.58, "#aaa192");
    g.addColorStop(0.8, "#bdb4a5");
    g.addColorStop(1, "#d9d2c4");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 8);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(20, 1);
  return t;
}

function materiales() {
  return {
    pintura: new THREE.MeshPhysicalMaterial({ color: PINTURA, roughness: 0.46, metalness: 0.15, clearcoat: 0.5, clearcoatRoughness: 0.35 }),
    marco: new THREE.MeshPhysicalMaterial({ color: PINTURA_MARCO, roughness: 0.5, metalness: 0.15, clearcoat: 0.4, clearcoatRoughness: 0.4 }),
    acero: new THREE.MeshStandardMaterial({ color: "#3C4146", roughness: 0.42, metalness: 0.7 }),
    fundido: new THREE.MeshStandardMaterial({ color: "#2E3236", roughness: 0.75, metalness: 0.4 }),
    hueco: new THREE.MeshStandardMaterial({ color: "#121416", roughness: 0.9 }),
    hule: new THREE.MeshStandardMaterial({ color: "#1B1D1F", roughness: 0.92 }),
    piso: new THREE.MeshStandardMaterial({ map: texturaMadera("#8B5E3C", "#3E2414", 3), roughness: 0.8 }),
    interior: new THREE.MeshStandardMaterial({
      color: "#A39A8C",
      map: texturaOnda(),
      roughness: 0.72,
      metalness: 0.05,
      side: THREE.BackSide,
      envMapIntensity: 0.3,
    }),
  };
}

/** Esquinero ISO con sus tres huecos ovalados. */
function esquinero(m: Mats, x: number, y: number, z: number) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.add(caja(0.178, 0.118, 0.162, m.marco));
  const sx = Math.sign(x) || 1;
  const sz = Math.sign(z) || 1;
  const h1 = caja(0.002, 0.05, 0.08, m.hueco, sx * 0.09, 0, 0, false);
  const h2 = caja(0.08, 0.05, 0.002, m.hueco, 0, 0, sz * 0.082, false);
  g.add(h1, h2);
  return g;
}

/** Una hoja de puerta con su lámina, marco, dos barras de cierre y bisagras. lado: +1 si la bisagra está en z+. */
function hoja(m: Mats, lado: 1 | -1) {
  const ancho = W / 2 - 0.1;
  const alto = H - 0.22;
  const piv = new THREE.Group();
  piv.position.set(L / 2 + 0.005, H / 2, lado * (W / 2 - 0.075));
  const h = new THREE.Group();
  // la hoja va desde la bisagra hacia el centro (−lado en z)
  h.position.z = (-lado * ancho) / 2;
  piv.add(h);

  const lam = corrugada(ancho - 0.09, alto - 0.1, 0.24, 0.03);
  lam.rotateY(-Math.PI / 2); // perfil a lo largo de z, crestas hacia +x
  const panel = new THREE.Mesh(lam, m.pintura);
  panel.castShadow = panel.receiveShadow = true;
  h.add(panel);
  // cara interior: la misma lámina vista por dentro (se ve al abrir)
  const lamDentro = corrugada(ancho - 0.09, alto - 0.1, 0.24, 0.03);
  lamDentro.rotateY(Math.PI / 2);
  const dentro = new THREE.Mesh(lamDentro, m.marco);
  dentro.position.x = -0.035;
  dentro.castShadow = dentro.receiveShadow = true;
  h.add(dentro);
  // marco perimetral
  h.add(caja(0.06, 0.08, ancho, m.marco, 0.01, alto / 2 - 0.04, 0));
  h.add(caja(0.06, 0.1, ancho, m.marco, 0.01, -alto / 2 + 0.05, 0));
  h.add(caja(0.06, alto, 0.07, m.marco, 0.01, 0, lado * (ancho / 2 - 0.035)));
  h.add(caja(0.06, alto, 0.05, m.marco, 0.01, 0, -lado * (ancho / 2 - 0.025)));
  // empaque de hule en el canto del centro
  h.add(caja(0.05, alto - 0.02, 0.012, m.hule, -0.005, 0, -lado * (ancho / 2 + 0.004)));

  // barras de cierre con sus levas y manijas
  for (const k of [0.27, 0.73]) {
    const z = lado * (ancho / 2 - k * ancho);
    h.add(cilindro(0.013, alto - 0.02, m.acero, 0.065, 0, z));
    for (const y of [-1, 1]) {
      h.add(caja(0.05, 0.06, 0.06, m.acero, 0.075, y * (alto / 2 - 0.04), z));
      h.add(caja(0.035, 0.02, 0.07, m.acero, 0.06, y * (alto / 2 - 0.2), z));
    }
    const mango = caja(0.03, 0.03, 0.34, m.acero, 0.095, -0.28, z - lado * 0.17);
    h.add(mango);
    h.add(caja(0.04, 0.09, 0.05, m.acero, 0.07, -0.28, z - lado * 0.33));
  }
  // bisagras en el canto exterior
  for (const y of [-0.92, -0.3, 0.3, 0.92]) {
    const b = caja(0.05, 0.08, 0.06, m.marco, 0.03, y * (alto / 2), lado * (ancho / 2 + 0.01));
    piv.add(b);
    b.position.z += h.position.z;
  }
  return piv;
}

function contenedor(m: Mats) {
  const g = new THREE.Group();
  const yMedio = H / 2;

  // paredes largas
  const lado = corrugada(L - 0.34, H - 0.27);
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(lado, m.pintura);
    p.position.set(0, yMedio + 0.02, s * (W / 2 - 0.045));
    if (s > 0) p.rotation.y = Math.PI;
    p.castShadow = p.receiveShadow = true;
    g.add(p);
    // rieles superior e inferior
    g.add(caja(L, 0.11, 0.1, m.marco, 0, H - 0.055, s * (W / 2 - 0.05)));
    g.add(caja(L - 0.3, 0.16, 0.08, m.marco, 0, 0.12, s * (W / 2 - 0.04)));
  }
  // frente ciego
  const frente = new THREE.Mesh(corrugada(W - 0.3, H - 0.27, 0.3, 0.04), m.pintura);
  frente.position.set(-L / 2 + 0.05, yMedio + 0.02, 0);
  frente.rotation.y = Math.PI / 2;
  frente.castShadow = frente.receiveShadow = true;
  g.add(frente);
  g.add(caja(0.1, 0.12, W, m.marco, -L / 2 + 0.05, H - 0.06, 0));
  g.add(caja(0.1, 0.16, W, m.marco, -L / 2 + 0.05, 0.1, 0));

  // techo con leve corrugado
  const techo = new THREE.Mesh(corrugada(L - 0.3, W - 0.2, 0.5, 0.02), m.marco);
  techo.rotation.x = Math.PI / 2;
  techo.position.set(0, H - 0.02, 0);
  techo.castShadow = true;
  g.add(techo);

  // marco trasero: postes, cabezal y umbral
  for (const s of [-1, 1]) g.add(caja(0.16, H, 0.15, m.marco, L / 2 - 0.08, yMedio, s * (W / 2 - 0.075)));
  g.add(caja(0.16, 0.2, W, m.marco, L / 2 - 0.08, H - 0.1, 0));
  g.add(caja(0.16, 0.15, W, m.marco, L / 2 - 0.08, 0.075, 0));
  // postes delanteros
  for (const s of [-1, 1]) g.add(caja(0.15, H, 0.15, m.marco, -L / 2 + 0.075, yMedio, s * (W / 2 - 0.075)));

  // esquineros
  for (const x of [-1, 1]) for (const y of [0.059, H - 0.059]) for (const z of [-1, 1]) g.add(esquinero(m, x * (L / 2 - 0.089), y, z * (W / 2 - 0.081)));

  // interior: piso de madera y cara interior
  const piso = caja(L - 0.3, 0.03, W - 0.2, m.piso, 0, 0.16, 0, false);
  (m.piso.map as THREE.Texture).repeat.set(3, 1);
  g.add(piso);
  const caraDentro = new THREE.Mesh(new THREE.BoxGeometry(L - 0.32, H - 0.3, W - 0.2), m.interior);
  caraDentro.position.set(-0.01, H / 2 + 0.02, 0);
  caraDentro.receiveShadow = true;
  g.add(caraDentro);

  const izq = hoja(m, 1);
  const der = hoja(m, -1);
  g.add(izq, der);
  return { g, izq, der };
}

/* ───────────── Carga por producto ───────────── */

type Bulto = { w: number; h: number; d: number; mat: THREE.Material };

function cargaDe(c: Carga, mats: { carton: THREE.Material; carton2: THREE.Material; caja: THREE.Material; playo: THREE.Material; tarima: THREE.Material }) {
  switch (c) {
    case "maquinaria":
      return { tarima: false, bulto: [{ w: 1.15, h: 0.95, d: 1.05, mat: mats.caja }], pisos: 2 } as const;
    case "muebles":
      return { tarima: false, bulto: [{ w: 0.95, h: 1.05, d: 1.0, mat: mats.playo }], pisos: 2 } as const;
    case "tecnologia":
      return { tarima: true, bulto: [{ w: 0.38, h: 0.3, d: 0.36, mat: mats.carton2 }], pisos: 6 } as const;
    case "ropa":
      return { tarima: true, bulto: [{ w: 0.58, h: 0.42, d: 0.48, mat: mats.carton }], pisos: 4 } as const;
    default:
      return { tarima: true, bulto: [{ w: 0.5, h: 0.4, d: 0.5, mat: mats.carton }], pisos: 4 } as const;
  }
}

function armarCarga(c: Carga, mats: Parameters<typeof cargaDe>[1]) {
  const g = new THREE.Group();
  const conf = cargaDe(c, mats);
  const b: Bulto = conf.bulto[0];
  const r = azar(c.length * 97 + 5);
  const x0 = -L / 2 + 0.2;
  const x1 = L / 2 - 0.32; // casi hasta las puertas, como se carga de verdad
  const piso = 0.175;
  const altoMax = H - 0.5;
  const geo = new RoundedBoxGeometry(1, 1, 1, 2, 0.02);
  const colocar = (mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, giro = 0) => {
    const me = new THREE.Mesh(geo, mat);
    me.scale.set(w, h, d);
    me.position.set(x, y + h / 2, z);
    me.rotation.y = giro;
    me.castShadow = me.receiveShadow = true;
    g.add(me);
  };
  if (conf.tarima) {
    // tarimas de 1.2 × 1.0 con cajas encima
    const tw = 1.2;
    const td = 1.0;
    for (let x = x0 + tw / 2; x + tw / 2 <= x1; x += tw + 0.04) {
      for (const z of [-0.55, 0.55]) {
        colocar(mats.tarima, tw, 0.14, td, x, piso, z);
        const nx = Math.floor(tw / b.w);
        const nz = Math.floor(td / b.d);
        const pisos = Math.min(conf.pisos, Math.floor((altoMax - 0.14) / b.h));
        const alto = pisos - (r() < 0.35 ? 1 : 0);
        for (let k = 0; k < alto; k++)
          for (let i = 0; i < nx; i++)
            for (let j = 0; j < nz; j++) {
              const jit = (r() - 0.5) * 0.015;
              colocar(
                b.mat,
                b.w - 0.012,
                b.h - 0.006,
                b.d - 0.012,
                x - tw / 2 + b.w * (i + 0.5) + jit,
                piso + 0.14 + k * b.h,
                z - td / 2 + b.d * (j + 0.5),
                jit,
              );
            }
      }
    }
  } else {
    for (let x = x0 + b.w / 2; x + b.w / 2 <= x1; x += b.w + 0.06)
      for (const z of [-0.58, 0.58])
        for (let k = 0; k < conf.pisos; k++) {
          if (k === 1 && r() < 0.3) continue;
          colocar(b.mat, b.w, b.h, b.d, x, piso + k * (b.h + 0.02), z, (r() - 0.5) * 0.03);
          if (b.mat === mats.caja) {
            // patines de la caja de madera
            colocar(mats.tarima, b.w, 0.06, 0.1, x, piso + k * (b.h + 0.02) - 0.001, z - b.d / 2 + 0.12);
          }
        }
  }
  return g;
}

/* ───────────── Grúa: solo el spreader y sus cables (la grúa queda fuera de cuadro) ───────────── */

function spreader(m: Mats) {
  const g = new THREE.Group();
  const amarillo = new THREE.MeshPhysicalMaterial({ color: "#C99B3E", roughness: 0.5, metalness: 0.25, clearcoat: 0.3 });
  const gris = new THREE.MeshStandardMaterial({ color: "#3A3E42", roughness: 0.5, metalness: 0.55 });
  // viga central telescópica y vigas de los extremos
  g.add(caja(L - 0.5, 0.42, 0.56, amarillo, 0, 0.36, 0));
  g.add(caja(L - 1.6, 0.3, 0.46, amarillo, 0, 0.36, 0));
  for (const s of [-1, 1]) {
    g.add(caja(0.42, 0.38, W + 0.02, amarillo, s * (L / 2 - 0.22), 0.34, 0));
    // cantoneras guía que abrazan las esquinas
    for (const z of [-1, 1]) {
      const guia = caja(0.05, 0.42, 0.3, amarillo, s * (L / 2 + 0.03), 0.0, z * (W / 2 - 0.15));
      guia.rotation.z = s * -0.12;
      g.add(guia);
      g.add(cilindro(0.035, 0.12, gris, s * (L / 2 - 0.089), 0.11, z * (W / 2 - 0.081)));
    }
  }
  // cabezal con poleas
  g.add(caja(1.2, 0.45, 1.0, gris, 0, 0.78, 0));
  for (const x of [-0.45, 0.45]) {
    const polea = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 24), gris);
    polea.rotation.x = Math.PI / 2;
    polea.position.set(x, 1.05, 0);
    g.add(polea);
  }
  const cable = new THREE.MeshStandardMaterial({ color: "#1C1E20", roughness: 0.35, metalness: 0.85 });
  for (const x of [-0.6, -0.3, 0.3, 0.6]) g.add(cilindro(0.02, 40, cable, x, 1.3 + 20, (x > 0 ? 1 : -1) * 0.12));
  void m;
  return g;
}

/* ───────────── Cámara por tramos ───────────── */

type Vista = { tx: number; ty: number; tz: number; az: number; el: number; r: number; ancho: number };

// az en grados desde +x hacia +z; ancho = lo que debe caber a lo ancho (m).
const A: Vista = { tx: 0.9, ty: 1.3, tz: 0, az: 30, el: 8, r: 0, ancho: 6.2 };
const B: Vista = { tx: L / 2 - 1.2, ty: 1.3, tz: 0, az: 14, el: 5, r: 0, ancho: 5.1 };
const C: Vista = { tx: 0.2, ty: 1.45, tz: 0, az: 60, el: 9, r: 0, ancho: 7.8 };
const D: Vista = { tx: 0, ty: 1.9, tz: 0, az: 66, el: 6, r: 0, ancho: 9.0 };

function mezclarVista(a: Vista, b: Vista, k: number): Vista {
  return {
    tx: mezcla(a.tx, b.tx, k),
    ty: mezcla(a.ty, b.ty, k),
    tz: mezcla(a.tz, b.tz, k),
    az: mezcla(a.az, b.az, k),
    el: mezcla(a.el, b.el, k),
    r: 0,
    ancho: mezcla(a.ancho, b.ancho, k),
  };
}

/** Lo que pasa en cada tramo, según el avance t al bajar. */
export function tramos(t: number) {
  return {
    abreScroll: suave(tramo(t, 0.1, 0.3)),
    adentro: suave(tramo(t, 0.3, 0.44)),
    cierra: suave(tramo(t, 0.46, 0.56)),
    aLado: suave(tramo(t, 0.48, 0.64)),
    baja: suave(tramo(t, 0.64, 0.76)),
    sube: suave(tramo(t, 0.8, 1)),
  };
}

export function crearEscena(canvas: HTMLCanvasElement, inicial: EstadoToma, alDibujar?: () => void): Escena {
  const estado: EstadoToma = { ...inicial };
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(FONDO, 1);

  const scene = new THREE.Scene();
  scene.background = FONDO;
  scene.fog = new THREE.Fog(FONDO, 45, 120);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.9;

  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 200);

  scene.add(new THREE.HemisphereLight("#fffaf0", "#b9ae96", 0.45));
  const sol = new THREE.DirectionalLight("#fff1dc", 3.2);
  sol.castShadow = true;
  const movil = Math.min(window.innerWidth, window.innerHeight) < 700;
  sol.shadow.mapSize.set(movil ? 1024 : 2048, movil ? 1024 : 2048);
  sol.shadow.camera.near = 1;
  sol.shadow.camera.far = 60;
  const sc = sol.shadow.camera;
  sc.left = -12;
  sc.right = 12;
  sc.top = 12;
  sc.bottom = -12;
  sol.shadow.bias = -0.0004;
  sol.shadow.normalBias = 0.02;
  sol.shadow.radius = 5;
  sol.shadow.blurSamples = 12;
  scene.add(sol, sol.target);
  // luz suave que entra por la puerta para ver la carga
  const puertaLuz = new THREE.SpotLight("#fff6ea", 0, 14, Math.PI / 5, 0.8, 1.2);
  puertaLuz.position.set(L / 2 + 3.5, 1.9, 0.6);
  puertaLuz.target.position.set(-L / 2, 0.8, 0);
  scene.add(puertaLuz, puertaLuz.target);

  // piso
  // piso invisible: solo recibe sombra, así el contenedor queda sobre fondo limpio
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.ShadowMaterial({ color: "#3a2e20", opacity: 0.16 }));
  suelo.rotation.x = -Math.PI / 2;
  suelo.receiveShadow = true;
  scene.add(suelo);

  // sombra de contacto suave bajo el contenedor (oclusión del piso)
  const sombraTex = lienzo(
    256,
    128,
    (c) => {
      const g = c.createRadialGradient(128, 64, 10, 128, 64, 120);
      g.addColorStop(0, "rgba(0,0,0,0.55)");
      g.addColorStop(0.55, "rgba(0,0,0,0.28)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 128);
    },
    false,
  );
  const sombraMat = new THREE.MeshBasicMaterial({ map: sombraTex, transparent: true, depthWrite: false, opacity: 1 });
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.35, W * 1.9), sombraMat);
  sombra.rotation.x = -Math.PI / 2;
  sombra.position.y = 0.005;
  scene.add(sombra);

  const m = materiales();
  const { g: cont, izq, der } = contenedor(m);
  const carga = new THREE.Group();
  cont.add(carga);
  scene.add(cont);

  const matsCarga = {
    carton: new THREE.MeshStandardMaterial({ map: texturaCarton(), roughness: 0.85 }),
    carton2: new THREE.MeshStandardMaterial({ color: "#D9CDB8", map: texturaCarton(), roughness: 0.85 }),
    caja: new THREE.MeshStandardMaterial({ map: texturaCajaMadera(), roughness: 0.8 }),
    playo: new THREE.MeshPhysicalMaterial({ color: "#EDEBE5", map: texturaPlayo(), roughness: 0.3, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.2 }),
    tarima: new THREE.MeshStandardMaterial({ map: texturaMadera("#B58B5C", "#6B4A2A", 5), roughness: 0.85 }),
  };
  let cargaActual: Carga | null = null;
  const ponerCarga = (c: Carga) => {
    if (c === cargaActual) return;
    cargaActual = c;
    carga.clear();
    carga.add(armarCarga(c, matsCarga));
  };

  const spr = spreader(m);
  scene.add(spr);

  let w = 1;
  let h = 1;
  let pendiente = 0;

  const dibujar = () => {
    pendiente = 0;
    const tr = tramos(estado.t);
    const abre = Math.max(estado.abre, tr.abreScroll) * (1 - tr.cierra);
    const ang = abre * THREE.MathUtils.degToRad(158);
    izq.rotation.y = -ang;
    der.rotation.y = ang;
    puertaLuz.intensity = 14 * abre;

    // cámara
    let v = A;
    if (estado.t < 0.46) v = mezclarVista(A, B, tr.adentro);
    else if (tr.baja === 0) v = mezclarVista(B, C, tr.aLado);
    else v = mezclarVista(C, D, tr.baja);
    const subeY = tr.sube * 7.5;
    cont.position.y = subeY;
    sombraMat.opacity = clamp(1 - subeY / 1.4);
    (suelo.material as THREE.ShadowMaterial).opacity = 0.16 * clamp(1 - subeY / 2.2);
    sombra.scale.setScalar(1 + subeY * 0.08);
    // la cámara acompaña la subida a medias: se siente el tirón de la grúa
    const ty = v.ty + subeY * 0.88;
    const aspect = w / h;
    const fov = cam.fov * (Math.PI / 180);
    const hfov = 2 * Math.atan(Math.tan(fov / 2) * aspect);
    // en pantalla ancha el texto va arriba a la izquierda: el contenedor queda más lejos y abajo a la derecha
    const r = Math.max(v.ancho / 2 / Math.tan(hfov / 2), 4.2 / 2 / Math.tan(fov / 2)) * (aspect > 1 ? 1.42 : 1.08);
    const az = THREE.MathUtils.degToRad(v.az);
    const el = THREE.MathUtils.degToRad(v.el + tr.sube * 6);
    cam.position.set(v.tx + r * Math.cos(el) * Math.cos(az), ty + r * Math.sin(el), v.tz + r * Math.cos(el) * Math.sin(az));
    cam.lookAt(v.tx, ty, v.tz);

    // spreader: baja desde fuera de cuadro y se engancha
    const arriba = H + 14;
    const enganche = H;
    spr.position.set(0, mezcla(arriba, enganche, tr.baja) + subeY, 0);
    spr.visible = tr.baja > 0;

    sol.position.set(-9, 13 + subeY, 7);
    sol.target.position.set(0, subeY * 0.5, 0);

    renderer.render(scene, cam);
    alDibujar?.();
  };
  const pedir = () => {
    if (!pendiente) pendiente = requestAnimationFrame(dibujar);
  };

  const medir = () => {
    const r = canvas.getBoundingClientRect();
    w = Math.max(1, r.width);
    h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov = w / h < 0.8 ? 38 : 30;
    if (w / h > 1) cam.setViewOffset(w, h, -w * 0.11, -h * 0.09, w, h);
    else cam.clearViewOffset();
    cam.updateProjectionMatrix();
    pedir();
  };
  const ro = new ResizeObserver(medir);
  ro.observe(canvas);
  ponerCarga(estado.carga);
  medir();

  const v3 = new THREE.Vector3();
  return {
    set(e) {
      Object.assign(estado, e);
      if (e.carga) ponerCarga(e.carga);
      pedir();
    },
    boca() {
      v3.set(L / 2 - 0.4, cont.position.y + 1.2, 0).project(cam);
      return { x: ((v3.x + 1) / 2) * w, y: ((1 - v3.y) / 2) * h, visible: v3.z < 1 };
    },
    dispose() {
      cancelAnimationFrame(pendiente);
      ro.disconnect();
      scene.traverse((o) => {
        const me = o as THREE.Mesh;
        if (me.geometry) me.geometry.dispose();
      });
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
