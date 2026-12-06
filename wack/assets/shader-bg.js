/*
 * 動く背景（Paper Shaders のメッシュグラデーション）
 * - <div class="shader-bg" data-shader-bg> を置いた所に、色がゆっくり混ざり合う背景を敷く
 * - 動きを減らす設定の人、WebGL が使えない端末では、CSS の静止グラデーションのまま
 * - 画面の外にあるときは、ライブラリが自動で止めてくれる
 */
import {
  ShaderMount,
  meshGradientFragmentShader,
  getShaderColorFromString,
  ShaderFitOptions,
} from 'https://cdn.jsdelivr.net/npm/@paper-design/shaders@0.0.82/+esm';

// E案の色（アイボリー・クリーム・シャンパン）に、肌なじみのいい淡いローズを足した組み合わせ
const COLORS = ['#FFFAF3', '#E6BCAD', '#F8EDE2', '#DDB784', '#F3DCCF'];

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const num = (v, d) => (v == null || v === '' ? d : Number(v));

function mount(el) {
  const colors = (el.dataset.colors ? el.dataset.colors.split(',') : COLORS).map(getShaderColorFromString);
  try {
    new ShaderMount(el, meshGradientFragmentShader, {
      u_colors: colors,
      u_colorsCount: colors.length,
      // 揺らぎの強さ・渦・粒は data-distortion / data-swirl / data-grain で場所ごとに変えられる
      u_distortion: num(el.dataset.distortion, 0.85),
      u_swirl: num(el.dataset.swirl, 0.5),
      u_grainMixer: num(el.dataset.grainMixer, 0),
      u_grainOverlay: num(el.dataset.grain, 0.035), // ほんの少しの粒で、紙のような質感にする
      u_fit: ShaderFitOptions.cover,
      u_scale: 1,
      u_rotation: 0,
      u_offsetX: 0,
      u_offsetY: 0,
      u_originX: 0.5,
      u_originY: 0.5,
      u_worldWidth: 0,
      u_worldHeight: 0,
    },
    undefined,
    reduced ? 0 : Number(el.dataset.speed || 0.35),
    0,
    1, // やわらかいグラデーションなので、高解像度で描かなくていい（スマホの負担を減らす）
    1280 * 800,
    );
    el.classList.add('is-live');
  } catch (e) {
    // WebGL が使えないときは、CSS のグラデーションのまま
  }
}

document.querySelectorAll('[data-shader-bg]').forEach(mount);
