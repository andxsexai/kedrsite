export function separateDish(imageData) {
  const { data, width, height } = imageData;
  const n = width * height;
  const bg = new Uint8Array(n);
  const at = (x, y) => y * width + x;

  const isBackground = (p) => {
    const i = p * 4;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const lum = (r + g + b) / 3;
    const sat = max - min;
    const warm = r > g + 10 && r > b + 8;
    if (warm && lum > 34) return false;
    if (g > r + 14 && g >= b && lum < 155 && sat > 8) return true;
    if (lum < 64 && sat < 40) return true;
    if (lum < 108 && sat < 24 && b + 8 >= r) return true;
    if (lum > 150 && sat < 20) return true;
    return false;
  };

  const stack = [];
  const visit = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const p = at(x, y);
    if (bg[p]) return;
    const lum = (data[p * 4] + data[p * 4 + 1] + data[p * 4 + 2]) / 3;
    const border = x < 3 || y < 3 || x > width - 4 || y > height - 4;
    if (!isBackground(p) && !(border && lum < 78)) return;
    bg[p] = 1;
    stack.push(p);
  };

  for (let x = 0; x < width; x += 1) {
    visit(x, 0);
    visit(x, height - 1);
  }
  for (let y = 0; y < height; y += 1) {
    visit(0, y);
    visit(width - 1, y);
  }
  while (stack.length) {
    const p = stack.pop();
    const x = p % width;
    const y = (p / width) | 0;
    const grow = (nx, ny) => {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) return;
      const q = at(nx, ny);
      if (bg[q] || !isBackground(q)) return;
      bg[q] = 1;
      stack.push(q);
    };
    grow(x - 1, y);
    grow(x + 1, y);
    grow(x, y - 1);
    grow(x, y + 1);
  }

  for (let p = 0; p < n; p += 1) {
    if (bg[p]) continue;
    const i = p * 4;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = (r + g + b) / 3;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    if (sat < 16 && lum < 128 && Math.abs(r - g) < 10 && Math.abs(g - b) < 12) bg[p] = 1;
  }

  let kept = 0;
  for (let p = 0; p < n; p += 1) if (!bg[p]) kept += 1;
  if (kept < n * 0.08) return false;

  const dist = new Uint16Array(n);
  dist.fill(999);
  for (let p = 0; p < n; p += 1) if (bg[p]) dist[p] = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const p = at(x, y);
      let d = dist[p];
      if (x > 0) d = Math.min(d, dist[p - 1] + 3);
      if (y > 0) d = Math.min(d, dist[p - width] + 3);
      dist[p] = d;
    }
  }
  for (let y = height - 1; y >= 0; y -= 1) {
    for (let x = width - 1; x >= 0; x -= 1) {
      const p = at(x, y);
      let d = dist[p];
      if (x < width - 1) d = Math.min(d, dist[p + 1] + 3);
      if (y < height - 1) d = Math.min(d, dist[p + width] + 3);
      dist[p] = d;
    }
  }

  for (let p = 0; p < n; p += 1) {
    const alpha = p * 4 + 3;
    if (bg[p]) data[alpha] = 0;
    else data[alpha] = Math.min(255, dist[p] * 16);
  }
  return true;
}

export function cutoutElement(image) {
  const maxW = 900;
  const scale = Math.min(1, maxW / (image.naturalWidth || image.width));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(2, Math.round((image.naturalWidth || image.width) * scale));
  canvas.height = Math.max(2, Math.round((image.naturalHeight || image.height) * scale));
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  if (separateDish(pixels)) ctx.putImageData(pixels, 0, 0);
  return canvas;
}
