import * as THREE from 'three';
import { asset } from './asset.js';

export function createBrandMark(canvas) {
  if (!canvas) return;
  const accel = document.documentElement.classList.contains('accel');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !accel, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, accel ? 1 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
  camera.position.set(0, 0.08, 3.4);

  scene.add(new THREE.AmbientLight(0xfff4dc, 0.72));
  const key = new THREE.DirectionalLight(0xffe2b0, 2.1);
  key.position.set(2.2, 2.8, 3.4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xb9d7ff, 0.7);
  rim.position.set(-2.6, 1.2, -2);
  scene.add(rim);
  const fill = new THREE.PointLight(0xe2c48f, 0.8, 8);
  fill.position.set(0, -0.4, 2.2);
  scene.add(fill);

  const group = new THREE.Group();
  scene.add(group);

  const loader = new THREE.TextureLoader();
  loader.load(asset('/logo/kedr-mark.png'), (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      roughness: 0.38,
      metalness: 0.42,
      side: THREE.DoubleSide,
    });
    const cone = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 1.72), material);
    group.add(cone);
    const back = cone.clone();
    back.rotation.y = Math.PI;
    back.position.z = -0.02;
    group.add(back);
  });

  const pointer = { x: 0, y: 0 };
  canvas.parentElement?.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width - 0.5) * 0.7;
    pointer.y = ((event.clientY - rect.top) / rect.height - 0.5) * 0.45;
  });
  canvas.parentElement?.addEventListener('pointerleave', () => {
    pointer.x = 0;
    pointer.y = 0;
  });

  function resize() {
    const size = canvas.clientWidth || 44;
    renderer.setSize(size, size, false);
    camera.aspect = 1;
    camera.updateProjectionMatrix();
  }

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function tick(time) {
    if (document.hidden) {
      requestAnimationFrame(tick);
      return;
    }
    resize();
    const idle = reduce || accel ? 0.18 : Math.sin(time * 0.00045) * 0.28;
    group.rotation.y += ((idle + pointer.x) - group.rotation.y) * 0.08;
    group.rotation.x += ((-pointer.y) - group.rotation.x) * 0.08;
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  resize();
  requestAnimationFrame(tick);
}
