import * as THREE from 'three';

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createWoodTextures(maxAnisotropy: number) {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = seededRandom(42);

  ctx.fillStyle = '#BC8652';
  ctx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#787878';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const plankCount = 5;
  const plankH = size / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    const shadeOffset = (rand() - 0.5) * 16;
    const baseR = Math.round(186 + shadeOffset);
    const baseG = Math.round(133 + shadeOffset * 0.78);
    const baseB = Math.round(82 + shadeOffset * 0.55);
    ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
    ctx.fillRect(0, y0, size, plankH);

    for (let i = 0; i < 320; i++) {
      const gy = y0 + rand() * plankH;
      const alpha = 0.035 + rand() * 0.085;
      const dark = rand() > 0.36;
      ctx.strokeStyle = dark
        ? `rgba(70, 38, 15, ${alpha})`
        : `rgba(235, 194, 142, ${alpha * 0.9})`;
      ctx.lineWidth = 0.7 + rand() * 2.1;
      ctx.beginPath();
      let x = 0;
      ctx.moveTo(x, gy);
      const waveAmp = 1.2 + rand() * 3.8;
      const waveFreq = 0.004 + rand() * 0.008;
      const phase = rand() * Math.PI * 2;
      while (x <= size) {
        x += 24;
        ctx.lineTo(x, gy + Math.sin(x * waveFreq + phase) * waveAmp);
      }
      ctx.stroke();

      rCtx.strokeStyle = dark ? 'rgba(170,170,170,0.18)' : 'rgba(85,85,85,0.14)';
      rCtx.lineWidth = 1.1;
      rCtx.beginPath();
      rCtx.moveTo(0, gy);
      rCtx.lineTo(size, gy);
      rCtx.stroke();

      bCtx.strokeStyle = dark ? 'rgba(105,105,105,0.22)' : 'rgba(145,145,145,0.15)';
      bCtx.lineWidth = 1.0;
      bCtx.beginPath();
      bCtx.moveTo(0, gy);
      bCtx.lineTo(size, gy);
      bCtx.stroke();
    }

    for (let i = 0; i < 550; i++) {
      const px = rand() * size;
      const py = y0 + rand() * plankH;
      const len = 4 + rand() * 14;
      ctx.fillStyle = 'rgba(72, 40, 18, 0.12)';
      ctx.fillRect(px, py, len, 1);
      bCtx.fillStyle = 'rgba(88, 88, 88, 0.3)';
      bCtx.fillRect(px, py, len, 1);
    }

    if (p === 1 || p === 3) {
      const kx = (0.22 + rand() * 0.56) * size;
      const ky = y0 + (0.3 + rand() * 0.4) * plankH;
      for (let r = 24; r > 2; r -= 2.5) {
        ctx.strokeStyle = `rgba(76, 40, 18, ${0.065 + (24 - r) * 0.004})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(kx, ky, r * 2.0, r * 0.65, 0.08, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.fillStyle = 'rgba(54, 28, 12, 0.36)';
    ctx.fillRect(0, y0, size, 2.5);
    rCtx.fillStyle = 'rgba(235, 235, 235, 0.72)';
    rCtx.fillRect(0, y0, size, 3);
    bCtx.fillStyle = 'rgba(40, 40, 40, 0.85)';
    bCtx.fillRect(0, y0, size, 3);
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { colorMap, roughnessMap, bumpMap };
}

export function createCeramicTextures(maxAnisotropy: number, baseHex = '#F3ECE2') {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = seededRandom(108);

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, baseHex);
  grad.addColorStop(0.7, '#EFE6D9');
  grad.addColorStop(1, '#E6D9C9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 6) {
    const wave = Math.sin(y * 0.08) * 6;
    ctx.fillStyle = wave > 0 ? 'rgba(255,255,255,0.04)' : 'rgba(138,116,94,0.038)';
    ctx.fillRect(0, y, size, 3);

    const bVal = Math.round(128 + wave * 2.5);
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(0, y, size, 4);
  }

  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.5 + rand() * 1.9;
    const alpha = 0.14 + rand() * 0.36;
    ctx.fillStyle = rand() > 0.2 ? `rgba(82, 58, 38, ${alpha})` : `rgba(148, 108, 72, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, y, r * (0.8 + rand() * 0.6), r, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();

    bCtx.fillStyle = 'rgba(92, 92, 92, 0.35)';
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  const colorMap = new THREE.CanvasTexture(canvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { colorMap, bumpMap };
}

export function createBraidedJuteTextures(maxAnisotropy: number) {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = seededRandom(512);
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#C9A87C';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#606060';
  bCtx.fillRect(0, 0, size, size);

  const rings = 22;
  const maxR = size * 0.49;
  for (let rIdx = 1; rIdx <= rings; rIdx++) {
    const r = (rIdx / rings) * maxR;
    const braidCount = Math.max(12, Math.round(r * 0.38));
    const step = (Math.PI * 2) / braidCount;

    ctx.strokeStyle = 'rgba(92, 64, 34, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 9, 0, Math.PI * 2);
    ctx.stroke();

    bCtx.strokeStyle = '#242424';
    bCtx.lineWidth = 5;
    bCtx.beginPath();
    bCtx.arc(cx, cy, r - 9, 0, Math.PI * 2);
    bCtx.stroke();

    for (let b = 0; b < braidCount; b++) {
      const a = b * step + (rIdx % 2) * (step * 0.5);
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;

      const tone = Math.round((rand() - 0.5) * 24);
      const rr = Math.min(255, Math.max(0, 212 + tone));
      const gg = Math.min(255, Math.max(0, 178 + tone * 0.85));
      const bb = Math.min(255, Math.max(0, 128 + tone * 0.7));

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a + (b % 2 === 0 ? 0.45 : -0.45));
      ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(104, 72, 38, 0.38)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();

      bCtx.save();
      bCtx.translate(px, py);
      bCtx.rotate(a + (b % 2 === 0 ? 0.45 : -0.45));
      const grad = bCtx.createRadialGradient(0, 0, 1, 0, 0, 13);
      grad.addColorStop(0, '#F0F0F0');
      grad.addColorStop(0.7, '#A0A0A0');
      grad.addColorStop(1, '#303030');
      bCtx.fillStyle = grad;
      bCtx.beginPath();
      bCtx.ellipse(0, 0, 13, 6.5, 0, 0, Math.PI * 2);
      bCtx.fill();
      bCtx.restore();
    }
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = maxAnisotropy;

  return { colorMap, bumpMap };
}

export function createStripedTowelTextures(maxAnisotropy: number) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  const rand = seededRandom(303);

  ctx.fillStyle = '#EFE7DB';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < size; i += 3) {
    ctx.fillStyle = `rgba(176, 158, 136, ${0.12 + rand() * 0.14})`;
    ctx.fillRect(i, 0, 1.5, size);
    ctx.fillStyle = `rgba(255, 252, 245, ${0.14 + rand() * 0.12})`;
    ctx.fillRect(0, i, size, 1.5);

    const bv = Math.round(115 + rand() * 30);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(i, 0, 1.5, size);
    bCtx.fillRect(0, i, size, 1.5);
  }

  const stripes = [
    { y: 74, h: 16 },
    { y: 102, h: 6 },
    { y: 118, h: 16 },
    { y: 390, h: 14 },
  ];
  for (const s of stripes) {
    ctx.fillStyle = 'rgba(42, 38, 35, 0.86)';
    ctx.fillRect(0, s.y, size, s.h);
    for (let x = 0; x < size; x += 4) {
      ctx.fillStyle = 'rgba(239, 231, 219, 0.16)';
      ctx.fillRect(x, s.y, 1.5, s.h);
    }
  }

  const colorMap = new THREE.CanvasTexture(canvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = maxAnisotropy;

  return { colorMap, bumpMap };
}

export function createOatClusterTextures(maxAnisotropy: number) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  const rand = seededRandom(888);

  ctx.fillStyle = '#E0B472';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const angle = rand() * Math.PI * 2;
    const w = 12 + rand() * 15;
    const h = 6 + rand() * 7;
    const shade = rand();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle =
      shade > 0.6 ? '#F5D69E' : shade > 0.22 ? '#DEAD68' : '#BC833E';
    ctx.beginPath();
    ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(130, 82, 28, 0.42)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();

    bCtx.save();
    bCtx.translate(x, y);
    bCtx.rotate(angle);
    bCtx.fillStyle = shade > 0.5 ? '#E2E2E2' : '#AEAEAE';
    bCtx.beginPath();
    bCtx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.restore();
  }

  for (let i = 0; i < 90; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = 'rgba(122, 78, 34, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y, 3.0, 1.8, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const colorMap = new THREE.CanvasTexture(canvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { colorMap, bumpMap };
}

export function createStrawberrySliceTexture(maxAnisotropy: number) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.48);
  grad.addColorStop(0, '#FCEBE6');
  grad.addColorStop(0.28, '#F4A69E');
  grad.addColorStop(0.62, '#D22D32');
  grad.addColorStop(1, '#9E171D');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255, 240, 236, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14);
    ctx.lineTo(cx + Math.cos(a) * 76, cy + Math.sin(a) * 76);
    ctx.stroke();
  }

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = 98 + (i % 2) * 10;
    ctx.fillStyle = '#E8BE68';
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3, 1.8, a, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createLeafTexture(maxAnisotropy: number) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(614);

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#4E7B34');
  grad.addColorStop(0.5, '#629440');
  grad.addColorStop(1, '#3D6428');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(182, 218, 128, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(size * 0.5, 0);
  ctx.lineTo(size * 0.5, size);
  ctx.stroke();

  ctx.lineWidth = 2;
  for (let y = 30; y < size - 20; y += 28) {
    ctx.beginPath();
    ctx.moveTo(size * 0.5, y);
    ctx.quadraticCurveTo(size * 0.25, y - 10, 16, y - 24);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(size * 0.5, y);
    ctx.quadraticCurveTo(size * 0.75, y - 10, size - 16, y - 24);
    ctx.stroke();
  }

  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = 'rgba(204, 224, 136, 0.24)';
    ctx.beginPath();
    ctx.ellipse(
      rand() * size,
      rand() * size,
      10 + rand() * 24,
      5 + rand() * 14,
      rand() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createPlasterWallTexture(maxAnisotropy: number) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(77);

  ctx.fillStyle = '#EFE6D8';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 10 + rand() * 34;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const warm = rand() > 0.5;
    grad.addColorStop(0, warm ? 'rgba(255,248,236,0.06)' : 'rgba(204,186,162,0.05)');
    grad.addColorStop(1, 'rgba(239,230,216,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWindowBackdropTexture(maxAnisotropy: number) {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(99);

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#FFF8E6');
  sky.addColorStop(0.45, '#FFE8B8');
  sky.addColorStop(0.75, '#D4DEB2');
  sky.addColorStop(1, '#85A267');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const sunGlow = ctx.createRadialGradient(w * 0.42, h * 0.25, 10, w * 0.42, h * 0.25, w * 0.58);
  sunGlow.addColorStop(0, 'rgba(255, 253, 242, 0.96)');
  sunGlow.addColorStop(0.35, 'rgba(255, 232, 175, 0.58)');
  sunGlow.addColorStop(1, 'rgba(255, 232, 175, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 65; i++) {
    const x = rand() * w;
    const y = h * 0.44 + rand() * (h * 0.56);
    const r = 16 + rand() * 44;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const lightLeaf = rand() > 0.45;
    g.addColorStop(0, lightLeaf ? 'rgba(132, 168, 88, 0.58)' : 'rgba(84, 120, 54, 0.54)');
    g.addColorStop(1, 'rgba(120, 150, 82, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(28, 16, 8, 0.62)');
  grad.addColorStop(0.45, 'rgba(28, 16, 8, 0.28)');
  grad.addColorStop(0.78, 'rgba(28, 16, 8, 0.08)');
  grad.addColorStop(1, 'rgba(28, 16, 8, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates authentic Hola Granola kraft box-pouch front + side + back textures
 * matching the exact packaging photos (kraft paper body, bold colored label strip
 * in Classic Red / Cacao Brown / Ultimate Amber, circular Hola Granola sunburst crest,
 * falling ingredient illustrations, clear window, and custom live-updated BACK label!).
 */
export function createHolaPackagingTextures(
  maxAnisotropy: number,
  options: {
    accentColor: string;
    blendTitle: string;
    netWeightLabel: string;
    customerName: string;
    ingredientsLine: string;
    nutritionLine: string;
  }
) {
  const rand = seededRandom(777);

  // 1. Kraft paper texture (for sides & back background)
  const kraftCanvas = document.createElement('canvas');
  kraftCanvas.width = 512;
  kraftCanvas.height = 768;
  const kCtx = kraftCanvas.getContext('2d')!;
  const kGrad = kCtx.createLinearGradient(0, 0, 512, 768);
  kGrad.addColorStop(0, '#D4AC7E');
  kGrad.addColorStop(0.5, '#C79B6B');
  kGrad.addColorStop(1, '#B88A58');
  kCtx.fillStyle = kGrad;
  kCtx.fillRect(0, 0, 512, 768);
  for (let i = 0; i < 2400; i++) {
    kCtx.fillStyle = rand() > 0.5 ? 'rgba(92,58,28,0.06)' : 'rgba(255,244,225,0.05)';
    kCtx.fillRect(rand() * 512, rand() * 768, 2 + rand() * 3, 1.5);
  }
  const sideKraftTex = new THREE.CanvasTexture(kraftCanvas);
  sideKraftTex.colorSpace = THREE.SRGBColorSpace;
  sideKraftTex.anisotropy = maxAnisotropy;

  // 2. FRONT PANEL: Kraft paper + central colored label strip + Hola Granola logo + clear viewing window
  const w = 768;
  const h = 1152;
  const frontCanvas = document.createElement('canvas');
  frontCanvas.width = w;
  frontCanvas.height = h;
  const ctx = frontCanvas.getContext('2d')!;

  // Kraft base on front borders
  ctx.drawImage(kraftCanvas, 0, 0, w, h);

  // Colored central vertical label band (like THE CLASSIC red / THE CACAO brown / THE ULTIMATE orange)
  const stripX = 118;
  const stripW = w - 236;
  const stripTop = 28;
  const stripH = 595;
  ctx.fillStyle = options.accentColor;
  ctx.fillRect(stripX, stripTop, stripW, stripH);

  // Subtle paper texture over label strip
  for (let i = 0; i < 700; i++) {
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(stripX + rand() * stripW, stripTop + rand() * stripH, 2, 2);
  }

  // Green veg dot mark at top-left of strip
  ctx.strokeStyle = '#267A37';
  ctx.fillStyle = '#FFFFFF';
  ctx.lineWidth = 2.5;
  ctx.fillRect(stripX + 24, stripTop + 22, 22, 22);
  ctx.strokeRect(stripX + 24, stripTop + 22, 22, 22);
  ctx.fillStyle = '#267A37';
  ctx.beginPath();
  ctx.arc(stripX + 35, stripTop + 33, 6, 0, Math.PI * 2);
  ctx.fill();

  // Hola Granola circular crest + "GOODNESS IN A BOWL" + script wordmark
  const logoCx = w / 2;
  const logoCy = stripTop + 106;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(logoCx, logoCy - 18, 42, Math.PI, 0);
  ctx.fill();

  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText('GOODNESS IN A BOWL', logoCx, logoCy - 66);

  ctx.font = 'italic 700 54px Georgia, serif';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 7;
  ctx.strokeText('Hola', logoCx, logoCy + 4);
  ctx.fillStyle = '#1D1510';
  ctx.fillText('Hola', logoCx, logoCy + 4);

  ctx.font = 'italic 700 50px Georgia, serif';
  ctx.strokeText('Granola', logoCx, logoCy + 48);
  ctx.fillText('Granola', logoCx, logoCy + 48);

  // Falling nuts/oats illustration scatter inside the colored label
  const scatterRand = seededRandom(321);
  for (let i = 0; i < 36; i++) {
    const sx = stripX + 60 + scatterRand() * (stripW - 120);
    const sy = logoCy + 82 + scatterRand() * 195;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(scatterRand() * Math.PI * 2);
    if (i % 4 === 0) {
      ctx.fillStyle = '#D99B58';
      ctx.strokeStyle = '#FFF7EC';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (i % 4 === 1) {
      ctx.fillStyle = '#FCEBD4';
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#F3C784';
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Blend Title ("THE CUSTOM" / "THE CLASSIC" / "THE CACAO" / "THE ULTIMATE")
  ctx.fillStyle = '#FBF4E9';
  ctx.font = '700 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const titleLines = options.blendTitle.split('\n');
  if (titleLines.length > 1) {
    ctx.fillText(titleLines[0], w / 2, stripTop + 472);
    ctx.fillText(titleLines[1], w / 2, stripTop + 522);
  } else {
    ctx.fillText(options.blendTitle, w / 2, stripTop + 506);
  }

  // Bottom-left seal badge + bottom-right NET WT box on colored strip
  ctx.strokeStyle = 'rgba(255,248,236,0.78)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(stripX + 74, stripTop + 505, 32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillStyle = '#FFF8EC';
  ctx.fillText('100%', stripX + 74, stripTop + 502);
  ctx.fillText('NATURAL', stripX + 74, stripTop + 516);

  ctx.textAlign = 'right';
  ctx.font = '700 17px monospace';
  ctx.fillText(options.netWeightLabel, stripX + stripW - 24, stripTop + 558);

  // Clear transparent viewing window cutout in lower half
  const winX = 118;
  const winY = 638;
  const winW = w - 236;
  const winH = 408;
  const winR = 26;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(winX, winY, winW, winH, winR);
  ctx.clip();
  ctx.clearRect(winX, winY, winW, winH);
  ctx.fillStyle = 'rgba(255, 250, 240, 0.08)';
  ctx.fillRect(winX, winY, winW, winH);
  const ref = ctx.createLinearGradient(winX, winY, winX + winW, winY + winH);
  ref.addColorStop(0, 'rgba(255,255,255,0.24)');
  ref.addColorStop(0.35, 'rgba(255,255,255,0.02)');
  ref.addColorStop(0.7, 'rgba(255,255,255,0.12)');
  ref.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = ref;
  ctx.fillRect(winX, winY, winW, winH);
  ctx.restore();

  ctx.strokeStyle = 'rgba(92, 58, 28, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(winX, winY, winW, winH, winR);
  ctx.stroke();

  const frontTex = new THREE.CanvasTexture(frontCanvas);
  frontTex.colorSpace = THREE.SRGBColorSpace;
  frontTex.anisotropy = maxAnisotropy;

  // 3. BACK PANEL: Kraft paper + printed back label with handwritten customer name (no fake blend title!)
  const backCanvas = document.createElement('canvas');
  backCanvas.width = w;
  backCanvas.height = h;
  const bCtx = backCanvas.getContext('2d')!;
  bCtx.drawImage(kraftCanvas, 0, 0, w, h);

  const cardX = 82;
  const cardY = 112;
  const cardW = w - 164;
  const cardH = h - 208;
  bCtx.fillStyle = '#FCF7EE';
  bCtx.beginPath();
  bCtx.roundRect(cardX, cardY, cardW, cardH, 24);
  bCtx.fill();

  // Accent header stripe on back label
  bCtx.fillStyle = options.accentColor;
  bCtx.beginPath();
  bCtx.roundRect(cardX, cardY, cardW, 134, [24, 24, 0, 0]);
  bCtx.fill();

  bCtx.fillStyle = '#FFFFFF';
  bCtx.textAlign = 'center';
  bCtx.font = 'italic 700 44px Georgia, serif';
  bCtx.fillText('Hola Granola', w / 2, cardY + 64);
  bCtx.font = '600 18px system-ui, sans-serif';
  bCtx.fillText('SMALL-BATCH BESPOKE RECIPE', w / 2, cardY + 104);

  // Interactive Handwritten Signature Box for Customer Name (clickable on carton!)
  const sigBoxX = cardX + 38;
  const sigBoxY = cardY + 174;
  const sigBoxW = cardW - 76;
  const sigBoxH = 192;

  bCtx.fillStyle = '#FAF1E2';
  bCtx.strokeStyle = '#D7C3A8';
  bCtx.lineWidth = 3;
  bCtx.beginPath();
  bCtx.roundRect(sigBoxX, sigBoxY, sigBoxW, sigBoxH, 16);
  bCtx.fill();
  bCtx.setLineDash([8, 6]);
  bCtx.stroke();
  bCtx.setLineDash([]);

  bCtx.fillStyle = '#7D644F';
  bCtx.font = '600 18px system-ui, sans-serif';
  bCtx.fillText('FRESHLY CRAFTED & PACKED FOR', w / 2, sigBoxY + 44);

  // Signature baseline
  bCtx.strokeStyle = '#C9B193';
  bCtx.lineWidth = 2.5;
  bCtx.beginPath();
  bCtx.moveTo(sigBoxX + 46, sigBoxY + 144);
  bCtx.lineTo(sigBoxX + sigBoxW - 46, sigBoxY + 144);
  bCtx.stroke();

  if (options.customerName.trim()) {
    bCtx.fillStyle = '#241811';
    bCtx.font = '700 72px "Caveat", "Brush Script MT", cursive';
    const cleanName = options.customerName.trim().slice(0, 22);
    bCtx.fillText(cleanName, w / 2, sigBoxY + 132);
  } else {
    bCtx.fillStyle = '#9D8369';
    bCtx.font = '600 44px "Caveat", "Brush Script MT", cursive';
    bCtx.fillText('Click here to write your name', w / 2, sigBoxY + 128);
  }

  // Ingredients & Nutrition Box on back
  bCtx.fillStyle = '#F4EBDD';
  bCtx.beginPath();
  bCtx.roundRect(cardX + 38, cardY + 400, cardW - 76, 304, 16);
  bCtx.fill();

  bCtx.textAlign = 'left';
  bCtx.fillStyle = '#4B3A2C';
  bCtx.font = '700 20px system-ui, sans-serif';
  bCtx.fillText('INGREDIENTS INSIDE', cardX + 64, cardY + 446);

  // Wrap ingredient list cleanly
  bCtx.font = '500 21px system-ui, sans-serif';
  bCtx.fillStyle = '#2A1E16';
  const words = options.ingredientsLine.split(' ');
  let line = '';
  let ly = cardY + 490;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (bCtx.measureText(test).width > cardW - 134) {
      bCtx.fillText(line, cardX + 64, ly);
      line = word;
      ly += 32;
    } else {
      line = test;
    }
  }
  if (line) bCtx.fillText(line, cardX + 64, ly);

  // Nutrition summary row
  bCtx.fillStyle = '#A45D23';
  bCtx.font = '700 22px monospace';
  bCtx.fillText(options.nutritionLine, cardX + 64, cardY + 668);

  // Footer
  bCtx.textAlign = 'center';
  bCtx.fillStyle = '#6E5A47';
  bCtx.font = '600 19px system-ui, sans-serif';
  bCtx.fillText(`${options.netWeightLabel} · holagranola.in`, w / 2, cardY + cardH - 46);

  const backTex = new THREE.CanvasTexture(backCanvas);
  backTex.colorSpace = THREE.SRGBColorSpace;
  backTex.anisotropy = maxAnisotropy;

  return { frontTex, backTex, sideKraftTex };
}
