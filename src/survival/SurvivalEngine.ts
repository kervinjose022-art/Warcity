import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ARMOR_CATALOG,
  ArmorId,
  CampStructureSave,
  CampStructureType,
  CRAFTING_RECIPES,
  EnemyHudPing,
  Gender,
  HERO_CLASSES,
  HeroClassId,
  HudSnapshot,
  InventoryItem,
  ITEM_CATALOG,
  ItemId,
  KingdomId,
  KINGDOMS,
  MAP_CONFIGS,
  MapBlip,
  MapId,
  MARTIAL_SKILLS,
  NearbyPrompt,
  PlayerProgressSave,
  QuestObjective,
  RemotePlayerState,
  SkillBookId,
  SkillStats,
  TIERED_ARMORS_ORDER,
  TIERED_WEAPONS_ORDER,
  TownVendorType,
} from './types';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import { WastelandAudio } from './audio';
import {
  applySurvivorArmorAppearance,
  BEACON_POS,
  buildCampStructureMesh,
  buildEnemyRig,
  buildGroundDropMesh,
  buildMapWorld,
  buildRemotePlayerTagSprite,
  buildResourceNodeMesh,
  buildSurvivorRig,
  EnemyRigHandle,
  getSectorName,
  groundHeightAt,
  PLAYABLE_RADIUS,
  PortalAnchor,
  ResourceKind,
  SurvivorRig,
  TOWN_POS,
  TOWN_SAFE_RADIUS,
  TownVendorAnchor,
  updateSurvivorEquippedWeapon,
  WorldCollider,
} from './world';

const SAVE_KEY = 'warcity_save_v1';
const LEGACY_SAVE_KEY = 'ceniza_cero_save_v3';

interface ResourceNodeEntity {
  id: string;
  kind: ResourceKind;
  x: number;
  z: number;
  mesh: THREE.Group;
  depleted: boolean;
  respawnTimer: number;
}

interface GroundDropEntity {
  id: string;
  label: string;
  kind: 'armor' | 'item' | 'coins';
  armorId?: ArmorId;
  itemId?: ItemId;
  qty?: number;
  coins?: number;
  x: number;
  z: number;
  age: number;
  mesh: THREE.Group;
}

interface CampStructureEntity {
  data: CampStructureSave;
  mesh: THREE.Group;
  fireLight?: THREE.PointLight;
  flameGroup?: THREE.Group;
}

interface EnemyEntity {
  id: string;
  name: string;
  level: number;
  shape: 'beast' | 'warrior' | 'boss';
  isBoss: boolean;
  kingdom?: KingdomId;
  homeX: number;
  homeZ: number;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  coinReward: number;
  xpReward: number;
  rig: EnemyRigHandle;
  alive: boolean;
  respawnTimer: number;
  attackCooldown: number;
  hitFlashTimer: number;
  animPhase: number;
  patrolAngle: number;
}

interface RemoteAvatarEntity {
  state: RemotePlayerState;
  rig: SurvivorRig;
  tagSprite: THREE.Sprite;
  hitMesh: THREE.Mesh;
  targetX: number;
  targetZ: number;
  targetYOffset: number;
  targetYaw: number;
}

interface ActiveVfx {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  duration: number;
  startScale: number;
  endScale: number;
}

function mapLegacyArmor(id?: string): ArmorId {
  if (!id) return 'armor_nomad';
  if (id in ARMOR_CATALOG) return id as ArmorId;
  if (id === 'armor_scout') return 'armor_cuero';
  if (id === 'armor_bastion') return 'armor_acero_30';
  if (id === 'armor_dragon') return 'armor_dragon_50';
  return 'armor_nomad';
}

export function hasSavedSurvivalProgress(): boolean {
  try {
    return Boolean(localStorage.getItem(SAVE_KEY) || localStorage.getItem(LEGACY_SAVE_KEY));
  } catch {
    return false;
  }
}

export function clearSavedSurvivalProgress(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(LEGACY_SAVE_KEY);
  } catch {
    // Ignore storage restriction
  }
}

export function createInitialSave(
  heroClass: HeroClassId = 'guerrero',
  gender: Gender = 'male',
  playerName = 'Guerrero',
  kingdom: KingdomId = 'tierra',
): PlayerProgressSave {
  return {
    playerName,
    gender,
    heroClass,
    kingdom,
    clanName: '',
    isAdmin: false,
    isFlying: false,
    currentMap: 'yermo',
    x: 0,
    z: 6,
    yaw: Math.PI,
    hp: 120,
    stamina: 100,
    hunger: 92,
    thirst: 90,
    warmth: 88,
    xp: 0,
    nextXp: 90,
    level: 1,
    coins: 120,
    skillPoints: 0,
    skills: { vigor: 0, survival: 0, combat: 0 },
    martialRanks: {
      whirlwind: 0,
      dragon_thrust: 0,
      blade_aura: 0,
      seismic_slam: 0,
    },
    ownedArmors: ['armor_nomad'],
    vaultArmors: [...TIERED_ARMORS_ORDER],
    vaultWeapons: [...TIERED_WEAPONS_ORDER],
    equippedArmor: 'armor_nomad',
    kills: 0,
    nodesGathered: 0,
    craftedCount: 0,
    beaconRepaired: false,
    dayTime: 0.36,
    dayCount: 1,
    equippedWeapon: 'wasteland_sword',
    inventory: [
      { itemId: 'wasteland_sword', qty: 1 },
      { itemId: 'miner_pickaxe', qty: 1 },
      { itemId: 'hp_potion_s', qty: 3 },
      { itemId: 'clean_water', qty: 2 },
      { itemId: 'scroll_town', qty: 2 },
    ],
    hotbar: ['wasteland_sword', 'miner_pickaxe', 'hp_potion_s', 'clean_water', 'scroll_town'],
    structures: [],
  };
}

function disposeObjectHierarchy(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Points) {
      child.geometry?.dispose();
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => m.dispose());
      } else {
        child.material?.dispose();
      }
    } else if (child instanceof THREE.Sprite) {
      child.material.map?.dispose();
      child.material.dispose();
    }
  });
}

export class SurvivalEngine {
  private container: HTMLElement;
  private onHudUpdate: (hud: HudSnapshot) => void;
  private onOpenVendor: (vendor: TownVendorType) => void;
  private onWebGLFallback: () => void;
  private onSelectRemotePlayer?: (player: RemotePlayerState) => void;
  private onSelectShowcaseClass?: (heroClass: HeroClassId) => void;
  private onPvpHitRemote?: (target: RemotePlayerState, damage: number, attackLabel: string) => void;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private textures!: ProceduralTextureSet;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private audio = new WastelandAudio();

  private isSoftwareGl = false;
  private graphicsQuality: 'hd' | 'ultra' = 'ultra';
  private disposed = false;
  private rafId: number | null = null;
  private timeoutId: number | null = null;
  private lastTimestamp = 0;
  private hudEmitTimer = 0;
  private autoSaveTimer = 0;
  private stepSoundTimer = 0;

  private gameActive = false;
  private saveData: PlayerProgressSave;
  private worldGroup: THREE.Group | null = null;
  private colliders: WorldCollider[] = [];
  private vendors: TownVendorAnchor[] = [];
  private portals: PortalAnchor[] = [];

  private survivor!: SurvivorRig;
  private showcaseGroup = new THREE.Group();
  private showcaseHeroes = new Map<
    HeroClassId,
    {
      rig: SurvivorRig;
      ringMat: THREE.MeshBasicMaterial;
      hitMesh: THREE.Mesh;
      baseX: number;
      baseZ: number;
    }
  >();
  private sunLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private fog!: THREE.FogExp2;
  private dustPoints!: THREE.Points;
  private beaconCoreMat: THREE.MeshStandardMaterial | undefined;
  private beaconLight: THREE.PointLight | undefined;

  private resourceNodes: ResourceNodeEntity[] = [];
  private groundDrops: GroundDropEntity[] = [];
  private structures: CampStructureEntity[] = [];
  private enemies: EnemyEntity[] = [];
  private remoteAvatars = new Map<string, RemoteAvatarEntity>();
  private activeVfx: ActiveVfx[] = [];

  // Input & Agile Camera state
  private keys = new Set<string>();
  private virtualMoveX = 0;
  private virtualMoveY = 0;
  private virtualSprint = false;
  private camYaw = 0;
  private camPitch = 0.34;
  private camDist = 5.6;
  private isDraggingLook = false;
  private pointerMovedDist = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private isPointerLocked = false;
  private readonly raycaster = new THREE.Raycaster();

  // Action & Skill timers
  private attackCooldown = 0;
  private swingAnimTimer = 0;
  private whirlAnimTimer = 0;
  private dodgeTimer = 0;
  private dodgeCooldown = 0;
  private dodgeDirX = 0;
  private dodgeDirZ = 0;
  private walkAnimTime = 0;
  private isMoving = false;
  private auraTimer = 0;
  private blessingTimer = 0;
  private currentYOffset = 0;
  private skillCooldowns: Record<SkillBookId, number> = {
    whirlwind: 0,
    dragon_thrust: 0,
    blade_aura: 0,
    seismic_slam: 0,
  };
  private toastMessage: string | null = null;
  private toastTimer = 0;

  // Pre-allocated math objects
  private readonly _vForward = new THREE.Vector3();
  private readonly _vRight = new THREE.Vector3();
  private readonly _vMove = new THREE.Vector3();
  private readonly _vCamTarget = new THREE.Vector3();
  private readonly _vCamPos = new THREE.Vector3();
  private readonly _cSkyDay = new THREE.Color(0xc7a37e);
  private readonly _cSkyDusk = new THREE.Color(0x9a4d38);
  private readonly _cSkyNight = new THREE.Color(0x0f1622);
  private readonly _cSkyTmp = new THREE.Color();
  private readonly _cSunDay = new THREE.Color(0xffdfa8);
  private readonly _cSunDusk = new THREE.Color(0xff7d47);
  private readonly _cMoon = new THREE.Color(0x7aa2d4);
  private readonly _cHemiSkyDay = new THREE.Color(0xdcc8b4);
  private readonly _cHemiSkyNight = new THREE.Color(0x283854);
  private readonly _cHemiGroundDay = new THREE.Color(0x6b533e);
  private readonly _cHemiGroundNight = new THREE.Color(0x171412);

  private boundResize = () => this.handleResize();
  private boundKeyDown = (e: KeyboardEvent) => this.handleKeyDown(e);
  private boundKeyUp = (e: KeyboardEvent) => this.handleKeyUp(e);
  private boundPointerLockChange = () => {
    this.isPointerLocked = document.pointerLockElement === this.renderer?.domElement;
    this.emitHud();
  };
  private boundMouseMove = (e: MouseEvent) => this.handleMouseMove(e);
  private boundMouseDown = (e: MouseEvent) => this.handleMouseDown(e);
  private boundMouseUp = (e: MouseEvent) => this.handleMouseUp(e);
  private boundWheel = (e: WheelEvent) => {
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.0045, 2.8, 12.5);
  };
  private boundContextLost = (e: Event) => {
    e.preventDefault();
  };

  constructor(
    container: HTMLElement,
    onHudUpdate: (hud: HudSnapshot) => void,
    onOpenVendor: (vendor: TownVendorType) => void,
    onWebGLFallback: () => void,
    loadExistingSave = true,
    onSelectRemotePlayer?: (player: RemotePlayerState) => void,
    onSelectShowcaseClass?: (heroClass: HeroClassId) => void,
    onPvpHitRemote?: (target: RemotePlayerState, damage: number, attackLabel: string) => void,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onOpenVendor = onOpenVendor;
    this.onWebGLFallback = onWebGLFallback;
    this.onSelectRemotePlayer = onSelectRemotePlayer;
    this.onSelectShowcaseClass = onSelectShowcaseClass;
    this.onPvpHitRemote = onPvpHitRemote;
    this.saveData = loadExistingSave ? this.loadSave() : createInitialSave();

    this.initScene();
  }

  private normalizeSave(parsed: Partial<PlayerProgressSave>): PlayerProgressSave {
    const validKingdom: KingdomId =
      parsed.kingdom && parsed.kingdom in KINGDOMS ? parsed.kingdom : 'tierra';
    const base = createInitialSave(
      parsed.heroClass && parsed.heroClass in HERO_CLASSES ? parsed.heroClass : 'guerrero',
      parsed.gender === 'female' ? 'female' : 'male',
      parsed.playerName || 'Guerrero',
      validKingdom,
    );
    const currentMap: MapId =
      parsed.currentMap && parsed.currentMap in MAP_CONFIGS ? parsed.currentMap : 'yermo';
    const equippedArmor = mapLegacyArmor(parsed.equippedArmor);
    const ownedArmors = Array.isArray(parsed.ownedArmors)
      ? Array.from(new Set(parsed.ownedArmors.map((a) => mapLegacyArmor(a))))
      : base.ownedArmors;
    if (!ownedArmors.includes(equippedArmor)) ownedArmors.push(equippedArmor);

    const equippedWeapon: ItemId =
      parsed.equippedWeapon && parsed.equippedWeapon in ITEM_CATALOG
        ? parsed.equippedWeapon
        : 'wasteland_sword';

    const inventory = Array.isArray(parsed.inventory)
      ? parsed.inventory.filter((i) => i && i.itemId in ITEM_CATALOG && i.qty > 0)
      : base.inventory;

    const hotbar = Array.isArray(parsed.hotbar)
      ? parsed.hotbar.map((h) => (h && h in ITEM_CATALOG ? h : null))
      : base.hotbar;

    const isAdmin = Boolean(parsed.isAdmin);
    if (isAdmin) {
      for (const a of TIERED_ARMORS_ORDER) {
        if (!ownedArmors.includes(a)) ownedArmors.push(a);
      }
      for (const w of TIERED_WEAPONS_ORDER) {
        if (!inventory.some((i) => i.itemId === w)) {
          inventory.push({ itemId: w, qty: 1 });
        }
      }
    }

    return {
      ...base,
      ...parsed,
      isAdmin,
      heroClass: base.heroClass,
      gender: base.gender,
      kingdom: validKingdom,
      currentMap,
      equippedArmor,
      equippedWeapon,
      ownedArmors,
      vaultArmors: [...TIERED_ARMORS_ORDER],
      vaultWeapons: [...TIERED_WEAPONS_ORDER],
      skills: { ...base.skills, ...(parsed.skills || {}) },
      martialRanks: { ...base.martialRanks, ...(parsed.martialRanks || {}) },
      inventory,
      hotbar,
      structures: Array.isArray(parsed.structures) ? parsed.structures : [],
    };
  }

  private loadSave(): PlayerProgressSave {
    try {
      const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(LEGACY_SAVE_KEY);
      if (!raw) return createInitialSave();
      return this.normalizeSave(JSON.parse(raw) as Partial<PlayerProgressSave>);
    } catch {
      return createInitialSave();
    }
  }

  public persistSave() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.saveData));
    } catch {
      // Ignore storage quota errors
    }
  }

  public exportSaveData(): PlayerProgressSave {
    return JSON.parse(JSON.stringify(this.saveData)) as PlayerProgressSave;
  }

  private initScene() {
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      this.onWebGLFallback();
      return;
    }

    this.renderer = renderer;
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
      : String(gl.getParameter(gl.RENDERER));
    this.isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);

    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    renderer.setSize(width, height);
    renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2.5),
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = !this.isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.addEventListener('webglcontextlost', this.boundContextLost);
    this.container.appendChild(renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xc7a37e);
    this.fog = new THREE.FogExp2(0xc7a37e, 0.0055);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(56, width / height, 0.15, 320);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 1.35;
    roomEnv.dispose();
    pmrem.dispose();

    this.hemiLight = new THREE.HemisphereLight(0xf3e4d4, 0x7b6049, 0.92);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe6ba, 2.15);
    this.sunLight.position.set(35, 52, 25);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(2048, 2048);
      const d = 42;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.camera.near = 2;
      this.sunLight.shadow.camera.far = 150;
      this.sunLight.shadow.bias = -0.0004;
    }
    this.scene.add(this.sunLight, this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0x9ec5f0, 0.62);
    this.rimLight.position.set(-28, 24, -32);
    this.scene.add(this.rimLight);

    this.textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());

    this.survivor = buildSurvivorRig(this.textures);
    this.refreshSurvivorVisuals();
    this.survivor.root.visible = this.gameActive;
    this.scene.add(this.survivor.root);

    this.buildCharacterShowcase();
    this.scene.add(this.showcaseGroup);

    this.buildDustField();

    this.loadMapScene(this.saveData.currentMap, this.saveData.x, this.saveData.z);
    this.positionShowcaseGroup();

    this.camYaw = this.saveData.yaw + Math.PI;
    this.updateShowcaseCamera(1);
    this.updateDayNightAtmosphere();

    window.addEventListener('resize', this.boundResize);
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    document.addEventListener('pointerlockchange', this.boundPointerLockChange);
    renderer.domElement.addEventListener('mousemove', this.boundMouseMove);
    renderer.domElement.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('mouseup', this.boundMouseUp);
    renderer.domElement.addEventListener('wheel', this.boundWheel, { passive: true });

    this.lastTimestamp = performance.now();
    this.emitHud();
    this.scheduleNextFrame();
  }

  private buildCharacterShowcase() {
    const specs: { cid: HeroClassId; weapon: ItemId; x: number; z: number }[] = [
      { cid: 'guerrero', weapon: 'wasteland_sword', x: -2.55, z: -0.25 },
      { cid: 'sura', weapon: 'crimson_katana', x: -0.85, z: 0.15 },
      { cid: 'ninja', weapon: 'silk_sabre', x: 0.85, z: 0.15 },
      { cid: 'caballero', weapon: 'iron_greatsword', x: 2.55, z: -0.25 },
    ];

    specs.forEach((sp) => {
      const rig = buildSurvivorRig(this.textures);
      rig.headlampLight.intensity = 0;
      rig.root.position.set(sp.x, 0, sp.z);
      const cls = HERO_CLASSES[sp.cid];

      const pedMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.78, 0.14, 16),
        new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.65, metalness: 0.35 }),
      );
      pedMesh.position.set(sp.x, 0.06, sp.z);
      pedMesh.receiveShadow = true;

      const ringMat = new THREE.MeshBasicMaterial({
        color: cls.accentHex,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      });
      const ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 28), ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.set(sp.x, 0.14, sp.z);

      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.65, 2.2, 8),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hitMesh.position.set(sp.x, 1.1, sp.z);
      hitMesh.userData.showcaseClass = sp.cid;

      this.showcaseGroup.add(pedMesh, ringMesh, hitMesh, rig.root);
      this.showcaseHeroes.set(sp.cid, {
        rig,
        ringMat,
        hitMesh,
        baseX: sp.x,
        baseZ: sp.z,
      });
      updateSurvivorEquippedWeapon(rig, sp.weapon);
    });

    this.refreshShowcaseVisuals();
  }

  private positionShowcaseGroup() {
    const cx = TOWN_POS.x + 1.5;
    const cz = TOWN_POS.z + 5.2;
    const cy = groundHeightAt(cx, cz, this.saveData.currentMap);
    this.showcaseGroup.position.set(cx, cy, cz);
    this.showcaseGroup.visible = !this.gameActive;
  }

  private refreshShowcaseVisuals() {
    const g = this.saveData.gender;
    const activeCid = this.saveData.heroClass;
    this.showcaseHeroes.forEach((entry, cid) => {
      applySurvivorArmorAppearance(entry.rig, 'armor_nomad', cid, g, 1, false);
      const isSelected = cid === activeCid;
      entry.rig.root.position.set(entry.baseX, isSelected ? 0.16 : 0.08, entry.baseZ + (isSelected ? 0.52 : 0));
      entry.rig.root.scale.setScalar(isSelected ? 1.09 : 0.96);
      entry.ringMat.opacity = isSelected ? 0.95 : 0.25;
      entry.hitMesh.position.set(entry.baseX, 1.1, entry.baseZ + (isSelected ? 0.52 : 0));
    });
  }

  public setGraphicsQuality(quality: 'hd' | 'ultra') {
    this.graphicsQuality = quality;
    if (!this.renderer) return;
    const dpr = window.devicePixelRatio || 1;
    const targetPr = this.isSoftwareGl
      ? 1
      : quality === 'ultra'
        ? Math.min(Math.max(dpr, 1.5), 2.5)
        : Math.min(dpr, 1.5);
    this.renderer.setPixelRatio(targetPr);
    if (!this.isSoftwareGl && this.sunLight) {
      const sz = quality === 'ultra' ? 2048 : 1024;
      if (this.sunLight.shadow.mapSize.width !== sz) {
        this.sunLight.shadow.mapSize.set(sz, sz);
        this.sunLight.shadow.map?.dispose();
        this.sunLight.shadow.map = null;
      }
    }
    this.scene.environmentIntensity = quality === 'ultra' ? 1.35 : 1.05;
    this.showToast(
      quality === 'ultra'
        ? 'Gráficos HD Ultra (Alta Resolución) activados'
        : 'Gráficos HD Estándar activados',
    );
    this.emitHud();
  }

  public getGraphicsQuality(): 'hd' | 'ultra' {
    return this.graphicsQuality;
  }

  private hasWingsUnlocked(): boolean {
    const armor = ARMOR_CATALOG[this.saveData.equippedArmor];
    return Boolean(this.saveData.isAdmin || this.saveData.level >= 150 || armor?.hasWings);
  }

  private refreshSurvivorVisuals() {
    updateSurvivorEquippedWeapon(this.survivor, this.saveData.equippedWeapon);
    applySurvivorArmorAppearance(
      this.survivor,
      this.saveData.equippedArmor,
      this.saveData.heroClass,
      this.saveData.gender,
      this.saveData.level,
      this.saveData.isAdmin,
    );
  }

  private clearActiveMapObjects() {
    if (this.worldGroup) {
      this.scene.remove(this.worldGroup);
      disposeObjectHierarchy(this.worldGroup);
      this.worldGroup = null;
    }
    for (const n of this.resourceNodes) {
      this.scene.remove(n.mesh);
      disposeObjectHierarchy(n.mesh);
    }
    this.resourceNodes = [];

    for (const d of this.groundDrops) {
      this.scene.remove(d.mesh);
      disposeObjectHierarchy(d.mesh);
    }
    this.groundDrops = [];

    for (const e of this.enemies) {
      this.scene.remove(e.rig.root);
      disposeObjectHierarchy(e.rig.root);
    }
    this.enemies = [];

    for (const st of this.structures) {
      this.scene.remove(st.mesh);
      disposeObjectHierarchy(st.mesh);
    }
    this.structures = [];

    this.colliders = [];
    this.vendors = [];
    this.portals = [];
    this.beaconCoreMat = undefined;
    this.beaconLight = undefined;
  }

  private loadMapScene(mapId: MapId, spawnX: number, spawnZ: number) {
    this.clearActiveMapObjects();
    this.saveData.currentMap = mapId;
    this.saveData.x = spawnX;
    this.saveData.z = spawnZ;

    const built = buildMapWorld(mapId, this.textures);
    this.worldGroup = built.worldGroup;
    this.colliders = built.colliders;
    this.vendors = built.vendors;
    this.portals = built.portals;
    this.beaconCoreMat = built.beaconCoreMat;
    this.beaconLight = built.beaconLight;
    this.scene.add(this.worldGroup);

    if (mapId === 'yermo' && this.saveData.beaconRepaired) {
      this.applyBeaconRepairedVisuals();
    }

    this.populateResourceNodes(mapId);
    this.populateEnemies(mapId);
    if (mapId === 'yermo') {
      this.restoreCampStructures();
    }

    this.survivor.root.position.set(
      spawnX,
      groundHeightAt(spawnX, spawnZ, mapId) + this.currentYOffset,
      spawnZ,
    );
    this.survivor.root.rotation.y = this.saveData.yaw;
    this.updateDayNightAtmosphere();
  }

  public teleportToMap(targetMap: MapId) {
    if (this.saveData.hp <= 0) return;
    const spawn =
      targetMap === 'yermo'
        ? { x: TOWN_POS.x + 2, z: TOWN_POS.z + 2 }
        : targetMap === 'ruinas_rojas'
          ? { x: 0, z: -6 }
          : { x: 0, z: 6 };
    this.loadMapScene(targetMap, spawn.x, spawn.z);
    this.spawnRingVfx(spawn.x, spawn.z, 0x38bdf8, 0.4, 4.2, 0.75);
    this.audio.playLevelUp();
    this.showToast(`Viajaste a ${MAP_CONFIGS[targetMap].name}`);
    this.persistSave();
    this.emitHud();
  }

  private buildDustField() {
    const count = 220;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 44;
      positions[i * 3 + 1] = Math.random() * 7 + 0.3;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xd6bfa3,
      size: 0.11,
      transparent: true,
      opacity: 0.4,
      sizeAttenuation: true,
    });
    this.dustPoints = new THREE.Points(geo, mat);
    this.scene.add(this.dustPoints);
  }

  private populateResourceNodes(mapId: MapId) {
    let specs: [ResourceKind, number, number][] = [];

    if (mapId === 'yermo') {
      specs = [
        ['iron_vein', -7, 13],
        ['iron_vein', 8, 9],
        ['metal_vein', -15, -5],
        ['iron_vein', -32, 8],
        ['metal_vein', 24, -6],
        ['iron_vein', 36, 10],
        ['dead_tree', -6, 10],
        ['dead_tree', 7, 13],
        ['scrap_pile', 5, -5],
        ['scrap_pile', -12, -13],
        ['berry_bush', -8, 4],
        ['berry_bush', 10, 14],
        ['water_barrel', -4, -10],
        ['supply_crate', 15, 7],
        ['iron_vein', -26, -15],
        ['metal_vein', -40, 12],
        ['scrap_pile', 25, 4],
        ['supply_crate', -29, -22],
        ['supply_crate', 44, 10],
        ['water_barrel', 20, -2],
        ['scrap_pile', -40, 2],
        ['iron_vein', -50, -8],
        ['supply_crate', -44, -2],
        ['dead_tree', -33, -20],
        ['radio_wreck', -47, -25],
        ['dead_tree', 32, -14],
        ['metal_vein', 42, -24],
        ['berry_bush', 28, 20],
        ['radio_wreck', 45, -34],
        ['iron_vein', 10, -34],
      ];
    } else if (mapId === 'ruinas_rojas') {
      specs = [
        ['iron_vein', -12, 8],
        ['metal_vein', 14, 10],
        ['metal_vein', -22, -16],
        ['iron_vein', 30, 20],
        ['supply_crate', -10, 4],
        ['supply_crate', 16, 12],
        ['scrap_pile', -14, -20],
        ['water_barrel', 8, 16],
        ['berry_bush', 14, -22],
        ['dead_tree', -28, -4],
      ];
    } else {
      specs = [
        ['metal_vein', -14, 10],
        ['metal_vein', 18, -12],
        ['iron_vein', -28, -18],
        ['metal_vein', 28, 22],
        ['supply_crate', -12, 8],
        ['supply_crate', 18, -14],
        ['scrap_pile', -16, -24],
        ['water_barrel', 10, 18],
        ['berry_bush', -20, 20],
      ];
    }

    specs.forEach(([kind, x, z], i) => {
      const mesh = buildResourceNodeMesh(kind, this.textures);
      mesh.position.set(x, groundHeightAt(x, z, mapId), z);
      mesh.rotation.y = (i * 1.37) % (Math.PI * 2);
      this.scene.add(mesh);
      this.resourceNodes.push({
        id: `node_${mapId}_${i}`,
        kind,
        x,
        z,
        mesh,
        depleted: false,
        respawnTimer: 0,
      });
    });
  }

  private populateEnemies(mapId: MapId) {
    type SpawnSpec = {
      name: string;
      level: number;
      shape: 'beast' | 'warrior' | 'boss';
      kingdom?: KingdomId;
      colorHex: number;
      scale: number;
      hp: number;
      dmg: number;
      speed: number;
      coins: number;
      xp: number;
      x: number;
      z: number;
    };

    let spawns: SpawnSpec[] = [];

    if (mapId === 'yermo') {
      spawns = [
        { name: 'Lobo Ceniza', level: 1, shape: 'beast', colorHex: 0x57534e, scale: 0.96, hp: 28, dmg: 3, speed: 3.5, coins: 24, xp: 45, x: 16, z: 20 },
        { name: 'Lobo Ceniza', level: 1, shape: 'beast', colorHex: 0x57534e, scale: 0.96, hp: 28, dmg: 3, speed: 3.5, coins: 24, xp: 45, x: -12, z: -18 },
        { name: 'Bestia del Cañón', level: 2, shape: 'beast', colorHex: 0x78350f, scale: 1.04, hp: 42, dmg: 5, speed: 3.8, coins: 30, xp: 58, x: 42, z: -10 },
        { name: 'Cazador Salvaje', level: 2, shape: 'beast', colorHex: 0x44403c, scale: 1.02, hp: 40, dmg: 5, speed: 3.8, coins: 28, xp: 55, x: 4, z: -32 },
        // Rival Elemental Kingdom Warriors (Fuego, Agua, Tierra, Aire)
        { name: 'Guerrero del Fuego', level: 3, shape: 'warrior', kingdom: 'fuego', colorHex: 0xef4444, scale: 1.02, hp: 62, dmg: 6, speed: 3.8, coins: 48, xp: 85, x: 38, z: -24 },
        { name: 'Guerrero del Agua', level: 3, shape: 'warrior', kingdom: 'agua', colorHex: 0x0ea5e9, scale: 1.02, hp: 66, dmg: 6, speed: 3.8, coins: 48, xp: 85, x: -40, z: -20 },
        { name: 'Centinela de Tierra', level: 3, shape: 'warrior', kingdom: 'tierra', colorHex: 0x22c55e, scale: 1.02, hp: 68, dmg: 6, speed: 3.7, coins: 48, xp: 85, x: -4, z: 28 },
        { name: 'Lancero del Aire', level: 3, shape: 'warrior', kingdom: 'aire', colorHex: 0xeab308, scale: 1.02, hp: 60, dmg: 6, speed: 4.1, coins: 48, xp: 85, x: 26, z: 36 },
        { name: 'Alfa del Yermo', level: 3, shape: 'boss', colorHex: 0xb91c1c, scale: 1.2, hp: 76, dmg: 8, speed: 4.1, coins: 65, xp: 105, x: 24, z: -44 },
        { name: 'Jefe de Ruinas', level: 3, shape: 'boss', colorHex: 0xb45309, scale: 1.2, hp: 82, dmg: 8, speed: 4.1, coins: 70, xp: 110, x: -48, z: -22 },
      ];
    } else if (mapId === 'ruinas_rojas') {
      spawns = [
        { name: 'Sabueso de Lava', level: 20, shape: 'beast', colorHex: 0xc2410c, scale: 1.12, hp: 165, dmg: 18, speed: 4.6, coins: 90, xp: 210, x: -16, z: 14 },
        { name: 'Sabueso de Lava', level: 22, shape: 'beast', colorHex: 0xc2410c, scale: 1.12, hp: 185, dmg: 20, speed: 4.6, coins: 95, xp: 230, x: 20, z: 18 },
        { name: 'Campeón del Fuego', level: 30, shape: 'warrior', kingdom: 'fuego', colorHex: 0xdc2626, scale: 1.08, hp: 235, dmg: 24, speed: 4.5, coins: 120, xp: 290, x: -24, z: -22 },
        { name: 'Paladín del Aire', level: 35, shape: 'warrior', kingdom: 'aire', colorHex: 0xeab308, scale: 1.08, hp: 265, dmg: 27, speed: 4.6, coins: 135, xp: 330, x: 28, z: -12 },
        { name: 'Acechador Carmesí', level: 40, shape: 'beast', colorHex: 0x7f1d1d, scale: 1.16, hp: 310, dmg: 30, speed: 4.8, coins: 160, xp: 400, x: 4, z: 34 },
        { name: 'Señor de Ceniza', level: 50, shape: 'boss', colorHex: 0xf97316, scale: 1.38, hp: 480, dmg: 38, speed: 4.8, coins: 260, xp: 680, x: 30, z: -38 },
      ];
    } else {
      spawns = [
        { name: 'Lobo Glacial', level: 100, shape: 'beast', colorHex: 0x38bdf8, scale: 1.15, hp: 620, dmg: 45, speed: 5.0, coins: 260, xp: 900, x: -18, z: -14 },
        { name: 'Caballero del Agua', level: 150, shape: 'warrior', kingdom: 'agua', colorHex: 0x0284c7, scale: 1.14, hp: 880, dmg: 65, speed: 4.8, coins: 380, xp: 1450, x: -28, z: 22 },
        { name: 'Titán de la Tierra', level: 200, shape: 'warrior', kingdom: 'tierra', colorHex: 0x16a34a, scale: 1.2, hp: 1250, dmg: 85, speed: 4.9, coins: 520, xp: 2200, x: 28, z: 24 },
        { name: 'Sombra de Hierro', level: 300, shape: 'warrior', kingdom: 'fuego', colorHex: 0xe11d48, scale: 1.25, hp: 1850, dmg: 115, speed: 5.0, coins: 780, xp: 3500, x: 0, z: -36 },
        { name: 'Emperador Dragón', level: 400, shape: 'boss', colorHex: 0xfbbf24, scale: 1.5, hp: 2800, dmg: 150, speed: 5.1, coins: 1400, xp: 6500, x: 0, z: -56 },
      ];
    }

    spawns.forEach((sp, idx) => {
      const rig = buildEnemyRig(sp.shape, sp.colorHex, sp.scale);
      rig.root.position.set(sp.x, groundHeightAt(sp.x, sp.z, mapId), sp.z);
      this.scene.add(rig.root);
      this.enemies.push({
        id: `enemy_${mapId}_${idx}`,
        name: sp.name,
        level: sp.level,
        shape: sp.shape,
        isBoss: sp.shape === 'boss',
        kingdom: sp.kingdom,
        homeX: sp.x,
        homeZ: sp.z,
        x: sp.x,
        z: sp.z,
        yaw: Math.random() * Math.PI * 2,
        hp: sp.hp,
        maxHp: sp.hp,
        damage: sp.dmg,
        speed: sp.speed,
        coinReward: sp.coins,
        xpReward: sp.xp,
        rig,
        alive: true,
        respawnTimer: 0,
        attackCooldown: 0,
        hitFlashTimer: 0,
        animPhase: idx * 1.1,
        patrolAngle: idx * 0.9,
      });
    });
  }

  private restoreCampStructures() {
    for (const s of this.saveData.structures) {
      const built = buildCampStructureMesh(s.type, this.textures);
      built.group.position.set(s.x, groundHeightAt(s.x, s.z, 'yermo'), s.z);
      this.scene.add(built.group);
      this.structures.push({
        data: s,
        mesh: built.group,
        fireLight: built.fireLight,
        flameGroup: built.flameGroup,
      });
    }
  }

  private applyBeaconRepairedVisuals() {
    if (!this.beaconCoreMat || !this.beaconLight) return;
    this.beaconCoreMat.color.setHex(0x22d3ee);
    this.beaconCoreMat.emissive.setHex(0x06b6d4);
    this.beaconCoreMat.emissiveIntensity = 2.0;
    this.beaconLight.color.setHex(0x22d3ee);
    this.beaconLight.intensity = 2.6;
  }

  private spawnRingVfx(
    x: number,
    z: number,
    colorHex: number,
    startScale: number,
    endScale: number,
    duration: number,
  ) {
    const geo = new THREE.RingGeometry(0.62, 1.0, 24);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, groundHeightAt(x, z, this.saveData.currentMap) + 0.16 + this.currentYOffset, z);
    mesh.scale.setScalar(startScale);
    this.scene.add(mesh);
    this.activeVfx.push({
      mesh,
      mat,
      age: 0,
      duration,
      startScale,
      endScale,
    });
  }

  private spawnSlashArcVfx(colorHex: number, scale = 1.6) {
    const geo = new THREE.RingGeometry(0.9, 1.35, 16, 1, -Math.PI * 0.45, Math.PI * 0.9);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(
      this.saveData.x,
      groundHeightAt(this.saveData.x, this.saveData.z, this.saveData.currentMap) + 1.15 + this.currentYOffset,
      this.saveData.z,
    );
    mesh.rotation.y = this.saveData.yaw - Math.PI / 2;
    mesh.scale.setScalar(scale * 0.7);
    this.scene.add(mesh);
    this.activeVfx.push({
      mesh,
      mat,
      age: 0,
      duration: 0.22,
      startScale: scale * 0.7,
      endScale: scale * 1.25,
    });
  }

  private spawnGroundDrop(params: {
    label: string;
    kind: 'armor' | 'item' | 'coins';
    armorId?: ArmorId;
    itemId?: ItemId;
    qty?: number;
    coins?: number;
    x: number;
    z: number;
    accentHex: number;
  }) {
    const mesh = buildGroundDropMesh(params.kind, params.accentHex);
    mesh.position.set(params.x, groundHeightAt(params.x, params.z, this.saveData.currentMap), params.z);
    this.scene.add(mesh);
    this.groundDrops.push({
      id: `drop_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label: params.label,
      kind: params.kind,
      armorId: params.armorId,
      itemId: params.itemId,
      qty: params.qty,
      coins: params.coins,
      x: params.x,
      z: params.z,
      age: 0,
      mesh,
    });
  }

  private pickupGroundDrop(drop: GroundDropEntity) {
    this.scene.remove(drop.mesh);
    disposeObjectHierarchy(drop.mesh);
    this.groundDrops = this.groundDrops.filter((d) => d.id !== drop.id);

    if (drop.kind === 'armor' && drop.armorId) {
      const armor = ARMOR_CATALOG[drop.armorId];
      if (!this.saveData.ownedArmors.includes(drop.armorId)) {
        this.saveData.ownedArmors.push(drop.armorId);
      }
      if (!this.saveData.vaultArmors.includes(drop.armorId)) {
        this.saveData.vaultArmors.push(drop.armorId);
      }
      if (this.saveData.level >= armor.reqLevel && armor.defense > ARMOR_CATALOG[this.saveData.equippedArmor].defense) {
        this.saveData.equippedArmor = drop.armorId;
        this.refreshSurvivorVisuals();
      }
      this.audio.playLevelUp();
      this.showToast(`¡Recogiste del suelo: ${armor.name}!`);
    } else if (drop.kind === 'coins' && drop.coins) {
      this.saveData.coins += drop.coins;
      this.audio.playGather();
      this.showToast(`+${drop.coins} Monedas recogidas`);
    } else if (drop.kind === 'item' && drop.itemId) {
      const qty = drop.qty ?? 1;
      this.addItem(drop.itemId, qty);
      this.audio.playGather();
      this.showToast(`Recogiste ${qty}x ${ITEM_CATALOG[drop.itemId].name}`);
    }

    this.persistSave();
    this.emitHud();
  }

  public startOrResume() {
    this.gameActive = true;
    this.survivor.root.visible = true;
    this.showcaseGroup.visible = false;
    this.audio.unlock();
    this.emitHud();
  }

  public showCreationShowcase() {
    this.gameActive = false;
    this.exitPointerLock();
    this.survivor.root.visible = false;
    this.positionShowcaseGroup();
    this.refreshShowcaseVisuals();
    this.showcaseGroup.visible = true;
    this.emitHud();
  }

  public applyAccountProfile(opts: {
    playerName: string;
    gender: Gender;
    heroClass: HeroClassId;
    kingdom?: KingdomId;
    isAdmin: boolean;
    savedData?: PlayerProgressSave | null;
  }) {
    if (opts.savedData) {
      this.saveData = this.normalizeSave(opts.savedData);
    }

    this.saveData.playerName = opts.playerName.trim() || this.saveData.playerName || 'Guerrero';
    this.saveData.gender = opts.gender;
    this.saveData.heroClass = opts.heroClass;
    this.saveData.kingdom =
      opts.savedData?.kingdom && opts.savedData.kingdom in KINGDOMS
        ? opts.savedData.kingdom
        : opts.kingdom && opts.kingdom in KINGDOMS
          ? opts.kingdom
          : this.saveData.kingdom || 'tierra';
    this.saveData.isAdmin = opts.isAdmin;

    if (!opts.savedData && !opts.isAdmin && this.saveData.currentMap === 'yermo') {
      const kDef = KINGDOMS[this.saveData.kingdom] || KINGDOMS.tierra;
      this.saveData.x = kDef.spawnX;
      this.saveData.z = kDef.spawnZ + 3;
    }

    if (opts.isAdmin) {
      this.saveData.level = 400;
      this.saveData.coins = Math.max(this.saveData.coins, 999999);
      this.saveData.ownedArmors = [...TIERED_ARMORS_ORDER];
      this.saveData.vaultArmors = [...TIERED_ARMORS_ORDER];
      this.saveData.vaultWeapons = [...TIERED_WEAPONS_ORDER];
      this.saveData.equippedArmor = 'armor_soberano_400';
      this.saveData.equippedWeapon = 'sovereign_excalibur';
      this.saveData.isFlying = true;
      this.saveData.martialRanks = {
        whirlwind: 5,
        dragon_thrust: 5,
        blade_aura: 5,
        seismic_slam: 5,
      };
      this.saveData.skills = { vigor: 25, survival: 20, combat: 40 };
      this.saveData.hp = this.getMaxHp();
      this.saveData.stamina = this.getMaxStamina();
      this.saveData.hunger = 100;
      this.saveData.thirst = 100;
      this.saveData.warmth = 100;
      for (const wId of TIERED_WEAPONS_ORDER) {
        if (this.getItemQty(wId) <= 0) this.addItem(wId, 1);
      }
      if (this.getItemQty('miner_pickaxe') <= 0) this.addItem('miner_pickaxe', 1);
      this.showToast('¡Bienvenido Admin Nv. 400! Todas las armas, armaduras y vuelo activos.');
    } else {
      this.saveData.isFlying = false;
    }

    this.refreshSurvivorVisuals();
    this.refreshShowcaseVisuals();
    this.loadMapScene(this.saveData.currentMap, this.saveData.x, this.saveData.z);
    this.persistSave();
    this.emitHud();
  }

  public setKingdom(kingdom: KingdomId) {
    if (!(kingdom in KINGDOMS)) return;
    this.saveData.kingdom = kingdom;
    this.refreshSurvivorVisuals();
    this.refreshShowcaseVisuals();
    this.saveData.hp = Math.min(this.getMaxHp(), this.saveData.hp);
    this.audio.playCraft();
    this.showToast(`Reino elegido: ${KINGDOMS[kingdom].name} (${KINGDOMS[kingdom].motto})`);
    this.persistSave();
    this.emitHud();
  }

  public setHeroClass(heroClass: HeroClassId) {
    if (!(heroClass in HERO_CLASSES)) return;
    this.saveData.heroClass = heroClass;
    this.refreshSurvivorVisuals();
    this.refreshShowcaseVisuals();
    this.saveData.hp = Math.min(this.getMaxHp(), this.saveData.hp);
    this.audio.playCraft();
    this.showToast(`Clase seleccionada: ${HERO_CLASSES[heroClass].name}`);
    this.persistSave();
    this.emitHud();
  }

  public setGender(gender: Gender) {
    this.saveData.gender = gender;
    this.refreshSurvivorVisuals();
    this.refreshShowcaseVisuals();
    this.audio.playCraft();
    this.persistSave();
    this.emitHud();
  }

  public setClanName(clanName: string) {
    this.saveData.clanName = clanName.trim().slice(0, 32);
    this.persistSave();
    this.emitHud();
  }

  public toggleFlight() {
    if (!this.hasWingsUnlocked()) {
      this.showToast('Desbloquea alas en Nv.150+ o cuenta Admin Nv.400');
      return;
    }
    this.saveData.isFlying = !this.saveData.isFlying;
    this.audio.playLevelUp();
    this.showToast(
      this.saveData.isFlying
        ? 'Vuelo Alado activado: deslízate rápido por el aire'
        : 'Aterrizaje activado',
    );
    this.persistSave();
    this.emitHud();
  }

  public applyTradeTransfer(deltaCoins: number, addItemId?: ItemId, removeItemId?: ItemId) {
    this.saveData.coins = Math.max(0, this.saveData.coins + deltaCoins);
    if (addItemId && addItemId in ITEM_CATALOG) this.addItem(addItemId, 1);
    if (removeItemId && removeItemId in ITEM_CATALOG) this.removeItem(removeItemId, 1);
    this.persistSave();
    this.emitHud();
  }

  public syncRemotePlayers(players: RemotePlayerState[], selfUid: string | null) {
    const activeIds = new Set<string>();
    for (const p of players) {
      if (selfUid && p.uid === selfUid) continue;
      if (p.mapId !== this.saveData.currentMap) continue;
      activeIds.add(p.uid);

      let entity = this.remoteAvatars.get(p.uid);
      const pKingdom: KingdomId = p.kingdom && p.kingdom in KINGDOMS ? p.kingdom : 'tierra';
      if (!entity) {
        const rig = buildSurvivorRig(this.textures);
        const tagSprite = buildRemotePlayerTagSprite(
          p.name,
          p.level,
          p.clanName,
          p.isAdmin,
          pKingdom,
          this.saveData.kingdom,
        );
        tagSprite.position.set(0, 2.35, 0);
        rig.root.add(tagSprite);

        const hitMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.55, 0.55, 2.1, 8),
          new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
        );
        hitMesh.position.y = 1.05;
        hitMesh.userData.remoteUid = p.uid;
        rig.root.add(hitMesh);

        rig.root.position.set(p.x, groundHeightAt(p.x, p.z, p.mapId) + (p.yOffset || 0), p.z);
        this.scene.add(rig.root);

        entity = {
          state: { ...p, kingdom: pKingdom },
          rig,
          tagSprite,
          hitMesh,
          targetX: p.x,
          targetZ: p.z,
          targetYOffset: p.yOffset || 0,
          targetYaw: p.yaw,
        };
        this.remoteAvatars.set(p.uid, entity);
      }

      const prev = entity.state;
      if (
        prev.armorId !== p.armorId ||
        prev.heroClass !== p.heroClass ||
        prev.gender !== p.gender ||
        prev.level !== p.level ||
        prev.isAdmin !== p.isAdmin
      ) {
        applySurvivorArmorAppearance(entity.rig, p.armorId, p.heroClass, p.gender, p.level, p.isAdmin);
      }
      if (prev.weaponId !== p.weaponId) {
        updateSurvivorEquippedWeapon(entity.rig, p.weaponId);
      }
      if (
        prev.name !== p.name ||
        prev.level !== p.level ||
        prev.clanName !== p.clanName ||
        prev.isAdmin !== p.isAdmin ||
        prev.kingdom !== pKingdom
      ) {
        entity.rig.root.remove(entity.tagSprite);
        entity.tagSprite.material.map?.dispose();
        entity.tagSprite.material.dispose();
        const nextSprite = buildRemotePlayerTagSprite(
          p.name,
          p.level,
          p.clanName,
          p.isAdmin,
          pKingdom,
          this.saveData.kingdom,
        );
        nextSprite.position.set(0, 2.35, 0);
        entity.rig.root.add(nextSprite);
        entity.tagSprite = nextSprite;
      }

      entity.state = { ...p, kingdom: pKingdom };
      entity.targetX = p.x;
      entity.targetZ = p.z;
      entity.targetYOffset = p.yOffset || 0;
      entity.targetYaw = p.yaw;
    }

    for (const [uid, entity] of this.remoteAvatars.entries()) {
      if (!activeIds.has(uid)) {
        this.scene.remove(entity.rig.root);
        disposeObjectHierarchy(entity.rig.root);
        this.remoteAvatars.delete(uid);
      }
    }
  }

  public requestPointerLock() {
    if (!this.gameActive || !this.renderer?.domElement) return;
    if (document.pointerLockElement !== this.renderer.domElement && this.renderer.domElement.requestPointerLock) {
      try {
        this.renderer.domElement.requestPointerLock();
      } catch {
        // Drag fallback
      }
    }
  }

  public exitPointerLock() {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
  }

  public setMuted(muted: boolean) {
    this.audio.setMuted(muted);
  }

  public setVirtualMove(x: number, y: number) {
    this.virtualMoveX = x;
    this.virtualMoveY = y;
  }

  public setVirtualSprint(sprint: boolean) {
    this.virtualSprint = sprint;
  }

  public addLookDelta(dx: number, dy: number) {
    // Faster, more agile 360° camera look around the character
    this.camYaw -= dx * 0.0085;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0068, 0.06, 1.15);
  }

  private showToast(msg: string) {
    this.toastMessage = msg;
    this.toastTimer = 3.2;
    this.emitHud();
  }

  private handleResize() {
    if (!this.renderer || !this.camera || !this.container) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private handleKeyDown(e: KeyboardEvent) {
    if (!this.gameActive || this.saveData.hp <= 0) return;
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    this.audio.unlock();
    this.keys.add(e.code);

    if (e.code === 'Space') {
      e.preventDefault();
      if (this.hasWingsUnlocked() && e.shiftKey) {
        this.toggleFlight();
      } else {
        this.dodge();
      }
    } else if (e.code === 'KeyE') {
      this.interact();
    } else if (e.code === 'KeyF') {
      this.attack();
    } else if (e.code === 'KeyY') {
      this.toggleFlight();
    } else if (e.code === 'KeyQ') {
      this.castSkill('whirlwind');
    } else if (e.code === 'KeyR') {
      this.castSkill('dragon_thrust');
    } else if (e.code === 'KeyT') {
      this.castSkill('blade_aura');
    } else if (e.code === 'KeyV') {
      this.castSkill('seismic_slam');
    } else if (e.code === 'Digit1') {
      this.useHotbarSlot(0);
    } else if (e.code === 'Digit2') {
      this.useHotbarSlot(1);
    } else if (e.code === 'Digit3') {
      this.useHotbarSlot(2);
    } else if (e.code === 'Digit4') {
      this.useHotbarSlot(3);
    } else if (e.code === 'Digit5') {
      this.useHotbarSlot(4);
    }
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keys.delete(e.code);
  }

  private tryClickRemotePlayer(clientX: number, clientY: number): boolean {
    if (this.remoteAvatars.size === 0 || !this.onSelectRemotePlayer || !this.renderer) return false;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const targets = Array.from(this.remoteAvatars.values()).map((a) => a.hitMesh);
    const hits = this.raycaster.intersectObjects(targets, false);
    if (hits.length > 0) {
      const uid = hits[0].object.userData.remoteUid as string | undefined;
      const entity = uid ? this.remoteAvatars.get(uid) : undefined;
      if (entity) {
        this.exitPointerLock();
        this.onSelectRemotePlayer(entity.state);
        return true;
      }
    }
    return false;
  }

  private tryClickShowcaseHero(clientX: number, clientY: number): boolean {
    if (this.gameActive || !this.renderer) return false;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const targets = Array.from(this.showcaseHeroes.values()).map((h) => h.hitMesh);
    const hits = this.raycaster.intersectObjects(targets, false);
    if (hits.length > 0) {
      const cid = hits[0].object.userData.showcaseClass as HeroClassId | undefined;
      if (cid) {
        this.setHeroClass(cid);
        this.onSelectShowcaseClass?.(cid);
        return true;
      }
    }
    return false;
  }

  private handleMouseDown(e: MouseEvent) {
    this.audio.unlock();
    if (!this.gameActive) {
      if (e.button === 0) {
        this.tryClickShowcaseHero(e.clientX, e.clientY);
      }
      return;
    }
    this.pointerMovedDist = 0;
    if (e.button === 0) {
      if (this.isPointerLocked) {
        this.attack();
      } else {
        this.isDraggingLook = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      }
    } else if (e.button === 2) {
      this.isDraggingLook = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
  }

  private handleMouseMove(e: MouseEvent) {
    if (!this.gameActive) return;
    if (this.isPointerLocked) {
      this.addLookDelta(e.movementX, e.movementY);
    } else if (this.isDraggingLook) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.pointerMovedDist += Math.hypot(dx, dy);
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.addLookDelta(dx, dy);
    }
  }

  private handleMouseUp(e: MouseEvent) {
    if (e.button === 0 && this.isDraggingLook && this.pointerMovedDist < 6) {
      this.tryClickRemotePlayer(e.clientX, e.clientY);
    }
    this.isDraggingLook = false;
  }

  private getTotalDefense(): number {
    const armorDef = ARMOR_CATALOG[this.saveData.equippedArmor]?.defense ?? 4;
    const classDef = this.saveData.heroClass === 'caballero' ? 5 : 0;
    const baseDef = armorDef + classDef + this.saveData.skills.vigor * 2;
    return this.saveData.kingdom === 'tierra' ? Math.round(baseDef * 1.1) : baseDef;
  }

  private getMaxHp(): number {
    const armorHp = ARMOR_CATALOG[this.saveData.equippedArmor]?.bonusHp ?? 0;
    const classHp = this.saveData.heroClass === 'guerrero' ? 25 : 0;
    const levelHp = (this.saveData.level - 1) * 14;
    const baseHp = 120 + armorHp + classHp + levelHp + this.saveData.skills.vigor * 25;
    return this.saveData.kingdom === 'agua' ? Math.round(baseHp * 1.12) : baseHp;
  }

  private getMaxStamina(): number {
    return 100 + this.saveData.skills.survival * 15;
  }

  private grantXp(amount: number) {
    if (this.saveData.level >= 400) return;
    const finalXp = this.blessingTimer > 0 ? Math.round(amount * 1.5) : amount;
    this.saveData.xp += finalXp;
    while (this.saveData.xp >= this.saveData.nextXp && this.saveData.level < 400) {
      this.saveData.xp -= this.saveData.nextXp;
      this.saveData.level += 1;
      this.saveData.skillPoints += 1;
      this.saveData.coins += 50;
      this.saveData.nextXp = Math.round(this.saveData.nextXp * 1.24);
      this.saveData.hp = this.getMaxHp();
      this.audio.playLevelUp();
      this.refreshSurvivorVisuals();
      this.spawnRingVfx(this.saveData.x, this.saveData.z, 0xfbbf24, 0.5, 3.8, 0.7);
      this.showToast(`¡Nivel ${this.saveData.level}! (+1 Pt, +50 Monedas · Revisa Ciudad WarCity)`);
    }
  }

  public addItem(itemId: ItemId, qty: number) {
    if (qty <= 0) return;
    const existing = this.saveData.inventory.find((i) => i.itemId === itemId);
    if (existing) {
      existing.qty += qty;
    } else {
      this.saveData.inventory.push({ itemId, qty });
    }
    const def = ITEM_CATALOG[itemId];
    if (
      (def.category === 'arma' ||
        def.category === 'herramienta' ||
        def.category === 'consumible' ||
        def.category === 'pergamino') &&
      !this.saveData.hotbar.includes(itemId)
    ) {
      const emptyIdx = this.saveData.hotbar.findIndex((s) => s === null);
      if (emptyIdx !== -1) {
        this.saveData.hotbar[emptyIdx] = itemId;
      }
    }
  }

  public getItemQty(itemId: ItemId): number {
    return this.saveData.inventory.find((i) => i.itemId === itemId)?.qty ?? 0;
  }

  private removeItem(itemId: ItemId, qty: number): boolean {
    const entry = this.saveData.inventory.find((i) => i.itemId === itemId);
    if (!entry || entry.qty < qty) return false;
    entry.qty -= qty;
    if (entry.qty <= 0) {
      this.saveData.inventory = this.saveData.inventory.filter((i) => i.itemId !== itemId);
      this.saveData.hotbar = this.saveData.hotbar.map((slot) => (slot === itemId ? null : slot));
    }
    return true;
  }

  public useHotbarSlot(index: number) {
    const itemId = this.saveData.hotbar[index];
    if (!itemId) return;
    this.useOrEquipItem(itemId);
  }

  public assignHotbarSlot(index: number, itemId: ItemId) {
    if (index < 0 || index >= this.saveData.hotbar.length) return;
    const def = ITEM_CATALOG[itemId];
    if (!def) return;
    this.saveData.hotbar = this.saveData.hotbar.map((s) => (s === itemId ? null : s));
    this.saveData.hotbar[index] = itemId;
    this.audio.playGather();
    this.showToast(`${def.shortName} asignado a ranura [${index + 1}]`);
    this.persistSave();
    this.emitHud();
  }

  public useOrEquipItem(itemId: ItemId) {
    if (this.saveData.hp <= 0) return;
    const def = ITEM_CATALOG[itemId];
    if (this.getItemQty(itemId) <= 0) return;

    if (def.category === 'arma' || def.category === 'herramienta') {
      this.saveData.equippedWeapon = itemId;
      updateSurvivorEquippedWeapon(this.survivor, itemId);
      this.audio.playCraft();
      this.showToast(`Equipado: ${def.name}`);
      this.persistSave();
      this.emitHud();
      return;
    }

    if (def.category === 'pergamino') {
      if (def.reqLevel && !this.saveData.isAdmin && this.saveData.level < def.reqLevel) {
        this.showToast(`Requiere Nivel ${def.reqLevel} para activar este pergamino`);
        return;
      }
      this.removeItem(itemId, 1);
      if (def.teleportMap) {
        this.teleportToMap(def.teleportMap);
        return;
      }
      if (def.blessingSeconds) {
        this.blessingTimer = Math.max(this.blessingTimer, def.blessingSeconds);
        this.audio.playLevelUp();
        this.spawnRingVfx(this.saveData.x, this.saveData.z, 0xfbbf24, 0.5, 3.4, 0.65);
        this.showToast('¡Bendición de Guerra (+35% Daño y +50% XP por 60s)!');
        this.persistSave();
        this.emitHud();
      }
      return;
    }

    if (def.category === 'consumible') {
      this.removeItem(itemId, 1);
      if (def.healHp) {
        this.saveData.hp = THREE.MathUtils.clamp(this.saveData.hp + def.healHp, 1, this.getMaxHp());
      }
      if (def.restoreStamina) {
        this.saveData.stamina = THREE.MathUtils.clamp(
          this.saveData.stamina + def.restoreStamina,
          0,
          this.getMaxStamina(),
        );
      }
      if (def.restoreHunger) {
        this.saveData.hunger = THREE.MathUtils.clamp(this.saveData.hunger + def.restoreHunger, 0, 100);
      }
      if (def.restoreThirst) {
        this.saveData.thirst = THREE.MathUtils.clamp(this.saveData.thirst + def.restoreThirst, 0, 100);
      }
      if (def.restoreWarmth) {
        this.saveData.warmth = THREE.MathUtils.clamp(this.saveData.warmth + def.restoreWarmth, 0, 100);
      }
      this.audio.playGather();
      this.showToast(`Usaste ${def.name}`);
      this.persistSave();
      this.emitHud();
    }
  }

  public upgradeSkill(skill: keyof SkillStats) {
    if (this.saveData.skillPoints <= 0) return;
    this.saveData.skillPoints -= 1;
    this.saveData.skills[skill] += 1;
    if (skill === 'vigor') {
      this.saveData.hp = Math.min(this.getMaxHp(), this.saveData.hp + 25);
    }
    this.audio.playLevelUp();
    this.persistSave();
    this.emitHud();
  }

  public buyShopItem(itemId: ItemId) {
    const def = ITEM_CATALOG[itemId];
    if (!def.buyPrice) return;
    if (def.reqLevel && !this.saveData.isAdmin && this.saveData.level < def.reqLevel) {
      this.showToast(`Requiere Nivel ${def.reqLevel}`);
      return;
    }
    if (this.saveData.coins < def.buyPrice) {
      this.showToast(`Faltan monedas (necesitas ${def.buyPrice})`);
      return;
    }
    this.saveData.coins -= def.buyPrice;
    this.addItem(itemId, 1);
    if (def.category === 'arma') {
      this.saveData.equippedWeapon = itemId;
      updateSurvivorEquippedWeapon(this.survivor, itemId);
    }
    this.audio.playCraft();
    this.showToast(`Comprado: ${def.name}`);
    this.persistSave();
    this.emitHud();
  }

  public sellInventoryItem(itemId: ItemId) {
    const def = ITEM_CATALOG[itemId];
    if (!def.sellPrice || this.getItemQty(itemId) <= 0) return;
    if (
      (def.category === 'arma' || def.category === 'herramienta') &&
      this.saveData.equippedWeapon === itemId &&
      this.getItemQty(itemId) === 1
    ) {
      this.showToast('No puedes vender tu equipo equipado');
      return;
    }
    this.removeItem(itemId, 1);
    this.saveData.coins += def.sellPrice;
    this.audio.playGather();
    this.showToast(`Vendido ${def.shortName} (+${def.sellPrice} monedas)`);
    this.persistSave();
    this.emitHud();
  }

  public forgeArmorWithIron(armorId: ArmorId) {
    const armor = ARMOR_CATALOG[armorId];
    if (!armor || armor.source !== 'forge') return;
    if (this.saveData.ownedArmors.includes(armorId)) {
      this.buyOrEquipArmor(armorId);
      return;
    }
    const needIron = armor.forgeIron ?? 0;
    const needMetal = armor.forgeMetal ?? 0;
    if (this.getItemQty('iron_ore') < needIron || this.getItemQty('refined_metal') < needMetal) {
      this.showToast(`Necesitas ${needIron} Hierro y ${needMetal} Metal Refinado`);
      return;
    }
    this.removeItem('iron_ore', needIron);
    this.removeItem('refined_metal', needMetal);
    this.saveData.ownedArmors.push(armorId);
    this.saveData.equippedArmor = armorId;
    this.refreshSurvivorVisuals();
    this.saveData.hp = Math.min(this.getMaxHp(), this.saveData.hp + armor.bonusHp);
    this.audio.playLevelUp();
    this.spawnRingVfx(this.saveData.x, this.saveData.z, 0xfbbf24, 0.5, 3.2, 0.55);
    this.showToast(`¡Herrero forjó ${armor.name}!`);
    this.persistSave();
    this.emitHud();
  }

  public withdrawVaultEquipment(type: 'armor' | 'weapon', id: string) {
    if (type === 'armor') {
      const armorId = id as ArmorId;
      const armor = ARMOR_CATALOG[armorId];
      if (!armor) return;
      if (!this.saveData.ownedArmors.includes(armorId)) {
        this.saveData.ownedArmors.push(armorId);
      }
      this.saveData.equippedArmor = armorId;
      this.refreshSurvivorVisuals();
      this.saveData.hp = Math.min(this.getMaxHp(), this.saveData.hp + armor.bonusHp);
      this.audio.playLevelUp();
      this.showToast(`Equipado desde Baúl: ${armor.name}`);
    } else {
      const itemId = id as ItemId;
      const def = ITEM_CATALOG[itemId];
      if (!def) return;
      if (this.getItemQty(itemId) <= 0) {
        this.addItem(itemId, 1);
      }
      this.saveData.equippedWeapon = itemId;
      updateSurvivorEquippedWeapon(this.survivor, itemId);
      this.audio.playCraft();
      this.showToast(`Arma sacada del Baúl: ${def.name}`);
    }
    this.persistSave();
    this.emitHud();
  }

  public buyOrEquipArmor(armorId: ArmorId) {
    const armor = ARMOR_CATALOG[armorId];
    if (!armor) return;

    if (this.saveData.ownedArmors.includes(armorId)) {
      this.saveData.equippedArmor = armorId;
      this.refreshSurvivorVisuals();
      this.saveData.hp = Math.min(this.getMaxHp(), this.saveData.hp);
      this.audio.playCraft();
      this.showToast(`Equipada: ${armor.name}`);
      this.persistSave();
      this.emitHud();
      return;
    }

    if (!this.saveData.isAdmin && this.saveData.level < armor.reqLevel) {
      this.showToast(`Requiere Nivel ${armor.reqLevel} (o pruébala desde el Baúl Real)`);
      return;
    }
    if (this.saveData.coins < armor.price) {
      this.showToast(`Faltan monedas (cuesta ${armor.price})`);
      return;
    }

    this.saveData.coins -= armor.price;
    this.saveData.ownedArmors.push(armorId);
    this.saveData.equippedArmor = armorId;
    this.refreshSurvivorVisuals();
    this.saveData.hp = Math.min(this.getMaxHp(), this.saveData.hp + armor.bonusHp);
    this.audio.playLevelUp();
    this.spawnRingVfx(this.saveData.x, this.saveData.z, 0xfbbf24, 0.5, 3.0, 0.55);
    this.showToast(`¡Armadura adquirida y equipada: ${armor.name}!`);
    this.persistSave();
    this.emitHud();
  }

  public buySkillBook(skillId: SkillBookId) {
    const def = MARTIAL_SKILLS.find((s) => s.id === skillId);
    if (!def) return;

    const currentRank = this.saveData.martialRanks[skillId] ?? 0;
    if (currentRank >= 5) {
      this.showToast('Habilidad ya está en Rango Máximo (M5)');
      return;
    }

    const reqLvl = def.reqLevel + currentRank;
    if (!this.saveData.isAdmin && this.saveData.level < reqLvl) {
      this.showToast(`Necesitas Nivel ${reqLvl} para estudiar el siguiente tomo`);
      return;
    }

    const price = def.bookPrice + currentRank * 45;
    if (this.saveData.coins < price) {
      this.showToast(`Faltan monedas (cuesta ${price})`);
      return;
    }

    this.saveData.coins -= price;
    this.saveData.martialRanks[skillId] = currentRank + 1;
    this.audio.playLevelUp();
    this.spawnRingVfx(this.saveData.x, this.saveData.z, 0x38bdf8, 0.5, 3.2, 0.6);
    this.showToast(`Aprendido: ${def.name} Rango ${currentRank + 1} [Tecla ${def.keyHint}]`);
    this.persistSave();
    this.emitHud();
  }

  public craftRecipe(recipeId: string) {
    if (this.saveData.hp <= 0) return;
    const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return;

    if (recipe.reqLevel && !this.saveData.isAdmin && this.saveData.level < recipe.reqLevel) {
      this.showToast(`Requiere Nivel ${recipe.reqLevel}`);
      return;
    }
    if (recipe.requiresCampfire && !this.isNearCampfire()) {
      this.showToast('Necesitas estar junto a una fogata encendida');
      return;
    }

    for (const ing of recipe.ingredients) {
      if (this.getItemQty(ing.itemId) < ing.qty) {
        this.showToast(`Falta ${ITEM_CATALOG[ing.itemId].name}`);
        return;
      }
    }

    for (const ing of recipe.ingredients) {
      this.removeItem(ing.itemId, ing.qty);
    }

    this.saveData.craftedCount += 1;

    if (recipe.buildType) {
      this.placeCampStructure(recipe.buildType);
      this.grantXp(35);
      this.audio.playCraft();
      this.showToast(`${recipe.name} construida`);
    } else if (recipe.resultId) {
      this.addItem(recipe.resultId, recipe.resultQty ?? 1);
      if (ITEM_CATALOG[recipe.resultId].category === 'arma') {
        this.saveData.equippedWeapon = recipe.resultId;
        updateSurvivorEquippedWeapon(this.survivor, recipe.resultId);
      }
      this.grantXp(24);
      this.audio.playCraft();
      this.showToast(`Fabricado: ${ITEM_CATALOG[recipe.resultId].name}`);
    }

    this.persistSave();
    this.emitHud();
  }

  private placeCampStructure(type: CampStructureType) {
    if (this.saveData.currentMap !== 'yermo') {
      this.showToast('Solo puedes construir estructuras en Llanuras de WarCity');
      return;
    }
    const forwardX = Math.sin(this.saveData.yaw);
    const forwardZ = Math.cos(this.saveData.yaw);
    const sx = THREE.MathUtils.clamp(this.saveData.x + forwardX * 2.1, -PLAYABLE_RADIUS + 4, PLAYABLE_RADIUS - 4);
    const sz = THREE.MathUtils.clamp(this.saveData.z + forwardZ * 2.1, -PLAYABLE_RADIUS + 4, PLAYABLE_RADIUS - 4);

    const data: CampStructureSave = {
      id: `struct_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type,
      x: sx,
      z: sz,
      fuel: type === 'campfire' ? 180 : 0,
      waterReady: 0,
    };
    const built = buildCampStructureMesh(type, this.textures);
    built.group.position.set(sx, groundHeightAt(sx, sz, 'yermo'), sz);
    this.scene.add(built.group);
    this.structures.push({
      data,
      mesh: built.group,
      fireLight: built.fireLight,
      flameGroup: built.flameGroup,
    });
    this.saveData.structures.push(data);
  }

  private isNearCampfire(): boolean {
    return this.structures.some(
      (s) =>
        s.data.type === 'campfire' &&
        s.data.fuel > 0 &&
        Math.hypot(s.data.x - this.saveData.x, s.data.z - this.saveData.z) < 6.2,
    );
  }

  public dodge() {
    if (!this.gameActive || this.saveData.hp <= 0) return;
    if (this.dodgeTimer > 0 || this.dodgeCooldown > 0 || this.saveData.stamina < 16) return;

    this.saveData.stamina -= 16;
    this.dodgeTimer = 0.32;
    this.dodgeCooldown = this.saveData.heroClass === 'ninja' ? 0.42 : 0.65;
    this.dodgeDirX = Math.sin(this.saveData.yaw);
    this.dodgeDirZ = Math.cos(this.saveData.yaw);
    this.audio.playSwing();
  }

  private getWeaponBaseDamage(): number {
    const weapon = ITEM_CATALOG[this.saveData.equippedWeapon] ?? ITEM_CATALOG.wasteland_sword;
    let raw = (weapon.weaponDamage ?? 28) + this.saveData.skills.combat * 6 + Math.floor(this.saveData.level * 1.4);
    if (this.saveData.heroClass === 'guerrero') raw = Math.round(raw * 1.12);
    if (this.saveData.heroClass === 'sura') raw = Math.round(raw * 1.15);
    if (this.saveData.kingdom === 'fuego') raw = Math.round(raw * 1.1);
    if (this.auraTimer > 0) raw = Math.round(raw * 1.45);
    if (this.blessingTimer > 0) raw = Math.round(raw * 1.35);
    return raw;
  }

  private rollScrollDrop(enemy: EnemyEntity): ItemId | null {
    const roll = Math.random();
    const chance = enemy.isBoss ? 0.65 : enemy.level >= 20 ? 0.34 : 0.22;
    if (roll > chance) return null;

    const r2 = Math.random();
    if (enemy.level >= 50) {
      return r2 < 0.35 ? 'scroll_blessing' : r2 < 0.7 ? 'scroll_frost' : 'scroll_town';
    }
    if (enemy.level >= 3) {
      return r2 < 0.4 ? 'scroll_crimson' : r2 < 0.75 ? 'scroll_blessing' : 'scroll_town';
    }
    return r2 < 0.55 ? 'scroll_town' : 'scroll_crimson';
  }

  private damageEnemy(enemy: EnemyEntity, dmg: number, knockback = 0.9) {
    if (!enemy.alive) return;
    if (enemy.kingdom && enemy.kingdom === this.saveData.kingdom) {
      this.showToast(`${enemy.name} es aliado de tu ${KINGDOMS[this.saveData.kingdom].name}. Ataca otros reinos.`);
      return;
    }
    enemy.hp -= dmg;
    enemy.hitFlashTimer = 0.18;

    const dx = enemy.x - this.saveData.x;
    const dz = enemy.z - this.saveData.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.01 && knockback > 0) {
      enemy.x += (dx / dist) * knockback;
      enemy.z += (dz / dist) * knockback;
    }

    if (enemy.hp <= 0) {
      enemy.alive = false;
      enemy.respawnTimer = enemy.isBoss ? 65 : 42;
      enemy.rig.root.visible = false;
      this.saveData.kills += 1;
      this.saveData.coins += enemy.coinReward;
      this.addItem('raw_meat', enemy.isBoss ? 2 : 1);
      this.addItem('scrap', enemy.isBoss ? 3 : 1);
      if (enemy.isBoss) this.addItem('cloth', 2);

      // Physical ground drops: Armadura de Cuero (Nv.1), Cota de Lana (Nv.10), Hierro / Metal
      const dropRoll = Math.random();
      if (enemy.level <= 3 && dropRoll < 0.58) {
        this.spawnGroundDrop({
          label: 'Armadura de Cuero (Nv.1)',
          kind: 'armor',
          armorId: 'armor_cuero',
          x: enemy.x + 0.4,
          z: enemy.z + 0.3,
          accentHex: 0xd97706,
        });
      } else if ((enemy.level >= 3 && dropRoll < 0.6) || enemy.isBoss) {
        this.spawnGroundDrop({
          label: 'Cota de Lana Reforzada (Nv.10)',
          kind: 'armor',
          armorId: 'armor_lana',
          x: enemy.x - 0.35,
          z: enemy.z + 0.35,
          accentHex: 0x38bdf8,
        });
      }

      if (Math.random() < 0.65) {
        const oreId: ItemId = enemy.level >= 20 ? 'refined_metal' : 'iron_ore';
        this.spawnGroundDrop({
          label: ITEM_CATALOG[oreId].name,
          kind: 'item',
          itemId: oreId,
          qty: enemy.isBoss ? 2 : 1,
          x: enemy.x + 0.25,
          z: enemy.z - 0.35,
          accentHex: 0x94a3b8,
        });
      }

      const scrollDrop = this.rollScrollDrop(enemy);
      if (scrollDrop) {
        this.addItem(scrollDrop, 1);
      }

      this.grantXp(enemy.xpReward);
      this.showToast(
        scrollDrop
          ? `¡${enemy.name} cayó! (+${enemy.coinReward} M, botín en el suelo y ${ITEM_CATALOG[scrollDrop].shortName})`
          : `¡${enemy.name} cayó! (+${enemy.coinReward} M · Mira el botín en el suelo)`,
      );
      this.persistSave();
    }
  }

  private hitRemotePlayersInRange(
    range: number,
    dmg: number,
    attackLabel: string,
    forwardDotMin = -1,
  ): boolean {
    if (this.remoteAvatars.size === 0) return false;
    const fx = Math.sin(this.saveData.yaw);
    const fz = Math.cos(this.saveData.yaw);
    let hitEnemyKingdom = false;

    for (const avatar of this.remoteAvatars.values()) {
      const dx = avatar.targetX - this.saveData.x;
      const dz = avatar.targetZ - this.saveData.z;
      const dist = Math.hypot(dx, dz);
      if (dist > range + 1.0) continue;
      const dot = dist > 0.01 ? (dx / dist) * fx + (dz / dist) * fz : 1;
      if (forwardDotMin > -0.9 && dot < forwardDotMin && dist >= 1.9) continue;

      const targetKingdom = avatar.state.kingdom || 'tierra';
      if (targetKingdom === this.saveData.kingdom) {
        this.showToast(`${avatar.state.name} es aliado de tu ${KINGDOMS[this.saveData.kingdom].name}. Solo puedes atacar otros reinos.`);
        continue;
      }
      if (this.isInTown()) {
        this.showToast('Ciudad WarCity es zona segura: sal afuera para combate entre reinos.');
        continue;
      }
      if (avatar.state.isAdmin) {
        this.showToast(`${avatar.state.name} tiene protección Imperial Admin.`);
        continue;
      }

      hitEnemyKingdom = true;
      this.spawnRingVfx(avatar.targetX, avatar.targetZ, KINGDOMS[targetKingdom].auraHex, 0.4, 2.2, 0.35);
      this.audio.playHit(false);
      this.showToast(
        `¡Ataque RvR contra [${KINGDOMS[targetKingdom].shortName}] ${avatar.state.name} (${dmg} base)!`,
      );
      this.onPvpHitRemote?.(avatar.state, dmg, attackLabel);
    }
    return hitEnemyKingdom;
  }

  public receivePvpHit(
    fromName: string,
    fromKingdom: KingdomId,
    rawDamage: number,
    attackLabel: string,
  ) {
    if (!this.gameActive || this.saveData.hp <= 0) return;
    if (this.isInTown() || this.saveData.isAdmin) return;
    if (fromKingdom === this.saveData.kingdom) return;

    const defense = this.getTotalDefense();
    const finalDmg = Math.max(2, rawDamage - Math.floor(defense * 0.42));
    this.saveData.hp = Math.max(0, this.saveData.hp - finalDmg);
    this.audio.playHurt();
    this.spawnRingVfx(this.saveData.x, this.saveData.z, KINGDOMS[fromKingdom].auraHex, 0.5, 2.5, 0.35);

    if (this.saveData.hp <= 0) {
      this.showToast(`¡Caíste frente a [${KINGDOMS[fromKingdom].shortName}] ${fromName}!`);
      this.exitPointerLock();
    } else {
      this.showToast(
        `¡[${KINGDOMS[fromKingdom].shortName}] ${fromName} te atacó (${attackLabel}: -${finalDmg} HP)!`,
      );
    }
    this.emitHud();
  }

  public castSkill(skillId: SkillBookId) {
    if (!this.gameActive || this.saveData.hp <= 0) return;
    const def = MARTIAL_SKILLS.find((s) => s.id === skillId);
    if (!def) return;

    const rank = this.saveData.martialRanks[skillId] ?? 0;
    if (rank <= 0) {
      this.showToast(`Compra "${def.bookName}" en Ciudad WarCity`);
      return;
    }
    if (this.skillCooldowns[skillId] > 0) {
      this.showToast(`${def.name} recargándose...`);
      return;
    }
    if (this.saveData.stamina < def.staminaCost) {
      this.showToast('Estamina insuficiente');
      return;
    }

    this.saveData.stamina -= def.staminaCost;
    this.skillCooldowns[skillId] = def.cooldown;
    const rankScale = 1 + (rank - 1) * 0.22;
    const baseDmg = this.getWeaponBaseDamage();

    if (skillId === 'blade_aura') {
      this.auraTimer = 16 + rank * 2;
      this.audio.playLevelUp();
      this.spawnRingVfx(this.saveData.x, this.saveData.z, 0x38bdf8, 0.5, 3.2, 0.5);
      this.showToast('¡Aura de Espada activa (+45% Daño)!');
    } else if (skillId === 'whirlwind') {
      this.whirlAnimTimer = 0.42;
      this.swingAnimTimer = 0.35;
      this.audio.playSwing();
      this.spawnRingVfx(this.saveData.x, this.saveData.z, 0xf59e0b, 0.8, 4.8, 0.38);
      const dmg = Math.round(baseDmg * def.baseMultiplier * rankScale);
      let hits = 0;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (e.kingdom && e.kingdom === this.saveData.kingdom) continue;
        if (Math.hypot(e.x - this.saveData.x, e.z - this.saveData.z) <= 5.0) {
          this.damageEnemy(e, dmg, 1.5);
          hits++;
        }
      }
      if (this.hitRemotePlayersInRange(5.0, dmg, def.name)) hits++;
      if (hits > 0) this.audio.playHit(false);
    } else if (skillId === 'dragon_thrust') {
      const fx = Math.sin(this.saveData.yaw);
      const fz = Math.cos(this.saveData.yaw);
      this.moveAndResolveCollisions(fx * 2.8, fz * 2.8);
      this.swingAnimTimer = 0.32;
      this.audio.playSwing();
      this.spawnSlashArcVfx(0xef4444, 2.5);
      const dmg = Math.round(baseDmg * def.baseMultiplier * rankScale);
      let hits = 0;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (e.kingdom && e.kingdom === this.saveData.kingdom) continue;
        const dx = e.x - this.saveData.x;
        const dz = e.z - this.saveData.z;
        const d = Math.hypot(dx, dz);
        if (d <= 5.2 && (d < 1.5 || (dx / d) * fx + (dz / d) * fz > 0.25)) {
          this.damageEnemy(e, dmg, 2.0);
          hits++;
        }
      }
      if (this.hitRemotePlayersInRange(5.2, dmg, def.name, 0.25)) hits++;
      if (hits > 0) this.audio.playHit(false);
    } else if (skillId === 'seismic_slam') {
      this.swingAnimTimer = 0.38;
      this.audio.playHit(true);
      this.spawnRingVfx(this.saveData.x, this.saveData.z, 0xa855f7, 0.7, 6.2, 0.45);
      const dmg = Math.round(baseDmg * def.baseMultiplier * rankScale);
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (e.kingdom && e.kingdom === this.saveData.kingdom) continue;
        if (Math.hypot(e.x - this.saveData.x, e.z - this.saveData.z) <= 6.2) {
          this.damageEnemy(e, dmg, 2.4);
        }
      }
      this.hitRemotePlayersInRange(6.2, dmg, def.name);
    }

    this.emitHud();
  }

  public attack() {
    if (!this.gameActive || this.saveData.hp <= 0) return;
    if (this.attackCooldown > 0 || this.saveData.stamina < 6) return;

    const weapon = ITEM_CATALOG[this.saveData.equippedWeapon] ?? ITEM_CATALOG.wasteland_sword;
    const dmg = this.getWeaponBaseDamage();
    const range = weapon.weaponRange ?? 3.1;
    const cd = weapon.attackCooldown ?? 0.36;

    this.saveData.stamina = Math.max(0, this.saveData.stamina - 6);
    this.attackCooldown = cd;
    this.swingAnimTimer = 0.28;
    this.audio.playSwing();
    this.spawnSlashArcVfx(
      this.auraTimer > 0 ? 0x38bdf8 : KINGDOMS[this.saveData.kingdom]?.auraHex ?? 0xfbbf24,
      1.55,
    );

    const fx = Math.sin(this.saveData.yaw);
    const fz = Math.cos(this.saveData.yaw);

    let hitEnemy = false;
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      const dx = enemy.x - this.saveData.x;
      const dz = enemy.z - this.saveData.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= range + 1.0) {
        const dot = dist > 0.01 ? (dx / dist) * fx + (dz / dist) * fz : 1;
        if (dot > -0.1 || dist < 1.9) {
          this.damageEnemy(enemy, dmg, 0.9);
          hitEnemy = true;
          if (!enemy.kingdom || enemy.kingdom !== this.saveData.kingdom) {
            this.audio.playHit(false);
          }
        }
      }
    }

    if (this.hitRemotePlayersInRange(range, dmg, weapon.shortName, -0.1)) {
      hitEnemy = true;
    }

    if (!hitEnemy) {
      const node = this.findNearestResourceNode(3.4);
      if (
        node &&
        (node.kind === 'scrap_pile' ||
          node.kind === 'dead_tree' ||
          node.kind === 'iron_vein' ||
          node.kind === 'metal_vein')
      ) {
        this.harvestNode(node);
      }
    }
    this.emitHud();
  }

  public interact() {
    if (!this.gameActive || this.saveData.hp <= 0) return;

    // 0. Nearest Ground Drop
    const drop = this.findNearestGroundDrop(2.8);
    if (drop) {
      this.pickupGroundDrop(drop);
      return;
    }

    // 1. Portals
    for (const p of this.portals) {
      if (Math.hypot(p.x - this.saveData.x, p.z - this.saveData.z) < 4.2) {
        this.teleportToMap(p.targetMap);
        return;
      }
    }

    // 2. Town Vendors & Baúl Real
    for (const v of this.vendors) {
      if (Math.hypot(v.x - this.saveData.x, v.z - this.saveData.z) < 3.4) {
        this.exitPointerLock();
        this.onOpenVendor(v.vendorType);
        return;
      }
    }

    // 3. Radio Beacon
    if (this.saveData.currentMap === 'yermo') {
      const distBeacon = Math.hypot(BEACON_POS.x - this.saveData.x, BEACON_POS.z - this.saveData.z);
      if (distBeacon < 4.5 && !this.saveData.beaconRepaired) {
        if (this.getItemQty('radio_part') > 0) {
          this.removeItem('radio_part', 1);
          this.saveData.beaconRepaired = true;
          this.applyBeaconRepairedVisuals();
          this.saveData.coins += 120;
          this.grantXp(160);
          this.audio.playLevelUp();
          this.showToast('¡Baliza de Radio reactivada! (+120 monedas y +160 XP)');
          this.persistSave();
          this.emitHud();
        } else {
          this.showToast('Necesitas 1 Núcleo de Baliza (antenas caídas)');
        }
        return;
      }
    }

    // 4. Camp Structures
    for (const st of this.structures) {
      const d = Math.hypot(st.data.x - this.saveData.x, st.data.z - this.saveData.z);
      if (d < 3.3) {
        if (st.data.type === 'campfire') {
          if (this.getItemQty('wood') > 0) {
            this.removeItem('wood', 1);
            st.data.fuel = Math.min(240, st.data.fuel + 120);
            this.audio.playCraft();
            this.showToast('Fogata avivada con Madera Seca');
            this.persistSave();
            this.emitHud();
            return;
          }
        } else if (st.data.type === 'water_collector') {
          if (st.data.waterReady >= 1) {
            const take = Math.floor(st.data.waterReady);
            st.data.waterReady -= take;
            this.addItem('clean_water', take);
            this.audio.playGather();
            this.showToast(`Recogiste ${take} Agua Purificada`);
            this.persistSave();
            this.emitHud();
            return;
          } else {
            this.showToast('Colector condensando rocío...');
            return;
          }
        } else if (st.data.type === 'shelter') {
          this.saveData.dayTime = 0.3;
          this.saveData.dayCount += 1;
          this.saveData.hp = Math.min(this.getMaxHp(), this.saveData.hp + 60);
          this.saveData.warmth = 100;
          this.saveData.stamina = this.getMaxStamina();
          this.audio.playLevelUp();
          this.showToast(`Descansaste hasta el Día ${this.saveData.dayCount} (+60 HP)`);
          this.persistSave();
          this.emitHud();
          return;
        }
      }
    }

    // 5. Resource Nodes & Ore Veins
    const node = this.findNearestResourceNode(3.6);
    if (node) {
      this.harvestNode(node);
    }
  }

  private findNearestGroundDrop(maxDist: number): GroundDropEntity | null {
    let best: GroundDropEntity | null = null;
    let bestDist = maxDist;
    for (const d of this.groundDrops) {
      const dist = Math.hypot(d.x - this.saveData.x, d.z - this.saveData.z);
      if (dist < bestDist) {
        bestDist = dist;
        best = d;
      }
    }
    return best;
  }

  private findNearestResourceNode(maxDist: number): ResourceNodeEntity | null {
    let best: ResourceNodeEntity | null = null;
    let bestDist = maxDist;
    for (const node of this.resourceNodes) {
      if (node.depleted) continue;
      const d = Math.hypot(node.x - this.saveData.x, node.z - this.saveData.z);
      if (d < bestDist) {
        bestDist = d;
        best = node;
      }
    }
    return best;
  }

  private harvestNode(node: ResourceNodeEntity) {
    const hasPickaxe =
      this.getItemQty('miner_pickaxe') > 0 || this.saveData.equippedWeapon === 'miner_pickaxe';

    if ((node.kind === 'iron_vein' || node.kind === 'metal_vein') && !hasPickaxe) {
      this.showToast('Compra un Pico de Minero en la tienda del Herrero para minar vetas');
      return;
    }

    node.depleted = true;
    node.respawnTimer = 75;
    node.mesh.visible = false;

    const bonus = this.saveData.skills.survival >= 2 ? 1 : 0;
    this.saveData.nodesGathered += 1;

    if (node.kind === 'iron_vein') {
      const qty = (this.saveData.equippedWeapon === 'miner_pickaxe' ? 3 : 2) + bonus;
      this.addItem('iron_ore', qty);
      this.audio.playHit(true);
      this.showToast(`Minaste +${qty} Mineral de Hierro (lleva al Herrero)`);
    } else if (node.kind === 'metal_vein') {
      const qty = (this.saveData.equippedWeapon === 'miner_pickaxe' ? 2 : 1) + bonus;
      this.addItem('refined_metal', qty);
      this.addItem('iron_ore', 1);
      this.audio.playHit(true);
      this.showToast(`Minaste +${qty} Metal Refinado y +1 Hierro`);
    } else if (node.kind === 'scrap_pile') {
      this.addItem('scrap', 2 + bonus);
      this.audio.playHit(true);
      this.showToast(`+${2 + bonus} Chatarra Metálica`);
    } else if (node.kind === 'dead_tree') {
      this.addItem('wood', 2 + bonus);
      this.audio.playHit(false);
      this.showToast(`+${2 + bonus} Madera Seca`);
    } else if (node.kind === 'supply_crate') {
      this.addItem('cloth', 2);
      this.addItem('iron_ore', 1);
      this.saveData.coins += 22;
      if (Math.random() > 0.4) this.addItem('bandage', 1);
      let scrollMsg = '';
      if (Math.random() < 0.35) {
        const scrollPick: ItemId =
          this.saveData.currentMap === 'abismo_helado'
            ? 'scroll_blessing'
            : Math.random() < 0.5
              ? 'scroll_crimson'
              : 'scroll_town';
        this.addItem(scrollPick, 1);
        scrollMsg = ` y ${ITEM_CATALOG[scrollPick].shortName}`;
      }
      this.audio.playGather();
      this.showToast(`Suministros (+Lana, +1 Hierro, +22M${scrollMsg})`);
    } else if (node.kind === 'water_barrel') {
      this.addItem('dirty_water', 2);
      this.audio.playGather();
      this.showToast('+2 Agua Turbia (purifícala en fogata)');
    } else if (node.kind === 'berry_bush') {
      this.addItem('berries', 2 + bonus);
      this.audio.playGather();
      this.showToast(`+${2 + bonus} Bayas del Yermo`);
    } else if (node.kind === 'radio_wreck') {
      this.addItem('radio_part', 1);
      this.addItem('refined_metal', 1);
      this.addItem('scroll_crimson', 1);
      this.audio.playCraft();
      this.showToast('¡Núcleo de Baliza, Metal Refinado y Pergamino Carmesí!');
    }

    this.grantXp(24);
    this.persistSave();
    this.emitHud();
  }

  public respawnAfterDeath() {
    const shelter = this.saveData.structures.find((s) => s.type === 'shelter');
    const sx = shelter ? shelter.x : TOWN_POS.x + 2;
    const sz = shelter ? shelter.z + 2.2 : TOWN_POS.z + 2;

    if (this.saveData.currentMap !== 'yermo') {
      this.loadMapScene('yermo', sx, sz);
    } else {
      this.saveData.x = sx;
      this.saveData.z = sz;
    }

    this.saveData.hp = Math.round(this.getMaxHp() * 0.85);
    this.saveData.stamina = this.getMaxStamina();
    this.saveData.hunger = Math.max(65, this.saveData.hunger);
    this.saveData.thirst = Math.max(65, this.saveData.thirst);
    this.saveData.warmth = 88;
    this.survivor.root.position.set(sx, groundHeightAt(sx, sz, 'yermo') + this.currentYOffset, sz);
    this.showToast('Despertaste a salvo en Ciudad WarCity');
    this.persistSave();
    this.emitHud();
  }

  public resetNewGame() {
    const prevClass = this.saveData?.heroClass ?? 'guerrero';
    const prevGender = this.saveData?.gender ?? 'male';
    const prevName = this.saveData?.playerName ?? 'Guerrero';
    clearSavedSurvivalProgress();
    this.saveData = createInitialSave(prevClass, prevGender, prevName);
    this.auraTimer = 0;
    this.blessingTimer = 0;
    this.currentYOffset = 0;
    this.skillCooldowns = { whirlwind: 0, dragon_thrust: 0, blade_aura: 0, seismic_slam: 0 };
    this.refreshSurvivorVisuals();
    this.loadMapScene('yermo', this.saveData.x, this.saveData.z);
    this.persistSave();
    this.emitHud();
  }

  private scheduleNextFrame() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.rafId = requestAnimationFrame(() => {
        if (this.disposed) return;
        this.timeoutId = window.setTimeout(() => this.tick(), 16);
      });
    } else {
      this.rafId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick() {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastTimestamp) / 1000, 0.05);
    this.lastTimestamp = now;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastMessage = null;
      }
    }

    for (const p of this.portals) {
      p.ringMesh.rotation.z += dt * 1.4;
    }

    this.updateVfx(dt);
    this.updateGroundDrops(dt, now * 0.001);
    this.animateWings(now * 0.001);
    this.updateRemoteAvatars(dt, now * 0.001);

    if (!this.gameActive) {
      const tSec = now * 0.001;
      this.showcaseHeroes.forEach((entry, cid) => {
        const selected = cid === this.saveData.heroClass;
        entry.rig.root.rotation.y = selected ? Math.sin(tSec * 1.1) * 0.38 : Math.sin(tSec * 0.5 + entry.baseX) * 0.08;
        entry.rig.bodyPivot.position.y = Math.sin(tSec * 2.2 + entry.baseX) * 0.025;
      });
      this.updateDayNightAtmosphere();
      this.updateShowcaseCamera(dt);
      this.animateCampfires(tSec);
      this.renderer.render(this.scene, this.camera);
      this.scheduleNextFrame();
      return;
    }

    if (this.saveData.hp > 0) {
      this.updatePlayer(dt, now * 0.001);
      this.updateSurvivalMeters(dt);
      this.updateEnemies(dt);
    }

    this.updateNodesAndStructures(dt);
    this.animateCampfires(now * 0.001);
    this.updateDayNightAtmosphere();
    this.updateDustField(dt);
    this.updateCamera(dt);

    this.renderer.render(this.scene, this.camera);

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.09) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }

    this.autoSaveTimer += dt;
    if (this.autoSaveTimer >= 6.0) {
      this.autoSaveTimer = 0;
      this.persistSave();
    }

    this.scheduleNextFrame();
  }

  private updateGroundDrops(dt: number, t: number) {
    for (let i = this.groundDrops.length - 1; i >= 0; i--) {
      const d = this.groundDrops[i];
      d.age += dt;
      d.mesh.rotation.y += dt * 1.8;
      const baseY = groundHeightAt(d.x, d.z, this.saveData.currentMap);
      d.mesh.position.y = baseY + Math.sin(t * 3.2 + i) * 0.08;

      if (this.gameActive && this.saveData.hp > 0 && d.age > 0.55) {
        const dist = Math.hypot(d.x - this.saveData.x, d.z - this.saveData.z);
        if (dist < 1.55) {
          this.pickupGroundDrop(d);
        }
      }
    }
  }

  private updateRemoteAvatars(dt: number, t: number) {
    for (const entity of this.remoteAvatars.values()) {
      const cur = entity.rig.root.position;
      const targetGround = groundHeightAt(entity.targetX, entity.targetZ, this.saveData.currentMap) + entity.targetYOffset;
      const distMoved = Math.hypot(entity.targetX - cur.x, entity.targetZ - cur.z);
      cur.x = THREE.MathUtils.lerp(cur.x, entity.targetX, Math.min(1, dt * 8));
      cur.z = THREE.MathUtils.lerp(cur.z, entity.targetZ, Math.min(1, dt * 8));
      cur.y = THREE.MathUtils.lerp(cur.y, targetGround, Math.min(1, dt * 8));

      let diff = entity.targetYaw - entity.rig.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      entity.rig.root.rotation.y += diff * Math.min(1, dt * 10);

      if (entity.rig.wingGroup.visible) {
        const flap = Math.sin(t * (entity.state.isFlying ? 6.8 : 3.4)) * 0.22;
        entity.rig.leftWing.rotation.y = 0.36 + flap;
        entity.rig.rightWing.rotation.y = -0.36 - flap;
      }

      const stride = distMoved > 0.08 && !entity.state.isFlying ? Math.sin(t * 9) * 0.45 : 0;
      entity.rig.leftLeg.rotation.x = stride;
      entity.rig.rightLeg.rotation.x = -stride;
      entity.rig.bodyPivot.rotation.x = entity.state.isFlying ? 0.14 : 0;
    }
  }

  private updateVfx(dt: number) {
    for (let i = this.activeVfx.length - 1; i >= 0; i--) {
      const v = this.activeVfx[i];
      v.age += dt;
      const p = Math.min(1, v.age / v.duration);
      const scale = THREE.MathUtils.lerp(v.startScale, v.endScale, p);
      v.mesh.scale.setScalar(scale);
      v.mat.opacity = (1 - p) * 0.85;
      if (p >= 1) {
        this.scene.remove(v.mesh);
        v.mesh.geometry.dispose();
        v.mat.dispose();
        this.activeVfx.splice(i, 1);
      }
    }
  }

  private updatePlayer(dt: number, t: number) {
    if (this.attackCooldown > 0) this.attackCooldown -= dt;
    if (this.swingAnimTimer > 0) this.swingAnimTimer -= dt;
    if (this.whirlAnimTimer > 0) this.whirlAnimTimer -= dt;
    if (this.dodgeCooldown > 0) this.dodgeCooldown -= dt;
    if (this.blessingTimer > 0) this.blessingTimer = Math.max(0, this.blessingTimer - dt);

    for (const sk of ['whirlwind', 'dragon_thrust', 'blade_aura', 'seismic_slam'] as SkillBookId[]) {
      if (this.skillCooldowns[sk] > 0) {
        this.skillCooldowns[sk] = Math.max(0, this.skillCooldowns[sk] - dt);
      }
    }

    if (this.auraTimer > 0) {
      this.auraTimer = Math.max(0, this.auraTimer - dt);
      const auraHex = this.saveData.heroClass === 'sura' ? 0xa855f7 : 0x38bdf8;
      this.survivor.auraBladeMat.color.setHex(auraHex);
      this.survivor.auraBladeMat.emissive.setHex(auraHex);
      this.survivor.auraBladeMat.opacity = 0.58;
      this.survivor.auraBladeMat.emissiveIntensity = 1.6 + Math.sin(t * 10) * 0.4;
    } else {
      this.survivor.auraBladeMat.opacity = 0;
      this.survivor.auraBladeMat.emissiveIntensity = 0;
    }

    // Enforce NO WINGS at Level 1! Only Admin, Lv >= 150, or winged armors show wings
    this.survivor.wingGroup.visible = this.hasWingsUnlocked();
    if (!this.hasWingsUnlocked() && this.saveData.isFlying) {
      this.saveData.isFlying = false;
    }

    const flying = this.saveData.isFlying && this.hasWingsUnlocked();
    const targetYOffset = flying ? 1.48 + Math.sin(t * 2.8) * 0.14 : 0;
    this.currentYOffset = THREE.MathUtils.damp(this.currentYOffset, targetYOffset, 8, dt);

    let moveForward = 0;
    let moveStrafe = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveForward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveStrafe += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveStrafe -= 1;

    moveStrafe += this.virtualMoveX;
    moveForward += this.virtualMoveY;

    const inputLen = Math.hypot(moveForward, moveStrafe);
    const wantsSprint =
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.virtualSprint) &&
      inputLen > 0.1 &&
      this.saveData.stamina > 2;

    if (this.dodgeTimer > 0) {
      this.dodgeTimer -= dt;
      const rollSpeed = 11.4 + this.saveData.skills.combat * 0.8;
      this.moveAndResolveCollisions(this.dodgeDirX * rollSpeed * dt, this.dodgeDirZ * rollSpeed * dt, flying);
      this.survivor.bodyPivot.rotation.x += dt * Math.PI * 5.8;
      this.isMoving = true;
    } else {
      const targetGlideTilt = flying ? (inputLen > 0.1 ? 0.24 : 0.05) : 0;
      this.survivor.bodyPivot.rotation.x = THREE.MathUtils.damp(
        this.survivor.bodyPivot.rotation.x,
        targetGlideTilt,
        12,
        dt,
      );

      if (inputLen > 0.08) {
        const nf = moveForward / Math.max(inputLen, 1);
        const ns = moveStrafe / Math.max(inputLen, 1);

        this._vForward.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw)).normalize();
        this._vRight.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw)).normalize();
        this._vMove
          .set(0, 0, 0)
          .addScaledVector(this._vForward, nf)
          .addScaledVector(this._vRight, ns)
          .normalize();

        const ninjaBoost = this.saveData.heroClass === 'ninja' ? 1.16 : 1;
        const aireBoost = this.saveData.kingdom === 'aire' ? 1.1 : 1;
        const flightMult = flying ? 2.45 : 1;
        const adminMult = this.saveData.isAdmin && !flying ? 1.35 : 1;
        const speed = (wantsSprint ? 8.2 : 5.2) * ninjaBoost * aireBoost * flightMult * adminMult;
        if (wantsSprint && !flying && !this.saveData.isAdmin) {
          this.saveData.stamina = Math.max(0, this.saveData.stamina - 14 * dt);
        }

        this.moveAndResolveCollisions(this._vMove.x * speed * dt, this._vMove.z * speed * dt, flying);

        const targetYaw = Math.atan2(this._vMove.x, this._vMove.z);
        let diff = targetYaw - this.saveData.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.saveData.yaw += diff * Math.min(1, dt * 13);

        this.isMoving = true;
        this.walkAnimTime += dt * (wantsSprint ? 13 : 8.5);
        if (!flying) {
          this.stepSoundTimer -= dt;
          if (this.stepSoundTimer <= 0) {
            this.stepSoundTimer = wantsSprint ? 0.27 : 0.42;
            this.audio.playFootstep(wantsSprint);
          }
        }
      } else {
        this.isMoving = false;
      }
    }

    if (!wantsSprint && this.dodgeTimer <= 0) {
      const regen = 20 + this.saveData.skills.survival * 3;
      this.saveData.stamina = Math.min(this.getMaxStamina(), this.saveData.stamina + regen * dt);
    }

    const groundY = groundHeightAt(this.saveData.x, this.saveData.z, this.saveData.currentMap);
    this.survivor.root.position.set(this.saveData.x, groundY + this.currentYOffset, this.saveData.z);
    if (this.whirlAnimTimer > 0) {
      this.survivor.root.rotation.y += dt * Math.PI * 8;
    } else {
      this.survivor.root.rotation.y = this.saveData.yaw;
    }

    const targetCapeTilt = flying
      ? 0.65
      : this.isMoving
        ? wantsSprint
          ? 0.58
          : 0.34
        : 0.08 + Math.sin(t * 2.5) * 0.05;
    this.survivor.capePivot.rotation.x = THREE.MathUtils.damp(
      this.survivor.capePivot.rotation.x,
      targetCapeTilt,
      8,
      dt,
    );

    const stride = !flying && this.isMoving ? Math.sin(this.walkAnimTime) * (wantsSprint ? 0.72 : 0.5) : 0;
    const hoverLeg = flying ? -0.22 : 0;
    this.survivor.leftLeg.rotation.x = THREE.MathUtils.damp(this.survivor.leftLeg.rotation.x, stride + hoverLeg, 14, dt);
    this.survivor.rightLeg.rotation.x = THREE.MathUtils.damp(this.survivor.rightLeg.rotation.x, -stride + hoverLeg * 0.5, 14, dt);
    this.survivor.leftArm.rotation.x = THREE.MathUtils.damp(this.survivor.leftArm.rotation.x, -stride * 0.7, 14, dt);

    if (this.swingAnimTimer > 0) {
      const p = 1 - this.swingAnimTimer / 0.28;
      const swing = Math.sin(p * Math.PI) * 1.95;
      this.survivor.rightArm.rotation.x = -0.75 - swing;
      this.survivor.rightArm.rotation.y = -0.35 + p * 0.95;
      this.survivor.torso.rotation.y = -0.28 + p * 0.56;
    } else {
      this.survivor.rightArm.rotation.x = THREE.MathUtils.damp(
        this.survivor.rightArm.rotation.x,
        stride * 0.65 - 0.18,
        14,
        dt,
      );
      this.survivor.rightArm.rotation.y = THREE.MathUtils.damp(this.survivor.rightArm.rotation.y, 0, 12, dt);
      this.survivor.torso.rotation.y = THREE.MathUtils.damp(this.survivor.torso.rotation.y, 0, 12, dt);
      this.survivor.torso.rotation.x = THREE.MathUtils.damp(
        this.survivor.torso.rotation.x,
        wantsSprint ? 0.16 : this.isMoving ? 0.06 : 0,
        10,
        dt,
      );
    }
  }

  private moveAndResolveCollisions(dx: number, dz: number, ignoreLowColliders = false) {
    let nx = this.saveData.x + dx;
    let nz = this.saveData.z + dz;

    const dist = Math.hypot(nx, nz);
    if (dist > PLAYABLE_RADIUS) {
      const ratio = PLAYABLE_RADIUS / dist;
      nx *= ratio;
      nz *= ratio;
    }

    if (!ignoreLowColliders) {
      for (const c of this.colliders) {
        const cx = nx - c.x;
        const cz = nz - c.z;
        const d = Math.hypot(cx, cz);
        const minD = c.radius + 0.45;
        if (d < minD && d > 0.001) {
          nx = c.x + (cx / d) * minD;
          nz = c.z + (cz / d) * minD;
        }
      }
    }

    this.saveData.x = nx;
    this.saveData.z = nz;
  }

  private isInTown(): boolean {
    return (
      this.saveData.currentMap === 'yermo' &&
      Math.hypot(this.saveData.x - TOWN_POS.x, this.saveData.z - TOWN_POS.z) < TOWN_SAFE_RADIUS
    );
  }

  private updateSurvivalMeters(dt: number) {
    this.saveData.dayTime += dt / 240;
    if (this.saveData.dayTime >= 1) {
      this.saveData.dayTime -= 1;
      this.saveData.dayCount += 1;
      this.grantXp(30);
      this.showToast(`Amanece el Día ${this.saveData.dayCount} (+30 XP)`);
    }

    if (this.saveData.isAdmin) {
      this.saveData.hunger = 100;
      this.saveData.thirst = 100;
      this.saveData.warmth = 100;
      this.saveData.hp = Math.min(this.getMaxHp(), this.saveData.hp + dt * 40);
      return;
    }

    const inTown = this.isInTown();
    const survivalResist = Math.max(0.55, 1 - this.saveData.skills.survival * 0.1);
    this.saveData.hunger = Math.max(0, this.saveData.hunger - dt * (inTown ? 0.1 : 0.34) * survivalResist);
    this.saveData.thirst = Math.max(0, this.saveData.thirst - dt * (inTown ? 0.12 : 0.42) * survivalResist);

    const isNight = this.saveData.dayTime < 0.22 || this.saveData.dayTime > 0.78;
    const nearFire = this.isNearCampfire() || inTown;
    const isIceMap = this.saveData.currentMap === 'abismo_helado';

    if (nearFire) {
      this.saveData.warmth = Math.min(100, this.saveData.warmth + dt * 11.5);
      if (this.saveData.hunger > 25 && this.saveData.thirst > 25) {
        this.saveData.hp = Math.min(this.getMaxHp(), this.saveData.hp + dt * (inTown ? 3.2 : 1.8));
      }
    } else if (isNight || isIceMap) {
      const baseCold = isIceMap ? 1.35 : 1.15;
      const coldRate = Math.max(0.45, baseCold - this.saveData.skills.vigor * 0.2);
      this.saveData.warmth = Math.max(0, this.saveData.warmth - dt * coldRate);
    } else {
      this.saveData.warmth = Math.min(88, this.saveData.warmth + dt * 1.2);
    }

    let drainHp = 0;
    if (this.saveData.hunger <= 0) drainHp += 1.4;
    if (this.saveData.thirst <= 0) drainHp += 1.8;
    if (this.saveData.warmth <= 0) drainHp += 1.5;
    if (drainHp > 0) {
      this.saveData.hp = Math.max(0, this.saveData.hp - drainHp * dt);
    }
  }

  private updateEnemies(dt: number) {
    const isNight = this.saveData.dayTime < 0.22 || this.saveData.dayTime > 0.78;
    const playerInTown = this.isInTown();
    const mapId = this.saveData.currentMap;

    for (const enemy of this.enemies) {
      if (!enemy.alive) {
        enemy.respawnTimer -= dt;
        if (enemy.respawnTimer <= 0) {
          enemy.alive = true;
          enemy.hp = enemy.maxHp;
          enemy.x = enemy.homeX;
          enemy.z = enemy.homeZ;
          enemy.rig.root.visible = true;
        }
        continue;
      }

      if (enemy.attackCooldown > 0) enemy.attackCooldown -= dt;
      if (enemy.hitFlashTimer > 0) {
        enemy.hitFlashTimer -= dt;
        enemy.rig.eyeMat.emissiveIntensity = 4.0;
      } else {
        enemy.rig.eyeMat.emissiveIntensity = 1.6;
      }

      const isSameKingdomAlly = Boolean(enemy.kingdom && enemy.kingdom === this.saveData.kingdom);
      const dx = this.saveData.x - enemy.x;
      const dz = this.saveData.z - enemy.z;
      const distPlayer = Math.hypot(dx, dz);
      const aggroRadius = isNight ? 18 : 13;

      let speedFactor = 0.4;
      let moveAngle = enemy.yaw;

      if (!isSameKingdomAlly && distPlayer < aggroRadius && !playerInTown && !this.saveData.isFlying) {
        moveAngle = Math.atan2(dx, dz);
        speedFactor = distPlayer > 1.85 ? 1.0 : 0;

        if (distPlayer <= 2.0 && enemy.attackCooldown <= 0 && this.dodgeTimer <= 0) {
          enemy.attackCooldown = 1.65;
          const defense = this.getTotalDefense();
          const finalDamage = this.saveData.isAdmin
            ? 0
            : Math.max(1, enemy.damage - Math.floor(defense * 0.55));
          if (finalDamage > 0) {
            this.saveData.hp = Math.max(0, this.saveData.hp - finalDamage);
            this.audio.playHurt();
            if (this.saveData.hp <= 0) {
              this.showToast('Caíste en batalla...');
              this.exitPointerLock();
              this.emitHud();
            }
          }
        }
      } else {
        enemy.patrolAngle += dt * 0.45;
        const targetX = enemy.homeX + Math.cos(enemy.patrolAngle) * 5.5;
        const targetZ = enemy.homeZ + Math.sin(enemy.patrolAngle) * 5.5;
        moveAngle = Math.atan2(targetX - enemy.x, targetZ - enemy.z);
      }

      let diff = moveAngle - enemy.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      enemy.yaw += diff * Math.min(1, dt * 8);

      if (speedFactor > 0) {
        const nx = enemy.x + Math.sin(enemy.yaw) * enemy.speed * speedFactor * dt;
        const nz = enemy.z + Math.cos(enemy.yaw) * enemy.speed * speedFactor * dt;
        const blockedByTown =
          mapId === 'yermo' && Math.hypot(nx - TOWN_POS.x, nz - TOWN_POS.z) <= TOWN_SAFE_RADIUS + 1.5;
        if (!blockedByTown) {
          enemy.x = nx;
          enemy.z = nz;
        }
        enemy.animPhase += dt * (speedFactor > 0.7 ? 12 : 6);
      }

      const gy = groundHeightAt(enemy.x, enemy.z, mapId);
      enemy.rig.root.position.set(enemy.x, gy, enemy.z);
      enemy.rig.root.rotation.y = enemy.yaw;

      const s = Math.sin(enemy.animPhase) * (speedFactor > 0 ? 0.55 : 0.08);
      if (enemy.rig.isHumanoid) {
        if (enemy.rig.legs[0]) enemy.rig.legs[0].rotation.x = s;
        if (enemy.rig.legs[1]) enemy.rig.legs[1].rotation.x = -s;
        if (enemy.rig.arms[0]) enemy.rig.arms[0].rotation.x = -s * 0.7;
        if (enemy.rig.arms[1]) {
          enemy.rig.arms[1].rotation.x =
            enemy.attackCooldown > 1.2 ? -1.4 : s * 0.6 - 0.35;
        }
      } else {
        if (enemy.rig.legs[0]) enemy.rig.legs[0].rotation.x = s;
        if (enemy.rig.legs[1]) enemy.rig.legs[1].rotation.x = -s;
        if (enemy.rig.legs[2]) enemy.rig.legs[2].rotation.x = -s;
        if (enemy.rig.legs[3]) enemy.rig.legs[3].rotation.x = s;
        if (enemy.rig.tail) enemy.rig.tail.rotation.y = Math.sin(enemy.animPhase * 0.6) * 0.25;
      }
      enemy.rig.head.rotation.x = Math.sin(enemy.animPhase * 0.5) * 0.08;
    }
  }

  private updateNodesAndStructures(dt: number) {
    for (const node of this.resourceNodes) {
      if (node.depleted) {
        node.respawnTimer -= dt;
        if (node.respawnTimer <= 0) {
          node.depleted = false;
          node.mesh.visible = true;
        }
      }
    }

    for (const st of this.structures) {
      if (st.data.type === 'campfire' && st.data.fuel > 0) {
        st.data.fuel = Math.max(0, st.data.fuel - dt);
        if (st.data.fuel <= 0) {
          if (st.flameGroup) st.flameGroup.visible = false;
          if (st.fireLight) st.fireLight.intensity = 0;
        }
      } else if (st.data.type === 'water_collector') {
        st.data.waterReady = Math.min(3, st.data.waterReady + dt / 28);
      }
    }
  }

  private animateCampfires(t: number) {
    for (const st of this.structures) {
      if (st.data.type === 'campfire' && st.data.fuel > 0 && st.flameGroup && st.fireLight) {
        st.flameGroup.visible = true;
        const flicker = 0.9 + Math.sin(t * 14 + st.data.x) * 0.14 + Math.cos(t * 23) * 0.08;
        st.flameGroup.scale.set(1, flicker, 1);
        st.fireLight.intensity = 3.2 * flicker;
      }
    }
  }

  private animateWings(t: number) {
    if (!this.survivor?.wingGroup.visible) return;
    const speed = this.saveData.isFlying ? 7.5 : this.isMoving ? 5.2 : 3.2;
    const amp = this.saveData.isFlying ? 0.26 : 0.14;
    const flap = Math.sin(t * speed) * amp;
    this.survivor.leftWing.rotation.y = 0.36 + flap;
    this.survivor.rightWing.rotation.y = -0.36 - flap;
  }

  private updateDayNightAtmosphere() {
    const cfg = MAP_CONFIGS[this.saveData.currentMap];
    this._cSkyDay.setHex(cfg.skyDayHex);
    this._cSkyDusk.setHex(cfg.skyDuskHex);
    this._cSkyNight.setHex(cfg.skyNightHex);

    const t = this.saveData.dayTime;
    const sunElev = Math.sin((t - 0.25) * Math.PI * 2);
    const dayFactor = THREE.MathUtils.clamp((sunElev + 0.2) / 1.2, 0, 1);
    const duskFactor = Math.exp(-Math.pow((Math.abs(sunElev) - 0.08) / 0.22, 2));

    this._cSkyTmp.copy(this._cSkyNight).lerp(this._cSkyDay, dayFactor).lerp(this._cSkyDusk, duskFactor * 0.58);
    (this.scene.background as THREE.Color).copy(this._cSkyTmp);
    this.fog.color.copy(this._cSkyTmp);
    this.fog.density = THREE.MathUtils.lerp(0.0095, 0.0046, dayFactor);

    const angle = (t - 0.25) * Math.PI * 2;
    const sx = this.saveData.x + Math.cos(angle) * 48;
    const sy = Math.max(12, Math.sin(angle) * 56);
    const sz = this.saveData.z + 24;
    this.sunLight.position.set(sx, sy, sz);
    this.sunLight.target.position.set(
      this.saveData.x,
      groundHeightAt(this.saveData.x, this.saveData.z, this.saveData.currentMap),
      this.saveData.z,
    );
    this.sunLight.target.updateMatrixWorld();

    if (sunElev > -0.05) {
      this.sunLight.color.copy(this._cSunDusk).lerp(this._cSunDay, THREE.MathUtils.clamp(sunElev * 2, 0, 1));
      this.sunLight.intensity = 0.95 + dayFactor * 1.3;
    } else {
      this.sunLight.color.copy(this._cMoon);
      this.sunLight.intensity = 0.65;
    }

    this.hemiLight.color.copy(this._cHemiSkyNight).lerp(this._cHemiSkyDay, dayFactor);
    this.hemiLight.groundColor.copy(this._cHemiGroundNight).lerp(this._cHemiGroundDay, dayFactor);
    this.hemiLight.intensity = 0.54 + dayFactor * 0.42;

    const isDark = dayFactor < 0.38;
    this.survivor.headlampLight.intensity = isDark ? 3.2 : 0;
  }

  private updateDustField(dt: number) {
    const pos = this.dustPoints.geometry.attributes.position as THREE.BufferAttribute;
    const px = this.saveData.x;
    const pz = this.saveData.z;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i) + dt * 1.3;
      let z = pos.getZ(i) + dt * 0.65;
      if (x - px > 22) x -= 44;
      if (x - px < -22) x += 44;
      if (z - pz > 22) z -= 44;
      if (z - pz < -22) z += 44;
      pos.setX(i, x);
      pos.setZ(i, z);
    }
    pos.needsUpdate = true;
  }

  private updateShowcaseCamera(dt: number) {
    const base = this.showcaseGroup.position;
    const w = this.container?.clientWidth ?? 1280;
    const isNarrow = w < 768;
    const targetX = isNarrow ? base.x : base.x - 1.55;
    const targetY = isNarrow ? base.y + 0.52 : base.y + 1.05;
    const targetZ = base.z + 0.1;
    this._vCamTarget.set(targetX, targetY, targetZ);

    const camX = isNarrow ? base.x : base.x - 1.1;
    const camY = base.y + (isNarrow ? 2.25 : 2.15);
    const camZ = base.z + (isNarrow ? 7.2 : 6.1);
    this._vCamPos.set(camX, camY, camZ);
    const alpha = 1 - Math.exp(-10 * dt);
    this.camera.position.lerp(this._vCamPos, alpha);
    this.camera.lookAt(this._vCamTarget);
  }

  private updateCamera(dt: number) {
    const py = this.survivor.root.position.y;
    this._vCamTarget.set(this.saveData.x, py + 1.56, this.saveData.z);

    const horiz = Math.cos(this.camPitch) * this.camDist;
    const vert = Math.sin(this.camPitch) * this.camDist;

    const desiredX = this.saveData.x + Math.sin(this.camYaw) * horiz;
    const desiredZ = this.saveData.z + Math.cos(this.camYaw) * horiz;
    const terrainClampY = groundHeightAt(desiredX, desiredZ, this.saveData.currentMap) + 0.75;
    const desiredY = Math.max(py + 1.56 + vert, terrainClampY);

    this._vCamPos.set(desiredX, desiredY, desiredZ);
    const alpha = 1 - Math.exp(-16 * dt);
    this.camera.position.lerp(this._vCamPos, alpha);
    this.camera.lookAt(this._vCamTarget);
  }

  private buildQuests(): QuestObjective[] {
    const hasSkillBook = Object.values(this.saveData.martialRanks).some((r) => r > 0);
    const hasArmor = this.saveData.equippedArmor !== 'armor_nomad';
    const hasOre = this.getItemQty('iron_ore') > 0 || this.getItemQty('refined_metal') > 0;

    return [
      {
        id: 'q1',
        title: 'Minería de Hierro',
        detail: 'Mina una veta de Hierro o recolecta suministros (3 nodos).',
        progress: Math.min(3, this.saveData.nodesGathered),
        target: 3,
        done: this.saveData.nodesGathered >= 3 || hasOre,
      },
      {
        id: 'q2',
        title: 'Visita Ciudad WarCity',
        detail: 'Revisa el Baúl Real o compra un Libro de Habilidad en WarCity.',
        progress: hasSkillBook ? 1 : 0,
        target: 1,
        done: hasSkillBook,
      },
      {
        id: 'q3',
        title: 'Cazador de los Portales',
        detail: 'Derrota 3 monstruos (dejan caer Armadura de Cuero/Lana al suelo).',
        progress: Math.min(3, this.saveData.kills),
        target: 3,
        done: this.saveData.kills >= 3,
      },
      {
        id: 'q4',
        title: 'Forja del Herrero',
        detail: 'Equipa Cuero/Lana o forja Armadura de Hierro en WarCity.',
        progress: hasArmor ? 1 : 0,
        target: 1,
        done: hasArmor,
      },
      {
        id: 'q5',
        title: 'Señal de Auxilio',
        detail: 'Recupera un Núcleo de Baliza y reactiva la Torre Norte.',
        progress: this.saveData.beaconRepaired ? 1 : 0,
        target: 1,
        done: this.saveData.beaconRepaired,
      },
    ];
  }

  private getNearbyPrompt(): NearbyPrompt | null {
    const drop = this.findNearestGroundDrop(2.8);
    if (drop) {
      return {
        id: drop.id,
        label: `Botín en el Suelo: ${drop.label}`,
        sublabel: 'Pulsa E o acércate para recoger',
        kind: 'drop',
        canInteract: true,
      };
    }

    for (const p of this.portals) {
      if (Math.hypot(p.x - this.saveData.x, p.z - this.saveData.z) < 4.2) {
        return {
          id: p.id,
          label: p.label,
          sublabel: p.sublabel,
          kind: 'portal',
          targetMap: p.targetMap,
          canInteract: true,
        };
      }
    }

    for (const v of this.vendors) {
      if (Math.hypot(v.x - this.saveData.x, v.z - this.saveData.z) < 3.4) {
        return {
          id: `vendor_${v.vendorType}`,
          label: v.name,
          sublabel: v.subtitle,
          kind: 'vendor',
          vendorType: v.vendorType,
          canInteract: true,
        };
      }
    }

    if (this.saveData.currentMap === 'yermo') {
      const distBeacon = Math.hypot(BEACON_POS.x - this.saveData.x, BEACON_POS.z - this.saveData.z);
      if (distBeacon < 4.5 && !this.saveData.beaconRepaired) {
        const hasCore = this.getItemQty('radio_part') > 0;
        return {
          id: 'beacon',
          label: 'Torre de Baliza Norte',
          sublabel: hasCore ? 'Activar señal (1 Núcleo)' : 'Requiere 1 Núcleo de Baliza',
          kind: 'beacon',
          canInteract: hasCore,
        };
      }
    }

    for (const st of this.structures) {
      const d = Math.hypot(st.data.x - this.saveData.x, st.data.z - this.saveData.z);
      if (d < 3.3) {
        if (st.data.type === 'campfire') {
          return {
            id: st.data.id,
            label: 'Fogata',
            sublabel: this.getItemQty('wood') > 0 ? 'Añadir 1 Madera seca' : 'Zona cálida (abre B para cocinar)',
            kind: 'campfire',
            canInteract: this.getItemQty('wood') > 0,
          };
        }
        if (st.data.type === 'water_collector') {
          const ready = Math.floor(st.data.waterReady);
          return {
            id: st.data.id,
            label: 'Colector de Rocío',
            sublabel: ready >= 1 ? `Recoger ${ready} Agua Purificada` : 'Condensando agua...',
            kind: 'collector',
            canInteract: ready >= 1,
          };
        }
        return {
          id: st.data.id,
          label: 'Refugio de WarCity',
          sublabel: 'Descansar hasta el amanecer (+60 HP)',
          kind: 'shelter',
          canInteract: true,
        };
      }
    }

    const node = this.findNearestResourceNode(3.6);
    if (node) {
      const labels: Record<ResourceKind, [string, string]> = {
        iron_vein: ['Veta de Hierro', 'Mina Mineral de Hierro con tu Pico'],
        metal_vein: ['Veta de Metal Refinado', 'Mina Metal Refinado con tu Pico'],
        scrap_pile: ['Restos de Chatarra', 'Recolectar Chatarra Metálica'],
        dead_tree: ['Árbol Calcinado', 'Cortar Madera Seca'],
        supply_crate: ['Caja de Suministros', 'Saquear Lana, Hierro, Monedas y Pergaminos'],
        water_barrel: ['Bidón de Lluvia', 'Recoger Agua Turbia'],
        berry_bush: ['Arbusto del Yermo', 'Recoger Bayas'],
        radio_wreck: ['Antena Caída', 'Extraer Núcleo, Metal y Pergamino'],
      };
      const [label, sublabel] = labels[node.kind];
      return { id: node.id, label, sublabel, kind: 'gather', canInteract: true };
    }

    return null;
  }

  private getNearestTargetEnemy(): EnemyHudPing | null {
    let best: EnemyHudPing | null = null;
    let bestDist = 14;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (e.kingdom && e.kingdom === this.saveData.kingdom) continue;
      const d = Math.hypot(e.x - this.saveData.x, e.z - this.saveData.z);
      if (d < bestDist) {
        bestDist = d;
        best = {
          id: e.id,
          name: e.name,
          level: e.level,
          hp: Math.max(0, Math.round(e.hp)),
          maxHp: e.maxHp,
          distance: d,
          isBoss: e.isBoss,
          kingdom: e.kingdom,
        };
      }
    }
    return best;
  }

  private buildMapBlips(): MapBlip[] {
    const blips: MapBlip[] = [];
    if (this.saveData.currentMap === 'yermo') {
      blips.push(
        { id: 'town', x: TOWN_POS.x, z: TOWN_POS.z, kind: 'town', label: 'Ciudad WarCity', kingdom: 'tierra' },
        { id: 'beacon', x: BEACON_POS.x, z: BEACON_POS.z, kind: 'beacon', label: 'Baliza Norte' },
      );
      (['fuego', 'agua', 'aire'] as KingdomId[]).forEach((kId) => {
        const kd = KINGDOMS[kId];
        blips.push({
          id: `k_${kId}`,
          x: kd.spawnX,
          z: kd.spawnZ,
          kind: 'kingdom',
          label: kd.shortName,
          kingdom: kId,
          portalColor: kd.colorHex,
        });
      });
      for (const v of this.vendors) {
        blips.push({
          id: `v_${v.vendorType}`,
          x: v.x,
          z: v.z,
          kind: 'vendor',
          label:
            v.vendorType === 'healer'
              ? 'Curas'
              : v.vendorType === 'armorer'
                ? 'Herrero'
                : v.vendorType === 'vault'
                  ? 'Baúl'
                  : 'Libros',
        });
      }
    }
    for (const p of this.portals) {
      blips.push({
        id: p.id,
        x: p.x,
        z: p.z,
        kind: 'portal',
        label: MAP_CONFIGS[p.targetMap].name,
        portalColor: p.colorHex,
      });
    }
    for (const st of this.structures) {
      blips.push({ id: st.data.id, x: st.data.x, z: st.data.z, kind: 'camp' });
    }
    for (const d of this.groundDrops) {
      blips.push({ id: d.id, x: d.x, z: d.z, kind: 'drop', label: d.label });
    }
    for (const avatar of this.remoteAvatars.values()) {
      blips.push({
        id: `p_${avatar.state.uid}`,
        x: avatar.targetX,
        z: avatar.targetZ,
        kind: 'player',
        label: avatar.state.name,
        level: avatar.state.level,
        kingdom: avatar.state.kingdom,
      });
    }
    for (const e of this.enemies) {
      if (e.alive) {
        blips.push({
          id: e.id,
          x: e.x,
          z: e.z,
          kind: 'enemy',
          label: e.name,
          level: e.level,
          enemyShape: e.shape,
          kingdom: e.kingdom,
        });
      }
    }
    for (const n of this.resourceNodes) {
      if (!n.depleted) blips.push({ id: n.id, x: n.x, z: n.z, kind: 'node' });
    }
    return blips;
  }

  private emitHud() {
    const quests = this.buildQuests();
    const activeQuest = quests.find((q) => !q.done) || quests[quests.length - 1];
    const isNight = this.saveData.dayTime < 0.22 || this.saveData.dayTime > 0.78;
    const inTown = this.isInTown();
    const mapCfg = MAP_CONFIGS[this.saveData.currentMap];

    this.onHudUpdate({
      playerName: this.saveData.playerName,
      gender: this.saveData.gender,
      heroClass: this.saveData.heroClass,
      kingdom: this.saveData.kingdom,
      clanName: this.saveData.clanName,
      isAdmin: this.saveData.isAdmin,
      isFlying: this.saveData.isFlying,
      hasWingsUnlocked: this.hasWingsUnlocked(),
      currentMap: this.saveData.currentMap,
      mapName: mapCfg.name,
      hp: Math.round(this.saveData.hp),
      maxHp: this.getMaxHp(),
      stamina: Math.round(this.saveData.stamina),
      maxStamina: this.getMaxStamina(),
      hunger: Math.round(this.saveData.hunger),
      thirst: Math.round(this.saveData.thirst),
      warmth: Math.round(this.saveData.warmth),
      defense: this.getTotalDefense(),
      xp: this.saveData.xp,
      nextXp: this.saveData.nextXp,
      level: this.saveData.level,
      coins: this.saveData.coins,
      skillPoints: this.saveData.skillPoints,
      skills: { ...this.saveData.skills },
      martialRanks: { ...this.saveData.martialRanks },
      skillCooldowns: { ...this.skillCooldowns },
      auraActiveRemaining: this.auraTimer,
      blessingRemaining: this.blessingTimer,
      ownedArmors: [...this.saveData.ownedArmors],
      vaultArmors: [...this.saveData.vaultArmors],
      vaultWeapons: [...this.saveData.vaultWeapons],
      equippedArmor: this.saveData.equippedArmor,
      kills: this.saveData.kills,
      dayTime: this.saveData.dayTime,
      dayCount: this.saveData.dayCount,
      isNight,
      nearFire: this.isNearCampfire() || inTown,
      inTown,
      sectorName: getSectorName(this.saveData.x, this.saveData.z, this.saveData.currentMap),
      equippedWeapon: this.saveData.equippedWeapon,
      inventory: this.saveData.inventory.map((i) => ({ ...i })),
      hotbar: [...this.saveData.hotbar],
      nearbyPrompt: this.getNearbyPrompt(),
      targetEnemy: this.getNearestTargetEnemy(),
      activeQuest,
      quests,
      beaconRepaired: this.saveData.beaconRepaired,
      isDead: this.saveData.hp <= 0,
      isPointerLocked: this.isPointerLocked,
      toastMessage: this.toastMessage,
      playerX: this.saveData.x,
      playerZ: this.saveData.z,
      playerYaw: this.saveData.yaw,
      structuresCount: this.structures.length,
      mapBlips: this.buildMapBlips(),
      groundDropsCount: this.groundDrops.length,
    });
  }

  public dispose() {
    this.disposed = true;
    this.persistSave();

    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    if (this.timeoutId !== null) clearTimeout(this.timeoutId);

    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    document.removeEventListener('pointerlockchange', this.boundPointerLockChange);
    window.removeEventListener('mouseup', this.boundMouseUp);

    if (this.renderer) {
      const dom = this.renderer.domElement;
      dom.removeEventListener('mousemove', this.boundMouseMove);
      dom.removeEventListener('mousedown', this.boundMouseDown);
      dom.removeEventListener('wheel', this.boundWheel);
      dom.removeEventListener('webglcontextlost', this.boundContextLost);
      if (dom.parentElement) dom.parentElement.removeChild(dom);
      this.renderer.dispose();
    }

    if (this.envRT) this.envRT.dispose();
    if (this.textures) this.textures.dispose();
    this.audio.dispose();

    if (this.scene) {
      disposeObjectHierarchy(this.scene);
    }
  }
}
