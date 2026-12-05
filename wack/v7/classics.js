/*
 * CLASSICS：定番カクテルのグラスに、上から注がれて満ちていく 3D（three.js）
 * - マティーニ（逆三角のグラス・透明・オリーブ）/ マンハッタン（丸いクープ・琥珀・チェリー）/ ジントニック（背の高いグラス・泡・ライム・氷）
 * - 画面に入ったときに注ぎ始める。注ぎ終わったら、灯りを映しながらゆっくり回る
 * - 見えていないグラスは描かない（スマホの負担を減らす）
 * - WebGL が使えないときはグラスの枠ごと隠し、名前と材料だけを見せる。動きを減らす設定では、満ちた状態で止める
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- グラスの形（中心からの半径 x と高さ y の折れ線を回転させる） ---------- */
// 外側の輪郭（下から上へ）→ 内側（上から下へ）で、厚みのあるグラスを1枚の面で作る
const SHAPES = {
  martini: {
    outer: [[0, 0], [0.56, 0], [0.57, 0.025], [0.5, 0.045], [0.12, 0.07], [0.05, 0.13], [0.045, 0.86], [0.08, 0.93], [0.9, 1.78], [0.9, 1.8]],
    inner: [[0.87, 1.8], [0.05, 0.97], [0, 0.96]],
    fillMax: 1.64,
    cavity: (y) => (y < 0.96 ? 0 : 0.05 + (0.82 * (y - 0.97)) / 0.83),
    cavityBottom: 0.965,
  },
  manhattan: {
    outer: (() => {
      const pts = [[0, 0], [0.5, 0], [0.51, 0.025], [0.45, 0.045], [0.1, 0.07], [0.045, 0.13], [0.042, 0.92], [0.09, 0.98]];
      for (let i = 1; i <= 14; i++) {
        const t = i / 14; // 丸い器：下はふくらみ、口に向かって少しすぼまる
        const a = (t * Math.PI) / 2;
        pts.push([0.09 + 0.66 * Math.sin(a) + 0.04 * t, 0.98 + 0.58 * (1 - Math.cos(a)) + 0.12 * t]);
      }
      return pts;
    })(),
    inner: (() => {
      const pts = [];
      for (let i = 14; i >= 0; i--) {
        const t = i / 14;
        const a = (t * Math.PI) / 2;
        pts.push([Math.max(0, 0.05 + 0.65 * Math.sin(a) + 0.04 * t - 0.03), 1.02 + 0.56 * (1 - Math.cos(a)) + 0.12 * t]);
      }
      pts.push([0, 1.02]);
      return pts;
    })(),
    fillMax: 1.5,
    cavityBottom: 1.025,
  },
  tonic: {
    outer: [[0, 0], [0.47, 0], [0.48, 0.02], [0.48, 1.98], [0.5, 2.0], [0.49, 2.02]],
    inner: [[0.45, 2.0], [0.45, 0.17], [0.42, 0.15], [0, 0.15]],
    fillMax: 1.74,
    cavity: (y) => (y < 0.15 ? 0 : 0.45),
    cavityBottom: 0.155,
  },
};
// マンハッタンの内側の半径（高さから求める）
SHAPES.manhattan.cavity = (y) => {
  const pts = SHAPES.manhattan.inner;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
    if ((y <= y1 && y >= y2) || (y >= y1 && y <= y2)) return x1 + ((x2 - x1) * (y - y1)) / (y2 - y1 || 1);
  }
  return 0;
};

const DRINKS = {
  martini: { liquid: 0xE6E8D2, opacity: 0.22, glow: 0x0A0B08 },
  manhattan: { liquid: 0x521606, opacity: 0.95, glow: 0x381002 },
  tonic: { liquid: 0xDDEBE4, opacity: 0.1, glow: 0x050706 },
};

function lathe(points) {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 64);
}

function build(canvas, kind) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (e) {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.localClippingEnabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  // 映り込み用の部屋（グラスのふちに灯りが走る）
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 1.55, 5.6);
  camera.lookAt(0, 1.0, 0);

  // 上からの暖かい灯り＋うしろからの縁取りの光
  scene.add(new THREE.AmbientLight(0x2a1c14, 1.2));
  const key = new THREE.SpotLight(0xffd2a0, 60, 12, 0.5, 0.6, 1.4);
  key.position.set(1.2, 5, 2.5);
  key.target.position.set(0, 1, 0);
  scene.add(key, key.target);
  const rim = new THREE.PointLight(0xc04a2e, 6, 8);
  rim.position.set(-2, 2.2, -2.5);
  scene.add(rim);

  const S = SHAPES[kind];
  const D = DRINKS[kind];
  const group = new THREE.Group();
  scene.add(group);

  // 液体：内側の形をそのまま固めた立体を、水位の高さで切る
  const level = { y: S.cavityBottom };
  const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), level.y);
  const liquidPts = [[0, S.cavityBottom]];
  for (let y = S.cavityBottom + 0.01; y <= S.fillMax + 0.12; y += 0.02) liquidPts.push([Math.max(0.001, S.cavity(y) - 0.006), y]);
  liquidPts.push([0, S.fillMax + 0.12]);
  const liquidMat = new THREE.MeshPhysicalMaterial({
    color: D.liquid, emissive: D.glow, roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05,
    transparent: true, opacity: D.opacity, side: THREE.DoubleSide, clippingPlanes: [clip], depthWrite: false,
  });
  const liquid = new THREE.Mesh(lathe(liquidPts), liquidMat);
  liquid.renderOrder = 1;
  group.add(liquid);

  // 水面：揺れる円盤（水位に合わせて大きさを変える）
  const surfMat = new THREE.MeshPhysicalMaterial({
    color: D.liquid, emissive: D.glow, roughness: 0.02, clearcoat: 1, transparent: true, opacity: Math.min(1, D.opacity + 0.18), side: THREE.DoubleSide, depthWrite: false,
  });
  const surface = new THREE.Mesh(new THREE.CircleGeometry(1, 64), surfMat);
  surface.rotation.x = -Math.PI / 2;
  surface.renderOrder = 2;
  surface.visible = false;
  group.add(surface);

  // グラス：うすい透明、灯りの映り込みだけがはっきり見える
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02,
    transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 2.6, specularIntensity: 1, ior: 1.5, sheen: 0,
  });
  const glass = new THREE.Mesh(lathe([...S.outer, ...S.inner]), glassMat);
  glass.renderOrder = 4;
  group.add(glass);

  // 注ぐ液の筋
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 1, 12, 1, true), new THREE.MeshPhysicalMaterial({
    color: D.liquid, emissive: D.glow, transparent: true, opacity: Math.min(0.9, D.opacity + 0.25), roughness: 0.05, clearcoat: 1, depthWrite: false,
  }));
  stream.renderOrder = 3;
  stream.visible = false;
  group.add(stream);

  // 飾り
  const extras = new THREE.Group();
  extras.visible = false;
  group.add(extras);
  const extrasDrop = { y: 0 };
  if (kind === 'martini') {
    const pick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.25, 8), new THREE.MeshStandardMaterial({ color: 0xC9B07E, roughness: 0.4, metalness: 0.6 }));
    pick.position.set(0.18, 1.55, 0); pick.rotation.z = 0.5;
    const oliveMat = new THREE.MeshPhysicalMaterial({ color: 0x4F5E1E, roughness: 0.35, clearcoat: 0.8 });
    const olive = new THREE.Mesh(new THREE.SphereGeometry(0.09, 24, 16), oliveMat);
    olive.scale.set(1, 1.25, 1); olive.position.set(0.04, 1.3, 0); olive.rotation.z = 0.5;
    const pimento = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshStandardMaterial({ color: 0xA3261A, roughness: 0.5 }));
    pimento.position.set(0.085, 1.39, 0);
    extras.add(pick, olive, pimento);
  } else if (kind === 'manhattan') {
    const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0x5A0A0C, roughness: 0.15, clearcoat: 1 }));
    cherry.position.set(0, 1.22, 0.05);
    const stemPts = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.3, 0.05), new THREE.Vector3(0.05, 1.5, 0.04), new THREE.Vector3(0.16, 1.72, 0.02)]);
    const stem = new THREE.Mesh(new THREE.TubeGeometry(stemPts, 16, 0.008, 6), new THREE.MeshStandardMaterial({ color: 0x3A2A10, roughness: 0.6 }));
    extras.add(cherry, stem);
  } else {
    // 氷：角の丸い立方体を3つ
    const iceMat = new THREE.MeshPhysicalMaterial({ color: 0xf4fbff, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.16, depthWrite: false });
    [[-0.17, 0.5, 0.08, 0.3], [0.15, 0.85, -0.1, -0.4], [-0.05, 1.22, 0.12, 0.9], [0.12, 1.55, 0.1, 0.2]].forEach(([x, y, z, r]) => {
      const ice = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.32, 2, 2, 2), iceMat);
      ice.position.set(x, y, z); ice.rotation.set(r, r * 1.3, r * 0.6); ice.renderOrder = 2;
      extras.add(ice);
    });
    // ライムの輪切り：ふちに差す
    const lime = new THREE.Group();
    const rind = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 40), new THREE.MeshStandardMaterial({ color: 0x4E7A1A, roughness: 0.5 }));
    const flesh = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.055, 40), new THREE.MeshPhysicalMaterial({ color: 0xC8DC6A, roughness: 0.3, transmission: 0, clearcoat: 0.6 }));
    rind.rotation.x = flesh.rotation.x = Math.PI / 2;
    lime.add(rind, flesh);
    for (let i = 0; i < 8; i++) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.2, 0.06), new THREE.MeshStandardMaterial({ color: 0xEFF5C8, roughness: 0.4 }));
      seg.rotation.z = (i / 8) * Math.PI; lime.add(seg);
    }
    lime.position.set(0.42, 1.98, 0.08); lime.rotation.set(0, 0.5, 0.15);
    extras.add(lime);
  }
  // ジントニックの泡
  const bubbles = [];
  if (kind === 'tonic') {
    const bMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, clearcoat: 1, transparent: true, opacity: 0.7, depthWrite: false });
    const bGeo = new THREE.SphereGeometry(0.012, 8, 6);
    for (let i = 0; i < 46; i++) {
      const b = new THREE.Mesh(bGeo, bMat);
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.4;
      b.userData = { x: Math.cos(a) * r, z: Math.sin(a) * r, speed: 0.25 + Math.random() * 0.5, y: 0.2 + Math.random() * 1.5 };
      b.position.set(b.userData.x, b.userData.y, b.userData.z);
      b.visible = false; b.renderOrder = 2;
      bubbles.push(b); group.add(b);
    }
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();

  // ---------- 注ぐ → 満ちる → 揺れが落ち着く ----------
  const POUR = 2.4; // 秒
  let start = null, poured = false, last = performance.now(), wobble = 0, spin = 0;
  const ease = (t) => 1 - Math.pow(1 - t, 3);

  function setLevel(y) {
    level.y = y;
    clip.constant = y;
    const r = Math.max(0, S.cavity(y) - 0.006);
    surface.visible = y > S.cavityBottom + 0.005 && r > 0.01;
    surface.scale.setScalar(r || 0.001);
    surface.position.y = y;
  }
  setLevel(S.cavityBottom);

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (start !== null) {
      const t = reduced ? 1 : Math.min(1, (now - start) / 1000 / POUR);
      setLevel(S.cavityBottom + (S.fillMax - S.cavityBottom) * ease(t));
      // 筋：注ぎ口（上）から水面まで。終わりぎわに細くなって消える
      const top = 2.7;
      stream.visible = t > 0 && t < 1;
      if (stream.visible) {
        const len = top - level.y;
        stream.scale.set(1 - Math.max(0, t - 0.8) * 4, len, 1 - Math.max(0, t - 0.8) * 4);
        stream.position.set(0, level.y + len / 2, 0);
        wobble = 0.06;
      }
      if (t >= 1 && !poured) {
        poured = true;
        extras.visible = true;
        extrasDrop.y = reduced ? 0 : 0.6;
        bubbles.forEach((b) => (b.visible = true));
      }
    }
    // 水面の揺れ（注いでいる間は大きく、終わると落ち着く）
    wobble *= Math.pow(0.35, dt);
    surface.rotation.set(-Math.PI / 2 + Math.sin(now / 160) * wobble, 0, Math.cos(now / 210) * wobble);
    // 飾りは上から落ちてくる
    if (extras.visible && extrasDrop.y > 0) {
      extrasDrop.y = Math.max(0, extrasDrop.y - dt * 1.6);
      extras.position.y = extrasDrop.y * extrasDrop.y;
    }
    bubbles.forEach((b) => {
      if (!b.visible) return;
      b.userData.y += b.userData.speed * dt;
      if (b.userData.y > level.y - 0.02) b.userData.y = 0.2;
      b.position.set(b.userData.x + Math.sin(now / 300 + b.userData.speed * 9) * 0.01, b.userData.y, b.userData.z);
    });
    // 注ぎ終わったら、ゆっくり回して灯りを映す
    if (poured && !reduced) spin += dt * 0.25;
    group.rotation.y = spin + Math.sin(now / 2600) * 0.08;
    renderer.render(scene, camera);
  }

  return {
    pour() { if (start === null) start = performance.now(); },
    frame,
    resize,
    finishStatic() { start = performance.now() - POUR * 1000; },
  };
}

/* ---------- ページに置く ---------- */
const items = [...document.querySelectorAll('[data-classic]')];
const glasses = [];
let failed = false;
items.forEach((el) => {
  const canvas = el.querySelector('canvas');
  const g = failed ? null : build(canvas, el.dataset.classic);
  if (!g) { failed = true; return; }
  g.el = el; g.visible = false;
  glasses.push(g);
});
if (failed) {
  document.documentElement.classList.add('no-classics-3d');
} else {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const g = glasses.find((x) => x.el === e.target);
      if (!g) return;
      g.visible = e.isIntersecting;
      // 半分以上見えたら注ぎ始める（並んでいる順に少しずつ遅らせる）
      if (e.intersectionRatio > 0.45) setTimeout(() => g.pour(), reduced ? 0 : glasses.indexOf(g) * 220);
    });
  }, { threshold: [0, 0.45, 0.6] });
  glasses.forEach((g) => io.observe(g.el));
  window.addEventListener('resize', () => glasses.forEach((g) => g.resize()));
  const loop = (now) => {
    glasses.forEach((g) => g.visible && g.frame(now));
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
