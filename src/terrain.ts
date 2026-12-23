import type { TerrainProfile, WorldTheme } from './types';

export const WORLD_WIDTH = 800;
export const WORLD_HEIGHT = 450;

export interface TerrainProp {
  x: number;
  y: number;
  kind: 'tree' | 'bush' | 'rock' | 'cactus' | 'crystal' | 'spire';
  scale: number;
  alive: boolean;
}

interface ThemePalette {
  skyTop: string;
  skyBottom: string;
  celestialColor: string;
  cloudColor: string;
  mountainFar: string;
  mountainMid: string;
  crustLight: [number, number, number];
  crust: [number, number, number];
  crustDark: [number, number, number];
  underCrust: [number, number, number];
  dirtLight: [number, number, number];
  dirt: [number, number, number];
  dirtDark: [number, number, number];
  rockLight: [number, number, number];
  rock: [number, number, number];
  rockDark: [number, number, number];
  accentVein: [number, number, number];
  scorchInner: [number, number, number];
  scorchOuter: [number, number, number];
}

export const THEME_PALETTES: Record<WorldTheme, ThemePalette> = {
  highlands: {
    skyTop: '#0b132b',
    skyBottom: '#1c3b63',
    celestialColor: '#fef9c3',
    cloudColor: 'rgba(148, 184, 224, 0.14)',
    mountainFar: '#132442',
    mountainMid: '#1a3154',
    crustLight: [110, 231, 135],
    crust: [64, 196, 108],
    crustDark: [34, 152, 78],
    underCrust: [72, 46, 28],
    dirtLight: [142, 92, 54],
    dirt: [115, 70, 41],
    dirtDark: [88, 52, 31],
    rockLight: [96, 112, 134],
    rock: [71, 85, 105],
    rockDark: [51, 63, 80],
    accentVein: [120, 136, 156],
    scorchInner: [28, 24, 24],
    scorchOuter: [56, 42, 34],
  },
  desert: {
    skyTop: '#1e163d',
    skyBottom: '#b44818',
    celestialColor: '#fde047',
    cloudColor: 'rgba(253, 186, 116, 0.16)',
    mountainFar: '#4c180c',
    mountainMid: '#782812',
    crustLight: [253, 214, 112],
    crust: [242, 181, 68],
    crustDark: [217, 145, 42],
    underCrust: [148, 86, 36],
    dirtLight: [204, 132, 68],
    dirt: [178, 106, 52],
    dirtDark: [145, 82, 38],
    rockLight: [142, 82, 54],
    rock: [114, 62, 42],
    rockDark: [86, 46, 32],
    accentVein: [180, 116, 76],
    scorchInner: [34, 22, 18],
    scorchOuter: [68, 42, 30],
  },
  arctic: {
    skyTop: '#072238',
    skyBottom: '#2d8ab8',
    celestialColor: '#e0f2fe',
    cloudColor: 'rgba(224, 242, 254, 0.18)',
    mountainFar: '#0c3c5c',
    mountainMid: '#15557a',
    crustLight: [248, 250, 252],
    crust: [226, 236, 246],
    crustDark: [186, 206, 224],
    underCrust: [114, 154, 186],
    dirtLight: [148, 188, 216],
    dirt: [116, 158, 188],
    dirtDark: [86, 124, 156],
    rockLight: [82, 104, 128],
    rock: [56, 74, 96],
    rockDark: [38, 52, 70],
    accentVein: [165, 224, 248],
    scorchInner: [32, 40, 52],
    scorchOuter: [64, 78, 96],
  },
  volcanic: {
    skyTop: '#09090c',
    skyBottom: '#541212',
    celestialColor: '#f87171',
    cloudColor: 'rgba(248, 113, 113, 0.12)',
    mountainFar: '#1f0b0d',
    mountainMid: '#361214',
    crustLight: [120, 113, 108],
    crust: [87, 83, 78],
    crustDark: [58, 54, 52],
    underCrust: [36, 32, 34],
    dirtLight: [74, 70, 74],
    dirt: [54, 52, 56],
    dirtDark: [38, 36, 40],
    rockLight: [48, 44, 48],
    rock: [32, 30, 34],
    rockDark: [20, 18, 22],
    accentVein: [239, 68, 68],
    scorchInner: [16, 12, 14],
    scorchOuter: [92, 28, 18],
  },
};

function hash2D(x: number, y: number): number {
  let n = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  n = (n ^ (n >> 13)) * 1274126177;
  return (n ^ (n >> 16)) >>> 0;
}

// Material IDs: 0 = empty, 1 = dirt, 2 = rock, 3 = crust, 4 = scorched inner, 5 = scorched outer
export class Terrain {
  public width = WORLD_WIDTH;
  public height = WORLD_HEIGHT;
  public mask: Uint8Array;
  public readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private imageData: ImageData;
  public theme: WorldTheme = 'highlands';
  public activeProfile: Exclude<TerrainProfile, 'random'> = 'alpine';
  public props: TerrainProp[] = [];
  private dirty = true;
  private seed = 1;

  constructor() {
    this.mask = new Uint8Array(this.width * this.height);
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Could not create terrain 2D context');
    this.ctx = ctx;
    this.imageData = ctx.createImageData(this.width, this.height);
  }

  public resize(width: number, height: number): void {
    if (this.width === width && this.height === height) return;
    this.width = width;
    this.height = height;
    this.mask = new Uint8Array(width * height);
    this.canvas.width = width;
    this.canvas.height = height;
    this.imageData = this.ctx.createImageData(width, height);
  }

  public generate(
    theme: WorldTheme,
    width = this.width,
    height = this.height,
    profile: TerrainProfile = 'random'
  ): void {
    this.resize(width, height);
    this.theme = theme;
    this.mask.fill(0);
    this.props = [];
    this.seed = Math.floor(Math.random() * 10000);

    const profiles: Array<Exclude<TerrainProfile, 'random'>> = [
      'alpine',
      'peaks',
      'mesas',
      'hills',
    ];
    this.activeProfile =
      profile === 'random'
        ? profiles[Math.floor(Math.random() * profiles.length)]
        : profile;

    const p1 = Math.random() * Math.PI * 2;
    const p2 = Math.random() * Math.PI * 2;
    const p3 = Math.random() * Math.PI * 2;
    const p4 = Math.random() * Math.PI * 2;

    // Precompute dramatic mountain peaks for 'alpine' and 'peaks'
    const peakCount =
      this.activeProfile === 'peaks'
        ? Math.max(1, Math.round(this.width / 550))
        : Math.max(3, Math.round(this.width / 230));
    const mountainPeaks: Array<{ cx: number; height: number; width: number }> = [];
    for (let i = 0; i < peakCount; i++) {
      const frac = (i + 0.5) / peakCount;
      const cx =
        this.activeProfile === 'peaks'
          ? this.width * (0.28 + frac * 0.44) + (Math.random() - 0.5) * 70
          : this.width * (0.08 + frac * 0.84) + (Math.random() - 0.5) * 60;
      const peakH =
        this.activeProfile === 'peaks'
          ? this.height * (0.46 + Math.random() * 0.16)
          : this.height * (0.32 + Math.random() * 0.24);
      const peakW =
        this.activeProfile === 'peaks'
          ? 145 + Math.random() * 75
          : 85 + Math.random() * 75;
      mountainPeaks.push({ cx, height: peakH, width: peakW });
    }

    const heights = new Float32Array(this.width);

    for (let x = 0; x < this.width; x++) {
      const nx = x / this.width;
      let y = this.height * 0.68;

      if (this.activeProfile === 'alpine') {
        // Organic alpine mountains: blended shoulder curve + ridged crags
        let peakLift = 0;
        for (const pk of mountainPeaks) {
          const dist = Math.abs(x - pk.cx);
          if (dist < pk.width) {
            const t = 1 - dist / pk.width;
            const curve = Math.pow(t, 1.5) * 0.7 + Math.sin(t * Math.PI * 0.5) * 0.3;
            const lift = pk.height * curve;
            if (lift > peakLift) peakLift = lift;
          }
        }
        const ridge1 = (1 - Math.abs(Math.sin(nx * Math.PI * 4.5 + p1))) * 58;
        const ridge2 = (1 - Math.abs(Math.sin(nx * Math.PI * 11.2 + p2))) * 24;
        const crag = Math.sin(nx * Math.PI * 27 + p3) * 8;
        y = this.height * 0.78 - peakLift - ridge1 - ridge2 + crag;
      } else if (this.activeProfile === 'peaks') {
        // Towering central mountain barrier with playable valleys on the sides
        let peakLift = 0;
        for (const pk of mountainPeaks) {
          const dist = Math.abs(x - pk.cx);
          if (dist < pk.width) {
            const t = 1 - dist / pk.width;
            peakLift = Math.max(peakLift, pk.height * Math.pow(t, 1.2));
          }
        }
        const foothill =
          Math.sin(nx * Math.PI * 3.8 + p1) * 34 +
          (1 - Math.abs(Math.sin(nx * Math.PI * 12 + p2))) * 18;
        y = this.height * 0.76 - peakLift - foothill;
      } else if (this.activeProfile === 'mesas') {
        // Stepped high plateaus & deep canyons
        const raw =
          Math.sin(nx * Math.PI * 3.1 + p1) * 0.55 +
          Math.sin(nx * Math.PI * 6.4 + p2) * 0.3 +
          Math.cos(nx * Math.PI * 1.9 + p4) * 0.25;
        // Quantize gently into flat-topped mesas with steep walls
        const stepped = Math.tanh(Math.sin(raw * 3.2) * 3.8);
        const detail = Math.sin(nx * Math.PI * 19 + p3) * 5;
        y = this.height * 0.54 - stepped * (this.height * 0.23) + detail;
      } else {
        // Classic rolling hills
        y =
          this.height * 0.58 +
          Math.sin(nx * Math.PI * 2.6 + p1) * (this.height * 0.15) +
          Math.sin(nx * Math.PI * 6.1 + p2) * (this.height * 0.08) +
          Math.sin(nx * Math.PI * 13.5 + p3) * 12;
      }

      heights[x] = Math.max(
        Math.round(this.height * 0.14),
        Math.min(this.height - 42, y)
      );
    }

    for (let x = 0; x < this.width; x++) {
      const nx = x / this.width;
      const surfaceY = Math.round(heights[x]);
      // Steep cliffs get thinner crust and exposed rock closer to the surface
      const leftY = heights[Math.max(0, x - 3)];
      const rightY = heights[Math.min(this.width - 1, x + 3)];
      const steepness = Math.abs(rightY - leftY);

      const crustDepth =
        steepness > 7 ? 2 : 5 + ((x * 5 + (hash2D(x, this.seed) & 3)) % 3);
      const rockOffset =
        steepness > 7
          ? 12
          : 34 +
            Math.round(Math.sin(nx * 16 + p2) * 14) +
            Math.round(Math.cos(nx * 31 + p3) * 6);
      const rockStart = surfaceY + rockOffset;

      for (let y = surfaceY; y < this.height; y++) {
        const idx = y * this.width + x;
        if (y < surfaceY + crustDepth) {
          this.mask[idx] = 3;
        } else if (y >= rockStart) {
          this.mask[idx] = 2;
        } else {
          this.mask[idx] = 1;
        }
      }
    }

    this.generateProps();
    this.dirty = true;
    this.syncImage();
  }

  private generateProps(): void {
    const count = Math.round((this.width / 800) * 26) + Math.floor(Math.random() * 10);
    for (let i = 0; i < count; i++) {
      const x = 18 + Math.floor(Math.random() * (this.width - 36));
      const y = this.getSurfaceY(x);
      if (y >= this.height - 10) continue;
      // Avoid placing trees on sheer vertical cliffs
      if (Math.abs(this.getSurfaceY(x + 4) - this.getSurfaceY(x - 4)) > 8) {
        continue;
      }

      let kind: TerrainProp['kind'] = 'rock';
      const r = Math.random();
      if (this.theme === 'highlands') {
        kind = r < 0.45 ? 'tree' : r < 0.78 ? 'bush' : 'rock';
      } else if (this.theme === 'desert') {
        kind = r < 0.55 ? 'cactus' : 'rock';
      } else if (this.theme === 'arctic') {
        kind = r < 0.45 ? 'tree' : r < 0.8 ? 'crystal' : 'rock';
      } else {
        kind = r < 0.6 ? 'spire' : 'rock';
      }

      this.props.push({
        x,
        y,
        kind,
        scale: 0.85 + Math.random() * 0.4,
        alive: true,
      });
    }
  }

  public clearPropsNear(x: number, radius: number): void {
    for (const prop of this.props) {
      if (prop.alive && Math.abs(prop.x - x) < radius) {
        prop.alive = false;
      }
    }
  }

  public isSolid(x: number, y: number): boolean {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix < 0 || ix >= this.width) return false;
    if (iy < 0) return false;
    if (iy >= this.height) return true;
    return this.mask[iy * this.width + ix] !== 0;
  }

  public getSurfaceY(x: number): number {
    const ix = Math.max(0, Math.min(this.width - 1, Math.floor(x)));
    for (let y = 0; y < this.height; y++) {
      if (this.mask[y * this.width + ix] !== 0) {
        return y;
      }
    }
    return this.height;
  }

  public getSlopeAngle(x: number): number {
    const yLeft = this.getSurfaceY(x - 6);
    const yRight = this.getSurfaceY(x + 6);
    return Math.max(-0.58, Math.min(0.58, Math.atan2(yRight - yLeft, 12)));
  }

  public flattenLedge(cx: number, halfWidth = 11): void {
    const icx = Math.max(0, Math.min(this.width - 1, Math.round(cx)));
    const targetY = this.getSurfaceY(icx);
    if (targetY >= this.height - 12) return;

    const minX = Math.max(0, icx - halfWidth);
    const maxX = Math.min(this.width - 1, icx + halfWidth);

    for (let x = minX; x <= maxX; x++) {
      const dist = Math.abs(x - icx);
      // Slight gentle feathering at edges
      const blend = dist <= halfWidth - 3 ? 0 : (dist - (halfWidth - 3)) / 3;
      const curY = this.getSurfaceY(x);
      const colY = Math.min(
        this.height - 12,
        Math.round(targetY + (curY - targetY) * blend)
      );

      // Carve above colY
      for (let y = 0; y < colY; y++) {
        this.mask[y * this.width + x] = 0;
      }
      // Fill below colY if gap
      for (let y = colY; y < Math.min(this.height, colY + 14); y++) {
        const idx = y * this.width + x;
        if (this.mask[idx] === 0) {
          this.mask[idx] = y < colY + 4 ? 3 : 1;
        } else if (y < colY + 3) {
          this.mask[idx] = 3;
        }
      }
    }
    this.dirty = true;
  }

  public carveCircle(cx: number, cy: number, radius: number): void {
    const r2 = radius * radius;
    const innerScorchR2 = (radius + 2.5) * (radius + 2.5);
    const outerScorchR2 = (radius + 5.5) * (radius + 5.5);
    const minX = Math.max(0, Math.floor(cx - radius - 6));
    const maxX = Math.min(this.width - 1, Math.ceil(cx + radius + 6));
    const minY = Math.max(0, Math.floor(cy - radius - 6));
    const maxY = Math.min(this.height - 1, Math.ceil(cy + radius + 6));

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const d2 = dx * dx + dy * dy;
        const idx = y * this.width + x;
        if (d2 <= r2) {
          this.mask[idx] = 0;
        } else if (d2 <= innerScorchR2 && this.mask[idx] !== 0) {
          this.mask[idx] = 4;
        } else if (
          d2 <= outerScorchR2 &&
          this.mask[idx] !== 0 &&
          this.mask[idx] !== 4 &&
          (hash2D(x, y) & 1) === 0
        ) {
          this.mask[idx] = 5;
        }
      }
    }

    for (const prop of this.props) {
      if (!prop.alive) continue;
      if (Math.hypot(prop.x - cx, prop.y - cy) <= radius + 8) {
        prop.alive = false;
      }
    }

    this.dirty = true;
  }

  public addCircle(cx: number, cy: number, radius: number): void {
    const r2 = radius * radius;
    const minX = Math.max(0, Math.floor(cx - radius));
    const maxX = Math.min(this.width - 1, Math.ceil(cx + radius));
    const minY = Math.max(0, Math.floor(cy - radius));
    const maxY = Math.min(this.height - 1, Math.ceil(cy + radius));

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy <= r2) {
          const idx = y * this.width + x;
          if (this.mask[idx] === 0) {
            this.mask[idx] = 1;
          }
        }
      }
    }

    this.dirty = true;
  }

  public stepGravity(maxPasses = 4): boolean {
    let anyMoved = false;

    for (let pass = 0; pass < maxPasses; pass++) {
      let movedThisPass = false;
      for (let x = 0; x < this.width; x++) {
        for (let y = this.height - 2; y >= 0; y--) {
          const idx = y * this.width + x;
          const mat = this.mask[idx];
          if (mat !== 0 && this.mask[idx + this.width] === 0) {
            this.mask[idx + this.width] = mat;
            this.mask[idx] = 0;
            movedThisPass = true;
            anyMoved = true;
          }
        }
      }
      if (!movedThisPass) break;
    }

    if (anyMoved) {
      for (const prop of this.props) {
        if (!prop.alive) continue;
        const sy = this.getSurfaceY(prop.x);
        if (sy > prop.y + 4) {
          prop.alive = false;
        } else {
          prop.y = sy;
        }
      }
      this.dirty = true;
    }
    return anyMoved;
  }

  public syncImage(): void {
    if (!this.dirty) return;
    const palette = THEME_PALETTES[this.theme];
    const data = this.imageData.data;

    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const idx = y * this.width + x;
        const mat = this.mask[idx];
        const pIdx = idx * 4;

        if (mat === 0) {
          data[pIdx + 3] = 0;
          continue;
        }

        const h = hash2D(x + this.seed, y);
        const hBlock = hash2D((x >> 2) + this.seed, y >> 2);
        const strataWave = Math.sin(x * 0.035 + y * 0.14);
        let rgb: [number, number, number];

        if (mat === 3) {
          const aboveEmpty = y === 0 || this.mask[idx - this.width] === 0;
          const belowNonCrust =
            y < this.height - 1 && this.mask[idx + this.width] !== 3;
          // Snow-capped high peaks on highlands biome
          const isSnowCap =
            this.theme === 'highlands' && y < this.height * 0.36;
          if (isSnowCap) {
            rgb = aboveEmpty
              ? [248, 250, 252]
              : belowNonCrust
                ? [203, 213, 225]
                : (h & 3) === 0
                  ? [203, 213, 225]
                  : [241, 245, 249];
          } else if (aboveEmpty) {
            rgb = palette.crustLight;
          } else if (belowNonCrust) {
            rgb = palette.crustDark;
          } else {
            rgb = (h & 3) === 0 ? palette.crustDark : palette.crust;
          }
        } else if (mat === 4) {
          rgb = palette.scorchInner;
        } else if (mat === 5) {
          rgb = palette.scorchOuter;
        } else if (mat === 2) {
          // Organic pixel-art rock blocks, subtle wavy strata, and rare fractured veins
          const warp =
            Math.sin(x * 0.025 + this.seed) * 6 +
            Math.cos(y * 0.04 - this.seed) * 4;
          const rockLayer = Math.sin((y + warp) * 0.11 + Math.sin(x * 0.04) * 1.4);
          const boulderHash = hash2D((x >> 3) + this.seed, (y >> 3) + this.seed);
          const isSnowEdge =
            this.theme === 'highlands' &&
            y < this.height * 0.34 &&
            y >= 2 &&
            this.mask[idx - this.width * 2] === 0;
          const isVein =
            this.theme === 'volcanic'
              ? (boulderHash & 31) === 0 && Math.abs(rockLayer) > 0.72
              : (boulderHash & 63) === 0 && (h & 3) === 0;

          if (isSnowEdge) {
            rgb = [226, 232, 240];
          } else if (isVein) {
            rgb = palette.accentVein;
          } else if (rockLayer > 0.55 || (boulderHash & 15) === 1) {
            rgb = palette.rockLight;
          } else if (rockLayer < -0.5 || (boulderHash & 15) === 2) {
            rgb = palette.rockDark;
          } else {
            rgb = (hBlock & 3) === 0 ? palette.rockDark : palette.rock;
          }
        } else {
          const underCrustShadow =
            y >= 2 &&
            (this.mask[idx - this.width] === 3 ||
              this.mask[idx - this.width * 2] === 3);
          const isPebble = (hBlock & 15) === 0 && (h & 3) !== 0;

          if (underCrustShadow) {
            rgb = palette.underCrust;
          } else if (isPebble) {
            rgb = palette.rockLight;
          } else if (strataWave > 0.5) {
            rgb = palette.dirtLight;
          } else if (strataWave < -0.45) {
            rgb = palette.dirtDark;
          } else {
            rgb = (h & 3) === 0 ? palette.dirtDark : palette.dirt;
          }
        }

        const microGrain = (h & 7) === 0 ? 7 : (h & 7) === 1 ? -6 : 0;
        data[pIdx] = Math.max(0, Math.min(255, rgb[0] + microGrain));
        data[pIdx + 1] = Math.max(0, Math.min(255, rgb[1] + microGrain));
        data[pIdx + 2] = Math.max(0, Math.min(255, rgb[2] + microGrain));
        data[pIdx + 3] = 255;
      }
    }

    this.ctx.putImageData(this.imageData, 0, 0);
    this.dirty = false;
  }

  public drawProps(ctx: CanvasRenderingContext2D): void {
    for (const prop of this.props) {
      if (!prop.alive) continue;
      const x = Math.round(prop.x);
      const y = Math.round(prop.y);

      if (prop.kind === 'tree') {
        const isArctic = this.theme === 'arctic';
        ctx.fillStyle = '#451a03';
        ctx.fillRect(x - 1, y - 5, 2, 5);
        ctx.fillStyle = isArctic ? '#155e75' : '#166534';
        ctx.fillRect(x - 5, y - 8, 10, 4);
        ctx.fillRect(x - 4, y - 12, 8, 4);
        ctx.fillRect(x - 2, y - 15, 4, 3);
        ctx.fillStyle = isArctic ? '#e0f2fe' : '#22c55e';
        ctx.fillRect(x - 4, y - 8, 4, 2);
        ctx.fillRect(x - 3, y - 12, 3, 2);
        ctx.fillRect(x - 1, y - 16, 2, 2);
      } else if (prop.kind === 'bush') {
        ctx.fillStyle = '#15803d';
        ctx.fillRect(x - 4, y - 4, 8, 4);
        ctx.fillRect(x - 3, y - 6, 6, 2);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(x - 3, y - 5, 3, 2);
      } else if (prop.kind === 'cactus') {
        ctx.fillStyle = '#15803d';
        ctx.fillRect(x - 1, y - 11, 3, 11);
        ctx.fillRect(x - 4, y - 8, 3, 2);
        ctx.fillRect(x - 4, y - 10, 2, 2);
        ctx.fillRect(x + 2, y - 7, 3, 2);
        ctx.fillRect(x + 3, y - 9, 2, 2);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(x - 1, y - 11, 1, 9);
      } else if (prop.kind === 'crystal') {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x - 2, y - 7, 4, 7);
        ctx.fillRect(x - 1, y - 10, 2, 3);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(x - 1, y - 9, 1, 6);
      } else if (prop.kind === 'spire') {
        ctx.fillStyle = '#27272a';
        ctx.fillRect(x - 3, y - 6, 6, 6);
        ctx.fillRect(x - 2, y - 10, 4, 4);
        ctx.fillRect(x - 1, y - 13, 2, 3);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(x - 1, y - 4, 2, 2);
      } else {
        ctx.fillStyle = '#475569';
        ctx.fillRect(x - 4, y - 4, 8, 4);
        ctx.fillRect(x - 3, y - 5, 5, 2);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x - 3, y - 5, 3, 1);
      }
    }
  }

  public drawBottomHazard(ctx: CanvasRenderingContext2D, nowMs: number): void {
    const h = 10;
    const baseY = this.height - h;
    const t = nowMs * 0.004;

    let deepColor = 'rgba(14, 116, 144, 0.72)';
    let midColor = 'rgba(14, 165, 233, 0.62)';
    let crestColor = 'rgba(186, 230, 253, 0.85)';

    if (this.theme === 'desert') {
      deepColor = 'rgba(180, 83, 9, 0.82)';
      midColor = 'rgba(217, 119, 6, 0.76)';
      crestColor = 'rgba(253, 224, 71, 0.7)';
    } else if (this.theme === 'volcanic') {
      deepColor = 'rgba(153, 27, 27, 0.88)';
      midColor = 'rgba(234, 88, 12, 0.85)';
      crestColor = 'rgba(254, 240, 138, 0.9)';
    }

    ctx.save();
    ctx.fillStyle = deepColor;
    ctx.fillRect(0, baseY + 3, this.width, h - 3);
    ctx.fillStyle = midColor;
    ctx.fillRect(0, baseY + 1, this.width, 4);

    // Rippling pixel crests / lava bubbles
    ctx.fillStyle = crestColor;
    for (let x = 0; x < this.width; x += 12) {
      const wave = Math.round(Math.sin(t + x * 0.08) * 1.4);
      ctx.fillRect(x, baseY + wave, 8, 2);
      if (this.theme === 'volcanic' && (x + Math.floor(t * 2)) % 36 === 0) {
        const bubbleLift = Math.round(Math.abs(Math.sin(t * 1.6 + x)) * 3);
        ctx.fillRect(x + 2, baseY - bubbleLift, 3, 2);
      }
    }
    ctx.restore();
  }
}
