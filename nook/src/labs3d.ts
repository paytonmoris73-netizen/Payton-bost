/**
 * Coconut 3D Learning Lab — curated interactive 3D scenes (real Three.js
 * geometry, not static images or screenshots). Each scene is built from a
 * small set of real, well-established facts (geometry formulas, solar-system
 * ordering/relative sizing, cell organelle functions) — schematic, not to
 * scale, and labeled as such where distances/sizes are simplified for
 * legibility rather than claimed as precise measurements.
 */
import * as THREE from "three";
import type { Subject } from "./types";

export interface Lab3DHotspot {
  id: string;
  label: string;
  description: string;
  position: [number, number, number];
}

export interface Lab3DObject {
  id: string;
  label: string;
  build: () => THREE.Object3D;
  hotspots?: Lab3DHotspot[];
  autoRotateSpeed?: number;
}

export interface Lab3DScene {
  id: string;
  title: string;
  subjectId: Subject["id"] | null;
  emoji: string;
  blurb: string;
  note: string; // honest disclosure of what's simplified/schematic
  objects: Lab3DObject[];
}

const INK = 0x5b4636;
const ACCENT = 0xc9873a;

function labelSprite(text: string): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "rgba(250, 240, 224, 0.92)";
  ctx.roundRect?.(0, 0, 256, 64, 14);
  ctx.fill();
  ctx.fillStyle = "#3a2c22";
  ctx.font = "bold 28px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 128, 32);
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.6, 0.4, 1);
  return sprite;
}

function hotspotMarker(id: string): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), new THREE.MeshBasicMaterial({ color: ACCENT }));
  mesh.userData.hotspotId = id;
  return mesh;
}

// --- Scene 1: Geometry solids -------------------------------------------------

function geometrySolids(): Lab3DObject[] {
  const solids: { id: string; label: string; geo: THREE.BufferGeometry; formula: string; x: number }[] = [
    { id: "cube", label: "Cube", geo: new THREE.BoxGeometry(1.3, 1.3, 1.3), formula: "Volume = s³ · Surface area = 6s²", x: -4.5 },
    { id: "sphere", label: "Sphere", geo: new THREE.SphereGeometry(0.85, 32, 24), formula: "Volume = (4/3)πr³ · Surface area = 4πr²", x: -1.5 },
    { id: "cylinder", label: "Cylinder", geo: new THREE.CylinderGeometry(0.7, 0.7, 1.4, 32), formula: "Volume = πr²h · Surface area = 2πr² + 2πrh", x: 1.5 },
    { id: "cone", label: "Cone", geo: new THREE.ConeGeometry(0.8, 1.5, 32), formula: "Volume = (1/3)πr²h", x: 4.5 },
  ];
  return solids.map((s) => ({
    id: s.id,
    label: s.label,
    autoRotateSpeed: 0.4,
    hotspots: [{ id: s.id, label: s.label, description: s.formula, position: [0, 1.1, 0] }],
    build: () => {
      const group = new THREE.Group();
      group.position.x = s.x;
      const mesh = new THREE.Mesh(s.geo, new THREE.MeshStandardMaterial({ color: ACCENT, roughness: 0.45, metalness: 0.05 }));
      const wire = new THREE.LineSegments(new THREE.EdgesGeometry(s.geo), new THREE.LineBasicMaterial({ color: INK }));
      const marker = hotspotMarker(s.id);
      marker.position.set(0, 1.1, 0);
      const label = labelSprite(s.label);
      label.position.set(0, -1.1, 0);
      group.add(mesh, wire, marker, label);
      return group;
    },
  }));
}

// --- Scene 2: Solar system (schematic — not to scale) -------------------------

const PLANETS: { id: string; label: string; color: number; radius: number; orbitRadius: number; fact: string }[] = [
  { id: "mercury", label: "Mercury", color: 0x9c9c9c, radius: 0.18, orbitRadius: 1.8, fact: "Closest planet to the Sun; no atmosphere to retain heat, so temperatures swing enormously between day and night." },
  { id: "venus", label: "Venus", color: 0xd9b36c, radius: 0.26, orbitRadius: 2.6, fact: "Hottest planet in the solar system — a thick CO₂ atmosphere traps heat via a runaway greenhouse effect." },
  { id: "earth", label: "Earth", color: 0x3f7fbf, radius: 0.28, orbitRadius: 3.5, fact: "The only known planet with liquid surface water and life." },
  { id: "mars", label: "Mars", color: 0xb5542c, radius: 0.22, orbitRadius: 4.4, fact: "Known as the Red Planet from iron-oxide (rust) dust; home to the largest volcano in the solar system, Olympus Mons." },
  { id: "jupiter", label: "Jupiter", color: 0xd9a066, radius: 0.65, orbitRadius: 6.0, fact: "The largest planet — a gas giant with a Great Red Spot storm that has raged for centuries." },
  { id: "saturn", label: "Saturn", color: 0xe0c893, radius: 0.55, orbitRadius: 7.6, fact: "Famous for its wide, bright ring system made of ice and rock particles." },
];

function solarSystem(): Lab3DObject[] {
  const objects: Lab3DObject[] = [
    {
      id: "sun",
      label: "Sun",
      hotspots: [{ id: "sun", label: "Sun", description: "The star at the center of our solar system — a massive ball of hydrogen and helium undergoing nuclear fusion.", position: [0, 1, 0] }],
      build: () => {
        const group = new THREE.Group();
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.9, 32, 24), new THREE.MeshStandardMaterial({ color: 0xf2a53c, emissive: 0xf2a53c, emissiveIntensity: 0.6 }));
        const marker = hotspotMarker("sun");
        marker.position.set(0, 1, 0);
        group.add(mesh, marker);
        return group;
      },
    },
  ];
  for (const p of PLANETS) {
    objects.push({
      id: p.id,
      label: p.label,
      autoRotateSpeed: 0.6,
      hotspots: [{ id: p.id, label: p.label, description: p.fact, position: [0, p.radius + 0.25, 0] }],
      build: () => {
        const group = new THREE.Group();
        group.position.x = p.orbitRadius;
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(p.radius, 24, 18), new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.6 }));
        const marker = hotspotMarker(p.id);
        marker.position.set(0, p.radius + 0.25, 0);
        const ringGeo = new THREE.RingGeometry(p.orbitRadius - 0.015, p.orbitRadius + 0.015, 64);
        ringGeo.rotateX(-Math.PI / 2);
        const orbitRing = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.15, side: THREE.DoubleSide }));
        group.add(mesh, marker);
        group.userData.orbitRing = orbitRing;
        return group;
      },
    });
  }
  return objects;
}

// --- Scene 3: Animal cell structure -------------------------------------------

const ORGANELLES: { id: string; label: string; color: number; radius: number; pos: [number, number, number]; fact: string }[] = [
  { id: "nucleus", label: "Nucleus", color: 0x6b5aa8, radius: 0.55, pos: [0, 0, 0], fact: "Contains the cell's DNA and controls its activities — often called the cell's control center." },
  { id: "mitochondria", label: "Mitochondria", color: 0xb5542c, radius: 0.22, pos: [1.1, 0.5, 0.3], fact: "The powerhouse of the cell — produces ATP (energy) through cellular respiration." },
  { id: "ribosome", label: "Ribosomes", color: 0x3f7fbf, radius: 0.1, pos: [-1.0, -0.6, 0.6], fact: "The site of protein synthesis — translate messenger RNA into proteins." },
  { id: "membrane", label: "Cell membrane", color: 0xc9873a, radius: 2.0, pos: [0, 0, 0], fact: "Regulates what enters and exits the cell, maintaining homeostasis." },
];

function cellStructure(): Lab3DObject[] {
  return ORGANELLES.map((o) => ({
    id: o.id,
    label: o.label,
    hotspots: [{ id: o.id, label: o.label, description: o.fact, position: o.id === "membrane" ? [0, 2.1, 0] : [0, o.radius + 0.15, 0] }],
    build: () => {
      const group = new THREE.Group();
      group.position.set(...o.pos);
      const isMembrane = o.id === "membrane";
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(o.radius, isMembrane ? 32 : 20, isMembrane ? 24 : 16),
        new THREE.MeshStandardMaterial({ color: o.color, transparent: isMembrane, opacity: isMembrane ? 0.18 : 1, roughness: 0.5 }),
      );
      const marker = hotspotMarker(o.id);
      marker.position.set(0, o.id === "membrane" ? 2.1 : o.radius + 0.15, 0);
      group.add(mesh, marker);
      return group;
    },
  }));
}

export const LAB_SCENES: Lab3DScene[] = [
  {
    id: "geometry-solids",
    title: "Geometry Solids",
    subjectId: "math",
    emoji: "📐",
    blurb: "Rotate, zoom, and tap each solid to see its volume and surface-area formulas.",
    note: "Shapes are drawn at a shared scale for comparison, not to any real-world size.",
    objects: geometrySolids(),
  },
  {
    id: "solar-system",
    title: "Solar System",
    subjectId: "physics",
    emoji: "🪐",
    blurb: "Explore the Sun and the six innermost/largest planets — tap any body for a quick fact.",
    note: "Schematic model: planet sizes and orbital distances are simplified for legibility, not to scale.",
    objects: solarSystem(),
  },
  {
    id: "cell-structure",
    title: "Animal Cell",
    subjectId: "biology",
    emoji: "🧬",
    blurb: "A labeled 3D animal cell — tap each organelle to learn what it does.",
    note: "A simplified animal cell showing four key structures, not every organelle.",
    objects: cellStructure(),
  },
];
