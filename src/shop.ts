import type { Tank, WeaponId } from './types';

export interface ShopItem {
  id: string;
  name: string;
  description: string;
  cost: number;
  category: 'weapon' | 'defense';
  weaponId?: WeaponId;
  amount: number;
}

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'buy_heavy',
    name: 'Bomba Pesada ×2',
    description: 'Gran explosión y cráter profundo.',
    cost: 120,
    category: 'weapon',
    weaponId: 'heavy',
    amount: 2,
  },
  {
    id: 'buy_splitter',
    name: 'Racimo x3 ×2',
    description: 'Se divide en 3 cabezas en el ápice.',
    cost: 140,
    category: 'weapon',
    weaponId: 'splitter',
    amount: 2,
  },
  {
    id: 'buy_mirv',
    name: 'MIRV x7 ×1',
    description: 'Se abre a gran altura y suelta 7 bombas en abanico.',
    cost: 220,
    category: 'weapon',
    weaponId: 'mirv',
    amount: 1,
  },
  {
    id: 'buy_dirt',
    name: 'Bola de Tierra ×3',
    description: 'Crea terreno para cubrirte o enterrar.',
    cost: 60,
    category: 'weapon',
    weaponId: 'dirt',
    amount: 3,
  },
  {
    id: 'buy_gumgum',
    name: 'GumGum ×2',
    description: 'Rebota 5 veces por el terreno hasta impactar.',
    cost: 110,
    category: 'weapon',
    weaponId: 'gumgum',
    amount: 2,
  },
  {
    id: 'buy_roller',
    name: 'Roller ×2',
    description: 'Rueda cuesta abajo hasta el valle o un enemigo.',
    cost: 130,
    category: 'weapon',
    weaponId: 'roller',
    amount: 2,
  },
  {
    id: 'buy_napalm',
    name: 'Napalm ×2',
    description: 'Lluvia de fuego persistente durante un turno.',
    cost: 160,
    category: 'weapon',
    weaponId: 'napalm',
    amount: 2,
  },
  {
    id: 'buy_laser',
    name: 'Láser ×2',
    description: 'Rayo recto que perfora parte de la montaña.',
    cost: 170,
    category: 'weapon',
    weaponId: 'laser',
    amount: 2,
  },
  {
    id: 'buy_bunker',
    name: 'Bunker Buster ×2',
    description: 'Penetra bajo tierra antes de explotar.',
    cost: 180,
    category: 'weapon',
    weaponId: 'bunker',
    amount: 2,
  },
  {
    id: 'buy_nuke',
    name: 'Mini Nuke ×1',
    description: 'Destello cegador y gran detonación nuclear.',
    cost: 280,
    category: 'weapon',
    weaponId: 'nuke',
    amount: 1,
  },
  {
    id: 'buy_tactical_nuke',
    name: 'Tactical Nuke ×1',
    description: 'El arma definitiva: onda expansiva colosal y cráter masivo.',
    cost: 550,
    category: 'weapon',
    weaponId: 'tactical_nuke',
    amount: 1,
  },
  {
    id: 'buy_shield',
    name: 'Escudo de Energía',
    description: 'Absorbe +50 de daño antes de dañar el casco.',
    cost: 180,
    category: 'defense',
    amount: 50,
  },
  {
    id: 'buy_parachute',
    name: 'Paracaídas ×2',
    description: 'Evita daño por caída automáticamente.',
    cost: 90,
    category: 'defense',
    amount: 2,
  },
  {
    id: 'buy_fuel',
    name: 'Combustible +40',
    description: 'Permite mover el tanque con Q / E.',
    cost: 80,
    category: 'defense',
    amount: 40,
  },
  {
    id: 'buy_jumpjet',
    name: 'Propulsor de Salto ×2',
    description: 'Impulsa tu tanque sobre muros y montañas (Tecla J).',
    cost: 110,
    category: 'defense',
    amount: 2,
  },
];

export function purchaseShopItem(tank: Tank, item: ShopItem): boolean {
  if (tank.credits < item.cost) return false;

  if (item.id === 'buy_shield' && tank.shield >= tank.maxShield) {
    return false;
  }

  tank.credits -= item.cost;

  if (item.category === 'weapon' && item.weaponId) {
    tank.ammo[item.weaponId] += item.amount;
    return true;
  }

  if (item.id === 'buy_shield') {
    tank.shield = Math.min(tank.maxShield, tank.shield + item.amount);
  } else if (item.id === 'buy_parachute') {
    tank.parachutes += item.amount;
  } else if (item.id === 'buy_fuel') {
    tank.fuel += item.amount;
  } else if (item.id === 'buy_jumpjet') {
    tank.jumpJets += item.amount;
  }
  return true;
}

export function autoBuyForAI(tank: Tank): void {
  // AI buys a parachute if it has none, then shield, then heavy/nuke
  if (tank.parachutes === 0) {
    const para = SHOP_ITEMS.find((i) => i.id === 'buy_parachute');
    if (para && tank.credits >= para.cost) purchaseShopItem(tank, para);
  }
  if (tank.shield < 25) {
    const shield = SHOP_ITEMS.find((i) => i.id === 'buy_shield');
    if (shield && tank.credits >= shield.cost) purchaseShopItem(tank, shield);
  }
  const nuke = SHOP_ITEMS.find((i) => i.id === 'buy_nuke');
  if (nuke && tank.credits >= nuke.cost && Math.random() < 0.65) {
    purchaseShopItem(tank, nuke);
  }
  const heavy = SHOP_ITEMS.find((i) => i.id === 'buy_heavy');
  if (heavy && tank.credits >= heavy.cost) {
    purchaseShopItem(tank, heavy);
  }
}
