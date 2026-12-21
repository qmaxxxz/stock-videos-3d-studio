
import * as THREE from "three";

const params = new URLSearchParams(location.search);

const ENGINE = params.get("engine") || "clay";
const WIDTH = Number(params.get("width") || 3840);
const HEIGHT = Number(params.get("height") || 2160);

if (!["clay", "papercut"].includes(ENGINE)) {
  throw new Error("Unknown engine: " + ENGINE);
}

// --------------------------------------------------
// RENDERER
// --------------------------------------------------

const canvas = document.getElementById("stage");

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  powerPreference: "high-performance"
});

renderer.setPixelRatio(1);
renderer.setSize(WIDTH, HEIGHT, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;

// --------------------------------------------------
// SCENE
// --------------------------------------------------

const scene = new THREE.Scene();

scene.background = new THREE.Color(
  ENGINE === "clay" ? "#b9dce5" : "#d7e9ec"
);

scene.fog = new THREE.Fog(
  scene.background,
  23,
  48
);

const camera = new THREE.PerspectiveCamera(
  ENGINE === "clay" ? 38 : 34,
  WIDTH / HEIGHT,
  0.1,
  100
);

if (ENGINE === "clay") {
  camera.position.set(10, 9, 17);
  camera.lookAt(0, 1.1, 0);
} else {
  camera.position.set(0, 2.5, 23);
  camera.lookAt(0, 0, 0);
}

// --------------------------------------------------
// LIGHTING
// --------------------------------------------------

const hemisphere = new THREE.HemisphereLight(
  0xe7f5ff,
  0x80614a,
  2.0
);

scene.add(hemisphere);

const keyLight = new THREE.DirectionalLight(
  0xffedce,
  3.2
);

keyLight.position.set(-7, 12, 9);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -15;
keyLight.shadow.camera.right = 15;
keyLight.shadow.camera.top = 15;
keyLight.shadow.camera.bottom = -15;
keyLight.shadow.normalBias = 0.035;

scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(
  0xb9dcff,
  1.1
);

fillLight.position.set(8, 5, -8);
scene.add(fillLight);

// --------------------------------------------------
// MATERIALS
// --------------------------------------------------

function clayMaterial(color, roughness = 0.83) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0
  });
}

function paperMaterial(color) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.96,
    metalness: 0
  });
}

const clay = {
  ground: clayMaterial("#8dbd78"),
  grass: clayMaterial("#a5ca83"),
  darkGrass: clayMaterial("#668d57"),
  trunk: clayMaterial("#95634a"),
  leaf1: clayMaterial("#4c9767"),
  leaf2: clayMaterial("#70b77a"),
  leaf3: clayMaterial("#b3c879"),
  roof: clayMaterial("#d77958"),
  wall: clayMaterial("#f2d5a0"),
  window: clayMaterial("#91cbd2"),
  door: clayMaterial("#9a674c"),
  stone: clayMaterial("#c9c2a9"),
  water: new THREE.MeshPhysicalMaterial({
    color: "#67bdce",
    roughness: 0.24,
    metalness: 0,
    clearcoat: 0.5
  })
};

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function addMesh(geometry, material, position, parent = scene) {
  const mesh = new THREE.Mesh(geometry, material);

  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  parent.add(mesh);
  return mesh;
}

function sphere(parent, material, x, y, z, sx, sy, sz) {
  const mesh = addMesh(
    new THREE.SphereGeometry(1, 28, 20),
    material,
    [x, y, z],
    parent
  );

  mesh.scale.set(sx, sy, sz);
  return mesh;
}

function box(parent, material, x, y, z, sx, sy, sz) {
  const mesh = addMesh(
    new THREE.BoxGeometry(sx, sy, sz),
    material,
    [x, y, z],
    parent
  );

  return mesh;
}

function cone(parent, material, x, y, z, radius, height) {
  return addMesh(
    new THREE.ConeGeometry(radius, height, 24),
    material,
    [x, y, z],
    parent
  );
}

function cylinder(parent, material, x, y, z, r1, r2, height) {
  return addMesh(
    new THREE.CylinderGeometry(r1, r2, height, 20),
    material,
    [x, y, z],
    parent
  );
}

// --------------------------------------------------
// CLAY MINIATURE ENGINE
// --------------------------------------------------

const animated = [];

function createClayWorld() {

  const root = new THREE.Group();
  scene.add(root);

  // Floating miniature island
  cylinder(
    root,
    clay.trunk,
    0, -0.38, 0,
    7.2, 7.8, 0.85
  );

  cylinder(
    root,
    clay.grass,
    0, 0.05, 0,
    7.2, 7.2, 0.2
  );

  // Rolling terrain
  sphere(
    root, clay.ground,
    0, 0.05, 0,
    7.0, 0.6, 6.3
  );

  // Mountains
  const mountainColors = [
    clayMaterial("#a6c6c2"),
    clayMaterial("#91b4b0"),
    clayMaterial("#c3d6c9")
  ];

  for (let i = 0; i < 7; i++) {
    const x = -6 + i * 2;
    const h = 3.5 + (i % 3) * 0.65;

    cone(
      root,
      mountainColors[i % 3],
      x, h / 2 - 0.1, -4.4,
      2.0, h
    );
  }

  // Forest trees
  const treePositions = [
    [-5, -2.6], [-4, 1.6], [-5.4, 2.7],
    [4.5, -2.7], [5.2, 1.5], [3.8, 3.0],
    [-2.8, -3.5], [2.8, -3.6]
  ];

  treePositions.forEach(([x, z], i) => {
    const tree = new THREE.Group();
    tree.position.set(x, 0.35, z);
    root.add(tree);

    cylinder(
      tree, clay.trunk,
      0, 0.65, 0,
      0.19, 0.25, 1.3
    );

    const leafMaterials = [
      clay.leaf1,
      clay.leaf2,
      clay.leaf3
    ];

    sphere(
      tree, leafMaterials[i % 3],
      0, 1.65, 0,
      0.85, 1.0, 0.78
    );

    sphere(
      tree, leafMaterials[(i + 1) % 3],
      -0.25, 2.15, 0,
      0.62, 0.65, 0.62
    );

    animated.push({
      object: tree,
      type: "sway",
      phase: i * 0.8
    });
  });

  // Main cottage
  const house = new THREE.Group();
  house.position.set(0, 0.5, 0.8);
  root.add(house);

  box(
    house, clay.wall,
    0, 1.0, 0,
    2.7, 2.0, 2.1
  );

  // Roof
  const roof = new THREE.Group();
  roof.position.set(0, 2.1, 0);
  house.add(roof);

  const roofLeft = box(
    roof, clay.roof,
    -0.68, 0.48, 0,
    1.65, 0.22, 2.5
  );

  roofLeft.rotation.z = -0.53;

  const roofRight = box(
    roof, clay.roof,
    0.68, 0.48, 0,
    1.65, 0.22, 2.5
  );

  roofRight.rotation.z = 0.53;

  // Door and windows
  box(
    house, clay.door,
    0, 0.58, 1.08,
    0.57, 1.15, 0.12
  );

  for (const x of [-0.86, 0.86]) {
    box(
      house, clay.window,
      x, 1.22, 1.08,
      0.48, 0.55, 0.12
    );

    box(
      house, clay.trunk,
      x, 1.22, 1.15,
      0.06, 0.62, 0.05
    );
  }

  // Chimney
  box(
    house, clay.roof,
    0.72, 2.8, -0.3,
    0.35, 0.9, 0.4
  );

  // Pond
  const pond = cylinder(
    root,
    clay.water,
    2.9, 0.19, 1.5,
    1.4, 1.4, 0.12
  );

  pond.scale.set(1.3, 1, 0.75);

  // Stone pathway
  for (let i = 0; i < 8; i++) {
    const stone = sphere(
      root,
      clay.stone,
      0.1 + i * 0.23,
      0.23,
      2.1 + i * 0.43,
      0.22, 0.08, 0.18
    );

    stone.rotation.y = i * 0.3;
  }

  // Flowers
  const flowerColors = [
    clayMaterial("#f6c86e"),
    clayMaterial("#e99ca9"),
    clayMaterial("#b9a2d8")
  ];

  for (let i = 0; i < 18; i++) {
    const x = Math.sin(i * 2.4) * 5.2;
    const z = Math.cos(i * 2.1) * 4.1;

    sphere(
      root,
      flowerColors[i % 3],
      x, 0.58, z,
      0.13, 0.13, 0.13
    );
  }

  // Floating clouds
  for (let i = 0; i < 3; i++) {
    const cloud = new THREE.Group();
    cloud.position.set(-5 + i * 5, 6 + i * 0.5, -3);
    root.add(cloud);

    sphere(cloud, clayMaterial("#ffffff"), 0, 0, 0, 1.1, 0.42, 0.45);
    sphere(cloud, clayMaterial("#ffffff"), 0.8, 0.1, 0, 0.8, 0.5, 0.5);
    sphere(cloud, clayMaterial("#ffffff"), -0.7, 0.1, 0, 0.75, 0.42, 0.45);

    animated.push({
      object: cloud,
      type: "cloud",
      phase: i * 2
    });
  }

  animated.push({
    object: root,
    type: "float",
    phase: 0
  });
}

// --------------------------------------------------
// PAPER SHAPES
// --------------------------------------------------

function paperShape(points, material, z, depth = 0.12) {
  const shape = new THREE.Shape();

  shape.moveTo(points[0][0], points[0][1]);

  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }

  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.035,
    bevelThickness: 0.025,
    curveSegments: 16
  });

  return addMesh(
    geometry,
    material,
    [0, 0, z]
  );
}

function makeHill(color, z, height, phase) {
  const points = [[-10, -4]];

  for (let i = 0; i <= 24; i++) {
    const x = -10 + (20 * i / 24);

    const y =
      -1.4 +
      Math.sin(i * 0.32 + phase) * height * 0.4 +
      Math.sin(i * 0.7 + phase) * height * 0.12;

    points.push([x, y]);
  }

  points.push([10, -4]);

  return paperShape(
    points,
    paperMaterial(color),
    z,
    0.16
  );
}

function paperTree(x, y, z, scale, color) {
  const trunk = paperShape(
    [
      [x - 0.12 * scale, y - 0.9 * scale],
      [x + 0.12 * scale, y - 0.9 * scale],
      [x + 0.12 * scale, y + 0.2 * scale],
      [x - 0.12 * scale, y + 0.2 * scale]
    ],
    paperMaterial("#9a684b"),
    z
  );

  const leaf = paperShape(
    [
      [x, y + 1.7 * scale],
      [x - 0.85 * scale, y + 0.1 * scale],
      [x + 0.85 * scale, y + 0.1 * scale]
    ],
    paperMaterial(color),
    z + 0.05
  );

  return [trunk, leaf];
}

// --------------------------------------------------
// PAPER CUT MINIATURE ENGINE
// --------------------------------------------------

function createPaperWorld() {

  // Deep background
  box(
    scene,
    paperMaterial("#a9c9d1"),
    0, 0, -2.1,
    22, 12, 0.3
  );

  // Distant mountains
  paperShape(
    [
      [-10, -3], [-10, 1],
      [-7, 5], [-5, 1],
      [-2, 5.5], [1, 1],
      [4, 4.8], [7, 1],
      [10, 4], [10, -3]
    ],
    paperMaterial("#9abcc0"),
    -1.5,
    0.18
  );

  // Snow caps
  paperShape(
    [
      [-7, 4.5], [-7, 5],
      [-6.2, 4.2], [-5, 4.7],
      [-5, 4.4], [-7, 3.8]
    ],
    paperMaterial("#f5eee0"),
    -1.2
  );

  paperShape(
    [
      [-2.7, 4.9], [-2, 5.5],
      [-1.1, 4.6], [-0.2, 4.9],
      [-1.7, 4.0]
    ],
    paperMaterial("#fff4dc"),
    -1.2
  );

  // Layered hills
  makeHill("#b5c99b", -0.95, 2.0, 0.2);
  makeHill("#86ae83", -0.55, 1.4, 1.5);
  makeHill("#568f70", -0.1, 0.9, 3.0);

  // Paper forest
  const trees = [
    [-8, -1.1, 1.2, "#386f62"],
    [-6, -1.4, 0.9, "#4f9676"],
    [-4.5, -1.7, 1.0, "#397c69"],
    [4.3, -1.5, 1.1, "#3d806c"],
    [6, -1.3, 0.9, "#4d9875"],
    [8, -1.0, 1.2, "#38765f"]
  ];

  trees.forEach(([x, y, s, c]) => {
    paperTree(x, y, 0.15, s, c);
  });

  // Foreground grass
  makeHill("#3e785e", 0.45, 0.55, 1.8);

  // Cottage silhouette
  paperShape(
    [
      [-1.6, -2.0], [-1.6, 0.0],
      [0, 1.55], [1.6, 0.0],
      [1.6, -2.0]
    ],
    paperMaterial("#e6bd91"),
    0.85
  );

  // Roof
  paperShape(
    [
      [-2.0, 0], [0, 1.9], [2.0, 0],
      [1.55, -0.1], [0, 1.35], [-1.55, -0.1]
    ],
    paperMaterial("#bd6956"),
    1.0
  );

  // Door
  paperShape(
    [
      [-0.32, -2.0], [-0.32, -0.75],
      [0.32, -0.75], [0.32, -2.0]
    ],
    paperMaterial("#80523f"),
    1.1
  );

  // Windows
  for (const x of [-1.05, 1.05]) {
    paperShape(
      [
        [x - 0.25, -0.3],
        [x - 0.25, 0.3],
        [x + 0.25, 0.3],
        [x + 0.25, -0.3]
      ],
      paperMaterial("#b8dfe3"),
      1.15
    );
  }

  // Front flowers
  for (let i = 0; i < 22; i++) {
    const x = -8 + i * 0.75;
    const y = -2.9 + Math.sin(i * 2.1) * 0.25;

    paperShape(
      [
        [x, y],
        [x - 0.12, y + 0.28],
        [x, y + 0.42],
        [x + 0.12, y + 0.28]
      ],
      paperMaterial(i % 2 ? "#e8bb71" : "#e69aaa"),
      1.35,
      0.08
    );
  }

  // Paper base
  box(
    scene,
    paperMaterial("#c68d68"),
    0, -4.0, 0.3,
    21, 0.35, 1.2
  );
}

// --------------------------------------------------
// BUILD ENGINE
// --------------------------------------------------

if (ENGINE === "clay") {
  createClayWorld();
} else {
  createPaperWorld();
}

// --------------------------------------------------
// ANIMATION
// --------------------------------------------------

window.renderAt = function(time) {

  const t = Number(time);

  if (!Number.isFinite(t)) {
    throw new Error("Invalid frame time");
  }

  if (ENGINE === "clay") {
    animated.forEach(item => {
      const phase = item.phase;

      if (item.type === "sway") {
        item.object.rotation.z =
          Math.sin(t * 1.5 + phase) * 0.035;
      }

      if (item.type === "cloud") {
        item.object.position.x =
          -5 + phase * 2.5 + Math.sin(t * 0.18 + phase) * 0.3;
      }

      if (item.type === "float") {
        item.object.position.y =
          Math.sin(t * Math.PI * 2 / 10) * 0.09;
      }
    });

    camera.position.x =
      10 + Math.sin(t * 0.35) * 0.45;

    camera.lookAt(0, 1.1, 0);

  } else {

    camera.position.x =
      Math.sin(t * 0.35) * 0.45;

    camera.position.y =
      2.5 + Math.sin(t * 0.5) * 0.12;

    camera.lookAt(0, 0, 0);
  }

  renderer.render(scene, camera);
};

// First frame
window.renderAt(0);

window.__READY = true;
