import { isAccel } from './accel.js';
import { reduced } from './albums.js';
import { createWinter, brushVelvet } from './winter.js';

// All coordinates for the waves are CSS pixels, independent of the display
// density. A short travelling wave packet refracts the underlying photograph.
const vertex = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D photo;
uniform vec2 size;
uniform vec2 crop;
uniform vec2 anchor;
uniform vec4 drops[4]; // x, y, age in seconds, strength

void main() {
  vec2 slope = vec2(0.);
  for (int i = 0; i < 4; i++) {
    vec4 wave = drops[i];
    if (wave.w <= 0.) continue;
    vec2 delta = uv * size - wave.xy;
    float distance = length(delta);
    float t = wave.z;
    float radius = t * 265.0;
    float d = distance - radius;
    float envelope = exp(-d*d / (1550. + 3900. * t)) *
        (1. - smoothstep(.05, 1.5, t)) * smoothstep(0., 22., distance);
    slope += delta / max(distance, 1.) * sin(.152 * d) * envelope * wave.w;
  }
  vec2 coord = (uv + slope * 9. / size) * crop + (1. - crop) * anchor;
  float light = dot(slope, vec2(-.48, .88));
  vec3 base = texture(photo, coord).rgb;
  vec3 glint = vec3(.62, .91, .96) * (pow(max(light, 0.), 3.) * .51 + dot(slope, slope) * .09);
  color = vec4(base * (1. + light * .23) + glint, 1.);
}`;

function createWater(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = gl.createProgram();
  function attach(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, vertex);
  attach(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const uniform = name => gl.getUniformLocation(program, name);
  const locations = { size: uniform('size'), crop: uniform('crop'), anchor: uniform('anchor'), drops: uniform('drops[0]') };
  let source, src;
  let width, height;

  return (image, rect, drops) => {
    if (source !== image || src !== image.currentSrc || width !== rect.width || height !== rect.height) {
      width = rect.width;
      height = rect.height;
      const density = Math.min(devicePixelRatio, 2, Math.sqrt(2100000 / (width * height)));
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const [x, y] = getComputedStyle(image).objectPosition.split(' ').map(parseFloat);
      gl.uniform2f(locations.size, width, height);
      gl.uniform2f(locations.anchor, x / 100, 1 - y / 100);
      gl.uniform2f(locations.crop, width / (image.naturalWidth * scale), height / (image.naturalHeight * scale));
      if (source !== image || src !== image.currentSrc) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        source = image;
        src = image.currentSrc;
      }
    }
    gl.uniform4fv(locations.drops, drops);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

// Small CSS highlights on other surfaces also work if WebGL is unavailable.
function ripple(layer, x, y, strength) {
  const ring = document.createElement('span');
  ring.className = 'ripple';
  ring.style.left = x + 'px';
  ring.style.top = y + 'px';
  ring.style.setProperty('--strength', strength);
  layer.append(ring);
  setTimeout(() => ring.remove(), 1050);
}

export function createCinemaBackground(hero) {
  const canvas = hero.querySelector('canvas');
  const album = hero.querySelector('.album');
  const scene = hero.querySelector('.hero-scene');
  const pond = document.getElementById('winter-sea');
  const winter = createWinter(pond);
  let surface = album;
  const layer = document.createElement('div');
  layer.className = 'ripples';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);
  brushVelvet(layer, ripple);
  const drops = new Float32Array(16);
  const waves = [];
  let draw;
  let frame;
  let image;
  let rect;
  let last;
  canvas.hidden = true;

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    waves.length = 0;
    canvas.hidden = true;
  }
  function render(now) {
    if (document.hidden || reduced.matches || isAccel() || image !== surface.firstElementChild || surface.classList.contains('turning')) return stop();
    while (waves.length && now - waves[0].time >= 1500) waves.shift();
    if (!waves.length) return stop();
    drops.fill(0);
    waves.forEach((wave, i) => {
      drops[i * 4] = wave.x;
      drops[i * 4 + 1] = wave.y;
      drops[i * 4 + 2] = Math.max(0, now - wave.time) / 1000;
      drops[i * 4 + 3] = wave.strength;
    });
    draw(image, rect, drops);
    canvas.hidden = false;
    frame = requestAnimationFrame(render);
  }
  function splash(event) {
    if (reduced.matches || isAccel() || event.target.closest('input, textarea, select, dialog, button, a')) return;
    const x = event.clientX;
    const y = event.clientY;
    const time = performance.now();
    const moving = event.type === 'pointermove';
    const ice = pond.contains(event.target);
    if (moving && last && (time - last.time < 100 || Math.hypot(last.x - x, last.y - y) < 32)) return;
    const box = scene.getBoundingClientRect();
    const onPhoto = ice || (hero.contains(event.target) && x >= box.left && y <= box.bottom);
    if (moving && !onPhoto) return;
    last = { x, y, time };
    const strength = !moving ? 1 : ice ? .62 : event.pointerType === 'mouse' ? .21 : .52;
    const next = ice ? pond : album;
    const photo = next.firstElementChild;
    if (ice) winter(event);
    if (onPhoto && photo.naturalWidth && !next.classList.contains('turning')) {
      if (draw === undefined) {
        try { draw = createWater(canvas); } catch { draw = null; }
      }
      if (draw) {
        if (surface !== next) {
          stop();
          surface = next;
          (ice ? pond : scene).append(canvas);
        }
        image = photo;
        rect = surface.getBoundingClientRect();
        waves.push({ x: x - rect.left, y: rect.bottom - y, time, strength });
        if (waves.length > 4) waves.shift();
        if (!frame) frame = requestAnimationFrame(render);
        return;
      }
    }
    if (!moving || onPhoto) ripple(layer, x, y, strength);
  }
  window.addEventListener('pointerdown', splash, { passive: true });
  window.addEventListener('pointermove', splash, { passive: true });
  window.addEventListener('resize', stop, { passive: true });
  document.addEventListener('visibilitychange', stop);
  canvas.addEventListener('webglcontextlost', () => { stop(); draw = null; });
}
