export type MapId = 'yermo' | 'ruinas_rojas' | 'abismo_helado';

export type Gender = 'male' | 'female';

export type KingdomId = 'fuego' | 'agua' | 'tierra' | 'aire';

export interface KingdomDef {
  id: KingdomId;
  name: string;
  shortName: string;
  capitalName: string;
  motto: string;
  colorHex: string;
  auraHex: number;
  spawnX: number;
  spawnZ: number;
}

export const KINGDOMS: Record<KingdomId, KingdomDef> = {
  fuego: {
    id: 'fuego',
    name: 'Reino del Fuego',
    shortName: 'Fuego',
    capitalName: 'Bastión Volcánico (N-E)',
    motto: '+10% Ataque Ígneo · Enemigo de Agua/Tierra/Aire',
    colorHex: '#ef4444',
    auraHex: 0xef4444,
    spawnX: 42,
    spawnZ: -28,
  },
  agua: {
    id: 'agua',
    name: 'Reino del Agua',
    shortName: 'Agua',
    capitalName: 'Bastión Abisal (N-O)',
    motto: '+12% HP Vital · Enemigo de Fuego/Tierra/Aire',
    colorHex: '#38bdf8',
    auraHex: 0x0ea5e9,
    spawnX: -44,
    spawnZ: -24,
  },
  tierra: {
    id: 'tierra',
    name: 'Reino de la Tierra',
    shortName: 'Tierra',
    capitalName: 'Ciudadela WarCity (S-O)',
    motto: '+10% Defensa Férrea · Enemigo de Fuego/Agua/Aire',
    colorHex: '#22c55e',
    auraHex: 0x16a34a,
    spawnX: -18,
    spawnZ: 18,
  },
  aire: {
    id: 'aire',
    name: 'Reino del Aire',
    shortName: 'Aire',
    capitalName: 'Atalaya del Viento (S-E)',
    motto: '+10% Velocidad · Enemigo de Fuego/Agua/Tierra',
    colorHex: '#facc15',
    auraHex: 0xeab308,
    spawnX: 28,
    spawnZ: 42,
  },
};

export type HeroClassId = 'guerrero' | 'sura' | 'ninja' | 'caballero';

export interface HeroClassDef {
  id: HeroClassId;
  name: string;
  title: string;
  bonusText: string;
  accentHex: string;
  primaryTint: number;
  trimTint: number;
  capeTint: number;
  wingTint: number;
  hairTint: number;
}

export const HERO_CLASSES: Record<HeroClassId, HeroClassDef> = {
  guerrero: {
    id: 'guerrero',
    name: 'Guerrero',
    title: 'Corporal de Acero (Metin2)',
    bonusText: '+25 HP · +12% Daño',
    accentHex: '#f59e0b',
    primaryTint: 0x3b3532,
    trimTint: 0xd97706,
    capeTint: 0x881337,
    wingTint: 0xfbbf24,
    hairTint: 0x1b1715,
  },
  sura: {
    id: 'sura',
    name: 'Sura',
    title: 'Hoja Demoníaca (Metin2)',
    bonusText: 'Aura Oscura · +15% Daño',
    accentHex: '#a855f7',
    primaryTint: 0x291e38,
    trimTint: 0xc084fc,
    capeTint: 0x4c1d95,
    wingTint: 0xa855f7,
    hairTint: 0xdbeafe,
  },
  ninja: {
    id: 'ninja',
    name: 'Ninja',
    title: 'Asesino Sombrío (Metin2)',
    bonusText: '+16% Velocidad · Esquiva',
    accentHex: '#10b981',
    primaryTint: 0x1e332c,
    trimTint: 0xf59e0b,
    capeTint: 0x064e3b,
    wingTint: 0x34d399,
    hairTint: 0x18181b,
  },
  caballero: {
    id: 'caballero',
    name: 'Caballero',
    title: 'Paladín de WarCity (MU)',
    bonusText: '+5 Defensa · Maestría Plateada',
    accentHex: '#38bdf8',
    primaryTint: 0x334155,
    trimTint: 0xfbbf24,
    capeTint: 0x991b1b,
    wingTint: 0x38bdf8,
    hairTint: 0x3f2314,
  },
};

export type ItemId =
  | 'miner_pickaxe'
  | 'iron_ore'
  | 'refined_metal'
  | 'scrap'
  | 'wood'
  | 'cloth'
  | 'berries'
  | 'dirty_water'
  | 'clean_water'
  | 'raw_meat'
  | 'cooked_meat'
  | 'bandage'
  | 'hp_potion_s'
  | 'hp_potion_l'
  | 'energy_elixir'
  | 'scroll_town'
  | 'scroll_crimson'
  | 'scroll_frost'
  | 'scroll_blessing'
  | 'wasteland_sword'
  | 'halberd_spear'
  | 'battle_axe'
  | 'silk_sabre'
  | 'iron_greatsword'
  | 'crimson_katana'
  | 'dragon_blade'
  | 'war_hammer'
  | 'archangel_sword'
  | 'phoenix_glaive'
  | 'titan_halberd'
  | 'celestial_blade'
  | 'sovereign_excalibur'
  | 'radio_part';

export type ArmorId =
  | 'armor_nomad'
  | 'armor_cuero'
  | 'armor_lana'
  | 'armor_hierro_20'
  | 'armor_acero_30'
  | 'armor_oro_40'
  | 'armor_dragon_50'
  | 'armor_fenix_100'
  | 'armor_arcangel_150'
  | 'armor_titan_200'
  | 'armor_sombra_300'
  | 'armor_soberano_400';

export type SkillBookId =
  | 'whirlwind'
  | 'dragon_thrust'
  | 'blade_aura'
  | 'seismic_slam';

export type ItemCategory = 'recurso' | 'mineral' | 'herramienta' | 'consumible' | 'pergamino' | 'arma' | 'clave';

export interface MapConfig {
  id: MapId;
  name: string;
  subtitle: string;
  minLevel: number;
  maxLevel: number;
  skyDayHex: number;
  skyDuskHex: number;
  skyNightHex: number;
  groundTint: string;
  accentHex: string;
}

export const MAP_CONFIGS: Record<MapId, MapConfig> = {
  yermo: {
    id: 'yermo',
    name: 'WarCity: Llanuras',
    subtitle: 'Ciudad WarCity y Minas Exteriores (Nv. 1–15)',
    minLevel: 1,
    maxLevel: 15,
    skyDayHex: 0xc29e7a,
    skyDuskHex: 0x944834,
    skyNightHex: 0x0f1622,
    groundTint: '#9f8364',
    accentHex: '#f59e0b',
  },
  ruinas_rojas: {
    id: 'ruinas_rojas',
    name: 'Cañón Carmesí',
    subtitle: 'Ruinas Volcánicas y Vetas de Metal (Nv. 20–50)',
    minLevel: 20,
    maxLevel: 50,
    skyDayHex: 0x9e4c3a,
    skyDuskHex: 0x6b241d,
    skyNightHex: 0x1a0b0d,
    groundTint: '#7a3f34',
    accentHex: '#ef4444',
  },
  abismo_helado: {
    id: 'abismo_helado',
    name: 'Fortaleza Glacial',
    subtitle: 'Ciudadela de Acero y Dragones (Nv. 100–400)',
    minLevel: 100,
    maxLevel: 400,
    skyDayHex: 0x6d8aa3,
    skyDuskHex: 0x3b4e6b,
    skyNightHex: 0x09111d,
    groundTint: '#7e909e',
    accentHex: '#38bdf8',
  },
};

export interface ItemDef {
  id: ItemId;
  name: string;
  shortName: string;
  category: ItemCategory;
  description: string;
  accentColor: string;
  buyPrice?: number;
  sellPrice?: number;
  reqLevel?: number;
  teleportMap?: MapId;
  blessingSeconds?: number;
  weaponDamage?: number;
  weaponRange?: number;
  attackCooldown?: number;
  weaponVisual?:
    | 'sword'
    | 'spear'
    | 'axe'
    | 'katana'
    | 'greatsword'
    | 'dragon'
    | 'hammer'
    | 'archangel'
    | 'scythe'
    | 'trident'
    | 'staff'
    | 'pickaxe';
  healHp?: number;
  restoreStamina?: number;
  restoreHunger?: number;
  restoreThirst?: number;
  restoreWarmth?: number;
}

export interface ArmorDef {
  id: ArmorId;
  name: string;
  shortName: string;
  description: string;
  defense: number;
  bonusHp: number;
  price: number;
  reqLevel: number;
  source: 'starter' | 'drop' | 'forge' | 'vault';
  forgeIron?: number;
  forgeMetal?: number;
  hasWings: boolean;
  primaryColor: number;
  trimColor: number;
  capeColor: number;
  accentHex: string;
}

export interface MartialSkillDef {
  id: SkillBookId;
  name: string;
  bookName: string;
  keyHint: string;
  description: string;
  reqLevel: number;
  bookPrice: number;
  staminaCost: number;
  cooldown: number;
  baseMultiplier: number;
  accentColor: string;
}

export interface InventoryItem {
  itemId: ItemId;
  qty: number;
}

export type CampStructureType = 'campfire' | 'water_collector' | 'shelter';

export interface CraftingRecipe {
  id: string;
  name: string;
  category: 'herramienta' | 'supervivencia' | 'campamento';
  description: string;
  ingredients: { itemId: ItemId; qty: number }[];
  resultId?: ItemId;
  resultQty?: number;
  buildType?: CampStructureType;
  requiresCampfire?: boolean;
  reqLevel?: number;
}

export interface CampStructureSave {
  id: string;
  type: CampStructureType;
  x: number;
  z: number;
  fuel: number;
  waterReady: number;
}

export interface SkillStats {
  vigor: number;
  survival: number;
  combat: number;
}

export type TownVendorType = 'healer' | 'armorer' | 'skillmaster' | 'vault';

export interface MapBlip {
  id: string;
  x: number;
  z: number;
  kind: 'town' | 'beacon' | 'enemy' | 'node' | 'camp' | 'portal' | 'vendor' | 'player' | 'drop' | 'kingdom';
  label?: string;
  level?: number;
  enemyShape?: 'beast' | 'warrior' | 'boss';
  portalColor?: string;
  kingdom?: KingdomId;
}

export interface GroundDropHud {
  id: string;
  label: string;
  kind: 'armor' | 'item' | 'coins';
  armorId?: ArmorId;
  itemId?: ItemId;
  coins?: number;
  x: number;
  z: number;
}

export interface RemotePlayerState {
  uid: string;
  name: string;
  gender: Gender;
  heroClass: HeroClassId;
  kingdom: KingdomId;
  level: number;
  armorId: ArmorId;
  weaponId: ItemId;
  mapId: MapId;
  x: number;
  z: number;
  yOffset: number;
  yaw: number;
  clanName: string;
  isAdmin: boolean;
  isFlying: boolean;
  lastSeen: number;
}

export interface WarCityChatMsg {
  id: string;
  uid: string;
  senderName: string;
  senderLevel: number;
  kingdom?: KingdomId;
  clanName?: string;
  channel: 'global' | 'clan' | 'trade';
  text: string;
  createdAt: number;
}

export type InteractionType = 'party' | 'duel' | 'clan' | 'trade' | 'whisper' | 'pvp_hit';

export interface WarCityInteractionDoc {
  id: string;
  fromUid: string;
  fromName: string;
  fromLevel: number;
  fromKingdom?: KingdomId;
  toUid: string;
  toName: string;
  type: InteractionType;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  payloadText?: string;
  offerCoins?: number;
  offerItemId?: string;
  damage?: number;
  createdAt: number;
}

export interface PlayerProgressSave {
  playerName: string;
  gender: Gender;
  heroClass: HeroClassId;
  kingdom: KingdomId;
  clanName: string;
  isAdmin: boolean;
  isFlying: boolean;
  currentMap: MapId;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  stamina: number;
  hunger: number;
  thirst: number;
  warmth: number;
  xp: number;
  nextXp: number;
  level: number;
  coins: number;
  skillPoints: number;
  skills: SkillStats;
  martialRanks: Record<SkillBookId, number>;
  ownedArmors: ArmorId[];
  vaultArmors: ArmorId[];
  vaultWeapons: ItemId[];
  equippedArmor: ArmorId;
  kills: number;
  nodesGathered: number;
  craftedCount: number;
  beaconRepaired: boolean;
  dayTime: number;
  dayCount: number;
  equippedWeapon: ItemId;
  inventory: InventoryItem[];
  hotbar: (ItemId | null)[];
  structures: CampStructureSave[];
}

export interface QuestObjective {
  id: string;
  title: string;
  detail: string;
  progress: number;
  target: number;
  done: boolean;
}

export interface NearbyPrompt {
  id: string;
  label: string;
  sublabel: string;
  kind: 'gather' | 'campfire' | 'collector' | 'shelter' | 'beacon' | 'vendor' | 'portal' | 'drop';
  vendorType?: TownVendorType;
  targetMap?: MapId;
  canInteract: boolean;
}

export interface EnemyHudPing {
  id: string;
  name: string;
  level: number;
  hp: number;
  maxHp: number;
  distance: number;
  isBoss: boolean;
  kingdom?: KingdomId;
}

export interface HudSnapshot {
  playerName: string;
  gender: Gender;
  heroClass: HeroClassId;
  kingdom: KingdomId;
  clanName: string;
  isAdmin: boolean;
  isFlying: boolean;
  hasWingsUnlocked: boolean;
  currentMap: MapId;
  mapName: string;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  hunger: number;
  thirst: number;
  warmth: number;
  defense: number;
  xp: number;
  nextXp: number;
  level: number;
  coins: number;
  skillPoints: number;
  skills: SkillStats;
  martialRanks: Record<SkillBookId, number>;
  skillCooldowns: Record<SkillBookId, number>;
  auraActiveRemaining: number;
  blessingRemaining: number;
  ownedArmors: ArmorId[];
  vaultArmors: ArmorId[];
  vaultWeapons: ItemId[];
  equippedArmor: ArmorId;
  kills: number;
  dayTime: number;
  dayCount: number;
  isNight: boolean;
  nearFire: boolean;
  inTown: boolean;
  sectorName: string;
  equippedWeapon: ItemId;
  inventory: InventoryItem[];
  hotbar: (ItemId | null)[];
  nearbyPrompt: NearbyPrompt | null;
  targetEnemy: EnemyHudPing | null;
  activeQuest: QuestObjective;
  quests: QuestObjective[];
  beaconRepaired: boolean;
  isDead: boolean;
  isPointerLocked: boolean;
  toastMessage: string | null;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  structuresCount: number;
  mapBlips: MapBlip[];
  groundDropsCount: number;
}

export const TIERED_WEAPONS_ORDER: ItemId[] = [
  'wasteland_sword',
  'halberd_spear',
  'battle_axe',
  'silk_sabre',
  'iron_greatsword',
  'crimson_katana',
  'dragon_blade',
  'war_hammer',
  'archangel_sword',
  'phoenix_glaive',
  'titan_halberd',
  'celestial_blade',
  'sovereign_excalibur',
];

export const TIERED_ARMORS_ORDER: ArmorId[] = [
  'armor_nomad',
  'armor_cuero',
  'armor_lana',
  'armor_hierro_20',
  'armor_acero_30',
  'armor_oro_40',
  'armor_dragon_50',
  'armor_fenix_100',
  'armor_arcangel_150',
  'armor_titan_200',
  'armor_sombra_300',
  'armor_soberano_400',
];

export const ITEM_CATALOG: Record<ItemId, ItemDef> = {
  miner_pickaxe: {
    id: 'miner_pickaxe',
    name: 'Pico de Minero',
    shortName: 'Pico',
    category: 'herramienta',
    description: 'Necesario para extraer Hierro y Metal Refinado de las vetas.',
    accentColor: '#38bdf8',
    buyPrice: 40,
    sellPrice: 15,
    weaponDamage: 18,
    weaponRange: 3.1,
    attackCooldown: 0.42,
    weaponVisual: 'pickaxe',
  },
  iron_ore: {
    id: 'iron_ore',
    name: 'Mineral de Hierro',
    shortName: 'Hierro',
    category: 'mineral',
    description: 'Lingote bruto extraído con pico o comprado. El Herrero forja armaduras con él.',
    accentColor: '#94a3b8',
    buyPrice: 28,
    sellPrice: 12,
  },
  refined_metal: {
    id: 'refined_metal',
    name: 'Metal Refinado',
    shortName: 'Metal',
    category: 'mineral',
    description: 'Aleación de alta pureza para armaduras de nivel 20–100 en la herrería.',
    accentColor: '#cbd5e1',
    buyPrice: 48,
    sellPrice: 20,
  },
  scrap: {
    id: 'scrap',
    name: 'Chatarra Metálica',
    shortName: 'Chatarra',
    category: 'recurso',
    description: 'Piezas metálicas para crafteo o venta.',
    accentColor: '#9ca3af',
    sellPrice: 8,
  },
  wood: {
    id: 'wood',
    name: 'Madera Seca',
    shortName: 'Madera',
    category: 'recurso',
    description: 'Leña para fogatas y armas.',
    accentColor: '#b45309',
    sellPrice: 6,
  },
  cloth: {
    id: 'cloth',
    name: 'Lana y Fibra',
    shortName: 'Lana',
    category: 'recurso',
    description: 'Fibra textil útil para vendajes y equipo ligero.',
    accentColor: '#d6d3d1',
    sellPrice: 8,
  },
  berries: {
    id: 'berries',
    name: 'Bayas del Yermo',
    shortName: 'Bayas',
    category: 'consumible',
    description: 'Frutos comestibles (+18 hambre, +6 sed, +8 HP).',
    accentColor: '#e11d48',
    healHp: 8,
    restoreHunger: 18,
    restoreThirst: 6,
    sellPrice: 5,
  },
  dirty_water: {
    id: 'dirty_water',
    name: 'Agua Turbia',
    shortName: 'A. Turbia',
    category: 'consumible',
    description: 'Purifícala en fogata para obtener Agua Pura.',
    accentColor: '#65a30d',
    healHp: -3,
    restoreThirst: 24,
  },
  clean_water: {
    id: 'clean_water',
    name: 'Agua Purificada',
    shortName: 'Agua Pura',
    category: 'consumible',
    description: 'Hidrata al instante (+48 sed, +12 HP).',
    accentColor: '#38bdf8',
    healHp: 12,
    restoreThirst: 48,
    buyPrice: 15,
    sellPrice: 6,
  },
  raw_meat: {
    id: 'raw_meat',
    name: 'Carne de Bestia',
    shortName: 'C. Cruda',
    category: 'consumible',
    description: 'Ásala en fogata o véndela por oro.',
    accentColor: '#b91c1c',
    healHp: -4,
    restoreHunger: 18,
    sellPrice: 12,
  },
  cooked_meat: {
    id: 'cooked_meat',
    name: 'Carne Asada',
    shortName: 'C. Asada',
    category: 'consumible',
    description: 'Ración caliente (+50 hambre, +30 HP, +16 calor).',
    accentColor: '#ea580c',
    healHp: 30,
    restoreHunger: 50,
    restoreWarmth: 16,
    buyPrice: 24,
    sellPrice: 12,
  },
  bandage: {
    id: 'bandage',
    name: 'Vendaje de Campaña',
    shortName: 'Vendaje',
    category: 'consumible',
    description: 'Cura rápida (+45 HP).',
    accentColor: '#f5f5f4',
    healHp: 45,
    buyPrice: 18,
    sellPrice: 8,
  },
  hp_potion_s: {
    id: 'hp_potion_s',
    name: 'Poción Carmesí (P)',
    shortName: 'Poción P',
    category: 'consumible',
    description: 'Elixir alquímico: restaura +80 HP al instante.',
    accentColor: '#ef4444',
    healHp: 80,
    buyPrice: 25,
    sellPrice: 10,
  },
  hp_potion_l: {
    id: 'hp_potion_l',
    name: 'Elixir Mayor de Vida',
    shortName: 'Elixir G',
    category: 'consumible',
    description: 'Cura poderosa (+220 HP y +25 calor).',
    accentColor: '#f43f5e',
    healHp: 220,
    restoreWarmth: 25,
    buyPrice: 60,
    sellPrice: 22,
    reqLevel: 5,
  },
  energy_elixir: {
    id: 'energy_elixir',
    name: 'Tónico de Chi Azul',
    shortName: 'Tónico Chi',
    category: 'consumible',
    description: 'Restaura +100 Estamina y +25 sed.',
    accentColor: '#06b6d4',
    restoreStamina: 100,
    restoreThirst: 25,
    buyPrice: 26,
    sellPrice: 10,
  },
  scroll_town: {
    id: 'scroll_town',
    name: 'Pergamino: Ciudad WarCity',
    shortName: 'P. Ciudad',
    category: 'pergamino',
    description: 'Teletransporta al instante a la plaza de WarCity.',
    accentColor: '#10b981',
    teleportMap: 'yermo',
    buyPrice: 20,
    sellPrice: 8,
  },
  scroll_crimson: {
    id: 'scroll_crimson',
    name: 'Pergamino: Cañón Carmesí',
    shortName: 'P. Carmesí',
    category: 'pergamino',
    description: 'Teletransporta al Cañón Carmesí (Nv. 20–50).',
    accentColor: '#ef4444',
    teleportMap: 'ruinas_rojas',
    buyPrice: 45,
    sellPrice: 18,
    reqLevel: 5,
  },
  scroll_frost: {
    id: 'scroll_frost',
    name: 'Pergamino: Fortaleza Glacial',
    shortName: 'P. Glacial',
    category: 'pergamino',
    description: 'Teletransporta a la Fortaleza Glacial (Nv. 100–400).',
    accentColor: '#38bdf8',
    teleportMap: 'abismo_helado',
    buyPrice: 90,
    sellPrice: 35,
    reqLevel: 15,
  },
  scroll_blessing: {
    id: 'scroll_blessing',
    name: 'Pergamino de Guerra Antigua',
    shortName: 'P. Guerra',
    category: 'pergamino',
    description: 'Bendición 60s: +35% Daño y +50% XP en combate.',
    accentColor: '#fbbf24',
    blessingSeconds: 60,
    buyPrice: 55,
    sellPrice: 20,
  },
  wasteland_sword: {
    id: 'wasteland_sword',
    name: 'Espada del Iniciado (Nv.1)',
    shortName: 'Espada Nv1',
    category: 'arma',
    description: 'Estilo Espada Clásica: hoja equilibrada de acero forjado (28 daño).',
    accentColor: '#cbd5e1',
    weaponDamage: 28,
    weaponRange: 3.1,
    attackCooldown: 0.36,
    reqLevel: 1,
    buyPrice: 45,
    sellPrice: 15,
    weaponVisual: 'sword',
  },
  halberd_spear: {
    id: 'halberd_spear',
    name: 'Alabarda de Hierro (Nv.10)',
    shortName: 'Alab. Nv10',
    category: 'arma',
    description: 'Estilo Lanza Larga: gran alcance de ataque (42 daño, 3.8m alcance).',
    accentColor: '#f59e0b',
    weaponDamage: 42,
    weaponRange: 3.8,
    attackCooldown: 0.4,
    reqLevel: 10,
    buyPrice: 130,
    sellPrice: 45,
    weaponVisual: 'spear',
  },
  battle_axe: {
    id: 'battle_axe',
    name: 'Hacha Doble Bárbara (Nv.15)',
    shortName: 'Hacha Nv15',
    category: 'arma',
    description: 'Estilo Hacha Doble: filo pesado de impacto brutal (52 daño).',
    accentColor: '#ea580c',
    weaponDamage: 52,
    weaponRange: 3.3,
    attackCooldown: 0.41,
    reqLevel: 15,
    buyPrice: 185,
    sellPrice: 65,
    weaponVisual: 'axe',
  },
  silk_sabre: {
    id: 'silk_sabre',
    name: 'Sable Curvo Oriental (Nv.20)',
    shortName: 'Sable Nv20',
    category: 'arma',
    description: 'Estilo Sable Ágil: cortes rápidos estilo Metin2 (62 daño).',
    accentColor: '#38bdf8',
    weaponDamage: 62,
    weaponRange: 3.3,
    attackCooldown: 0.3,
    reqLevel: 20,
    buyPrice: 240,
    sellPrice: 90,
    weaponVisual: 'katana',
  },
  iron_greatsword: {
    id: 'iron_greatsword',
    name: 'Mandoble de Guerra (Nv.30)',
    shortName: 'Mand. Nv30',
    category: 'arma',
    description: 'Estilo Espadón Pesado: hoja ancha de dos manos (80 daño).',
    accentColor: '#94a3b8',
    weaponDamage: 80,
    weaponRange: 3.6,
    attackCooldown: 0.37,
    reqLevel: 30,
    buyPrice: 360,
    sellPrice: 140,
    weaponVisual: 'greatsword',
  },
  crimson_katana: {
    id: 'crimson_katana',
    name: 'Katana Carmesí (Nv.40)',
    shortName: 'Kata. Nv40',
    category: 'arma',
    description: 'Estilo Katana Ninja: corte fulminante de sangre (104 daño).',
    accentColor: '#ef4444',
    weaponDamage: 104,
    weaponRange: 3.4,
    attackCooldown: 0.28,
    reqLevel: 40,
    buyPrice: 520,
    sellPrice: 200,
    weaponVisual: 'katana',
  },
  dragon_blade: {
    id: 'dragon_blade',
    name: 'Hoja Dragón Carmesí (Nv.50)',
    shortName: 'Drag. Nv50',
    category: 'arma',
    description: 'Estilo Hoja Dracónica: reliquia ígnea de guerra (134 daño).',
    accentColor: '#fb7185',
    weaponDamage: 134,
    weaponRange: 3.7,
    attackCooldown: 0.31,
    reqLevel: 50,
    buyPrice: 740,
    sellPrice: 280,
    weaponVisual: 'dragon',
  },
  war_hammer: {
    id: 'war_hammer',
    name: 'Martillo Titánico (Nv.75)',
    shortName: 'Mart. Nv75',
    category: 'arma',
    description: 'Estilo Mazo de Guerra: rompe armaduras de un golpe (168 daño).',
    accentColor: '#f59e0b',
    weaponDamage: 168,
    weaponRange: 3.5,
    attackCooldown: 0.38,
    reqLevel: 75,
    buyPrice: 980,
    sellPrice: 370,
    weaponVisual: 'hammer',
  },
  archangel_sword: {
    id: 'archangel_sword',
    name: 'Espada Arcángel (Nv.100)',
    shortName: 'Arc. Nv100',
    category: 'arma',
    description: 'Estilo Espada Rúnica: filo sagrado luminoso (205 daño).',
    accentColor: '#60a5fa',
    weaponDamage: 205,
    weaponRange: 3.8,
    attackCooldown: 0.3,
    reqLevel: 100,
    buyPrice: 1250,
    sellPrice: 480,
    weaponVisual: 'archangel',
  },
  phoenix_glaive: {
    id: 'phoenix_glaive',
    name: 'Guadaña Fénix Solar (Nv.150)',
    shortName: 'Guad. Nv150',
    category: 'arma',
    description: 'Estilo Guadaña Segadora: amplio arco solar ardiente (275 daño).',
    accentColor: '#f97316',
    weaponDamage: 275,
    weaponRange: 4.1,
    attackCooldown: 0.32,
    reqLevel: 150,
    buyPrice: 1850,
    sellPrice: 700,
    weaponVisual: 'scythe',
  },
  titan_halberd: {
    id: 'titan_halberd',
    name: 'Tridente del Abismo (Nv.200)',
    shortName: 'Trid. Nv200',
    category: 'arma',
    description: 'Estilo Tridente Titán: triple punta de hierro oscuro (360 daño).',
    accentColor: '#a855f7',
    weaponDamage: 360,
    weaponRange: 4.1,
    attackCooldown: 0.31,
    reqLevel: 200,
    buyPrice: 2600,
    sellPrice: 950,
    weaponVisual: 'trident',
  },
  celestial_blade: {
    id: 'celestial_blade',
    name: 'Cetro Celestial (Nv.300)',
    shortName: 'Cetro Nv300',
    category: 'arma',
    description: 'Estilo Cetro Rúnico: bastón cristalino de energía pura (475 daño).',
    accentColor: '#38bdf8',
    weaponDamage: 475,
    weaponRange: 4.2,
    attackCooldown: 0.28,
    reqLevel: 300,
    buyPrice: 3800,
    sellPrice: 1400,
    weaponVisual: 'staff',
  },
  sovereign_excalibur: {
    id: 'sovereign_excalibur',
    name: 'Hoja Soberana Admin (Nv.400)',
    shortName: 'Sob. Nv400',
    category: 'arma',
    description: 'Estilo Excalibur Imperial: espada suprema dorada nivel 400 (690 daño).',
    accentColor: '#fbbf24',
    weaponDamage: 690,
    weaponRange: 4.5,
    attackCooldown: 0.25,
    reqLevel: 400,
    buyPrice: 6500,
    sellPrice: 2500,
    weaponVisual: 'dragon',
  },
  radio_part: {
    id: 'radio_part',
    name: 'Núcleo de Baliza',
    shortName: 'Núcleo',
    category: 'clave',
    description: 'Cristal transmisor para reactivar la Torre Norte.',
    accentColor: '#22d3ee',
  },
};

export const ARMOR_CATALOG: Record<ArmorId, ArmorDef> = {
  armor_nomad: {
    id: 'armor_nomad',
    name: 'Túnica de Aprendiz (Nv.1)',
    shortName: 'Nv.1 Inicial',
    description: 'Vestimenta marcial ligera sin alas (+4 Def).',
    defense: 4,
    bonusHp: 0,
    price: 0,
    reqLevel: 1,
    source: 'starter',
    hasWings: false,
    primaryColor: 0x3f3630,
    trimColor: 0xb45309,
    capeColor: 0x7f1d1d,
    accentHex: '#a8a29e',
  },
  armor_cuero: {
    id: 'armor_cuero',
    name: 'Armadura de Cuero (Nv.1)',
    shortName: 'Nv.1 Cuero',
    description: 'Cae de monstruos al suelo. Protege bien al iniciar (+9 Def, +45 HP).',
    defense: 9,
    bonusHp: 45,
    price: 75,
    reqLevel: 1,
    source: 'drop',
    hasWings: false,
    primaryColor: 0x5c3a24,
    trimColor: 0xd97706,
    capeColor: 0x451a03,
    accentHex: '#d97706',
  },
  armor_lana: {
    id: 'armor_lana',
    name: 'Cota de Lana Reforzada (Nv.10)',
    shortName: 'Nv.10 Lana',
    description: 'Cae de monstruos o en tienda (+16 Def, +110 HP).',
    defense: 16,
    bonusHp: 110,
    price: 160,
    reqLevel: 10,
    source: 'drop',
    hasWings: false,
    primaryColor: 0x6b675e,
    trimColor: 0x38bdf8,
    capeColor: 0x1e3a5f,
    accentHex: '#e7e5e4',
  },
  armor_hierro_20: {
    id: 'armor_hierro_20',
    name: 'Placas de Hierro (Nv.20)',
    shortName: 'Nv.20 Hierro',
    description: 'Se forja en el Herrero con Hierro y Metal (+26 Def, +200 HP).',
    defense: 26,
    bonusHp: 200,
    price: 300,
    reqLevel: 20,
    source: 'forge',
    forgeIron: 3,
    forgeMetal: 1,
    hasWings: false,
    primaryColor: 0x64748b,
    trimColor: 0xe2e8f0,
    capeColor: 0x334155,
    accentHex: '#94a3b8',
  },
  armor_acero_30: {
    id: 'armor_acero_30',
    name: 'Coraza Acero Negro (Nv.30)',
    shortName: 'Nv.30 Acero',
    description: 'Forja de Herrero con Hierro + Metal (+38 Def, +320 HP).',
    defense: 38,
    bonusHp: 320,
    price: 460,
    reqLevel: 30,
    source: 'forge',
    forgeIron: 4,
    forgeMetal: 3,
    hasWings: false,
    primaryColor: 0x2b303a,
    trimColor: 0xf59e0b,
    capeColor: 0x7f1d1d,
    accentHex: '#f59e0b',
  },
  armor_oro_40: {
    id: 'armor_oro_40',
    name: 'Armadura Dorada Imperial (Nv.40)',
    shortName: 'Nv.40 Oro',
    description: 'Forja dorada de alto rango (+52 Def, +460 HP).',
    defense: 52,
    bonusHp: 460,
    price: 680,
    reqLevel: 40,
    source: 'forge',
    forgeIron: 5,
    forgeMetal: 4,
    hasWings: false,
    primaryColor: 0x78551a,
    trimColor: 0xfde047,
    capeColor: 0x991b1b,
    accentHex: '#facc15',
  },
  armor_dragon_50: {
    id: 'armor_dragon_50',
    name: 'Escama Dragón Rojo (Nv.50)',
    shortName: 'Nv.50 Dragón',
    description: 'Forja legendaria de Metin2/WarCity (+72 Def, +650 HP).',
    defense: 72,
    bonusHp: 650,
    price: 960,
    reqLevel: 50,
    source: 'forge',
    forgeIron: 7,
    forgeMetal: 6,
    hasWings: false,
    primaryColor: 0x45121b,
    trimColor: 0xfbbf24,
    capeColor: 0xb91c1c,
    accentHex: '#ef4444',
  },
  armor_fenix_100: {
    id: 'armor_fenix_100',
    name: 'Coraza Fénix de Sangre (Nv.100)',
    shortName: 'Nv.100 Fénix',
    description: 'Equipo élite disponible en Baúl y Forja (+115 Def, +1100 HP).',
    defense: 115,
    bonusHp: 1100,
    price: 1650,
    reqLevel: 100,
    source: 'forge',
    forgeIron: 10,
    forgeMetal: 8,
    hasWings: false,
    primaryColor: 0x7c1d18,
    trimColor: 0xf97316,
    capeColor: 0x450a0a,
    accentHex: '#f97316',
  },
  armor_arcangel_150: {
    id: 'armor_arcangel_150',
    name: 'Armadura Celestial Alada (Nv.150)',
    shortName: 'Nv.150 Alas',
    description: 'Primer set con Alas de Energía (+165 Def, +1650 HP).',
    defense: 165,
    bonusHp: 1650,
    price: 2500,
    reqLevel: 150,
    source: 'vault',
    hasWings: true,
    primaryColor: 0x3b4d6b,
    trimColor: 0x38bdf8,
    capeColor: 0x1e3a8a,
    accentHex: '#38bdf8',
  },
  armor_titan_200: {
    id: 'armor_titan_200',
    name: 'Coraza Titán de Guerra (Nv.200)',
    shortName: 'Nv.200 Titán',
    description: 'Armadura alada violeta de asedio (+230 Def, +2400 HP).',
    defense: 230,
    bonusHp: 2400,
    price: 3400,
    reqLevel: 200,
    source: 'vault',
    hasWings: true,
    primaryColor: 0x2e1f47,
    trimColor: 0xc084fc,
    capeColor: 0x4c1d95,
    accentHex: '#a855f7',
  },
  armor_sombra_300: {
    id: 'armor_sombra_300',
    name: 'Señor Oscuro MU (Nv.300)',
    shortName: 'Nv.300 Sombra',
    description: 'Placas demoníacas con alas carmesí (+320 Def, +3600 HP).',
    defense: 320,
    bonusHp: 3600,
    price: 4800,
    reqLevel: 300,
    source: 'vault',
    hasWings: true,
    primaryColor: 0x18181b,
    trimColor: 0xf43f5e,
    capeColor: 0x881337,
    accentHex: '#f43f5e',
  },
  armor_soberano_400: {
    id: 'armor_soberano_400',
    name: 'Armadura Soberana Admin (Nv.400)',
    shortName: 'Nv.400 Soberano',
    description: 'Set supremo Nivel 400 con alas doradas y vuelo libre (+500 Def, +6500 HP).',
    defense: 500,
    bonusHp: 6500,
    price: 8000,
    reqLevel: 400,
    source: 'vault',
    hasWings: true,
    primaryColor: 0x261a14,
    trimColor: 0xfbbf24,
    capeColor: 0x991b1b,
    accentHex: '#fbbf24',
  },
};

export const MARTIAL_SKILLS: MartialSkillDef[] = [
  {
    id: 'whirlwind',
    name: 'Tajo Torbellino',
    bookName: 'Libro: Tajo Torbellino',
    keyHint: 'Q',
    description: 'Giro marcial 360° con onda dorada contra todos los enemigos cercanos.',
    reqLevel: 1,
    bookPrice: 45,
    staminaCost: 18,
    cooldown: 4.0,
    baseMultiplier: 1.85,
    accentColor: '#f59e0b',
  },
  {
    id: 'dragon_thrust',
    name: 'Estocada del Dragón',
    bookName: 'Libro: Estocada del Dragón',
    keyHint: 'R',
    description: 'Embestida frontal veloz con estela ígnea de daño crítico.',
    reqLevel: 2,
    bookPrice: 80,
    staminaCost: 22,
    cooldown: 5.5,
    baseMultiplier: 2.4,
    accentColor: '#ef4444',
  },
  {
    id: 'blade_aura',
    name: 'Aura de Espada',
    bookName: 'Libro: Aura de Espada',
    keyHint: 'T',
    description: 'Envuelve tu hoja en energía (+45% daño físico por 18s).',
    reqLevel: 2,
    bookPrice: 95,
    staminaCost: 20,
    cooldown: 18.0,
    baseMultiplier: 1.45,
    accentColor: '#38bdf8',
  },
  {
    id: 'seismic_slam',
    name: 'Onda Sísmica',
    bookName: 'Libro: Onda Sísmica',
    keyHint: 'V',
    description: 'Golpea el suelo liberando anillo de choque de 6m.',
    reqLevel: 3,
    bookPrice: 130,
    staminaCost: 26,
    cooldown: 7.5,
    baseMultiplier: 2.2,
    accentColor: '#a855f7',
  },
];

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  {
    id: 'craft_campfire',
    name: 'Fogata de Campamento',
    category: 'campamento',
    description: 'Aporta calor nocturno y permite asar carne o purificar agua.',
    ingredients: [
      { itemId: 'wood', qty: 3 },
      { itemId: 'scrap', qty: 1 },
    ],
    buildType: 'campfire',
  },
  {
    id: 'craft_bandage',
    name: 'Vendaje de Campaña',
    category: 'supervivencia',
    description: 'Cura +45 HP en combate o exploración.',
    ingredients: [{ itemId: 'cloth', qty: 2 }],
    resultId: 'bandage',
    resultQty: 1,
  },
  {
    id: 'craft_spear',
    name: 'Alabarda de Hierro',
    category: 'herramienta',
    description: 'Arma larga forjada (42 daño, 3.8m alcance).',
    ingredients: [
      { itemId: 'wood', qty: 2 },
      { itemId: 'iron_ore', qty: 2 },
      { itemId: 'cloth', qty: 1 },
    ],
    resultId: 'halberd_spear',
    resultQty: 1,
  },
  {
    id: 'craft_axe',
    name: 'Hacha Doble Bárbara',
    category: 'herramienta',
    description: 'Hacha pesada de guerra forjada con Hierro (52 daño).',
    ingredients: [
      { itemId: 'wood', qty: 2 },
      { itemId: 'iron_ore', qty: 3 },
      { itemId: 'refined_metal', qty: 1 },
    ],
    resultId: 'battle_axe',
    resultQty: 1,
  },
  {
    id: 'craft_cooked_meat',
    name: 'Asar Carne de Bestia',
    category: 'supervivencia',
    description: 'Requiere fogata encendida (+50 hambre, +30 HP).',
    ingredients: [{ itemId: 'raw_meat', qty: 1 }],
    resultId: 'cooked_meat',
    resultQty: 1,
    requiresCampfire: true,
  },
  {
    id: 'craft_clean_water',
    name: 'Purificar Agua Turbia',
    category: 'supervivencia',
    description: 'Requiere fogata encendida (+48 sed).',
    ingredients: [
      { itemId: 'dirty_water', qty: 1 },
      { itemId: 'wood', qty: 1 },
    ],
    resultId: 'clean_water',
    resultQty: 1,
    requiresCampfire: true,
  },
  {
    id: 'craft_collector',
    name: 'Colector de Rocío',
    category: 'campamento',
    description: 'Condensa Agua Purificada pasivamente.',
    ingredients: [
      { itemId: 'scrap', qty: 3 },
      { itemId: 'cloth', qty: 2 },
      { itemId: 'wood', qty: 2 },
    ],
    buildType: 'water_collector',
  },
  {
    id: 'craft_shelter',
    name: 'Refugio de WarCity',
    category: 'campamento',
    description: 'Descansa hasta el amanecer (+60 HP) y fija punto de retorno.',
    ingredients: [
      { itemId: 'wood', qty: 5 },
      { itemId: 'scrap', qty: 5 },
      { itemId: 'cloth', qty: 2 },
    ],
    buildType: 'shelter',
  },
];
