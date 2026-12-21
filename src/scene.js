import * as THREE from "three";

// ==================================================
// STOCK VIDEOS 3D STUDIO - SEASONAL COLLECTION
// 10 concepts | Clay 3D | Papercut 3D
// ==================================================

const params = new URLSearchParams(location.search);

const ENGINE = params.get("engine") || "clay";
const CONCEPT = params.get("concept") ||
  (ENGINE === "papercut" ? "lantern-town" : "moonlit-village");

const W = Number(params.get("width") || 3840);
const H = Number(params.get("height") || 2160);
const DURATION = 10;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#10172c");
scene.fog = new THREE.Fog("#10172c", 15, 38);

const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 100);
camera.position.set(8, 7, 12);


const canvas = document.querySelector("#stage");

if (!canvas) {
  throw new Error("Canvas #stage not found in index.html");
}

const renderer = new THREE.WebGLRenderer({
  canvas: canvas,
  antialias: true,
  alpha: false,
  powerPreference: "high-performance"
});

renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

canvas.style.width = "100%";
canvas.style.height = "100%";
canvas.style.display = "block";

document.body.style.margin = "0";
document.body.style.overflow = "hidden";


// --------------------------------------------------
// LIGHTING
// --------------------------------------------------

scene.add(new THREE.HemisphereLight("#d8e7ff", "#55402c", 2.1));

const moonLight = new THREE.DirectionalLight("#dce8ff", 3.2);
moonLight.position.set(-7, 12, 8);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(2048, 2048);
scene.add(moonLight);

const warmLight = new THREE.PointLight("#ffad55", 95, 22, 2);
warmLight.position.set(2, 5, 3);
scene.add(warmLight);

const fillLight = new THREE.PointLight("#6a8dff", 55, 20, 2);
fillLight.position.set(-7, 4, -5);
scene.add(fillLight);

// --------------------------------------------------
// MATERIALS
// --------------------------------------------------

const clay = ENGINE === "clay";

function mat(color, roughness = 0.8, metalness = 0) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: clay ? roughness : 0.95,
    metalness: clay ? metalness : 0,
    flatShading: !clay
  });
}

const green = mat("#557b4a");
const darkGreen = mat("#294c3b");
const lightGreen = mat("#91a96a");
const red = mat("#b92e32");
const gold = mat("#e9b84c", 0.35);
const cream = mat("#f3d9a4");
const brown = mat("#805039");
const blue = mat("#416b91");
const pink = mat("#dc8290");
const white = mat("#fff0d5");
const black = mat("#252a38");
const waterMat = new THREE.MeshStandardMaterial({
  color: "#4b9bb0",
  roughness: 0.25,
  metalness: 0.15
});

// --------------------------------------------------
// OBJECT HELPERS
// --------------------------------------------------

const animated = [];
const floating = [];
const rotating = [];

function addMesh(geometry, material, x, y, z, parent = scene) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function box(x, y, z, sx, sy, sz, material, parent = scene) {
  return addMesh(
    new THREE.BoxGeometry(sx, sy, sz),
    material, x, y, z, parent
  );
}

function sphere(x, y, z, r, material, parent = scene) {
  return addMesh(
    new THREE.SphereGeometry(r, clay ? 24 : 8, clay ? 16 : 5),
    material, x, y, z, parent
  );
}

function cylinder(x, y, z, rt, rb, h, material, parent = scene) {
  return addMesh(
    new THREE.CylinderGeometry(rt, rb, h, clay ? 20 : 8),
    material, x, y, z, parent
  );
}

function cone(x, y, z, r, h, material, parent = scene) {
  return addMesh(
    new THREE.ConeGeometry(r, h, clay ? 20 : 8),
    material, x, y, z, parent
  );
}

function group(x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  scene.add(g);
  return g;
}

// --------------------------------------------------
// MINIATURE LANDSCAPE
// --------------------------------------------------

const island = cylinder(0, -0.55, 0, 5.2, 5.7, 1.1, green);
island.scale.z = 0.78;

const islandTop = cylinder(0, -0.02, 0, 5.1, 5.1, 0.12, lightGreen);
islandTop.scale.z = 0.78;

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(4.9, 64),
  green
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = 0.06;
ground.scale.set(1, 0.78, 1);
ground.receiveShadow = true;
scene.add(ground);

// Small stones and grass
for (let i = 0; i < 42; i++) {
  const a = i * 2.399;
  const r = 1.4 + (i % 7) * 0.48;
  const x = Math.cos(a) * r;
  const z = Math.sin(a) * r * 0.72;

  const stone = sphere(
    x, 0.12, z,
    0.06 + (i % 3) * 0.025,
    i % 2 ? cream : darkGreen
  );
  stone.scale.set(1.5, 0.5, 1);
}

// --------------------------------------------------
// TREES
// --------------------------------------------------

function makeTree(x, z, size = 1) {
  const g = group(x, 0, z);
  const trunk = cylinder(0, 0.55 * size, 0, 0.13 * size,
    0.17 * size, 1.1 * size, brown, g);

  const crown = sphere(0, 1.45 * size, 0,
    0.65 * size, darkGreen, g);
  crown.scale.set(1, 1.12, 0.9);

  sphere(-0.35 * size, 1.35 * size, 0.05,
    0.35 * size, green, g);
  sphere(0.35 * size, 1.42 * size, -0.04,
    0.36 * size, lightGreen, g);

  animated.push({
    object: g,
    type: "sway",
    amount: 0.055 + size * 0.012
  });

  return g;
}

for (let i = 0; i < 13; i++) {
  const a = i * Math.PI * 2 / 13;
  const r = 3.7 + (i % 2) * 0.35;
  makeTree(Math.cos(a) * r, Math.sin(a) * r * 0.72,
    0.75 + (i % 3) * 0.13);
}

// --------------------------------------------------
// HOUSES
// --------------------------------------------------

function makeHouse(x, z, color = cream, scale = 1) {
  const g = group(x, 0, z);

  box(0, 0.65 * scale, 0,
    1.35 * scale, 1.3 * scale, 1.1 * scale,
    color, g);

  const roof = cone(0, 1.75 * scale, 0,
    1.15 * scale, 1.0 * scale, red, g);
  roof.scale.z = 0.75;

  box(0, 0.43 * scale, 0.56 * scale,
    0.32 * scale, 0.55 * scale, 0.06,
    brown, g);

  for (const dx of [-0.42, 0.42]) {
    box(dx * scale, 0.85 * scale, 0.57 * scale,
      0.23 * scale, 0.27 * scale, 0.05,
      gold, g);
  }

  const lamp = new THREE.PointLight("#ffbd63", 4, 4);
  lamp.position.set(0, 1.1 * scale, 0.8 * scale);
  g.add(lamp);

  return g;
}

makeHouse(-1.7, -1.2, cream, 1.05);
makeHouse(1.6, -1.5, pink, 0.85);
makeHouse(0.2, 2.1, white, 0.72);

// --------------------------------------------------
// MOSQUE
// --------------------------------------------------

function makeMosque() {
  const g = group(0, 0, -0.9);

  box(0, 0.9, 0, 2.0, 1.8, 1.6, cream, g);

  const dome = sphere(0, 2.0, 0, 0.85, green, g);
  dome.scale.set(1.15, 0.75, 1);

  cylinder(-0.95, 1.55, 0, 0.18, 0.23, 2.6, cream, g);
  cylinder(0.95, 1.55, 0, 0.18, 0.23, 2.6, cream, g);

  cone(-0.95, 2.95, 0, 0.24, 0.5, gold, g);
  cone(0.95, 2.95, 0, 0.24, 0.5, gold, g);
  cone(0, 2.85, 0, 0.14, 0.45, gold, g);

  for (const x of [-0.55, 0, 0.55]) {
    box(x, 0.9, 0.83, 0.25, 0.55, 0.08, blue, g);
  }

  return g;
}

// --------------------------------------------------
// LANTERNS
// --------------------------------------------------

function makeLantern(x, y, z, color = red, size = 0.5) {
  const g = group(x, y, z);

  cylinder(0, 0, 0, size * 0.55, size * 0.55,
    size * 1.1, color, g);

  sphere(0, size * 0.55, 0, size * 0.48, color, g);
  sphere(0, -size * 0.55, 0, size * 0.48, color, g);

  cylinder(0, size * 0.68, 0,
    size * 0.16, size * 0.16, 0.1, gold, g);

  cylinder(0, -size * 0.8, 0,
    size * 0.035, size * 0.035, size * 0.45, gold, g);

  const light = new THREE.PointLight("#ff9d45", 5, 4);
  g.add(light);

  animated.push({
    object: g,
    type: "swing",
    amount: 0.16
  });

  floating.push(g);
  return g;
}

// --------------------------------------------------
// FLOWERS
// --------------------------------------------------

function makeFlower(x, z, color = pink) {
  const g = group(x, 0, z);

  cylinder(0, 0.18, 0, 0.035, 0.035, 0.36, green, g);

  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5;
    sphere(Math.cos(a) * 0.12, 0.42,
      Math.sin(a) * 0.12, 0.11, color, g);
  }

  sphere(0, 0.42, 0, 0.09, gold, g);

  animated.push({
    object: g,
    type: "sway",
    amount: 0.12
  });

  return g;
}

for (let i = 0; i < 18; i++) {
  const a = i * 2.4;
  const r = 2.6 + (i % 3) * 0.25;
  makeFlower(Math.cos(a) * r, Math.sin(a) * r * 0.7,
    i % 2 ? pink : gold);
}

// --------------------------------------------------
// WATER POND
// --------------------------------------------------

const pond = addMesh(
  new THREE.CircleGeometry(1.05, 48),
  waterMat,
  1.0, 0.1, 0.7
);
pond.rotation.x = -Math.PI / 2;
pond.scale.set(1.1, 0.7, 1);

// --------------------------------------------------
// FESTIVAL TABLE
// --------------------------------------------------

function makeFood(x, z) {
  const g = group(x, 0.1, z);

  cylinder(0, 0.75, 0, 0.9, 0.9, 0.15, brown, g);
  cylinder(0, 0.38, 0, 0.12, 0.16, 0.7, brown, g);

  for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7;
    sphere(Math.cos(a) * 0.48, 0.91,
      Math.sin(a) * 0.48, 0.19,
      i % 2 ? cream : gold, g);
  }

  sphere(0, 0.96, 0, 0.22, red, g);
  return g;
}

// --------------------------------------------------
// DRAGON
// --------------------------------------------------

const dragonParts = [];

function makeDragon() {
  const dragon = group(0, 1.5, 0);

  const body = [];
  for (let i = 0; i < 13; i++) {
    const part = sphere(
      (i - 6) * 0.32,
      Math.sin(i * 0.5) * 0.3,
      0,
      0.3,
      i % 2 ? gold : red,
      dragon
    );
    body.push(part);
  }

  const head = group(2.4, 0.1, 0);
  sphere(0, 0, 0, 0.48, red, head);
  sphere(0.2, 0.22, 0.25, 0.12, white, head);
  sphere(0.2, 0.22, -0.25, 0.12, white, head);
  cone(0.55, 0.05, 0, 0.22, 0.6, gold, head);
  dragon.add(head);

  dragonParts.push({ dragon, body, head });
  return dragon;
}

// --------------------------------------------------
// LION DANCE
// --------------------------------------------------

function makeLion(x, z) {
  const g = group(x, 0, z);

  sphere(0, 1.0, 0, 0.72, red, g);
  sphere(0, 1.4, 0.45, 0.43, gold, g);
  sphere(-0.25, 1.5, 0.78, 0.15, white, g);
  sphere(0.25, 1.5, 0.78, 0.15, white, g);
  sphere(0, 1.2, 0.85, 0.18, black, g);

  for (const dx of [-0.42, 0.42]) {
    cylinder(dx, 0.3, 0, 0.15, 0.15, 0.55, red, g);
  }

  animated.push({
    object: g,
    type: "bounce",
    amount: 0.25
  });

  return g;
}

// --------------------------------------------------
// FIREWORKS
// --------------------------------------------------

const fireworks = [];

function makeFirework(x, y, z, color) {
  const g = group(x, y, z);

  for (let i = 0; i < 20; i++) {
    const a = i * Math.PI * 2 / 20;
    const ray = sphere(
      Math.cos(a) * 0.7,
      Math.sin(a) * 0.7,
      0,
      0.055,
      color,
      g
    );
    ray.scale.set(1, 1, 1);
  }

  g.scale.setScalar(0.01);
  fireworks.push(g);
  return g;
}

makeFirework(-3, 5, -3, gold);
makeFirework(3, 5.5, -4, red);
makeFirework(0, 6.5, -5, white);

// --------------------------------------------------
// MOON AND STARS
// --------------------------------------------------

const moon = sphere(-3.4, 6.3, -5, 1.0, gold);
moon.scale.set(1, 1, 0.2);

for (let i = 0; i < 65; i++) {
  const x = (Math.random() - 0.5) * 24;
  const y = 3 + Math.random() * 8;
  const z = -7 - Math.random() * 5;
  const star = sphere(x, y, z, 0.035, white);

  animated.push({
    object: star,
    type: "twinkle",
    amount: 0.5
  });
}

// --------------------------------------------------
// CONCEPT-SPECIFIC OBJECTS
// --------------------------------------------------

function addConcept() {
  switch (CONCEPT) {

    case "moonlit-village":
      makeMosque();
      for (let i = 0; i < 9; i++) {
        makeLantern(
          Math.cos(i * 0.7) * 3,
          2.8 + (i % 3) * 0.5,
          Math.sin(i * 0.7) * 2,
          red, 0.35
        );
      }
      break;

    case "iftar-dinner":
      makeFood(0, 0);
      makeFood(-2, 1);
      makeFood(2, 1);
      for (let i = 0; i < 8; i++) {
        makeLantern(Math.cos(i) * 2.5, 2.7,
          Math.sin(i) * 2.5, gold, 0.28);
      }
      break;

    case "ramadan-market":
      for (let i = 0; i < 5; i++) {
        const x = -3.2 + i * 1.6;
        const stall = group(x, 0, -1.2);
        box(0, 1, 0, 1.2, 1.3, 1, cream, stall);
        box(0, 1.8, 0, 1.5, 0.16, 1.3, red, stall);
        makeLantern(x, 2.7, -0.8, gold, 0.3);
      }
      break;

    case "eid-town":
      makeMosque();
      makeLantern(-2, 3, 1, gold, 0.45);
      makeLantern(2, 3, 1, red, 0.45);
      for (let i = 0; i < 6; i++) {
        box(-2.5 + i, 0.15, 2.5, 0.4, 0.25, 0.4,
          i % 2 ? green : red);
      }
      break;

    case "kindness-village":
      makeFood(-1, 0);
      makeFood(1, 0);
      for (let i = 0; i < 7; i++) {
        const person = group(
          -2.5 + i * 0.8, 0, 2
        );
        sphere(0, 1.1, 0, 0.22, cream, person);
        cylinder(0, 0.55, 0, 0.18, 0.24, 0.7,
          i % 2 ? blue : red, person);
        animated.push({
          object: person,
          type: "walk",
          amount: 0.12
        });
      }
      break;

    case "lantern-town":
      for (let i = 0; i < 18; i++) {
        makeLantern(
          Math.cos(i * 0.65) * 3.6,
          2.5 + (i % 4) * 0.45,
          Math.sin(i * 0.65) * 2.5,
          i % 2 ? red : gold,
          0.3
        );
      }
      break;

    case "dragon-festival":
      makeDragon();
      for (let i = 0; i < 8; i++) {
        makeLantern(-3 + i * 0.85, 3.2, 2, red, 0.3);
      }
      break;

    case "lion-celebration":
      makeLion(-1.5, 0);
      makeLion(1.5, 0);
      for (let i = 0; i < 5; i++) {
        const drum = cylinder(
          -3 + i * 1.5, 0.55, 2.5,
          0.35, 0.35, 0.55, red
        );
        drum.rotation.x = Math.PI / 2;
      }
      break;

    case "lunar-reunion":
      makeFood(0, 0);
      makeFood(-2, 0);
      makeFood(2, 0);
      for (let i = 0; i < 6; i++) {
        makeLantern(-2.5 + i, 3, -2,
          i % 2 ? red : gold, 0.3);
      }
      break;

    case "fireworks-city":
      makeMosque();
      for (let i = 0; i < 8; i++) {
        makeHouse(
          Math.cos(i * 0.8) * 3,
          Math.sin(i * 0.8) * 2.2,
          i % 2 ? red : cream,
          0.55
        );
      }
      break;

    default:
      makeMosque();
      makeLantern(0, 3, 1, red, 0.4);
  }
}

addConcept();

// --------------------------------------------------
// CAMERA AND CINEMATIC ANIMATION
// --------------------------------------------------

const lookTarget = new THREE.Vector3(0, 1.2, 0);

function smoothstep(x) {
  return x * x * (3 - 2 * x);
}

window.renderAt = function(time) {
  const phase = (time % DURATION) / DURATION;
  const angle = phase * Math.PI * 2;

  // Smooth, seamless camera orbit and dolly
  const orbit = angle;
  const radius = 12.4 + Math.sin(angle) * 0.5;

  camera.position.set(
    Math.cos(orbit) * radius,
    6.1 + Math.sin(angle * 2) * 0.35,
    Math.sin(orbit) * radius
  );

  camera.lookAt(lookTarget);

  // Object motion
  for (const item of animated) {
    const p = item.object;
    const a = angle;

    if (item.type === "sway") {
      p.rotation.z = Math.sin(a * 2) * item.amount;
      p.rotation.x = Math.cos(a * 2) * item.amount * 0.5;
    }

    if (item.type === "swing") {
      p.rotation.z = Math.sin(a) * item.amount;
      p.position.y += 0;
    }

    if (item.type === "bounce") {
      p.position.y = Math.abs(Math.sin(a * 2)) * item.amount;
      p.rotation.y = Math.sin(a) * 0.15;
    }

    if (item.type === "walk") {
      p.position.x += Math.sin(a * 2) * 0.001;
      p.position.y = Math.abs(Math.sin(a * 4)) * item.amount;
    }

    if (item.type === "twinkle") {
      const s = 0.7 + Math.sin(a * 3 + p.position.x) * 0.3;
      p.scale.setScalar(s);
    }
  }

  // Dragon body wave
  for (const d of dragonParts) {
    d.body.forEach((part, i) => {
      part.position.y =
        Math.sin(angle + i * 0.48) * 0.42;
      part.position.z =
        Math.cos(angle + i * 0.48) * 0.25;
    });

    d.head.rotation.y = Math.sin(angle) * 0.3;
  }

  // Fireworks pulse and burst
  fireworks.forEach((f, i) => {
    const local = (phase * 3 + i * 0.34) % 1;
    const burst = smoothstep(local);
    f.scale.setScalar(0.08 + burst * 1.5);
    f.rotation.z = angle * 0.3;
  });

  // Water shimmer
  pond.material.opacity = 0.82;
  pond.scale.y = 0.7 + Math.sin(angle * 2) * 0.025;

  // Gentle moving light
  warmLight.position.x = Math.sin(angle) * 3;
  warmLight.position.z = Math.cos(angle) * 3;

  renderer.render(scene, camera);
};

// --------------------------------------------------
// READY
// --------------------------------------------------

window.renderAt(0);
window.__READY = true;

console.log("3D STUDIO READY");
console.log("ENGINE:", ENGINE);
console.log("CONCEPT:", CONCEPT);
console.log("RESOLUTION:", W, "x", H);
