// main.js
import * as THREE from "three";
import { PointerLockControls } from "three/examples/jsm/controls/PointerLockControls.js";

import { THEMES, pickThemeByDreamLevel } from "./themes.js";
import { WorldStream } from "./world_stream.js";
import { NPCSystem } from "./npc_system.js";
import { makePost } from "./post.js";

const hudLvl = document.getElementById("lvl");
const hudStatus = document.getElementById("status");
const overlay = document.getElementById("overlay");
const startBtn = document.getElementById("startBtn");

// ---------------- Scene/Renderer ----------------
const scene = new THREE.Scene();

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

// ---------------- Camera/Controls ----------------
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 1200);
camera.position.set(0, 1.7, 0);

const controls = new PointerLockControls(camera, document.body);
startBtn.addEventListener("click", () => controls.lock());
controls.addEventListener("lock", () => (overlay.style.display = "none"));
controls.addEventListener("unlock", () => (overlay.style.display = "grid"));
scene.add(controls.getObject());

// ---------------- Lights ----------------
const hemi = new THREE.HemisphereLight(0xffffff, 0x222233, 0.85);
scene.add(hemi);

const dir = new THREE.DirectionalLight(0xffffff, 0.75);
dir.position.set(40, 70, 20);
scene.add(dir);

// ---------------- Postprocessing ----------------
const post = makePost(renderer, scene, camera);

// ---------------- Dream State ----------------
let dreamLevel = 0;
const MAX_DREAM = 12;
const SHIFT_EVERY = 3;

let theme = pickThemeByDreamLevel(dreamLevel);
applyTheme(theme, true);

function setHud(msg = "") {
  hudLvl.textContent = String(dreamLevel);
  hudStatus.textContent = msg;
}

function applyTheme(t, hardCut = false) {
  theme = t;

  scene.background = theme.bg.clone();
  scene.fog = new THREE.FogExp2(theme.fogColor.clone(), theme.fogDensity);

  hemi.color.setHSL((theme.lightH + 0.03) % 1, 0.35, 0.82);
  hemi.groundColor.setHSL((theme.lightH + 0.58) % 1, 0.25, 0.22);
  dir.color.setHSL(theme.lightH, 0.25, 0.75);
  dir.intensity = theme.lightIntensity;

  post.setThemePost(theme.post);

  if (hardCut) {
    world.setTheme(theme);
    npcs.spawn(18, theme);
    setHud(`THEME: ${theme.name}`);
    statusFlash = 1.2;
  }
}

function addDream(delta = 1) {
  dreamLevel = Math.min(MAX_DREAM, Math.max(0, dreamLevel + delta));
  setHud(`+${delta}`);

  // theme shift every few levels
  if (dreamLevel > 0 && dreamLevel % SHIFT_EVERY === 0) {
    const next = pickThemeByDreamLevel(dreamLevel);
    applyTheme(next, true);
    setHud(`SHIFT → ${next.name}`);
    statusFlash = 1.4;
  }
}

// ---------------- World Streaming ----------------
const world = new WorldStream(scene);

// ---------------- NPC System ----------------
const npcs = new NPCSystem(world.group);

// ---------------- Movement ----------------
const keys = new Set();
window.addEventListener("keydown", (e) => keys.add(e.code));
window.addEventListener("keyup", (e) => keys.delete(e.code));

let vel = new THREE.Vector3();
let yVel = 0;
let grounded = true;

function updateMovement(dt) {
  const move = new THREE.Vector3(
    (keys.has("KeyD") ? 1 : 0) - (keys.has("KeyA") ? 1 : 0),
    0,
    (keys.has("KeyS") ? 1 : 0) - (keys.has("KeyW") ? 1 : 0)
  );

  if (move.lengthSq() > 0) move.normalize();

  const baseSpeed = THREE.MathUtils.lerp(4.2, 6.2, dreamLevel / MAX_DREAM);
  const forward = new THREE.Vector3();
  controls.getDirection(forward);
  forward.y = 0;
  forward.normalize();

  const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).multiplyScalar(-1);

  const wish = new THREE.Vector3()
    .addScaledVector(forward, move.z)
    .addScaledVector(right, move.x);

  if (wish.lengthSq() > 0) wish.normalize();

  // floaty smoothing
  vel.lerp(wish.multiplyScalar(baseSpeed), 1 - Math.pow(0.001, dt));

  // gravity gets “dreamy”
  const g = THREE.MathUtils.lerp(14.0, 8.5, dreamLevel / MAX_DREAM);
  if (!grounded) yVel -= g * dt;
  else yVel = Math.max(yVel, -0.1);

  controls.getObject().position.addScaledVector(vel, dt);
  controls.getObject().position.y += yVel * dt;

  if (controls.getObject().position.y < 1.7) {
    controls.getObject().position.y = 1.7;
    grounded = true;
  } else grounded = false;
}

// ---------------- Interactions ----------------
const raycaster = new THREE.Raycaster();
const dirV = new THREE.Vector3();

function tryInteract() {
  camera.getWorldDirection(dirV);
  raycaster.set(camera.position, dirV);
  raycaster.far = 3.2;

  const targets = npcs.npcs.map(n => n.mesh);
  const hits = raycaster.intersectObjects(targets, false);
  if (!hits.length) {
    setHud("…");
    statusFlash = 0.25;
    return;
  }

  const hit = hits[0].object;
  const npc = npcs.npcs.find(n => n.mesh === hit);
  if (!npc) return;

  npcs.onInteract(npc, dreamLevel);
  addDream(1);

  // “sentence fragments”
  const lines = [
    "The lights are wrong.",
    "You hear the carpet breathe.",
    "There is a store behind the wall.",
    "The dream is borrowing your eyes."
  ];
  setHud(lines[(Math.random() * lines.length) | 0]);
  statusFlash = 1.2;
}

function wakeUp() {
  dreamLevel = 0;
  applyTheme(pickThemeByDreamLevel(dreamLevel), true);
  controls.getObject().position.set(0, 1.7, 0);
  vel.set(0, 0, 0);
  yVel = 0;
  setHud("awake");
  statusFlash = 1.0;
}

window.addEventListener("keydown", (e) => {
  if (e.code === "KeyE") tryInteract();
  if (e.code === "KeyQ") wakeUp();
});

// ---------------- Animation Loop ----------------
let last = performance.now();
let time = 0;
let statusFlash = 0;

function animate(now) {
  requestAnimationFrame(animate);

  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  time += dt;

  if (controls.isLocked) {
    updateMovement(dt);
    world.update(controls.getObject().position);
  }

  npcs.update(dt, time, controls.getObject().position, dreamLevel);

  // extra dream-camera breathing (pairs with post warp)
  camera.fov = 75 + Math.sin(time * 0.7) * (1.0 + 3.5 * (dreamLevel / MAX_DREAM));
  camera.updateProjectionMatrix();

  // status fade
  if (statusFlash > 0) {
    statusFlash -= dt;
    if (statusFlash <= 0) setHud("");
  }

  // advance post time
  post.pass.uniforms.time.value = time;

  post.composer.render();
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  post.composer.setSize(window.innerWidth, window.innerHeight);
});

// Boot
npcs.spawn(18, theme);
world.update(controls.getObject().position);
setHud(`THEME: ${theme.name}`);
animate(performance.now());

// ---------------- Helpers ----------------
function applyTheme(t, hardCut = false) {
  theme = t;

  scene.background = theme.bg.clone();
  scene.fog = new THREE.FogExp2(theme.fogColor.clone(), theme.fogDensity);

  hemi.color.setHSL((theme.lightH + 0.03) % 1, 0.35, 0.82);
  hemi.groundColor.setHSL((theme.lightH + 0.58) % 1, 0.25, 0.22);
  dir.color.setHSL(theme.lightH, 0.25, 0.75);
  dir.intensity = theme.lightIntensity;

  post.setThemePost(theme.post);

  if (hardCut) {
    world.setTheme(theme);
    npcs.spawn(18, theme);
  }
}
