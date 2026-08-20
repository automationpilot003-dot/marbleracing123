import * as THREE from 'three';
import { CountryBallConfig } from '../types';

/**
 * Procedural Texture Generator for Countryballs and Track Elements
 */

export class TextureFactory {
  private static flagTextureCache: Map<string, THREE.CanvasTexture> = new Map();
  private static materialCache: Map<string, THREE.Material> = new Map();

  /**
   * Generates spherical equirectangular texture for each countryball
   */
  public static getCountryBallTexture(country: CountryBallConfig): THREE.CanvasTexture {
    if (this.flagTextureCache.has(country.id)) {
      return this.flagTextureCache.get(country.id)!;
    }

    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    // 1. Draw Flag Background & Symbols
    this.drawFlag(ctx, country.id, canvas.width, canvas.height);

    // 2. Draw Iconic Countryball Eyes on the front hemisphere (center around x = 512, y = 256)
    this.drawCountryballEyes(ctx, canvas.width, canvas.height);

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = true;

    this.flagTextureCache.set(country.id, texture);
    return texture;
  }

  private static drawFlag(
    ctx: CanvasRenderingContext2D,
    countryId: string,
    w: number,
    h: number
  ) {
    ctx.save();

    switch (countryId) {
      case 'india': {
        // Saffron, White, Green horizontal tricolor
        ctx.fillStyle = '#FF9933';
        ctx.fillRect(0, 0, w, h / 3);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, h / 3, w, h / 3);
        ctx.fillStyle = '#138808';
        ctx.fillRect(0, (2 * h) / 3, w, h / 3);

        // Ashoka Chakra (Navy blue wheel with 24 spokes) in center
        const cx = w / 2;
        const cy = h / 2;
        const r = h / 7;
        ctx.strokeStyle = '#000080';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#000080';
        ctx.beginPath();
        ctx.arc(cx, cy, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.lineWidth = 2.5;
        for (let i = 0; i < 24; i++) {
          const angle = (i * Math.PI) / 12;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
          ctx.stroke();
        }
        break;
      }

      case 'china': {
        // Red background
        ctx.fillStyle = '#EE1C25';
        ctx.fillRect(0, 0, w, h);

        // Big golden star & 4 small arc stars
        ctx.fillStyle = '#FFFF00';
        this.drawStar(ctx, w * 0.18, h * 0.32, 5, 48, 20);
        this.drawStar(ctx, w * 0.32, h * 0.16, 5, 16, 7, -0.4);
        this.drawStar(ctx, w * 0.38, h * 0.28, 5, 16, 7, 0.2);
        this.drawStar(ctx, w * 0.38, h * 0.44, 5, 16, 7, 0);
        this.drawStar(ctx, w * 0.32, h * 0.56, 5, 16, 7, -0.4);

        // Also duplicate for spherical symmetry on back side
        this.drawStar(ctx, w * 0.68, h * 0.32, 5, 48, 20);
        break;
      }

      case 'usa': {
        // 13 Red & White stripes
        const stripeH = h / 13;
        for (let i = 0; i < 13; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#B22234' : '#FFFFFF';
          ctx.fillRect(0, i * stripeH, w, stripeH);
        }
        // Blue canton
        ctx.fillStyle = '#3C3B6E';
        ctx.fillRect(0, 0, w * 0.42, (7 * h) / 13);
        ctx.fillRect(w * 0.58, 0, w * 0.42, (7 * h) / 13);

        // White stars in canton
        ctx.fillStyle = '#FFFFFF';
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 6; c++) {
            this.drawStar(ctx, 35 + c * 58, 22 + r * 45, 5, 10, 4);
          }
        }
        break;
      }

      case 'indonesia': {
        // Red top, White bottom
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(0, 0, w, h / 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, h / 2, w, h / 2);
        break;
      }

      case 'pakistan': {
        // Green field with white hoist band
        ctx.fillStyle = '#01411C';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w * 0.22, h);
        ctx.fillRect(w * 0.5, 0, w * 0.12, h);

        // Crescent moon & Star
        const cx = w * 0.65;
        const cy = h * 0.5;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(cx, cy, 75, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#01411C';
        ctx.beginPath();
        ctx.arc(cx + 26, cy - 14, 68, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        this.drawStar(ctx, cx + 38, cy - 35, 5, 24, 10, 0.4);
        break;
      }

      case 'nigeria': {
        // Green, White, Green vertical triband
        ctx.fillStyle = '#008751';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(w * 0.33, 0, w * 0.34, h);
        break;
      }

      case 'brazil': {
        // Green background
        ctx.fillStyle = '#009739';
        ctx.fillRect(0, 0, w, h);

        // Yellow rhombus (diamond)
        ctx.fillStyle = '#FEDD00';
        ctx.beginPath();
        ctx.moveTo(w / 2, h * 0.12);
        ctx.lineTo(w * 0.88, h / 2);
        ctx.lineTo(w / 2, h * 0.88);
        ctx.lineTo(w * 0.12, h / 2);
        ctx.closePath();
        ctx.fill();

        // Blue circle with white celestial band
        const cx = w / 2;
        const cy = h / 2;
        const r = h * 0.26;
        ctx.fillStyle = '#012169';
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();

        // White curved band
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(cx, cy + 40, r * 1.05, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        break;
      }

      case 'bangladesh': {
        // Green field with red circle
        ctx.fillStyle = '#006A4E';
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = '#F42A41';
        ctx.beginPath();
        ctx.arc(w * 0.45, h / 2, h * 0.32, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'russia': {
        // White, Blue, Red horizontal tricolor
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h / 3);
        ctx.fillStyle = '#0039A6';
        ctx.fillRect(0, h / 3, w, h / 3);
        ctx.fillStyle = '#D52B1E';
        ctx.fillRect(0, (2 * h) / 3, w, h / 3);
        break;
      }

      case 'ethiopia': {
        // Green, Yellow, Red tricolor
        ctx.fillStyle = '#078930';
        ctx.fillRect(0, 0, w, h / 3);
        ctx.fillStyle = '#FCDD09';
        ctx.fillRect(0, h / 3, w, h / 3);
        ctx.fillStyle = '#DA121A';
        ctx.fillRect(0, (2 * h) / 3, w, h / 3);

        // Blue disk with yellow star & rays in center
        const cx = w / 2;
        const cy = h / 2;
        ctx.fillStyle = '#0F47AF';
        ctx.beginPath();
        ctx.arc(cx, cy, h * 0.22, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FCDD09';
        this.drawStar(ctx, cx, cy, 5, 52, 22);
        break;
      }

      case 'mexico': {
        // Green, White, Red vertical triband
        ctx.fillStyle = '#006847';
        ctx.fillRect(0, 0, w / 3, h);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(w / 3, 0, w / 3, h);
        ctx.fillStyle = '#CE1126';
        ctx.fillRect((2 * w) / 3, 0, w / 3, h);

        // Mexican Golden Eagle Emblem in center
        const cx = w / 2;
        const cy = h / 2;
        ctx.fillStyle = '#8B4513';
        ctx.beginPath();
        ctx.ellipse(cx, cy, 45, 55, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#006847';
        ctx.beginPath();
        ctx.arc(cx, cy + 30, 24, 0, Math.PI);
        ctx.fill();

        ctx.fillStyle = '#DAA520';
        this.drawStar(ctx, cx, cy - 10, 5, 20, 9);
        break;
      }

      case 'japan': {
        // White field with Crimson Red Sun
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = '#BC002D';
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, h * 0.3, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'egypt': {
        // Red, White, Black horizontal tricolor
        ctx.fillStyle = '#CE1126';
        ctx.fillRect(0, 0, w, h / 3);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, h / 3, w, h / 3);
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, (2 * h) / 3, w, h / 3);

        // Golden Eagle of Saladin in center
        const cx = w / 2;
        const cy = h / 2;
        ctx.fillStyle = '#C09300';
        ctx.beginPath();
        ctx.moveTo(cx - 30, cy - 25);
        ctx.lineTo(cx + 30, cy - 25);
        ctx.lineTo(cx + 20, cy + 35);
        ctx.lineTo(cx - 20, cy + 35);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(cx - 10, cy - 15, 20, 25);
        break;
      }

      case 'philippines': {
        // Royal Blue top, Scarlet Red bottom
        ctx.fillStyle = '#0038A8';
        ctx.fillRect(0, 0, w, h / 2);
        ctx.fillStyle = '#CE1126';
        ctx.fillRect(0, h / 2, w, h / 2);

        // White Equilateral Triangle on the hoist
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(w * 0.42, h / 2);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();

        // Golden Sun & 3 stars
        const cx = w * 0.14;
        const cy = h / 2;
        ctx.fillStyle = '#FCD116';
        ctx.beginPath();
        ctx.arc(cx, cy, 26, 0, Math.PI * 2);
        ctx.fill();

        this.drawStar(ctx, w * 0.05, h * 0.22, 5, 12, 5);
        this.drawStar(ctx, w * 0.05, h * 0.78, 5, 12, 5);
        this.drawStar(ctx, w * 0.32, h * 0.5, 5, 12, 5);
        break;
      }

      case 'dr_congo': {
        // Sky blue field
        ctx.fillStyle = '#007FFF';
        ctx.fillRect(0, 0, w, h);

        // Diagonal Red stripe with Yellow borders
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(w, 0);
        ctx.strokeStyle = '#FCD116';
        ctx.lineWidth = 110;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(w, 0);
        ctx.strokeStyle = '#CE1126';
        ctx.lineWidth = 75;
        ctx.stroke();
        ctx.restore();

        // Yellow star in canton
        ctx.fillStyle = '#FCD116';
        this.drawStar(ctx, w * 0.18, h * 0.28, 5, 45, 19);
        break;
      }

      default: {
        ctx.fillStyle = '#3b82f6';
        ctx.fillRect(0, 0, w, h);
      }
    }

    ctx.restore();
  }

  /**
   * Draws cute, iconic countryball eyes on the sphere front
   */
  private static drawCountryballEyes(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number
  ) {
    const cx = w / 2;
    const cy = h / 2 - 8;
    const eyeSpacing = 42;
    const eyeWidth = 24;
    const eyeHeight = 34;

    const drawSingleEye = (x: number) => {
      ctx.save();
      // Outer dark border
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.ellipse(x, cy, eyeWidth + 4, eyeHeight + 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Inner white glossy eye
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(x, cy, eyeWidth, eyeHeight, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pupil (focused slightly forward/down)
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(x + 4, cy + 4, 11, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cute white catchlight highlight
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x + 1, cy - 6, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 7, cy + 10, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    drawSingleEye(cx - eyeSpacing);
    drawSingleEye(cx + eyeSpacing);
  }

  private static drawStar(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    spikes: number,
    outerR: number,
    innerR: number,
    rotation: number = 0
  ) {
    let rot = (Math.PI / 2) * 3 + rotation;
    let x = cx;
    let y = cy;
    const step = Math.PI / spikes;

    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      x = cx + Math.cos(rot) * outerR;
      y = cy + Math.sin(rot) * outerR;
      ctx.lineTo(x, y);
      rot += step;

      x = cx + Math.cos(rot) * innerR;
      y = cy + Math.sin(rot) * innerR;
      ctx.lineTo(x, y);
      rot += step;
    }
    ctx.lineTo(cx, cy - outerR);
    ctx.closePath();
    ctx.fill();
  }

  // --- PROCEDURAL ENVIRONMENT TEXTURES ---

  /**
   * Checkered finish line pattern texture
   */
  public static getCheckeredTexture(): THREE.CanvasTexture {
    const key = 'checkered_finish';
    if (this.flagTextureCache.has(key)) return this.flagTextureCache.get(key)!;

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    const size = 32;
    for (let y = 0; y < 256; y += size) {
      for (let x = 0; x < 256; x += size) {
        const isEven = (x / size + y / size) % 2 === 0;
        ctx.fillStyle = isEven ? '#FFFFFF' : '#111827';
        ctx.fillRect(x, y, size, size);
      }
    }

    // Add bright golden trim lines
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(0, 0, 256, 12);
    ctx.fillRect(0, 244, 256, 12);

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    this.flagTextureCache.set(key, texture);
    return texture;
  }

  /**
   * Spring bounce pad bullseye texture
   */
  public static getBouncePadTexture(): THREE.CanvasTexture {
    const key = 'bounce_pad';
    if (this.flagTextureCache.has(key)) return this.flagTextureCache.get(key)!;

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#EF4444';
    ctx.fillRect(0, 0, 256, 256);

    const cx = 128;
    const cy = 128;
    const rings = [
      { r: 110, color: '#FACC15' },
      { r: 85, color: '#EF4444' },
      { r: 60, color: '#FFFFFF' },
      { r: 35, color: '#3B82F6' },
      { r: 15, color: '#FACC15' },
    ];

    rings.forEach((ring) => {
      ctx.fillStyle = ring.color;
      ctx.beginPath();
      ctx.arc(cx, cy, ring.r, 0, Math.PI * 2);
      ctx.fill();
    });

    const texture = new THREE.CanvasTexture(canvas);
    this.flagTextureCache.set(key, texture);
    return texture;
  }

  /**
   * Cartoon Grass Platform Top Texture
   */
  public static getGrassTexture(tint: number): THREE.CanvasTexture {
    const key = `grass_${tint}`;
    if (this.flagTextureCache.has(key)) return this.flagTextureCache.get(key)!;

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    const hex = '#' + tint.toString(16).padStart(6, '0');
    ctx.fillStyle = hex;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle cartoon lawn checker pattern
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    for (let y = 0; y < 256; y += 32) {
      for (let x = 0; x < 256; x += 32) {
        if ((x / 32 + y / 32) % 2 === 0) {
          ctx.fillRect(x, y, 32, 32);
        }
      }
    }

    // Little cute flowers/daisies dots
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 16; i++) {
      const fx = (i * 67) % 240 + 8;
      const fy = (i * 113) % 240 + 8;
      ctx.beginPath();
      ctx.arc(fx, fy, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(4, 4);
    this.flagTextureCache.set(key, texture);
    return texture;
  }

  /**
   * Cartoon Brick / Dirt Side Texture
   */
  public static getDirtTexture(tint: number): THREE.CanvasTexture {
    const key = `dirt_${tint}`;
    if (this.flagTextureCache.has(key)) return this.flagTextureCache.get(key)!;

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    const hex = '#' + tint.toString(16).padStart(6, '0');
    ctx.fillStyle = hex;
    ctx.fillRect(0, 0, 256, 256);

    // Layered soil & brick outlines
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.lineWidth = 4;
    const brickH = 32;
    const brickW = 64;

    for (let y = 0; y < 256; y += brickH) {
      const row = Math.floor(y / brickH);
      const xOffset = (row % 2) * (brickW / 2);

      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();

      for (let x = -brickW; x < 256 + brickW; x += brickW) {
        ctx.beginPath();
        ctx.moveTo(x + xOffset, y);
        ctx.lineTo(x + xOffset, y + brickH);
        ctx.stroke();
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    this.flagTextureCache.set(key, texture);
    return texture;
  }
}
