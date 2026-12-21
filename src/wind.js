function wrapPhoto(img) {
  if (img.parentElement?.classList.contains('wind-clip')) return img.parentElement;
  const clip = document.createElement('div');
  clip.className = 'wind-clip';
  img.parentElement?.insertBefore(clip, img);
  clip.appendChild(img);
  return clip;
}

export function createWindLife() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const photos = () => document.querySelectorAll('.beat img, .frames figure > img, .place figure > img, .book figure > img, .hall-card > img, .wind-clip img');

  photos().forEach((img) => {
    if (img.closest('.frost')) return;
    wrapPhoto(img);
  });

  if (reduce || document.documentElement.classList.contains('accel')) return;

  function tick(time) {
    if (document.hidden) {
      requestAnimationFrame(tick);
      return;
    }
    const gust = 0.72 + Math.sin(time * 0.00037) * 0.28;
    document.querySelectorAll('.wind-clip img').forEach((img, index) => {
      const phase = index * 0.67;
      const sway = Math.sin(time * 0.00115 + phase) * 8.4 * gust;
      const lift = Math.cos(time * 0.00088 + phase * 0.8) * 5.2 * gust;
      const twist = Math.sin(time * 0.00074 + phase * 1.3) * 0.85 * gust;
      const breath = 1.07 + Math.sin(time * 0.00061 + phase) * 0.012;
      img.style.transform = `scale(${breath.toFixed(3)}) translate(${sway.toFixed(2)}px, ${lift.toFixed(2)}px) rotate(${twist.toFixed(2)}deg)`;
    });
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}
