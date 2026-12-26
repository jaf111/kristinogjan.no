// Tegnede teksturer: treverk, låvedør og hjelpere for flislegging.
import * as THREE from 'three';
import { TILE, clamp } from './config.js';

// Fast tilfeldighet, så treverket ser likt ut hver gang.
export function randomSource(seed) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

// Bordkledning tegnet på et lerret. 512 px tilsvarer TILE meter.
// Bordene har ulik bredde, svak fargeforskjell, årer og kvister, slik at flaten
// ligner værbitt treverk og ikke striper. Gir også et relieffkart for sprekkene.
export function woodTexture({ base, boardPx, vertical, seed, contrast = 0.14, varied = false, worn = false }) {
  const size = 512;
  const random = randomSource(seed);
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  for (const target of [colorCanvas, bumpCanvas]) { target.width = size; target.height = size; }
  const color = colorCanvas.getContext('2d');
  const bump = bumpCanvas.getContext('2d');
  // Tegner et rektangel langs bordretningen: «across» er på tvers av bordene.
  const rect = (context, across, along, width, length) => {
    if (vertical) context.fillRect(across, along, width, length); else context.fillRect(along, across, length, width);
  };
  bump.fillStyle = '#c8c8c8';
  bump.fillRect(0, 0, size, size);
  // Slitte gulv er blanke noen steder og matte andre: eget kart for glansen.
  const roughCanvas = worn ? document.createElement('canvas') : null;
  const rough = roughCanvas ? roughCanvas.getContext('2d') : null;
  if (roughCanvas) { roughCanvas.width = size; roughCanvas.height = size; }

  let offset = 0;
  while (offset < size) {
    const width = Math.min(size - offset, Math.round(boardPx * (0.7 + random() * 0.6)));
    const shade = 1 - contrast / 2 + random() * contrast;
    // Gamle vegger har bord i ulike toner: noen grå, noen rødlige, noen lyse
    let tone = base;
    if (varied) {
      const pick = random();
      const other = pick < 0.28 ? [138, 130, 118] : pick < 0.42 ? [150, 92, 64] : pick < 0.6 ? [192, 148, 94] : null;
      if (other) tone = base.map((c, i) => c * 0.45 + other[i] * 0.55);
    }
    const warm = (random() - 0.5) * 10;
    const [r, g, b] = [tone[0] * shade + warm, tone[1] * shade, tone[2] * shade - warm].map((c) => clamp(Math.round(c), 0, 255));
    color.fillStyle = `rgb(${r}, ${g}, ${b})`;
    rect(color, offset, 0, width, size);
    if (rough) {
      const grey = Math.round(120 + random() * 80);
      rough.fillStyle = `rgb(${grey}, ${grey}, ${grey})`;
      rect(rough, offset, 0, width, size);
    }
    // Årer: mange tynne, svake streker langs bordet
    for (let i = 0; i < 14; i++) {
      const dark = random() < 0.7;
      color.fillStyle = dark ? `rgba(50, 30, 14, ${0.03 + random() * 0.06})` : `rgba(255, 240, 215, ${0.02 + random() * 0.05})`;
      rect(color, offset + random() * width, 0, 1 + random() * 1.5, size);
    }
    // Kvister på noen av bordene
    if (random() < 0.35) {
      const across = offset + width * (0.3 + random() * 0.4);
      const along = random() * size;
      const cx = vertical ? across : along;
      const cy = vertical ? along : across;
      color.fillStyle = 'rgba(60, 36, 18, 0.55)';
      color.beginPath();
      color.ellipse(cx, cy, vertical ? 3 : 5, vertical ? 5 : 3, 0, 0, Math.PI * 2);
      color.fill();
    }
    // Skjøter i lengderetningen, så bordene ikke ser endeløse ut
    if (random() < 0.5) {
      color.fillStyle = 'rgba(30, 18, 8, 0.35)';
      rect(color, offset, random() * size, width, 1.5);
    }
    // Sprekken mellom bordene
    color.fillStyle = 'rgba(28, 16, 8, 0.5)';
    rect(color, offset, 0, 1.5, size);
    bump.fillStyle = '#303030';
    rect(bump, offset, 0, 2.5, size);
    offset += width;
  }
  if (rough) {
    for (let i = 0; i < 46; i++) {
      const glossy = random() < 0.5;
      const cx = random() * size;
      const cy = random() * size;
      const rx = 14 + random() * 60;
      const ry = 8 + random() * 30;
      rough.fillStyle = glossy ? `rgba(70, 70, 70, ${0.25 + random() * 0.3})` : `rgba(235, 235, 235, ${0.2 + random() * 0.3})`;
      rough.beginPath();
      rough.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      rough.fill();
      if (!glossy) {
        color.fillStyle = `rgba(150, 140, 126, ${0.05 + random() * 0.1})`;
        color.beginPath();
        color.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        color.fill();
      }
    }
  }

  const finish = (source, isColor) => {
    const texture = new THREE.CanvasTexture(source);
    if (isColor) texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8;
    return texture;
  };
  const result = { map: finish(colorCanvas, true), bumpMap: finish(bumpCanvas, false), bumpScale: 1.5 };
  if (roughCanvas) result.roughnessMap = finish(roughCanvas, false);
  return result;
}

// Låvedøra sett fra innsiden: to dørblad med kryssbånd.
export function doorTexture(plank = [150, 98, 56], trim = '#6a4424', topRail = false) {
  const textureCanvas = document.createElement('canvas');
  textureCanvas.width = 512;
  textureCanvas.height = 512;
  const context = textureCanvas.getContext('2d');
  const random = randomSource(7);
  for (let x = 0; x < 512; x += 24) {
    const shade = 0.8 + random() * 0.25;
    context.fillStyle = `rgb(${Math.round(plank[0] * shade)}, ${Math.round(plank[1] * shade)}, ${Math.round(plank[2] * shade)})`;
    context.fillRect(x, 0, 24, 512);
    context.fillStyle = 'rgba(35, 20, 10, 0.5)';
    context.fillRect(x, 0, 2, 512);
  }
  // Ramme og kryss på hvert dørblad. Ytterdøra har et tverrbord øverst med krysset under.
  context.strokeStyle = trim;
  context.lineWidth = 22;
  for (const left of [8, 264]) {
    const crossTop = topRail ? 130 : 14;
    context.strokeRect(left + 6, 14, 228, 484);
    context.beginPath();
    if (topRail) { context.moveTo(left + 6, crossTop); context.lineTo(left + 234, crossTop); }
    context.moveTo(left + 6, crossTop); context.lineTo(left + 234, 498);
    context.moveTo(left + 234, crossTop); context.lineTo(left + 6, 498);
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(textureCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Gjør om UV fra 0..1 til meter, slik at alle flater får like brede bord.
export function tileUV(geometry, width, height) {
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * width) / TILE, (uv.getY(i) * height) / TILE);
  return geometry;
}
