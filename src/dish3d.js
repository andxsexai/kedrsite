import * as THREE from 'three';
import { separateDish } from './cutout.js';

export function createDishStage(canvas, signatures) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  camera.position.set(0, 0.16, 6.1);
  camera.lookAt(0, 0.05, 0);

  scene.add(new THREE.AmbientLight(0xf7f1e4, 1.05));
  const key = new THREE.DirectionalLight(0xfff4dc, 1.85);
  key.position.set(2.4, 3.6, 4.4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xb7e0c4, 0.62);
  rim.position.set(-3.2, 1.6, -2.1);
  scene.add(rim);
  const fill = new THREE.PointLight(0xe0c08a, 0.55, 12);
  fill.position.set(0, 1.4, 2.4);
  scene.add(fill);

  const group = new THREE.Group();
  scene.add(group);

  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(1.58, 1.66, 0.08, 80),
    new THREE.MeshStandardMaterial({ color: 0x14110e, roughness: 0.32, metalness: 0.28 }),
  );
  plate.position.y = -0.72;
  plate.visible = false;
  group.add(plate);

  const foodGeo = new THREE.PlaneGeometry(2.72, 1.86, 72, 48);
  const foodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.42,
    metalness: 0.02,
    side: THREE.DoubleSide,
    transparent: true,
    alphaTest: 0.06,
    depthWrite: false,
  });
  const food = new THREE.Mesh(foodGeo, foodMat);
  food.position.set(0, 0.18, 0.06);
  group.add(food);

  const shards = [];
  for (let i = 0; i < 4; i += 1) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.32,
      side: THREE.DoubleSide,
      transparent: true,
      alphaTest: 0.06,
      depthWrite: false,
      opacity: 0,
    });
    const shard = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.84, 18, 12), mat);
    shard.visible = false;
    group.add(shard);
    shards.push(shard);
  }

  const glow = new THREE.Mesh(
    new THREE.CircleGeometry(2.05, 56),
    new THREE.MeshBasicMaterial({ color: 0xc4a46a, transparent: true, opacity: 0.14 }),
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = -0.54;
  glow.visible = false;
  group.add(glow);

  const loader = new THREE.TextureLoader();
  let exploded = 0;
  let targetExplode = 0;
  let dishIndex = 0;
  const pointer = { x: 0, y: 0, down: false, lx: 0 };
  const spin = { y: -0.16 };

  function resize() {
    const parent = canvas.parentElement;
    const width = parent.clientWidth;
    const height = Math.max(parent.clientHeight, 360);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  function trimAlpha(source) {
    const ctx = source.getContext('2d');
    const { data, width, height } = ctx.getImageData(0, 0, source.width, source.height);
    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;
    let count = 0;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (data[(y * width + x) * 4 + 3] > 24) {
          count += 1;
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (count < width * height * 0.04) return source;
    const pad = 16;
    minX = Math.max(0, minX - pad);
    minY = Math.max(0, minY - pad);
    maxX = Math.min(width - 1, maxX + pad);
    maxY = Math.min(height - 1, maxY + pad);
    const out = document.createElement('canvas');
    out.width = Math.max(2, maxX - minX);
    out.height = Math.max(2, maxY - minY);
    out.getContext('2d').drawImage(source, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
    return out;
  }

  function cropCanvas(image, crop, quadrant) {
    const canvasCrop = document.createElement('canvas');
    canvasCrop.width = 1000;
    canvasCrop.height = 700;
    const ctx = canvasCrop.getContext('2d');
    const sx = crop.x * image.width;
    const sy = crop.y * image.height;
    const sw = crop.w * image.width;
    const sh = crop.h * image.height;
    if (quadrant == null) {
      ctx.drawImage(image, sx, sy, sw, sh, 0, 0, canvasCrop.width, canvasCrop.height);
    } else {
      const qx = quadrant % 2;
      const qy = Math.floor(quadrant / 2);
      ctx.drawImage(
        image,
        sx + (sw / 2) * qx,
        sy + (sh / 2) * qy,
        sw / 2,
        sh / 2,
        0,
        0,
        canvasCrop.width,
        canvasCrop.height,
      );
    }
    const pixels = ctx.getImageData(0, 0, canvasCrop.width, canvasCrop.height);
    if (separateDish(pixels)) ctx.putImageData(pixels, 0, 0);
    return trimAlpha(canvasCrop);
  }

  function textureFrom(canvasCrop) {
    const texture = new THREE.CanvasTexture(canvasCrop);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }

  function displace(geometry, canvasCrop, amount) {
    const ctx = canvasCrop.getContext('2d');
    const { data, width, height } = ctx.getImageData(0, 0, canvasCrop.width, canvasCrop.height);
    const pos = geometry.attributes.position;
    const geoW = geometry.parameters.width;
    const geoH = geometry.parameters.height;
    for (let i = 0; i < pos.count; i += 1) {
      pos.setZ(i, 0);
      const u = pos.getX(i) / geoW + 0.5;
      const v = 0.5 - pos.getY(i) / geoH;
      const x = Math.min(width - 1, Math.max(0, Math.floor(u * width)));
      const y = Math.min(height - 1, Math.max(0, Math.floor(v * height)));
      const idx = (y * width + x) * 4;
      const lum = (data[idx] * 0.3 + data[idx + 1] * 0.5 + data[idx + 2] * 0.2) / 255;
      const alpha = data[idx + 3] / 255;
      pos.setZ(i, lum * alpha * amount);
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
  }

  function setDish(index) {
    dishIndex = (index + signatures.length) % signatures.length;
    const dish = signatures[dishIndex];
    loader.load(dish.img, (texture) => {
      const full = cropCanvas(texture.image, dish.crop);
      if (foodMat.map) foodMat.map.dispose();
      foodMat.map = textureFrom(full);
      foodMat.needsUpdate = true;
      const aspect = full.width / full.height;
      const targetH = 1.42;
      const targetW = Math.min(2.35, targetH * aspect);
      food.scale.set(targetW / 2.72, targetH / 1.86, 1);
      displace(food.geometry, full, 0.02);
      shards.forEach((shard, shardIndex) => {
        const piece = cropCanvas(texture.image, dish.crop, shardIndex);
        if (shard.material.map) shard.material.map.dispose();
        shard.material.map = textureFrom(piece);
        shard.material.needsUpdate = true;
        displace(shard.geometry, piece, 0.015);
      });
    });
    targetExplode = 0;
    return dish;
  }

  canvas.addEventListener('pointerdown', (event) => {
    pointer.down = true;
    pointer.lx = event.clientX;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointerup', () => {
    pointer.down = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    pointer.y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    if (pointer.down) {
      spin.y += (event.clientX - pointer.lx) * 0.008;
      pointer.lx = event.clientX;
    }
  });

  function tick() {
    exploded += (targetExplode - exploded) * 0.08;
    if (!pointer.down) spin.y += 0.0011;
    group.rotation.y += ((spin.y * 0.45 + pointer.x * 0.1) - group.rotation.y) * 0.08;
    group.rotation.x += ((pointer.y * 0.04) - group.rotation.x) * 0.08;
    food.position.y = 0.18 + exploded * 0.18;
    food.material.opacity = 1 - exploded * 0.82;
    food.visible = exploded < 0.98;
    plate.position.y = -0.48 - exploded * 0.12;
    shards.forEach((shard, index) => {
      const qx = index % 2 === 0 ? -1 : 1;
      const qy = index < 2 ? 1 : -1;
      shard.visible = exploded > 0.03;
      shard.material.opacity = Math.min(1, exploded * 1.2);
      shard.position.set(qx * (0.52 + exploded * 0.68), 0.16 + qy * exploded * 0.36, 0.14 + exploded * 0.26);
      shard.rotation.z = qx * exploded * 0.18;
      shard.rotation.y = qx * exploded * 0.22;
    });
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  tick();

  setDish(0);

  return {
    next() { return setDish(dishIndex + 1); },
    prev() { return setDish(dishIndex - 1); },
    current() { return signatures[dishIndex]; },
    explode(on) { targetExplode = on ? 1 : 0; },
    toggle() {
      targetExplode = targetExplode > 0.5 ? 0 : 1;
      return targetExplode > 0.5;
    },
  };
}
