export function createLivingCursor() {
  const fine = window.matchMedia('(pointer: fine)').matches;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canvas = document.createElement('canvas');
  canvas.id = 'atoms';
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');

  const pointer = { x: -200, y: -200 };
  const veins = [];
  const flakes = [];
  let width = 0;
  let height = 0;
  let lastVein = 0;

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    if (!flakes.length) {
      const accel = document.documentElement.classList.contains('accel');
      const count = accel ? 0 : Math.round((width * height) / 28000);
      for (let i = 0; i < count; i += 1) flakes.push(makeFlake(true));
    }
  }

  function makeFlake(anywhere) {
    return {
      x: Math.random() * (width || window.innerWidth),
      y: anywhere ? Math.random() * (height || window.innerHeight) : -8,
      r: 0.6 + Math.random() * 1.5,
      s: 0.25 + Math.random() * 0.55,
      drift: (Math.random() - 0.5) * 0.35,
    };
  }

  resize();
  window.addEventListener('resize', resize);

  if (fine && !reduce) {
    window.addEventListener('pointermove', (event) => {
      const dx = event.clientX - pointer.x;
      const dy = event.clientY - pointer.y;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      const now = performance.now();
      if (now - lastVein < 90 || Math.hypot(dx, dy) < 6) return;
      lastVein = now;
      const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.7;
      veins.push({
        x: pointer.x,
        y: pointer.y,
        angle,
        length: 8,
        max: 220 + Math.random() * 380,
        amp: 10 + Math.random() * 22,
        grow: 7 + Math.random() * 5,
        life: 1,
        branch: Math.random() > 0.45,
      });
      if (veins.length > 7) veins.shift();
    });
  }

  function strokeVein(vein, length, alpha, width) {
    const steps = 36;
    ctx.beginPath();
    for (let i = 0; i <= steps; i += 1) {
      const t = (i / steps) * length;
      const wave = Math.sin(t * 0.045 + vein.angle) * vein.amp;
      const x = vein.x + Math.cos(vein.angle) * t + Math.cos(vein.angle + 1.57) * wave;
      const y = vein.y + Math.sin(vein.angle) * t + Math.sin(vein.angle + 1.57) * wave;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(236, 244, 248, ${alpha})`;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  function tick() {
    if (document.hidden) {
      requestAnimationFrame(tick);
      return;
    }
    ctx.clearRect(0, 0, width, height);

    if (!reduce) {
      for (let i = 0; i < flakes.length; i += 1) {
        const flake = flakes[i];
        flake.y += flake.s;
        flake.x += flake.drift + Math.sin(flake.y * 0.02) * 0.15;
        if (flake.y > height + 6) Object.assign(flake, makeFlake(false), { x: Math.random() * width });
        ctx.beginPath();
        ctx.fillStyle = `rgba(244, 248, 252, ${0.28 + flake.r * 0.18})`;
        ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (let i = veins.length - 1; i >= 0; i -= 1) {
      const vein = veins[i];
      vein.length = Math.min(vein.max, vein.length + vein.grow);
      vein.life -= 0.008;
      if (vein.life <= 0) {
        veins.splice(i, 1);
        continue;
      }
      strokeVein(vein, vein.length, vein.life * 0.55, 1.15);
      if (vein.branch && vein.length > 70) {
        strokeVein(
          { ...vein, angle: vein.angle + 0.55, amp: vein.amp * 0.45, x: vein.x + Math.cos(vein.angle) * 60, y: vein.y + Math.sin(vein.angle) * 60 },
          vein.length * 0.42,
          vein.life * 0.28,
          0.8,
        );
      }
    }

    requestAnimationFrame(tick);
  }
  tick();
}
