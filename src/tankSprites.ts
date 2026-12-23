import type { TankModelId, TankWreck } from './types';

export interface TankModelDef {
  id: TankModelId;
  name: string;
  pivotX: number; // relative to sprite left (facing right)
  pivotY: number; // relative to sprite top
  barrelLength: number;
  barrelWidth: number;
  muzzleStyle: 'stubby' | 'heavy' | 'rail' | 'mortar';
  grid: string[]; // 28 cols x 22 rows
}

export const TANK_MODEL_ORDER: TankModelId[] = [
  'slug',
  'goliath',
  'viper',
  'walker',
];

export const TANK_MODELS: Record<TankModelId, TankModelDef> = {
  // Inspired by SV-001 Metal Slug: chunky treads, rear drum + exhaust, bulbous turret, top periscope
  slug: {
    id: 'slug',
    name: 'SV-01 Slug',
    pivotX: 19,
    pivotY: 9,
    barrelLength: 10,
    barrelWidth: 4,
    muzzleStyle: 'stubby',
    grid: [
      '..........kkk...............',
      '.........klhlk..............',
      '..........kmk...............',
      '......kk..kmk...............',
      '......kmkklmlkkkk...........',
      '.......kklhhllmmkk..........',
      '.......kklmmmlhhllk.........',
      '.......kmmccmlmllmk.........',
      '..kk...ksmccsmmlmmkk........',
      '...kk..kssmmmssmmmsk........',
      '....kk..kssmmssmmkk.........',
      '....kgk.kksssssskk..........',
      '...kgGk.kllmmlmmk...........',
      '...kGGkklmkmkmlmlkk.........',
      '....kkkklmllmlmlTtkk........',
      '...kkTkkllmmllkTtttkk.......',
      '..kTtttklmkkmlkttTttk.......',
      '..ktTtkkmmkkmmktTkTtk.......',
      '..ktttkksssssskttTttk.......',
      '...kTtkkkkkkkkkkTtttk.......',
      '....kTttttttttttttTk........',
      '.....kkkkkkkkkkkkkk.........',
    ],
  },

  // Heavy low-profile siege tank with long reinforced treads & wide turret
  goliath: {
    id: 'goliath',
    name: 'Mk-IV Goliath',
    pivotX: 18,
    pivotY: 9,
    barrelLength: 13,
    barrelWidth: 3,
    muzzleStyle: 'heavy',
    grid: [
      '............................',
      '............................',
      '........kk..................',
      '........kmk.................',
      '......kkkkkkkkkkk...........',
      '.....klhhllllllmmk..........',
      '....klmmmccccmmlmmk.........',
      '....ksmmmccccmmlmmk.........',
      '....kssmmmmmmmmssmk.........',
      '.....ksssssssssssk..........',
      '...kkkkkkkkkkkkkkkkk........',
      '..kllhllllllllllllmmkk......',
      '.klmmmmmmccccmmmmmmmmsk.....',
      '.kssmmmmmccccmmmmmmsssk.....',
      '..kkkkkkkkkkkkkkkkkkkk......',
      '.kTttttttttttttttttttTk.....',
      '.ktTkTtkTtkTtkTtkTtkTtk.....',
      '.ktTtttkttktTtkttktTttk.....',
      '.kTttttttttttttttttttTk.....',
      '..kTttTttTttTttTttTttTk.....',
      '...kkkkkkkkkkkkkkkkkkk......',
      '............................',
    ],
  },

  // Sleek angled scout tank with rear radar mast & cyan visor
  viper: {
    id: 'viper',
    name: 'M-7 Viper',
    pivotX: 18,
    pivotY: 10,
    barrelLength: 12,
    barrelWidth: 2,
    muzzleStyle: 'rail',
    grid: [
      '.....kk.....................',
      '....kck.....................',
      '.....kmk....................',
      '.....kmk....................',
      '......kmk...................',
      '.......kkkkkkk..............',
      '......klhhllllkk............',
      '.....klmmmvvvllmk...........',
      '....klmmccvvvmlmmk..........',
      '....kssmccmmmssmmk..........',
      '.....ksssssssssskk..........',
      '....kkkkkkkkkkkkkkk.........',
      '...klhhllllllllllmmkk.......',
      '..klmmmccccccmmmmmmmsk......',
      '..kssmmmmmmmmmmmmmsssk......',
      '..kTtkkkkkkkkkkkkkkTtk......',
      '.kTttTttTttTttTttTttTtk.....',
      '.kttTkTtkttTkTtkttTkTtk.....',
      '.kTttttttttttttttttttTk.....',
      '..kTtttTttttttttTttttk......',
      '...kkkkkkkkkkkkkkkkkk.......',
      '............................',
    ],
  },

  // Mechanical spider-walker artillery pod with glowing visor & articulated legs
  walker: {
    id: 'walker',
    name: 'K-9 Walker',
    pivotX: 17,
    pivotY: 8,
    barrelLength: 10,
    barrelWidth: 4,
    muzzleStyle: 'mortar',
    grid: [
      '............................',
      '.........kkkkkk.............',
      '.......kkllhhllkk...........',
      '......klmmllllmmmk..........',
      '.....klmccmvvvmlmmk.........',
      '.....ksmccmvvvmlmmk.........',
      '.....kssmmmmmmssmmk.........',
      '......kssssssssssk..........',
      '.....kkkllmmmmllkkk.........',
      '....kllmmccccccmmllk........',
      '....kssmmccccccmmssk........',
      '.....kkkkkkkkkkkkkk.........',
      '...kkk..kssmmssk..kkk.......',
      '..kTtk..kkkkkkkk..kTtk......',
      '..ktTk.kTtk..kTtk.ktTk......',
      '.kTtk..ktTk..ktTk..kTtk.....',
      '.kttk..kttk..kttk..kttk.....',
      'kTtk...kTtk..kTtk...kTtk....',
      'kttk..kTtk....kTtk..kttk....',
      'kTTk..kTTk....kTTk..kTTk....',
      'kkkk..kkkk....kkkk..kkkk....',
      '............................',
    ],
  },
};

export const SPRITE_WIDTH = 28;
export const SPRITE_HEIGHT = 22;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mixColor(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): string {
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r},${g},${bl})`;
}

const spriteCache = new Map<string, HTMLCanvasElement>();

function getBodyCanvas(modelId: TankModelId, teamHex: string): HTMLCanvasElement {
  const key = `${modelId}:${teamHex}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const def = TANK_MODELS[modelId];
  const canvas = document.createElement('canvas');
  canvas.width = SPRITE_WIDTH;
  canvas.height = SPRITE_HEIGHT;
  const ctx = canvas.getContext('2d')!;

  const team = hexToRgb(teamHex);
  // Subtle industrial olive/steel base blended with team color for Metal Slug look
  const steelBase: [number, number, number] = [156, 163, 145];
  const steelDark: [number, number, number] = [74, 82, 72];
  const steelLight: [number, number, number] = [212, 218, 202];

  const palette: Record<string, string> = {
    k: '#13171d',
    s: mixColor(steelDark, team, 0.22),
    m: mixColor(steelBase, team, 0.28),
    l: mixColor(steelLight, team, 0.2),
    h: '#f8fafc',
    c: teamHex,
    C: mixColor([20, 24, 30], team, 0.55),
    t: '#1f252d',
    T: '#576270',
    g: '#f59e0b',
    G: '#92400e',
    v: '#38bdf8',
  };

  for (let y = 0; y < def.grid.length; y++) {
    const row = def.grid[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      const fill = palette[ch];
      if (!fill) continue;
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  spriteCache.set(key, canvas);
  return canvas;
}

export function getTankMuzzlePosition(
  tankX: number,
  tankY: number,
  modelId: TankModelId,
  angleDeg: number,
  tiltRad = 0
): { x: number; y: number } {
  const def = TANK_MODELS[modelId];
  const facingLeft = angleDeg > 90;
  const localPivotX = facingLeft
    ? SPRITE_WIDTH - def.pivotX
    : def.pivotX;

  // Pivot offset relative to bottom-center tread anchor (tankX, tankY)
  const relX = localPivotX - SPRITE_WIDTH / 2;
  const relY = def.pivotY - SPRITE_HEIGHT + 1;
  const cosT = Math.cos(tiltRad);
  const sinT = Math.sin(tiltRad);
  const pivotWorldX = tankX + relX * cosT - relY * sinT;
  const pivotWorldY = tankY + relX * sinT + relY * cosT;

  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: pivotWorldX + Math.cos(rad) * (def.barrelLength + 2),
    y: pivotWorldY - Math.sin(rad) * (def.barrelLength + 2),
  };
}

export function drawTankSprite(
  ctx: CanvasRenderingContext2D,
  modelId: TankModelId,
  teamColor: string,
  x: number,
  y: number,
  angleDeg: number,
  recoil = 0,
  tiltRad = 0
): void {
  const def = TANK_MODELS[modelId];
  const body = getBodyCanvas(modelId, teamColor);
  const facingLeft = angleDeg > 90;

  const localPivotX = facingLeft
    ? SPRITE_WIDTH - def.pivotX
    : def.pivotX;

  // Rotate turret pivot around bottom-center tread anchor (x, y) by slope tilt
  const relX = localPivotX - SPRITE_WIDTH / 2;
  const relY = def.pivotY - SPRITE_HEIGHT + 1;
  const cosT = Math.cos(tiltRad);
  const sinT = Math.sin(tiltRad);
  const pivotX = Math.round(x) + relX * cosT - relY * sinT;
  const pivotY = Math.round(y) + relX * sinT + relY * cosT;

  // 1. Draw chunky pixel-art cannon barrel pointing at true world angleDeg
  ctx.save();
  ctx.translate(pivotX, pivotY);
  const rad = (-angleDeg * Math.PI) / 180;
  ctx.rotate(rad);

  const kick = recoil * 3;
  const len = Math.max(5, def.barrelLength - kick);
  const bw = def.barrelWidth;

  // Dark outline
  ctx.fillStyle = '#13171d';
  ctx.fillRect(-1, -bw / 2 - 1, len + 2, bw + 2);

  // Barrel main steel
  ctx.fillStyle = '#9ca391';
  ctx.fillRect(0, -bw / 2, len, bw);

  // Specular top edge
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, -bw / 2, len, 1);

  // Team accent band near base
  ctx.fillStyle = teamColor;
  ctx.fillRect(2, -bw / 2, 2, bw);

  // Muzzle tip style
  if (def.muzzleStyle === 'stubby' || def.muzzleStyle === 'mortar') {
    ctx.fillStyle = '#13171d';
    ctx.fillRect(len - 3, -bw / 2 - 2, 4, bw + 4);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(len - 2, -bw / 2 - 1, 2, bw + 2);
  } else if (def.muzzleStyle === 'heavy') {
    ctx.fillStyle = '#13171d';
    ctx.fillRect(len - 2, -bw / 2 - 1.5, 3, bw + 3);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(len - 1, -bw / 2 - 0.5, 2, bw + 1);
  } else if (def.muzzleStyle === 'rail') {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(len - 3, -0.5, 3, 1);
  }
  ctx.restore();

  // 2. Draw tank body tilted flush with the terrain slope around (x, y)
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (Math.abs(tiltRad) > 0.01) {
    ctx.rotate(tiltRad);
  }
  if (facingLeft) {
    ctx.scale(-1, 1);
  }
  ctx.drawImage(body, -SPRITE_WIDTH / 2, -SPRITE_HEIGHT + 1);
  ctx.restore();
}

export function drawTankWreck(
  ctx: CanvasRenderingContext2D,
  wreck: TankWreck
): void {
  const body = getBodyCanvas(wreck.model, '#334155');
  ctx.save();
  ctx.translate(Math.round(wreck.x), Math.round(wreck.y) + 1);
  ctx.rotate(wreck.slopeAngle * 0.85 + (wreck.facingLeft ? -0.14 : 0.14));
  if (wreck.facingLeft) {
    ctx.scale(-1, 1);
  }
  ctx.globalAlpha = 0.82;
  ctx.filter = 'brightness(0.45) contrast(1.2)';
  ctx.drawImage(body, -SPRITE_WIDTH / 2, -SPRITE_HEIGHT + 3);
  ctx.restore();
}

export function renderTankPreview(
  canvas: HTMLCanvasElement,
  modelId: TankModelId,
  teamColor: string
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const scale = Math.min(canvas.width / 36, canvas.height / 26);
  ctx.translate(canvas.width / 2, canvas.height - 4);
  ctx.scale(scale, scale);
  drawTankSprite(ctx, modelId, teamColor, 0, 0, 28, 0);
  ctx.restore();
}
