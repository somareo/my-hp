/*
 * 紙の質感（Paper Shaders の paperTexture）
 * - 煙の背景の上に、紙の繊維・ざらつき・うっすらしたシワを重ねる
 * - 動かない模様なので、最初に1回描くだけ（スマホの負担はほぼない）
 * - WebGL が使えないときは何も出さない（煙の背景のまま）
 */
import {
  ShaderMount,
  paperTextureFragmentShader,
  getShaderColorFromString,
  getShaderNoiseTexture,
  emptyPixel,
  ShaderFitOptions,
} from 'https://cdn.jsdelivr.net/npm/@paper-design/shaders@0.0.82/+esm';

const el = document.querySelector('[data-paper]');

const load = (img) => new Promise((ok, ng) => {
  if (img.complete && img.naturalWidth) return ok(img);
  img.onload = () => ok(img);
  img.onerror = ng;
});

async function mount() {
  const blank = new Image();
  blank.src = emptyPixel;
  const [noise, image] = await Promise.all([load(getShaderNoiseTexture()), load(blank)]);
  new ShaderMount(el, paperTextureFragmentShader, {
    u_image: image,
    u_isImage: false,
    u_noiseTexture: noise,
    // 公式ページ（shaders.paper.design/paper-texture）の Default プリセットをもとにした値
    // 紙を中間のグレーで描き、CSS の overlay 合成で「明るい所は明るく・影は暗く」だけを黒い背景に移す
    u_colorBack: getShaderColorFromString('rgba(0,0,0,0)'),
    u_colorPaper: getShaderColorFromString('#808080'),
    u_colorShadow: getShaderColorFromString('#FFFFFF'),
    u_blending: 0,
    u_distortion: 0,
    u_clip: false,
    u_angle: 300,
    u_seed: 4,
    u_roughness: 0.4,
    u_roughnessSize: 0.5,
    u_roughnessRows: 0,
    u_fiber: 0.4,
    u_fiberSize: 0.5,
    u_folds: 0.5,
    u_foldSizeX: 1,
    u_foldSizeY: 1,
    u_foldOffsetX: 0,
    u_foldOffsetY: 0,
    u_wrinkles: 1,
    u_wrinkleSize: 0.65,
    u_crumples: 0,
    u_crumpleCount: 6,
    u_drops: 0.4,
    u_fit: ShaderFitOptions.cover,
    u_scale: 1,
    u_rotation: 0,
    u_offsetX: 0,
    u_offsetY: 0,
    u_originX: 0.5,
    u_originY: 0.5,
    u_worldWidth: 0,
    u_worldHeight: 0,
  }, undefined, 0);
  el.classList.add('is-live');
}

if (el) mount().catch(() => {});
