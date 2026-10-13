import * as THREE from 'three';

function paintCanvas(
  size: number,
  draw: (context: CanvasRenderingContext2D, size: number) => void,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser cannot create a 2D canvas for textures.');
  draw(context, size);
  return canvas;
}

function tiling(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** A base colour broken up with random darker and lighter blotches. */
export function speckledTexture(base: string, speckles: readonly string[]): THREE.CanvasTexture {
  const canvas = paintCanvas(256, (context, size) => {
    context.fillStyle = base;
    context.fillRect(0, 0, size, size);
    for (let index = 0; index < 900; index++) {
      context.fillStyle = speckles[index % speckles.length] ?? base;
      context.globalAlpha = 0.08 + Math.random() * 0.2;
      const radius = 1 + Math.random() * 7;
      context.beginPath();
      context.arc(Math.random() * size, Math.random() * size, radius, 0, Math.PI * 2);
      context.fill();
    }
  });
  return tiling(canvas);
}

/** Transparent diamond mesh for the chain-link fence. */
export function chainLinkTexture(): THREE.CanvasTexture {
  const canvas = paintCanvas(64, (context, size) => {
    context.strokeStyle = '#c9ced4';
    context.lineWidth = 3;
    context.beginPath();
    for (const [fromX, fromY, toX, toY] of [
      [0, size / 2, size / 2, 0],
      [size / 2, 0, size, size / 2],
      [size, size / 2, size / 2, size],
      [size / 2, size, 0, size / 2],
    ] as const) {
      context.moveTo(fromX, fromY);
      context.lineTo(toX, toY);
    }
    context.stroke();
  });
  return tiling(canvas);
}

/** A vertical gradient for the sky, top colour first. */
export function skyTexture(stops: readonly string[]): THREE.CanvasTexture {
  const canvas = paintCanvas(256, (context, size) => {
    const gradient = context.createLinearGradient(0, 0, 0, size);
    stops.forEach((color, index) => {
      gradient.addColorStop(index / (stops.length - 1), color);
    });
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Diagonal yellow and black warning stripes for the rims of death pits. */
export function hazardStripeTexture(): THREE.CanvasTexture {
  const canvas = paintCanvas(64, (context, size) => {
    context.fillStyle = '#f4c20d';
    context.fillRect(0, 0, size, size);
    context.fillStyle = '#17171a';
    for (let offset = -size; offset < size * 2; offset += size / 2) {
      context.beginPath();
      context.moveTo(offset, 0);
      context.lineTo(offset + size / 4, 0);
      context.lineTo(offset - size * 0.75, size);
      context.lineTo(offset - size, size);
      context.closePath();
      context.fill();
    }
  });
  return tiling(canvas);
}
