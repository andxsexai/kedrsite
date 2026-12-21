import * as THREE from 'three';
import { asset } from './asset.js';

const FRAMES = [
  '/photos/winter-window.jpg',
  '/photos/winter-entrance.jpg',
  '/photos/winter-tree.jpg',
  '/photos/exterior.jpg',
  '/photos/winter-window.jpg',
].map(asset);

export function createCinemaBackground(canvas) {
  const accel = document.documentElement.classList.contains('accel');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !accel, alpha: false, powerPreference: accel ? 'low-power' : 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, accel ? 1 : 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const loader = new THREE.TextureLoader();
  const textures = FRAMES.map((src) => {
    const texture = loader.load(src);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    return texture;
  });

  const uniforms = {
    uTexA: { value: textures[0] },
    uTexB: { value: textures[1] },
    uMix: { value: 0 },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    uTexelA: { value: new THREE.Vector2(1, 1) },
    uTexelB: { value: new THREE.Vector2(1, 1) },
    uPulse: { value: 0 },
    uWave: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;
      uniform sampler2D uTexA;
      uniform sampler2D uTexB;
      uniform float uMix;
      uniform vec2 uMouse;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uTexelA;
      uniform vec2 uTexelB;
      uniform float uPulse;
      uniform float uWave;

      vec2 cover(vec2 uv, vec2 res, vec2 tex) {
        float ra = res.x / res.y;
        float ta = tex.x / tex.y;
        vec2 scale = ra > ta ? vec2(1.0, ta / ra) : vec2(ra / ta, 1.0);
        return (uv - 0.5) * scale + 0.5;
      }

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      void main() {
        vec2 uv = vUv;
        vec2 mouse = uMouse;
        vec2 aspect = vec2(uRes.x / uRes.y, 1.0);
        vec2 delta = (uv - mouse) * aspect;
        float dist = length(delta);
        float ang = atan(delta.y, delta.x);
        vec2 dir = dist > 0.0001 ? delta / dist : vec2(0.0);
        float veinR = uWave + sin(ang * 3.0 + uTime * 0.7) * 0.016 + sin(ang * 8.0 - uTime) * 0.007;
        float vein = smoothstep(0.016, 0.0, abs(dist - veinR));
        float veinSide = smoothstep(0.01, 0.0, abs(dist - veinR * 0.72));
        vec2 warped = uv - dir * (vein * 0.022 + veinSide * 0.01) / aspect;

        vec2 uvA = cover(warped, uRes, uTexelA);
        vec2 uvB = cover(warped, uRes, uTexelB);
        float chroma = vein * 0.004;
        vec3 a = vec3(
          texture2D(uTexA, uvA + dir * chroma).r,
          texture2D(uTexA, uvA).g,
          texture2D(uTexA, uvA - dir * chroma).b
        );
        vec3 b = vec3(
          texture2D(uTexB, uvB + dir * chroma).r,
          texture2D(uTexB, uvB).g,
          texture2D(uTexB, uvB - dir * chroma).b
        );
        vec3 color = mix(a, b, smoothstep(0.0, 1.0, uMix));
        color = color * vec3(0.9, 0.95, 1.04) + vec3(0.015, 0.03, 0.05);
        color += vec3(0.72, 0.82, 0.9) * vein * 0.28;
        color += vec3(0.8, 0.88, 0.94) * veinSide * 0.12;
        float vignette = smoothstep(1.25, 0.25, length((uv - 0.5) * vec2(1.05, 1.0)));
        color *= 0.88 + vignette * 0.16;
        float grain = hash(uv * uRes + uTime) * 0.035;
        color += grain - 0.015;
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });

  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

  const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
  let index = 0;
  let mix = 0;
  let hold = 0;
  let pulse = 0;
  let wave = 0;
  let scrollProgress = 0;

  function sizeOf(texture) {
    const image = texture.image;
    if (image && image.width) return new THREE.Vector2(image.width, image.height);
    return new THREE.Vector2(1600, 1000);
  }

  function setPair(nextIndex, nextMix) {
    index = nextIndex % textures.length;
    uniforms.uTexA.value = textures[index];
    uniforms.uTexB.value = textures[(index + 1) % textures.length];
    mix = nextMix;
    uniforms.uMix.value = mix;
  }

  window.addEventListener('pointermove', (event) => {
    mouse.tx = event.clientX / window.innerWidth;
    mouse.ty = 1 - event.clientY / window.innerHeight;
    if (wave > 0.9) wave = 0.04;
  });
  window.addEventListener('pointerdown', () => {
    wave = 0.04;
  });
  window.addEventListener('scroll', () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    scrollProgress = max > 0 ? window.scrollY / max : 0;
  }, { passive: true });

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    uniforms.uRes.value.set(window.innerWidth, window.innerHeight);
  });

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function tick(now) {
    if (document.hidden) {
      requestAnimationFrame(tick);
      return;
    }
    mouse.x += (mouse.tx - mouse.x) * 0.08;
    mouse.y += (mouse.ty - mouse.y) * 0.08;
    pulse *= 0.96;
    wave += 0.0045;
    if (wave > 1.35) wave = 0;
    uniforms.uMouse.value.set(mouse.x, mouse.y);
    uniforms.uTime.value = now * 0.001;
    uniforms.uPulse.value = pulse;
    uniforms.uWave.value = wave;
    uniforms.uTexelA.value.copy(sizeOf(uniforms.uTexA.value));
    uniforms.uTexelB.value.copy(sizeOf(uniforms.uTexB.value));

    if (!reduce && !accel) {
      const story = scrollProgress * (textures.length - 1);
      const storyIndex = Math.floor(story);
      const storyMix = story - storyIndex;
      hold += 0.016;
      if (scrollProgress > 0.02) {
        setPair(storyIndex, storyMix);
      } else if (hold > 6.2) {
        mix += 0.01;
        uniforms.uMix.value = mix;
        if (mix >= 1) {
          setPair(index + 1, 0);
          hold = 0;
        }
      }
    }

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
