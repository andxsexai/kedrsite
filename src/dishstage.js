import * as THREE from 'three';

function sampleMaps(image) {
  const size = 384;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, size, size);
  const src = ctx.getImageData(0, 0, size, size);
  const alpha = ctx.createImageData(size, size);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = y * size + x;
      const o = i * 4;
      const nx = (x / (size - 1) - 0.5) / 0.48;
      const ny = (y / (size - 1) - 0.5) / 0.46;
      const radius = Math.sqrt(nx * nx + ny * ny);
      const edge = radius < 0.9 ? 1 : radius > 1.06 ? 0 : 1 - (radius - 0.9) / 0.16;
      const opacity = Math.round(edge * 255);
      alpha.data[o] = opacity;
      alpha.data[o + 1] = opacity;
      alpha.data[o + 2] = opacity;
      alpha.data[o + 3] = 255;
    }
  }

  const alphaCanvas = document.createElement('canvas');
  alphaCanvas.width = size;
  alphaCanvas.height = size;
  alphaCanvas.getContext('2d').putImageData(alpha, 0, 0);
  return new THREE.CanvasTexture(alphaCanvas);
}

function makeLayer() {
  const material = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.35, 3.35), material);
  mesh.rotation.x = -0.06;
  return mesh;
}

function normalizeDish(input) {
  if (!input) return null;
  if (typeof input === 'string') return { img: input, exploded: input, camera: input };
  return {
    img: input.img,
    exploded: input.exploded || input.img,
    camera: input.camera || input.img,
  };
}

export function createDishStage(canvas) {
  if (!canvas) return { setDish() {}, setExploded() {} };

  const accel = document.documentElement.classList.contains('accel');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !accel, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, accel ? 1 : canvas.clientWidth < 420 ? 1.25 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
  camera.position.set(0.06, 0.16, 5.35);
  camera.lookAt(0, 0, 0);

  const group = new THREE.Group();
  scene.add(group);

  const assembled = makeLayer();
  const exploded = makeLayer();
  const closeup = makeLayer();
  assembled.material.opacity = 1;
  group.add(assembled, exploded, closeup);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.28, 48),
    new THREE.MeshBasicMaterial({ color: 0x05080c, transparent: true, opacity: 0.28 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0.04, -1.28, 0.02);
  group.add(shadow);

  const loader = new THREE.TextureLoader();
  let current = '';
  let explodeTarget = 0;
  let explode = 0;
  let hoverTarget = 0;
  let hover = 0;

  function applyTexture(mesh, src) {
    if (!src) return;
    loader.load(src, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      mesh.material.map = texture;
      mesh.material.alphaMap = sampleMaps(texture.image);
      mesh.material.needsUpdate = true;
    });
  }

  function setDish(input) {
    const dish = normalizeDish(input);
    if (!dish || dish.img === current) return;
    current = dish.img;
    applyTexture(assembled, dish.img);
    applyTexture(exploded, dish.exploded);
    applyTexture(closeup, dish.camera);
  }

  function setExploded(flag) {
    explodeTarget = flag ? 1 : 0;
  }

  const pointer = { x: 0, y: 0 };
  const host = canvas.parentElement;
  host?.addEventListener('pointerenter', () => {
    hoverTarget = 1;
    host.classList.add('is-camera');
  });
  host?.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width - 0.5) * 0.28;
    pointer.y = ((event.clientY - rect.top) / rect.height - 0.5) * 0.16;
  });
  host?.addEventListener('pointerleave', () => {
    hoverTarget = 0;
    pointer.x = 0;
    pointer.y = 0;
    host.classList.remove('is-camera');
  });

  let lastW = 0;
  let lastH = 0;
  function resize() {
    const width = canvas.clientWidth || 320;
    const height = canvas.clientHeight || 320;
    if (width === lastW && height === lastH) return;
    lastW = width;
    lastH = height;
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(height, 1);
    camera.updateProjectionMatrix();
  }

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function tick(time) {
    if (document.hidden) {
      requestAnimationFrame(tick);
      return;
    }
    resize();
    explode += (explodeTarget - explode) * (reduce ? 1 : 0.09);
    hover += (hoverTarget - hover) * (reduce ? 1 : 0.1);
    const idle = reduce ? 0 : Math.sin(time * 0.00036) * 0.04;
    group.rotation.y += ((idle + pointer.x) - group.rotation.y) * 0.07;
    group.rotation.x += ((-pointer.y) - group.rotation.x) * 0.07;

    assembled.material.opacity = (1 - explode) * (1 - hover * 0.92);
    closeup.material.opacity = (1 - explode) * hover;
    exploded.material.opacity = explode;
    assembled.visible = assembled.material.opacity > 0.02;
    closeup.visible = closeup.material.opacity > 0.02;
    exploded.visible = exploded.material.opacity > 0.02;

    assembled.position.y = explode * -0.08;
    closeup.position.z = hover * 0.08;
    closeup.scale.setScalar(1 + hover * 0.06);
    exploded.position.y = (1 - explode) * -0.12;
    exploded.scale.setScalar(0.94 + explode * 0.08);
    shadow.material.opacity = 0.28 - explode * 0.08;

    const baseZ = camera.aspect < 1 ? 6.1 / camera.aspect : 5.35;
    camera.position.z += ((baseZ - hover * 0.72) - camera.position.z) * 0.08;
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }

  resize();
  requestAnimationFrame(tick);
  return { setDish, setExploded };
}
