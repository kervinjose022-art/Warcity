import * as THREE from 'three';
import {
  ARMOR_CATALOG,
  ArmorId,
  CampStructureType,
  Gender,
  HERO_CLASSES,
  HeroClassId,
  ITEM_CATALOG,
  ItemId,
  KingdomId,
  KINGDOMS,
  MapId,
  TownVendorType,
} from './types';
import { ProceduralTextureSet } from './textures';

export interface WorldCollider {
  x: number;
  z: number;
  radius: number;
}

export interface TownVendorAnchor {
  vendorType: TownVendorType;
  name: string;
  subtitle: string;
  x: number;
  z: number;
}

export interface PortalAnchor {
  id: string;
  label: string;
  sublabel: string;
  targetMap: MapId;
  x: number;
  z: number;
  colorHex: string;
  ringMesh: THREE.Mesh;
}

export type ResourceKind =
  | 'scrap_pile'
  | 'dead_tree'
  | 'supply_crate'
  | 'water_barrel'
  | 'berry_bush'
  | 'radio_wreck'
  | 'iron_vein'
  | 'metal_vein';

export type WeaponVisualKind =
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

export interface SurvivorRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  capePivot: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  wingGroup: THREE.Group;
  wingMat: THREE.MeshBasicMaterial;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  maleTorsoGroup: THREE.Group;
  femaleTorsoGroup: THREE.Group;
  femaleSkirtGroup: THREE.Group;
  helmGroup: THREE.Group;
  maleHairGroup: THREE.Group;
  femaleHairGroup: THREE.Group;
  ninjaMaskGroup: THREE.Group;
  suraArmGroup: THREE.Group;
  pauldrons: THREE.Group[];
  bicepMeshes: THREE.Mesh[];
  primaryArmorMat: THREE.MeshStandardMaterial;
  trimArmorMat: THREE.MeshStandardMaterial;
  capeMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  coreGemMat: THREE.MeshStandardMaterial;
  auraBladeMat: THREE.MeshStandardMaterial;
  weaponAccentMat: THREE.MeshStandardMaterial;
  auraMeshes: THREE.Mesh[];
  weaponMeshes: Record<WeaponVisualKind, THREE.Group>;
  headlampLight: THREE.SpotLight;
  headlampTarget: THREE.Object3D;
}

export interface EnemyRigHandle {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  tail: THREE.Group | null;
  legs: THREE.Group[];
  arms: THREE.Group[];
  eyeMat: THREE.MeshStandardMaterial;
  isHumanoid: boolean;
}

export const PLAYABLE_RADIUS = 88;
export const BEACON_POS = { x: 18, z: -48 };
export const TOWN_POS = { x: -18, z: 18 };
export const TOWN_SAFE_RADIUS = 13.5;

export function groundHeightAt(x: number, z: number, mapId: MapId = 'yermo'): number {
  const dist = Math.hypot(x, z);

  let h =
    Math.sin(x * 0.045) * Math.cos(z * 0.045) * 1.35 +
    Math.sin(x * 0.11 + 1.2) * Math.sin(z * 0.09 - 0.7) * 0.45 +
    Math.cos((x + z) * 0.025) * 0.9;

  if (mapId === 'yermo') {
    const centerFlat = THREE.MathUtils.smoothstep(dist, 5, 22);
    h *= 0.25 + 0.75 * centerFlat;
    h += Math.exp(-Math.pow((dist - 24) / 7, 2)) * 1.15;

    const townDist = Math.hypot(x - TOWN_POS.x, z - TOWN_POS.z);
    if (townDist < 17) {
      const tBlend = 1 - THREE.MathUtils.smoothstep(townDist, 11.5, 17);
      h = THREE.MathUtils.lerp(h, 0.55, tBlend);
    }

    const roadDist = Math.abs(z - (x * 0.45 - 8));
    if (roadDist < 8.5) {
      const blend = 1 - THREE.MathUtils.smoothstep(roadDist, 4.0, 8.5);
      h = THREE.MathUtils.lerp(h, 0.35, blend * 0.88);
    }
  } else if (mapId === 'ruinas_rojas') {
    h = h * 1.25 + Math.sin(x * 0.08 - z * 0.06) * 0.85;
    const spawnFlat = THREE.MathUtils.smoothstep(dist, 4, 16);
    h *= 0.2 + 0.8 * spawnFlat;
  } else {
    h = h * 1.15 + Math.cos(x * 0.07 + z * 0.07) * 0.9;
    const spawnFlat = THREE.MathUtils.smoothstep(dist, 4, 16);
    h *= 0.2 + 0.8 * spawnFlat;
  }

  if (dist > 82) {
    const ridgeT = THREE.MathUtils.clamp((dist - 82) / 48, 0, 1.35);
    const crag =
      Math.abs(Math.sin(x * 0.14) * Math.cos(z * 0.14)) * 4.5 +
      Math.sin(x * 0.07 - z * 0.08) * 2.2;
    h += ridgeT * ridgeT * 19 + ridgeT * crag;
  }

  return h;
}

export function getSectorName(x: number, z: number, mapId: MapId = 'yermo'): string {
  if (mapId === 'ruinas_rojas') {
    if (Math.hypot(x, z) < 18) return 'Altar Carmesí (Nv.20-50)';
    return x > 0 ? 'Garganta Volcánica' : 'Ruinas de Obsidiana';
  }
  if (mapId === 'abismo_helado') {
    if (Math.hypot(x, z) < 18) return 'Fortaleza Glacial (Nv.100+)';
    return z < 0 ? 'Trono del Dragón Glacial' : 'Glaciar de Acero';
  }
  if (Math.hypot(x - TOWN_POS.x, z - TOWN_POS.z) < TOWN_SAFE_RADIUS + 2) {
    return 'Ciudad WarCity (Reino Tierra · Segura)';
  }
  if (Math.hypot(x - KINGDOMS.fuego.spawnX, z - KINGDOMS.fuego.spawnZ) < 13) {
    return 'Bastión del Fuego (Zona RvR)';
  }
  if (Math.hypot(x - KINGDOMS.agua.spawnX, z - KINGDOMS.agua.spawnZ) < 13) {
    return 'Bastión del Agua (Zona RvR)';
  }
  if (Math.hypot(x - KINGDOMS.aire.spawnX, z - KINGDOMS.aire.spawnZ) < 13) {
    return 'Atalaya del Aire (Zona RvR)';
  }
  if (Math.hypot(x - BEACON_POS.x, z - BEACON_POS.z) < 16) return 'Torre de Baliza Norte';
  const roadDist = Math.abs(z - (x * 0.45 - 8));
  if (roadDist < 10 && Math.hypot(x, z) > 15) return 'Ruta Imperial';
  if (Math.hypot(x, z) < 22) return 'Llanuras de WarCity';
  if (x < -28) return 'Vetas de Hierro Oeste';
  if (x > 28) return 'Cañón del Mineral';
  return 'Tierras Exteriores';
}

export function buildWastelandTerrain(textures: ProceduralTextureSet, mapId: MapId): THREE.Mesh {
  const size = 290;
  const segs = 124;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cDust = new THREE.Color(
    mapId === 'ruinas_rojas' ? '#7d4035' : mapId === 'abismo_helado' ? '#7d92a3' : '#9c8366',
  );
  const cAsh = new THREE.Color(
    mapId === 'ruinas_rojas' ? '#462622' : mapId === 'abismo_helado' ? '#495b6e' : '#65574a',
  );
  const cSalt = new THREE.Color(
    mapId === 'ruinas_rojas' ? '#9c5240' : mapId === 'abismo_helado' ? '#b8d0e0' : '#baa386',
  );
  const cRoad = new THREE.Color('#5a5856');
  const cTown = new THREE.Color('#867969');
  const cRidge = new THREE.Color(
    mapId === 'ruinas_rojas' ? '#361b18' : mapId === 'abismo_helado' ? '#364657' : '#564234',
  );
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = groundHeightAt(x, z, mapId);
    pos.setY(i, y);

    const dist = Math.hypot(x, z);
    const noise = (Math.sin(x * 0.18) + Math.cos(z * 0.19)) * 0.25 + 0.5;
    tmpColor.copy(cDust).lerp(cAsh, THREE.MathUtils.clamp(noise, 0, 1) * 0.55);

    if (dist < 16) tmpColor.lerp(cSalt, 0.28);

    if (mapId === 'yermo') {
      const townDist = Math.hypot(x - TOWN_POS.x, z - TOWN_POS.z);
      if (townDist < 14) {
        tmpColor.lerp(cTown, 1 - THREE.MathUtils.smoothstep(townDist, 10, 14));
      }
      const roadDist = Math.abs(z - (x * 0.45 - 8));
      if (roadDist < 7.5) {
        const roadBlend = 1 - THREE.MathUtils.smoothstep(roadDist, 3.8, 7.5);
        tmpColor.lerp(cRoad, roadBlend * 0.82);
      }
    }

    if (dist > 82) {
      tmpColor.lerp(cRidge, THREE.MathUtils.clamp((dist - 82) / 36, 0, 0.85));
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: textures.groundColor,
    bumpMap: textures.groundBump,
    bumpScale: 0.24,
    vertexColors: true,
    roughness: mapId === 'abismo_helado' ? 0.72 : 0.93,
    metalness: mapId === 'abismo_helado' ? 0.14 : 0.03,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return mesh;
}

/**
 * Realistic Metin2 / WarCity Male & Female Hero Rig:
 * Athletic human proportions, bare muscular shoulders/arms with forearm bracers,
 * ornate waist sash & tassets, male spiky hair or long flowing female hair + battle skirt,
 * realistic multi-part medieval/eastern weapons & high-tier wings (hidden at Lv.1).
 */
export function buildSurvivorRig(textures: ProceduralTextureSet): SurvivorRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const primaryArmorMat = new THREE.MeshStandardMaterial({
    map: textures.ornateArmor,
    color: ARMOR_CATALOG.armor_nomad.primaryColor,
    roughness: 0.36,
    metalness: 0.56,
  });
  const trimArmorMat = new THREE.MeshStandardMaterial({
    color: ARMOR_CATALOG.armor_nomad.trimColor,
    roughness: 0.26,
    metalness: 0.86,
  });
  const capeMat = new THREE.MeshStandardMaterial({
    map: textures.tacticalCloth,
    color: ARMOR_CATALOG.armor_nomad.capeColor,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd9a882,
    roughness: 0.56,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x1a1716,
    roughness: 0.65,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.94,
  });
  const darkLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x221b18,
    roughness: 0.68,
    metalness: 0.2,
  });
  const trousersMat = new THREE.MeshStandardMaterial({
    map: textures.tacticalCloth,
    color: 0x262322,
    roughness: 0.82,
  });
  const coreGemMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.7,
    roughness: 0.15,
  });
  const weaponAccentMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xb45309,
    emissiveIntensity: 0.65,
    roughness: 0.22,
    metalness: 0.8,
  });
  const auraBladeMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0,
    transparent: true,
    opacity: 0,
    roughness: 0.2,
  });

  // Pelvis
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.15, 0.18, 12), trousersMat);
  pelvis.scale.set(1.08, 1, 0.76);
  pelvis.position.set(0, 0.92, 0);
  bodyPivot.add(pelvis);

  // Legs with Warrior Trousers & Flared Metin2 Shin Greaves
  const makeLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.115, 0.91, 0);

    const hipPlate = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.22, 0.16), primaryArmorMat);
    hipPlate.position.set(side * 0.045, -0.07, 0);
    hipPlate.rotation.z = side * 0.14;
    pivot.add(hipPlate);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.074, 0.42, 12), trousersMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    pivot.add(thigh);

    const kneeGuard = new THREE.Mesh(new THREE.OctahedronGeometry(0.076, 0), trimArmorMat);
    kneeGuard.position.set(0, -0.43, 0.042);
    kneeGuard.scale.set(0.95, 1.12, 0.65);
    pivot.add(kneeGuard);

    const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.064, 0.4, 12), primaryArmorMat);
    greave.position.y = -0.64;
    greave.castShadow = true;
    pivot.add(greave);

    const greaveTrim = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.32, 0.036), trimArmorMat);
    greaveTrim.position.set(0, -0.64, 0.068);
    pivot.add(greaveTrim);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.115, 0.24), darkLeatherMat);
    boot.position.set(0, -0.86, 0.052);
    boot.castShadow = true;
    const bootToe = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.1, 6), trimArmorMat);
    bootToe.rotation.x = Math.PI / 2;
    bootToe.position.set(0, -0.86, 0.17);
    pivot.add(boot, bootToe);

    return pivot;
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  bodyPivot.add(leftLeg, rightLeg);

  // Torso Pivot
  const torso = new THREE.Group();
  torso.position.y = 0.94;
  bodyPivot.add(torso);

  // Male Athletic Body (Broad shoulders, bare athletic upper-chest collar & martial sash)
  const maleTorsoGroup = new THREE.Group();
  const mAbdomen = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.145, 0.25, 12), darkLeatherMat);
  mAbdomen.scale.z = 0.72;
  mAbdomen.position.y = 0.125;
  const mChest = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.162, 0.37, 12), primaryArmorMat);
  mChest.scale.z = 0.68;
  mChest.position.y = 0.4;
  mChest.castShadow = true;
  const mUpperChestSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.11, 10), skinMat);
  mUpperChestSkin.scale.z = 0.68;
  mUpperChestSkin.position.set(0, 0.56, 0.02);
  maleTorsoGroup.add(mAbdomen, mChest, mUpperChestSkin);
  for (const side of [-1, 1]) {
    const pec = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.17, 0.11), primaryArmorMat);
    pec.position.set(side * 0.088, 0.44, 0.105);
    pec.rotation.y = side * -0.16;
    maleTorsoGroup.add(pec);
  }
  const mChestTrim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.015, 6, 12), trimArmorMat);
  mChestTrim.position.set(0, 0.43, 0.14);
  mChestTrim.scale.set(1.15, 0.85, 0.45);
  const mChestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), coreGemMat);
  mChestGem.position.set(0, 0.43, 0.165);
  mChestGem.scale.set(0.85, 1.2, 0.42);
  maleTorsoGroup.add(mChestTrim, mChestGem);
  torso.add(maleTorsoGroup);

  // Female Sculpted Body (Slender waist, armored bodice, upper chest skin + battle skirt)
  const femaleTorsoGroup = new THREE.Group();
  const fWaist = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.118, 0.24, 12), primaryArmorMat);
  fWaist.scale.z = 0.68;
  fWaist.position.y = 0.12;
  const fBodice = new THREE.Mesh(new THREE.CylinderGeometry(0.188, 0.128, 0.34, 12), primaryArmorMat);
  fBodice.scale.z = 0.7;
  fBodice.position.y = 0.38;
  fBodice.castShadow = true;
  const fBust = new THREE.Mesh(new THREE.SphereGeometry(0.108, 10, 10), primaryArmorMat);
  fBust.scale.set(1.35, 0.82, 0.85);
  fBust.position.set(0, 0.42, 0.075);
  const fCollarSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.155, 0.12, 10), skinMat);
  fCollarSkin.scale.z = 0.68;
  fCollarSkin.position.set(0, 0.55, 0.01);
  const fGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), coreGemMat);
  fGem.position.set(0, 0.43, 0.155);
  fGem.scale.set(0.8, 1.15, 0.42);
  femaleTorsoGroup.add(fWaist, fBodice, fBust, fCollarSkin, fGem);
  femaleTorsoGroup.visible = false;
  torso.add(femaleTorsoGroup);

  const femaleSkirtGroup = new THREE.Group();
  const fSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.25, 0.34, 12, 1, true),
    capeMat,
  );
  fSkirt.position.set(0, -0.09, 0);
  fSkirt.scale.z = 0.82;
  const fSkirtTrim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.015, 6, 16), trimArmorMat);
  fSkirtTrim.rotation.x = Math.PI / 2;
  fSkirtTrim.position.y = -0.26;
  fSkirtTrim.scale.y = 0.82;
  femaleSkirtGroup.add(fSkirt, fSkirtTrim);
  femaleSkirtGroup.visible = false;
  torso.add(femaleSkirtGroup);

  // Ornamental Waist Belt + Front Martial Sash (Metin2 signature)
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.09, 12), trimArmorMat);
  belt.scale.z = 0.78;
  belt.position.y = 0.06;
  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.08, 0.045), steelMat);
  beltBuckle.position.set(0, 0.06, 0.14);
  torso.add(belt, beltBuckle);

  const frontTasset = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.028), capeMat);
  frontTasset.position.set(0, -0.12, 0.14);
  frontTasset.rotation.x = -0.08;
  const frontTassetTrim = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.36, 0.034), trimArmorMat);
  frontTassetTrim.position.set(0, -0.12, 0.144);
  frontTassetTrim.rotation.x = -0.08;
  torso.add(frontTasset, frontTassetTrim);

  // Flowing Split Cape (subtle on lower tiers, fuller at higher tiers)
  const capePivot = new THREE.Group();
  capePivot.position.set(0, 0.54, -0.13);
  const capeUpper = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.52), capeMat);
  capeUpper.position.set(0, -0.26, -0.025);
  capeUpper.rotation.x = 0.12;
  const capeLower = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.56), capeMat);
  capeLower.position.set(0, -0.76, -0.09);
  capeLower.rotation.x = 0.18;
  capePivot.add(capeUpper, capeLower);
  torso.add(capePivot);

  // High-Tier / Admin Wings (HIDDEN at Level 1!)
  const wingGroup = new THREE.Group();
  wingGroup.position.set(0, 0.48, -0.17);
  const wingMat = new THREE.MeshBasicMaterial({
    map: textures.wingEnergy,
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const wingGeo = new THREE.PlaneGeometry(1.25, 0.98);
  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.position.set(-0.6, 0.18, -0.06);
  leftWing.rotation.y = 0.42;
  leftWing.rotation.z = 0.14;
  leftWing.scale.x = -1;

  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.position.set(0.6, 0.18, -0.06);
  rightWing.rotation.y = -0.42;
  rightWing.rotation.z = -0.14;

  wingGroup.add(leftWing, rightWing);
  wingGroup.visible = false;
  torso.add(wingGroup);

  // Realistic Human Head + Face + Male Spiky Hair / Female Long Flowing Hair
  const head = new THREE.Group();
  head.position.set(0, 0.61, 0);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.068, 0.11, 10), skinMat);
  neck.position.y = 0.04;
  head.add(neck);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 16), skinMat);
  cranium.position.y = 0.19;
  cranium.scale.set(0.84, 1.05, 0.92);
  cranium.castShadow = true;
  head.add(cranium);

  const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.084, 0.115, 10), skinMat);
  jaw.rotation.x = Math.PI;
  jaw.position.set(0, 0.115, 0.02);
  jaw.scale.set(0.92, 0.85, 0.9);
  head.add(jaw);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.04, 5), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, 0.176, 0.11);
  head.add(nose);

  const mouthMat = new THREE.MeshStandardMaterial({ color: 0xa66b58, roughness: 0.7 });
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.008, 0.01), mouthMat);
  mouth.position.set(0, 0.142, 0.095);
  head.add(mouth);

  const browMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.7 });
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), skinMat);
    ear.scale.set(0.45, 0.85, 0.6);
    ear.position.set(side * 0.098, 0.18, 0);
    const eyeWhite = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.013, 0.01), steelMat);
    eyeWhite.position.set(side * 0.035, 0.196, 0.098);
    const iris = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.013, 0.013), coreGemMat);
    iris.position.set(side * 0.035, 0.196, 0.1);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.008, 0.012), browMat);
    brow.position.set(side * 0.035, 0.211, 0.099);
    brow.rotation.z = side * 0.12;
    head.add(ear, eyeWhite, iris, brow);
  }

  // Male Spiky Metin2 Warrior Hair
  const maleHairGroup = new THREE.Group();
  const mHairTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.124, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  mHairTop.position.set(0, 0.205, -0.01);
  mHairTop.scale.set(0.9, 1.05, 0.96);
  const mHairBack = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.15, 0.08), hairMat);
  mHairBack.position.set(0, 0.15, -0.078);
  const headband = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.028, 12), capeMat);
  headband.position.set(0, 0.23, 0);
  maleHairGroup.add(mHairTop, mHairBack, headband);
  for (let s = 0; s < 5; s++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14, 5), hairMat);
    const ang = ((s - 2) / 2) * 0.65;
    spike.position.set(Math.sin(ang) * 0.06, 0.31, -0.015 + Math.cos(ang) * 0.035);
    spike.rotation.z = -ang * 0.5;
    spike.rotation.x = 0.28;
    maleHairGroup.add(spike);
  }
  for (const side of [-1, 1]) {
    const bang = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.1, 5), hairMat);
    bang.position.set(side * 0.052, 0.22, 0.095);
    bang.rotation.set(0.35, 0, -side * 0.25);
    maleHairGroup.add(bang);
  }
  head.add(maleHairGroup);

  // Female Long Flowing Hair + Tiara + Side Framing Locks
  const femaleHairGroup = new THREE.Group();
  const fHairTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.124, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  fHairTop.position.set(0, 0.205, -0.01);
  fHairTop.scale.set(0.92, 1.04, 0.98);
  const fHairFlow = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.15, 0.48, 10), hairMat);
  fHairFlow.position.set(0, -0.02, -0.095);
  fHairFlow.rotation.x = 0.18;
  fHairFlow.scale.z = 0.45;
  const tiara = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.012, 6, 14, Math.PI), trimArmorMat);
  tiara.position.set(0, 0.245, 0.04);
  tiara.rotation.x = -0.35;
  femaleHairGroup.add(fHairTop, fHairFlow, tiara);
  for (const side of [-1, 1]) {
    const lock = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.26, 6), hairMat);
    lock.position.set(side * 0.09, 0.09, 0.055);
    lock.rotation.x = Math.PI;
    lock.rotation.z = side * 0.1;
    femaleHairGroup.add(lock);
  }
  femaleHairGroup.visible = false;
  head.add(femaleHairGroup);

  // Ninja Scarf Mask
  const ninjaMaskGroup = new THREE.Group();
  const maskWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.106, 0.1, 0.1, 10), capeMat);
  maskWrap.position.set(0, 0.14, 0.015);
  const maskScarfTail = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.34), capeMat);
  maskScarfTail.position.set(0.055, 0.02, -0.125);
  maskScarfTail.rotation.set(0.35, 0.2, 0.2);
  ninjaMaskGroup.add(maskWrap, maskScarfTail);
  ninjaMaskGroup.visible = false;
  head.add(ninjaMaskGroup);

  // Crested Imperial Helmet (High-tier armor Nv.30+)
  const helmGroup = new THREE.Group();
  const helmDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.132, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
    primaryArmorMat,
  );
  helmDome.position.set(0, 0.2, -0.006);
  const helmCrown = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.11, 0.24), trimArmorMat);
  helmCrown.position.set(0, 0.315, -0.01);
  const helmPlume = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.28, 6), capeMat);
  helmPlume.position.set(0, 0.29, -0.16);
  helmPlume.rotation.x = -1.95;
  helmGroup.add(helmDome, helmCrown, helmPlume);
  for (const side of [-1, 1]) {
    const wingFin = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.13, 0.095), trimArmorMat);
    wingFin.position.set(side * 0.128, 0.245, -0.02);
    wingFin.rotation.z = -side * 0.38;
    wingFin.rotation.x = -0.35;
    helmGroup.add(wingFin);
  }
  helmGroup.visible = false;
  head.add(helmGroup);

  const headlampTarget = new THREE.Object3D();
  headlampTarget.position.set(0, -0.4, 9);
  head.add(headlampTarget);

  const headlampLight = new THREE.SpotLight(0xffdca8, 0, 22, Math.PI * 0.28, 0.45, 1.4);
  headlampLight.position.set(0, 0.25, 0.16);
  headlampLight.target = headlampTarget;
  head.add(headlampLight);

  // Bare Athletic Biceps + Layered Pauldrons + Forearm Bracers
  const pauldrons: THREE.Group[] = [];
  const bicepMeshes: THREE.Mesh[] = [];
  const makeArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.24, 0.51, 0);

    const pGroup = new THREE.Group();
    for (let layer = 0; layer < 2; layer++) {
      const plate = new THREE.Mesh(
        new THREE.SphereGeometry(0.105 - layer * 0.014, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.52),
        layer === 0 ? trimArmorMat : primaryArmorMat,
      );
      plate.position.set(side * (0.015 + layer * 0.018), 0.03 - layer * 0.04, 0);
      plate.rotation.z = -side * (0.4 + layer * 0.2);
      plate.castShadow = true;
      pGroup.add(plate);
    }
    pauldrons.push(pGroup);
    pivot.add(pGroup);

    const shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), skinMat);
    shoulderBall.position.y = -0.02;
    pivot.add(shoulderBall);

    const bicep = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.052, 0.23, 10), skinMat);
    bicep.position.y = -0.14;
    bicep.castShadow = true;
    bicepMeshes.push(bicep);
    pivot.add(bicep);

    const elbow = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), trimArmorMat);
    elbow.position.y = -0.25;
    pivot.add(elbow);

    const vambrace = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.23, 10), primaryArmorMat);
    vambrace.position.set(0, -0.36, 0.032);
    vambrace.rotation.x = -0.26;
    vambrace.castShadow = true;
    pivot.add(vambrace);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), skinMat);
    hand.position.set(0, -0.47, 0.068);
    pivot.add(hand);

    return pivot;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torso.add(leftArm, rightArm);

  // Sura Demonic Left Claw
  const suraArmGroup = new THREE.Group();
  const demonicMat = new THREE.MeshStandardMaterial({
    color: 0x581c87,
    emissive: 0xa855f7,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  const suraClaw = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.054, 0.27, 8), demonicMat);
  suraClaw.position.set(0, -0.37, 0.038);
  suraClaw.rotation.x = -0.26;
  const suraSpike = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.2, 4), demonicMat);
  suraSpike.position.set(-0.058, -0.35, 0.02);
  suraSpike.rotation.z = 0.6;
  suraArmGroup.add(suraClaw, suraSpike);
  suraArmGroup.visible = false;
  leftArm.add(suraArmGroup);

  const handMount = new THREE.Group();
  handMount.position.set(0, -0.47, 0.072);
  rightArm.add(handMount);

  const auraMeshes: THREE.Mesh[] = [];
  const makeAura = (w: number, h: number, l: number, zPos: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), auraBladeMat);
    m.position.z = zPos;
    auraMeshes.push(m);
    return m;
  };

  // 1. Classic Runic Sword
  const swordGroup = new THREE.Group();
  const swGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.021, 0.24, 8), darkLeatherMat);
  swGrip.rotation.x = Math.PI / 2;
  const swPommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.03, 0), trimArmorMat);
  swPommel.position.z = -0.13;
  const swGuard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.048), trimArmorMat);
  swGuard.position.z = 0.13;
  const swBlade = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.095, 0.95), steelMat);
  swBlade.position.z = 0.61;
  const swFuller = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.03, 0.78), weaponAccentMat);
  swFuller.position.z = 0.56;
  const swTip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 4), steelMat);
  swTip.rotation.x = Math.PI / 2;
  swTip.scale.x = 0.24;
  swTip.position.z = 1.18;
  swordGroup.add(swGrip, swPommel, swGuard, swBlade, swFuller, swTip, makeAura(0.06, 0.14, 1.04, 0.64));

  // 2. Long Halberd / Glaive Spear
  const halberdGroup = new THREE.Group();
  const hbShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.021, 0.023, 1.9, 8),
    new THREE.MeshStandardMaterial({ map: textures.charredWood, roughness: 0.85 }),
  );
  hbShaft.rotation.x = Math.PI / 2;
  hbShaft.position.z = 0.46;
  const hbRing = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.1, 8), trimArmorMat);
  hbRing.rotation.x = Math.PI / 2;
  hbRing.position.z = 1.32;
  const hbSpear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.42, 4), steelMat);
  hbSpear.rotation.x = Math.PI / 2;
  hbSpear.position.z = 1.58;
  const hbCrescent = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.3, 0.26), weaponAccentMat);
  hbCrescent.position.set(0, 0.1, 1.32);
  halberdGroup.add(hbShaft, hbRing, hbSpear, hbCrescent, makeAura(0.07, 0.3, 0.64, 1.38));
  halberdGroup.visible = false;

  // 3. Curved Eastern Sabre / Katana
  const katanaGroup = new THREE.Group();
  const ktGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.26, 8), trimArmorMat);
  ktGrip.rotation.x = Math.PI / 2;
  const ktGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.025, 10), trimArmorMat);
  ktGuard.rotation.x = Math.PI / 2;
  ktGuard.position.z = 0.14;
  const ktBlade1 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.09, 0.72), steelMat);
  ktBlade1.position.set(0, 0.015, 0.5);
  const ktBlade2 = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.095, 0.46), weaponAccentMat);
  ktBlade2.position.set(0, 0.07, 0.99);
  ktBlade2.rotation.x = -0.22;
  katanaGroup.add(ktGrip, ktGuard, ktBlade1, ktBlade2, makeAura(0.055, 0.14, 1.1, 0.72));
  katanaGroup.visible = false;

  // 4. Heavy Two-Handed Greatsword
  const greatswordGroup = new THREE.Group();
  const gsGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.32, 8), darkLeatherMat);
  gsGrip.rotation.x = Math.PI / 2;
  const gsGuard = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.055, 0.065), trimArmorMat);
  gsGuard.position.z = 0.18;
  const gsBlade = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.145, 1.18), steelMat);
  gsBlade.position.z = 0.78;
  const gsSpine = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 1.02), weaponAccentMat);
  gsSpine.position.z = 0.72;
  const gsTip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.26, 4), steelMat);
  gsTip.rotation.x = Math.PI / 2;
  gsTip.scale.x = 0.25;
  gsTip.position.z = 1.48;
  greatswordGroup.add(gsGrip, gsGuard, gsBlade, gsSpine, gsTip, makeAura(0.08, 0.2, 1.32, 0.85));
  greatswordGroup.visible = false;

  // 5. Dragon / Sovereign Imperial Blade
  const dragonGroup = new THREE.Group();
  const dgGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.3, 8), trimArmorMat);
  dgGrip.rotation.x = Math.PI / 2;
  const dgGuard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.075), trimArmorMat);
  dgGuard.position.z = 0.17;
  const dgBlade = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.165, 1.24), weaponAccentMat);
  dgBlade.position.z = 0.8;
  const dgEdge = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.185, 1.18), steelMat);
  dgEdge.position.z = 0.78;
  const dgTip = new THREE.Mesh(new THREE.ConeGeometry(0.092, 0.3, 4), trimArmorMat);
  dgTip.rotation.x = Math.PI / 2;
  dgTip.scale.x = 0.25;
  dgTip.position.z = 1.54;
  dragonGroup.add(dgGrip, dgGuard, dgBlade, dgEdge, dgTip, makeAura(0.09, 0.23, 1.38, 0.88));
  dragonGroup.visible = false;

  // 6. Archangel / Celestial Runic Sword
  const archangelGroup = new THREE.Group();
  const arGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.28, 8), trimArmorMat);
  arGrip.rotation.x = Math.PI / 2;
  const arWings = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.08), steelMat);
  arWings.position.z = 0.16;
  const arBlade = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.12, 1.15), steelMat);
  arBlade.position.z = 0.76;
  const arCore = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.045, 1.05), weaponAccentMat);
  arCore.position.z = 0.72;
  const arTip = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.28, 4), weaponAccentMat);
  arTip.rotation.x = Math.PI / 2;
  arTip.scale.x = 0.24;
  arTip.position.z = 1.46;
  archangelGroup.add(arGrip, arWings, arBlade, arCore, arTip, makeAura(0.075, 0.18, 1.3, 0.84));
  archangelGroup.visible = false;

  // 7. Double-Headed Battle Axe
  const axeGroup = new THREE.Group();
  const axShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.023, 0.026, 1.32, 8),
    new THREE.MeshStandardMaterial({ map: textures.charredWood, roughness: 0.85 }),
  );
  axShaft.rotation.x = Math.PI / 2;
  axShaft.position.z = 0.48;
  const axCollar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.18), trimArmorMat);
  axCollar.position.z = 0.98;
  const axBladeTop = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.34, 0.36), steelMat);
  axBladeTop.position.set(0, 0.22, 1.0);
  const axBladeBot = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.34, 0.36), steelMat);
  axBladeBot.position.set(0, -0.22, 1.0);
  const axEdgeTop = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.38, 0.09), weaponAccentMat);
  axEdgeTop.position.set(0, 0.24, 1.18);
  const axEdgeBot = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.38, 0.09), weaponAccentMat);
  axEdgeBot.position.set(0, -0.24, 1.18);
  axeGroup.add(axShaft, axCollar, axBladeTop, axBladeBot, axEdgeTop, axEdgeBot, makeAura(0.07, 0.56, 0.45, 1.02));
  axeGroup.visible = false;

  // 8. Titan War Hammer
  const hammerGroup = new THREE.Group();
  const hmShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 1.4, 8), darkLeatherMat);
  hmShaft.rotation.x = Math.PI / 2;
  hmShaft.position.z = 0.5;
  const hmHead = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, 0.28), steelMat);
  hmHead.position.z = 1.14;
  const hmBands = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.3), trimArmorMat);
  hmBands.position.z = 1.14;
  const hmFace1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.24), weaponAccentMat);
  hmFace1.position.set(0, 0.24, 1.14);
  const hmFace2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.24), weaponAccentMat);
  hmFace2.position.set(0, -0.24, 1.14);
  hammerGroup.add(hmShaft, hmHead, hmBands, hmFace1, hmFace2, makeAura(0.28, 0.52, 0.34, 1.14));
  hammerGroup.visible = false;

  // 9. Phoenix Reaping Scythe
  const scytheGroup = new THREE.Group();
  const scShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.021, 0.024, 1.85, 8),
    new THREE.MeshStandardMaterial({ map: textures.charredWood, roughness: 0.85 }),
  );
  scShaft.rotation.x = Math.PI / 2;
  scShaft.position.z = 0.56;
  const scSocket = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), trimArmorMat);
  scSocket.position.z = 1.44;
  const scBlade1 = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.52, 0.16), steelMat);
  scBlade1.position.set(0, 0.26, 1.38);
  scBlade1.rotation.x = 0.32;
  const scBlade2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.46, 0.12), weaponAccentMat);
  scBlade2.position.set(0, 0.54, 1.18);
  scBlade2.rotation.x = 0.85;
  scytheGroup.add(scShaft, scSocket, scBlade1, scBlade2, makeAura(0.07, 0.62, 0.45, 1.32));
  scytheGroup.visible = false;

  // 10. Abyssal Titan Trident
  const tridentGroup = new THREE.Group();
  const trShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 1.75, 8), trimArmorMat);
  trShaft.rotation.x = Math.PI / 2;
  trShaft.position.z = 0.5;
  const trCross = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.06), trimArmorMat);
  trCross.position.z = 1.32;
  const trMid = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.46, 4), weaponAccentMat);
  trMid.rotation.x = Math.PI / 2;
  trMid.position.z = 1.56;
  const trTop = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.34, 4), steelMat);
  trTop.rotation.x = Math.PI / 2;
  trTop.position.set(0, 0.15, 1.48);
  const trBot = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.34, 4), steelMat);
  trBot.rotation.x = Math.PI / 2;
  trBot.position.set(0, -0.15, 1.48);
  tridentGroup.add(trShaft, trCross, trMid, trTop, trBot, makeAura(0.08, 0.38, 0.55, 1.48));
  tridentGroup.visible = false;

  // 11. Celestial Runic Battle Staff
  const staffGroup = new THREE.Group();
  const stShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 1.72, 8), trimArmorMat);
  stShaft.rotation.x = Math.PI / 2;
  stShaft.position.z = 0.52;
  const stCrown = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 16), trimArmorMat);
  stCrown.rotation.y = Math.PI / 2;
  stCrown.position.z = 1.46;
  const stOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 1), weaponAccentMat);
  stOrb.position.z = 1.46;
  staffGroup.add(stShaft, stCrown, stOrb, makeAura(0.16, 0.24, 0.32, 1.46));
  staffGroup.visible = false;

  // 12. Miner Pickaxe
  const pickaxeGroup = new THREE.Group();
  const pkShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.024, 0.92, 8),
    new THREE.MeshStandardMaterial({ map: textures.charredWood, roughness: 0.88 }),
  );
  pkShaft.rotation.x = Math.PI / 2;
  pkShaft.position.z = 0.34;
  const pkHead = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.56, 0.08), steelMat);
  pkHead.position.set(0, 0.03, 0.76);
  const pkTip1 = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.2, 4), weaponAccentMat);
  pkTip1.position.set(0, 0.36, 0.78);
  const pkTip2 = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.18, 4), steelMat);
  pkTip2.rotation.z = Math.PI;
  pkTip2.position.set(0, -0.32, 0.76);
  pickaxeGroup.add(pkShaft, pkHead, pkTip1, pkTip2);
  pickaxeGroup.visible = false;

  handMount.add(
    swordGroup,
    halberdGroup,
    axeGroup,
    katanaGroup,
    greatswordGroup,
    dragonGroup,
    hammerGroup,
    archangelGroup,
    scytheGroup,
    tridentGroup,
    staffGroup,
    pickaxeGroup,
  );

  return {
    root,
    bodyPivot,
    torso,
    head,
    capePivot,
    leftWing,
    rightWing,
    wingGroup,
    wingMat,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    maleTorsoGroup,
    femaleTorsoGroup,
    femaleSkirtGroup,
    helmGroup,
    maleHairGroup,
    femaleHairGroup,
    ninjaMaskGroup,
    suraArmGroup,
    pauldrons,
    bicepMeshes,
    primaryArmorMat,
    trimArmorMat,
    capeMat,
    hairMat,
    skinMat,
    coreGemMat,
    auraBladeMat,
    weaponAccentMat,
    auraMeshes,
    weaponMeshes: {
      sword: swordGroup,
      spear: halberdGroup,
      axe: axeGroup,
      katana: katanaGroup,
      greatsword: greatswordGroup,
      dragon: dragonGroup,
      hammer: hammerGroup,
      archangel: archangelGroup,
      scythe: scytheGroup,
      trident: tridentGroup,
      staff: staffGroup,
      pickaxe: pickaxeGroup,
    },
    headlampLight,
    headlampTarget,
  };
}

export function applySurvivorArmorAppearance(
  rig: SurvivorRig,
  armorId: ArmorId,
  heroClass: HeroClassId = 'guerrero',
  gender: Gender = 'male',
  level = 1,
  isAdmin = false,
) {
  const armor = ARMOR_CATALOG[armorId] ?? ARMOR_CATALOG.armor_nomad;
  const cls = HERO_CLASSES[heroClass] ?? HERO_CLASSES.guerrero;

  if (armorId === 'armor_nomad') {
    rig.primaryArmorMat.color.setHex(cls.primaryTint);
    rig.trimArmorMat.color.setHex(cls.trimTint);
    rig.capeMat.color.setHex(cls.capeTint);
  } else {
    rig.primaryArmorMat.color.setHex(armor.primaryColor);
    rig.trimArmorMat.color.setHex(armor.trimColor);
    rig.capeMat.color.setHex(armor.capeColor);
  }

  rig.hairMat.color.setHex(cls.hairTint);
  rig.coreGemMat.color.setHex(cls.wingTint);
  rig.coreGemMat.emissive.setHex(cls.wingTint);
  rig.wingMat.color.setHex(
    isAdmin || armorId === 'armor_soberano_400'
      ? 0xfbbf24
      : armorId === 'armor_sombra_300'
        ? 0xf43f5e
        : cls.wingTint,
  );

  // Male vs Female anatomy & hair
  const isFemale = gender === 'female';
  rig.maleTorsoGroup.visible = !isFemale;
  rig.femaleTorsoGroup.visible = isFemale;
  rig.femaleSkirtGroup.visible = isFemale;
  rig.bicepMeshes.forEach((b) => b.scale.set(isFemale ? 0.8 : 1, 1, isFemale ? 0.8 : 1));
  rig.bodyPivot.scale.set(isFemale ? 0.94 : 1, isFemale ? 0.97 : 1, isFemale ? 0.95 : 1);

  const showHelm = armor.reqLevel >= 40;
  rig.helmGroup.visible = showHelm;
  rig.maleHairGroup.visible = !showHelm && !isFemale;
  rig.femaleHairGroup.visible = !showHelm && isFemale;
  rig.ninjaMaskGroup.visible = !showHelm && heroClass === 'ninja';
  rig.suraArmGroup.visible = heroClass === 'sura';

  // NO WINGS at Level 1! Only Admin, Lv >= 150, or winged armors (Nv.150+)
  const hasWings = Boolean(isAdmin || level >= 150 || armor.hasWings);
  rig.wingGroup.visible = hasWings;
  const wingScale = isAdmin || armorId === 'armor_soberano_400' ? 1.4 : armor.hasWings ? 1.18 : 1.0;
  rig.wingGroup.scale.setScalar(wingScale);

  const pScale =
    armor.reqLevel >= 150
      ? 1.3
      : armor.reqLevel >= 40
        ? 1.15
        : armor.reqLevel >= 20
          ? 1.02
          : isFemale
            ? 0.72
            : 0.82;
  rig.pauldrons.forEach((p) => p.scale.setScalar(pScale));
}

export function updateSurvivorEquippedWeapon(rig: SurvivorRig, weaponId: ItemId) {
  const def = ITEM_CATALOG[weaponId] ?? ITEM_CATALOG.wasteland_sword;
  const visual: WeaponVisualKind = def.weaponVisual ?? 'sword';
  (Object.keys(rig.weaponMeshes) as WeaponVisualKind[]).forEach((k) => {
    rig.weaponMeshes[k].visible = k === visual;
  });
  const hex = new THREE.Color(def.accentColor || '#f59e0b');
  rig.weaponAccentMat.color.copy(hex);
  rig.weaponAccentMat.emissive.copy(hex);
}

export function buildRemotePlayerTagSprite(
  name: string,
  level: number,
  clanName: string,
  isAdmin: boolean,
  kingdom: KingdomId = 'tierra',
  selfKingdom: KingdomId = 'tierra',
): THREE.Sprite {
  const kDef = KINGDOMS[kingdom] || KINGDOMS.tierra;
  const isEnemyRealm = kingdom !== selfKingdom;
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = isAdmin
      ? 'rgba(120, 20, 20, 0.90)'
      : isEnemyRealm
        ? 'rgba(48, 12, 16, 0.88)'
        : 'rgba(12, 24, 20, 0.86)';
    ctx.strokeStyle = isAdmin ? '#fbbf24' : kDef.colorHex;
    ctx.lineWidth = 3.5;
    ctx.fillRect(10, 14, 380, 68);
    ctx.strokeRect(10, 14, 380, 68);

    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = isAdmin ? '#fde047' : '#f8fafc';
    const tag = isAdmin
      ? `[ADMIN · ${kDef.shortName.toUpperCase()} Nv.${level}] ${name}`
      : `[${kDef.shortName.toUpperCase()} · Nv.${level}] ${name}`;
    ctx.fillText(tag.slice(0, 30), 200, 44);

    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = isEnemyRealm ? '#fca5a5' : '#86efac';
    const sub = clanName
      ? `<${clanName}> · ${isEnemyRealm ? 'Reino Rival (Atacable)' : 'Aliado de tu Reino'}`
      : isEnemyRealm
        ? 'Reino Rival (Atacable) · Click'
        : 'Aliado de tu Tierra · Click';
    ctx.fillText(sub.slice(0, 38), 200, 68);
  }
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.5, 0.62, 1);
  return sprite;
}

export function buildGroundDropMesh(kind: 'armor' | 'item' | 'coins', accentHex: number): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.75,
    roughness: 0.28,
    metalness: 0.65,
  });

  if (kind === 'armor') {
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.28), baseMat);
    chest.position.y = 0.22;
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.04, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.3 }),
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.4;
    g.add(chest, collar);
  } else if (kind === 'coins') {
    const bag = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), baseMat);
    bag.position.y = 0.2;
    g.add(bag);
  } else {
    const parcel = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), baseMat);
    parcel.position.y = 0.28;
    g.add(parcel);
  }

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.48, 18),
    new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.14, 1.5, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beam.position.y = 0.78;
  g.add(ring, beam);
  return g;
}

export function buildEnemyRig(
  shape: 'beast' | 'warrior' | 'boss',
  accentColorHex: number,
  scale = 1,
): EnemyRigHandle {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  if (shape === 'beast') {
    const body = new THREE.Group();
    body.position.y = 0.64;
    root.add(body);

    const furMat = new THREE.MeshStandardMaterial({ color: accentColorHex, roughness: 0.78 });
    const maneMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.85 });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 1.8,
    });

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.21, 0.58, 9), furMat);
    chest.rotation.x = Math.PI / 2;
    chest.position.set(0, 0.06, 0.16);
    const abdomen = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.15, 0.52, 9), furMat);
    abdomen.rotation.x = Math.PI / 2;
    abdomen.position.set(0, 0.02, -0.34);
    const mane = new THREE.Mesh(new THREE.DodecahedronGeometry(0.31, 0), maneMat);
    mane.position.set(0, 0.14, 0.36);
    body.add(chest, abdomen, mane);

    for (let s = 0; s < 4; s++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 4), maneMat);
      spike.position.set(0, 0.28 - s * 0.02, 0.24 - s * 0.2);
      spike.rotation.x = -0.35;
      body.add(spike);
    }

    const head = new THREE.Group();
    head.position.set(0, 0.2, 0.56);
    body.add(head);
    const cranium = new THREE.Mesh(new THREE.DodecahedronGeometry(0.19, 0), furMat);
    cranium.position.set(0, 0.05, 0.08);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.3, 6), furMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.01, 0.28);
    head.add(cranium, snout);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.18, 4), maneMat);
      ear.position.set(side * 0.105, 0.22, 0.04);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 7, 7), eyeMat);
      eye.position.set(side * 0.082, 0.09, 0.21);
      head.add(ear, eye);
    }

    const tail = new THREE.Group();
    tail.position.set(0, 0.08, -0.6);
    const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.52, 6), maneMat);
    tailMesh.rotation.x = -1.1;
    tailMesh.position.set(0, 0.08, -0.18);
    tail.add(tailMesh);
    body.add(tail);

    const legOffsets: [number, number, number][] = [
      [-0.18, -0.06, 0.32],
      [0.18, -0.06, 0.32],
      [-0.16, -0.08, -0.4],
      [0.16, -0.08, -0.4],
    ];
    const legs = legOffsets.map(([lx, ly, lz]) => {
      const p = new THREE.Group();
      p.position.set(lx, ly, lz);
      const u = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.048, 0.38, 7), furMat);
      u.position.y = -0.17;
      const paw = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.24, 0.12), maneMat);
      paw.position.set(0, -0.43, 0.03);
      p.add(u, paw);
      body.add(p);
      return p;
    });

    return { root, body, head, tail, legs, arms: [], eyeMat, isHumanoid: false };
  }

  const body = new THREE.Group();
  body.position.y = 0.94;
  root.add(body);

  const isBoss = shape === 'boss';
  const armorMat = new THREE.MeshStandardMaterial({
    color: accentColorHex,
    roughness: 0.36,
    metalness: 0.72,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x292524,
    roughness: 0.45,
    metalness: 0.65,
  });
  const capeMat = new THREE.MeshStandardMaterial({
    color: isBoss ? 0x450a0a : 0x1c1917,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: isBoss ? 0xfbbf24 : 0xf97316,
    emissive: isBoss ? 0xef4444 : 0xea580c,
    emissiveIntensity: 2.2,
  });

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.2, 10), darkSteelMat);
  pelvis.scale.set(1.15, 1, 0.8);
  body.add(pelvis);

  const abdomen = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.18, 0.24, 10), darkSteelMat);
  abdomen.scale.z = 0.78;
  abdomen.position.y = 0.14;
  body.add(abdomen);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.21, 0.42, 10), armorMat);
  chest.position.y = 0.44;
  chest.scale.z = 0.74;
  chest.castShadow = true;
  body.add(chest);

  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), eyeMat);
  chestCore.position.set(0, 0.46, 0.22);
  chestCore.scale.set(1, 1.3, 0.5);
  body.add(chestCore);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.09, 10), armorMat);
  belt.scale.z = 0.82;
  belt.position.y = 0.06;
  const frontTasset = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.36, 0.04), armorMat);
  frontTasset.position.set(0, -0.13, 0.17);
  frontTasset.rotation.x = -0.08;
  body.add(belt, frontTasset);

  const cloak = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.95), capeMat);
  cloak.position.set(0, 0.15, -0.2);
  cloak.rotation.x = 0.14;
  body.add(cloak);

  if (isBoss) {
    for (const side of [-1, 1]) {
      const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 0.03), capeMat);
      wingBlade.position.set(side * 0.56, 0.65, -0.24);
      wingBlade.rotation.z = side * 0.38;
      wingBlade.rotation.y = -side * 0.35;
      const wingTrim = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.06, 0.045), armorMat);
      wingTrim.position.set(side * 0.56, 0.84, -0.24);
      wingTrim.rotation.z = side * 0.38;
      wingTrim.rotation.y = -side * 0.35;
      body.add(wingBlade, wingTrim);
    }
  }

  const head = new THREE.Group();
  head.position.set(0, 0.66, 0);
  body.add(head);

  const gorget = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.12, 10), darkSteelMat);
  gorget.position.y = 0.03;
  const helmDome = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.15, 0.24, 10), darkSteelMat);
  helmDome.position.y = 0.18;
  const helmCrest = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.28), armorMat);
  helmCrest.position.set(0, 0.31, -0.02);
  const visorSlit = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.032, 0.04), eyeMat);
  visorSlit.position.set(0, 0.18, 0.14);
  const faceGuard = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.11, 0.06), armorMat);
  faceGuard.position.set(0, 0.1, 0.12);
  head.add(gorget, helmDome, helmCrest, visorSlit, faceGuard);

  for (const side of [-1, 1]) {
    const hornBase = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.22, 5), armorMat);
    hornBase.position.set(side * 0.15, 0.26, -0.02);
    hornBase.rotation.z = -side * 0.72;
    const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.2, 5), eyeMat);
    hornTip.position.set(side * 0.24, 0.36, -0.04);
    hornTip.rotation.z = -side * 0.22;
    head.add(hornBase, hornTip);
  }

  const legs = [-1, 1].map((side) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.145, 0, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.42, 9), darkSteelMat);
    thigh.position.y = -0.21;
    const knee = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), armorMat);
    knee.position.set(0, -0.43, 0.04);
    const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.075, 0.41, 9), armorMat);
    greave.position.y = -0.64;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.12, 0.26), darkSteelMat);
    boot.position.set(0, -0.86, 0.055);
    leg.add(thigh, knee, greave, boot);
    body.add(leg);
    return leg;
  });

  const arms = [-1, 1].map((side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.32, 0.56, 0);

    const p1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55),
      armorMat,
    );
    p1.rotation.z = -side * 0.5;
    const pSpike = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.18, 4), armorMat);
    pSpike.position.set(side * 0.08, 0.13, 0);
    pSpike.rotation.z = -side * 0.45;
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.068, 0.28, 8), darkSteelMat);
    upper.position.y = -0.15;
    const gauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.062, 0.28, 8), armorMat);
    gauntlet.position.set(0, -0.38, 0.04);
    gauntlet.rotation.x = -0.25;
    arm.add(p1, pSpike, upper, gauntlet);

    if (side === 1) {
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.055, 0.06), armorMat);
      guard.position.set(0, -0.5, 0.18);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.15, 1.15), darkSteelMat);
      blade.position.set(0, -0.5, 0.78);
      const runeEdge = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.17, 1.05), eyeMat);
      runeEdge.position.set(0, -0.5, 0.76);
      arm.add(guard, blade, runeEdge);
    }
    body.add(arm);
    return arm;
  });

  return { root, body, head, tail: null, legs, arms, eyeMat, isHumanoid: true };
}

export function buildResourceNodeMesh(kind: ResourceKind, textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    map: textures.rustedMetal,
    roughness: 0.72,
    metalness: 0.55,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.charredWood,
    roughness: 0.92,
    metalness: 0.04,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    map: textures.weatheredConcrete,
    roughness: 0.9,
    metalness: 0.05,
  });

  if (kind === 'iron_vein') {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x3b3d42, roughness: 0.88, metalness: 0.2 });
    const oreMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      emissive: 0x334155,
      emissiveIntensity: 0.35,
      roughness: 0.32,
      metalness: 0.82,
    });
    const base = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), rockMat);
    base.position.y = 0.42;
    base.scale.set(1.25, 0.85, 1.05);
    group.add(base);
    for (let i = 0; i < 4; i++) {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), oreMat);
      crystal.position.set(Math.cos(i * 1.6) * 0.38, 0.68 + (i % 2) * 0.14, Math.sin(i * 1.6) * 0.36);
      crystal.rotation.set(0.3 * i, i * 0.7, 0.2);
      group.add(crystal);
    }
  } else if (kind === 'metal_vein') {
    const obsMat = new THREE.MeshStandardMaterial({ color: 0x262936, roughness: 0.72, metalness: 0.45 });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.8,
      roughness: 0.2,
      metalness: 0.9,
    });
    const base = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 0), obsMat);
    base.position.y = 0.46;
    base.scale.set(1.2, 0.92, 1.1);
    group.add(base);
    for (let i = 0; i < 5; i++) {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.56, 5), crystalMat);
      shard.position.set(Math.cos(i * 1.25) * 0.34, 0.76, Math.sin(i * 1.25) * 0.34);
      shard.rotation.set(0.25, i, (i % 2 ? 1 : -1) * 0.25);
      group.add(shard);
    }
  } else if (kind === 'scrap_pile') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 0.85), metalMat);
    base.position.y = 0.21;
    base.rotation.y = 0.3;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 1.45), metalMat);
    beam.position.set(0.15, 0.46, 0);
    beam.rotation.set(0.25, -0.5, 0.18);
    const gear = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 6, 12), metalMat);
    gear.position.set(-0.28, 0.45, 0.22);
    gear.rotation.set(0.4, 0.8, 0);
    group.add(base, beam, gear);
  } else if (kind === 'dead_tree') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 2.7, 7), woodMat);
    trunk.position.y = 1.35;
    trunk.rotation.z = 0.08;
    const branch1 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 1.4, 6), woodMat);
    branch1.position.set(-0.42, 2.0, 0.12);
    branch1.rotation.z = 0.85;
    const branch2 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.09, 1.2, 6), woodMat);
    branch2.position.set(0.38, 2.25, -0.15);
    branch2.rotation.z = -0.75;
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.1, 7), woodMat);
    log.position.set(0.35, 0.12, 0.45);
    log.rotation.set(Math.PI / 2, 0.4, 0);
    group.add(trunk, branch1, branch2, log);
  } else if (kind === 'supply_crate') {
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x4b5842, roughness: 0.78, metalness: 0.18 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45, metalness: 0.4 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.75), crateMat);
    box.position.y = 0.325;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.12, 0.8), metalMat);
    lid.position.y = 0.68;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.97, 0.11, 0.16), trimMat);
    stripe.position.y = 0.42;
    group.add(box, lid, stripe);
  } else if (kind === 'water_barrel') {
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0x2b5b7a, roughness: 0.62, metalness: 0.45 });
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.1, 12), barrelMat);
    drum.position.y = 0.55;
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.025, 6, 14), metalMat);
    ring1.rotation.x = Math.PI / 2;
    ring1.position.y = 0.32;
    const ring2 = ring1.clone();
    ring2.position.y = 0.82;
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.12, 0.25, 10, 1, true), metalMat);
    funnel.position.y = 1.22;
    group.add(drum, ring1, ring2, funnel);
  } else if (kind === 'berry_bush') {
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x4d4a35, roughness: 0.92 });
    const berryMat = new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      emissive: 0x881337,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    });
    for (let i = 0; i < 4; i++) {
      const clump = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38 - i * 0.04, 0), bushMat);
      clump.position.set(Math.cos(i * 1.6) * 0.24, 0.32 + (i % 2) * 0.14, Math.sin(i * 1.6) * 0.24);
      group.add(clump);
    }
    for (let b = 0; b < 7; b++) {
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.065, 7, 7), berryMat);
      berry.position.set(Math.cos(b * 1.1) * 0.34, 0.3 + (b % 3) * 0.14, Math.sin(b * 1.1) * 0.34);
      group.add(berry);
    }
  } else {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 0.8), concreteMat);
    chassis.position.y = 0.425;
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.14, 0.28, 12), metalMat);
    dish.position.set(0, 1.05, 0);
    dish.rotation.x = 0.65;
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.1,
      }),
    );
    core.position.set(0, 0.98, 0.28);
    group.add(chassis, dish, core);
  }

  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return group;
}

export function buildCampStructureMesh(
  type: CampStructureType,
  textures: ProceduralTextureSet,
): { group: THREE.Group; fireLight?: THREE.PointLight; flameGroup?: THREE.Group } {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    map: textures.rustedMetal,
    roughness: 0.72,
    metalness: 0.55,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.charredWood,
    roughness: 0.9,
  });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6b635b, roughness: 0.95 });

  if (type === 'campfire') {
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15, 0), stoneMat);
      stone.position.set(Math.cos(ang) * 0.48, 0.09, Math.sin(ang) * 0.48);
      stone.scale.set(1.1, 0.65, 1.0);
      group.add(stone);
    }
    for (let j = 0; j < 4; j++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.78, 6), woodMat);
      log.position.y = 0.14;
      log.rotation.z = Math.PI / 2 - 0.3;
      log.rotation.y = (j / 4) * Math.PI;
      group.add(log);
    }
    const flameGroup = new THREE.Group();
    flameGroup.position.y = 0.2;
    const outerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.64, 7),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85 }),
    );
    outerFlame.position.y = 0.28;
    const innerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.42, 7),
      new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    );
    innerFlame.position.y = 0.22;
    flameGroup.add(outerFlame, innerFlame);
    group.add(flameGroup);

    const fireLight = new THREE.PointLight(0xff8c32, 3.6, 17, 1.6);
    fireLight.position.set(0, 0.75, 0);
    group.add(fireLight);

    return { group, fireLight, flameGroup };
  }

  if (type === 'water_collector') {
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.65, 6), woodMat);
      leg.position.set(Math.cos(ang) * 0.45, 0.8, Math.sin(ang) * 0.45);
      leg.rotation.z = Math.cos(ang) * 0.26;
      leg.rotation.x = -Math.sin(ang) * 0.26;
      group.add(leg);
    }
    const tarpMat = new THREE.MeshStandardMaterial({
      map: textures.tacticalCloth,
      color: 0x3b82a6,
      roughness: 0.75,
      side: THREE.DoubleSide,
    });
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.14, 0.42, 12, 1, true), tarpMat);
    dish.position.y = 1.42;
    const jug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.26, 0.48, 10),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.2 }),
    );
    jug.position.y = 0.24;
    group.add(dish, jug);
    return { group };
  }

  const clothMat = new THREE.MeshStandardMaterial({
    map: textures.tacticalCloth,
    color: 0x7a6953,
    roughness: 0.88,
  });
  for (const sx of [-1.05, 1.05]) {
    const frontPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.85, 6), woodMat);
    frontPost.position.set(sx, 0.92, 0.85);
    const backPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.25, 6), woodMat);
    backPost.position.set(sx, 0.62, -0.85);
    group.add(frontPost, backPost);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 2.2), metalMat);
  roof.position.set(0, 1.58, 0);
  roof.rotation.x = 0.28;
  const mat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 1.75), clothMat);
  mat.position.set(0, 0.06, -0.05);
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.2 }),
  );
  lantern.position.set(0.85, 1.45, 0.65);
  const lanternLight = new THREE.PointLight(0xfbbf24, 1.5, 9, 1.8);
  lanternLight.position.set(0.85, 1.38, 0.65);
  group.add(roof, mat, lantern, lanternLight);

  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return { group };
}

function buildTownVendorStall(vendorType: TownVendorType, textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.charredWood, roughness: 0.88 });

  if (vendorType === 'vault') {
    // Royal Town Vault Chest on Stone Pedestal
    const stoneMat = new THREE.MeshStandardMaterial({ map: textures.weatheredConcrete, roughness: 0.82 });
    const chestWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3317, roughness: 0.62 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0x92400e,
      emissiveIntensity: 0.45,
      metalness: 0.88,
      roughness: 0.2,
    });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.36, 1.5), stoneMat);
    plinth.position.y = 0.18;
    const chestBody = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.72, 0.92), chestWoodMat);
    chestBody.position.y = 0.72;
    const chestLid = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.38, 10, 1, false, 0, Math.PI), chestWoodMat);
    chestLid.rotation.z = Math.PI / 2;
    chestLid.position.y = 1.08;
    const lock = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), goldMat);
    lock.position.set(0, 0.86, 0.49);
    const trimL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.76, 0.96), goldMat);
    trimL.position.set(-0.46, 0.72, 0);
    const trimR = trimL.clone();
    trimR.position.x = 0.46;
    const auraOrb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.8 }),
    );
    auraOrb.position.set(0, 1.75, 0);
    g.add(plinth, chestBody, chestLid, lock, trimL, trimR, auraOrb);
    g.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return g;
  }

  const awningColors: Record<Exclude<TownVendorType, 'vault'>, number> = {
    healer: 0x0d9488,
    armorer: 0xb45309,
    skillmaster: 0x4338ca,
  };
  const robeColors: Record<Exclude<TownVendorType, 'vault'>, number> = {
    healer: 0x115e59,
    armorer: 0x44403c,
    skillmaster: 0x312e81,
  };

  const awningMat = new THREE.MeshStandardMaterial({
    map: textures.tacticalCloth,
    color: awningColors[vendorType],
    roughness: 0.78,
  });

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.95, 0.9), woodMat);
  counter.position.set(0, 0.475, 0.4);
  g.add(counter);

  for (const px of [-1.15, 1.15]) {
    for (const pz of [-0.6, 0.7]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.5, 6), woodMat);
      post.position.set(px, 1.25, pz);
      g.add(post);
    }
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 1.8), awningMat);
  roof.position.set(0, 2.52, 0.05);
  roof.rotation.x = 0.14;
  g.add(roof);

  const lanternMat = new THREE.MeshStandardMaterial({
    color: awningColors[vendorType],
    emissive: awningColors[vendorType],
    emissiveIntensity: 1.5,
  });
  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), lanternMat);
  lantern.position.set(0, 2.2, 0.95);
  g.add(lantern);

  const npcMat = new THREE.MeshStandardMaterial({ color: robeColors[vendorType], roughness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd4a482, roughness: 0.75 });
  const npcBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.15, 10), npcMat);
  npcBody.position.set(0, 0.85, -0.25);
  const npcHead = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), skinMat);
  npcHead.position.set(0, 1.58, -0.25);
  const npcHat = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.26, 8), awningMat);
  npcHat.position.set(0, 1.76, -0.25);
  g.add(npcBody, npcHead, npcHat);

  g.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

function createPortalArch(
  parent: THREE.Group,
  x: number,
  z: number,
  mapId: MapId,
  colorHex: number,
  textures: ProceduralTextureSet,
): THREE.Mesh {
  const g = new THREE.Group();
  g.position.set(x, groundHeightAt(x, z, mapId), z);

  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.weatheredConcrete,
    roughness: 0.85,
  });
  for (const side of [-1.45, 1.45]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.0, 0.65), stoneMat);
    pillar.position.set(side, 2.0, 0);
    pillar.castShadow = true;
    g.add(pillar);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.55, 0.8), stoneMat);
  lintel.position.set(0, 4.1, 0);
  g.add(lintel);

  const ringMesh = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.11, 8, 24),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 1.9,
    }),
  );
  ringMesh.position.set(0, 2.05, 0);
  g.add(ringMesh);

  const coreDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.08, 24),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    }),
  );
  coreDisc.position.set(0, 2.05, 0);
  g.add(coreDisc);

  const pLight = new THREE.PointLight(colorHex, 2.5, 16, 1.6);
  pLight.position.set(0, 2.2, 0.4);
  g.add(pLight);

  parent.add(g);
  return ringMesh;
}

export function buildMapWorld(
  mapId: MapId,
  textures: ProceduralTextureSet,
): {
  worldGroup: THREE.Group;
  colliders: WorldCollider[];
  vendors: TownVendorAnchor[];
  portals: PortalAnchor[];
  beaconCoreMat?: THREE.MeshStandardMaterial;
  beaconLight?: THREE.PointLight;
} {
  const worldGroup = new THREE.Group();
  const colliders: WorldCollider[] = [];
  const vendors: TownVendorAnchor[] = [];
  const portals: PortalAnchor[] = [];
  let beaconCoreMat: THREE.MeshStandardMaterial | undefined;
  let beaconLight: THREE.PointLight | undefined;

  worldGroup.add(buildWastelandTerrain(textures, mapId));

  const concreteMat = new THREE.MeshStandardMaterial({
    map: textures.weatheredConcrete,
    roughness: 0.92,
    metalness: 0.04,
  });
  const rustMat = new THREE.MeshStandardMaterial({
    map: textures.rustedMetal,
    roughness: 0.72,
    metalness: 0.56,
  });

  if (mapId === 'yermo') {
    const tx = TOWN_POS.x;
    const tz = TOWN_POS.z;
    const ty = groundHeightAt(tx, tz, 'yermo');
    const townGroup = new THREE.Group();
    townGroup.position.set(tx, ty, tz);

    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(12.2, 12.6, 0.16, 24), concreteMat);
    plaza.position.y = 0.04;
    plaza.receiveShadow = true;
    townGroup.add(plaza);

    const wallCount = 12;
    for (let i = 0; i < wallCount; i++) {
      if (i === 0 || i === 1 || i === 9) continue;
      const ang = (i / wallCount) * Math.PI * 2;
      const wx = Math.cos(ang) * 12.2;
      const wz = Math.sin(ang) * 12.2;

      const seg = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 0.9), concreteMat);
      seg.position.set(wx, 1.6, wz);
      seg.rotation.y = -ang + Math.PI / 2;
      seg.castShadow = true;
      seg.receiveShadow = true;
      townGroup.add(seg);

      const battlement = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.35, 1.05), rustMat);
      battlement.position.set(wx, 3.25, wz);
      battlement.rotation.y = -ang + Math.PI / 2;
      townGroup.add(battlement);

      colliders.push({ x: tx + wx, z: tz + wz, radius: 2.3 });
    }

    for (const gz of [-3.4, 3.4]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 4.4, 0.9), concreteMat);
      pillar.position.set(11.8, 2.2, gz);
      const brazier = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.6 }),
      );
      brazier.position.set(11.8, 4.65, gz);
      townGroup.add(pillar, brazier);
    }
    const gateLight = new THREE.PointLight(0xffaa44, 3.2, 26, 1.4);
    gateLight.position.set(tx + 4, ty + 6, tz);
    worldGroup.add(gateLight);

    const vendorSpecs: {
      type: TownVendorType;
      name: string;
      subtitle: string;
      lx: number;
      lz: number;
      rot: number;
      radius: number;
    }[] = [
      {
        type: 'healer',
        name: 'Boticario de WarCity',
        subtitle: 'Curas, Pergaminos y Venta de Botín',
        lx: -5.2,
        lz: -5.4,
        rot: 0.45,
        radius: 1.3,
      },
      {
        type: 'armorer',
        name: 'Herrero de WarCity',
        subtitle: 'Forja con Hierro/Metal, Picos y Armas',
        lx: 0.4,
        lz: -6.8,
        rot: 0,
        radius: 1.3,
      },
      {
        type: 'skillmaster',
        name: 'Maestro de Libros',
        subtitle: 'Libros de Habilidades y Pergaminos',
        lx: 5.8,
        lz: -4.8,
        rot: -0.5,
        radius: 1.3,
      },
      {
        type: 'vault',
        name: 'Baúl Real de WarCity',
        subtitle: 'Armaduras y Armas Nv. 10–400 Listas',
        lx: -4.8,
        lz: 4.2,
        rot: 0.35,
        radius: 1.1,
      },
    ];

    vendorSpecs.forEach((v) => {
      const stall = buildTownVendorStall(v.type, textures);
      stall.position.set(v.lx, 0.1, v.lz);
      stall.rotation.y = v.rot;
      townGroup.add(stall);
      colliders.push({ x: tx + v.lx, z: tz + v.lz, radius: v.radius });
      vendors.push({
        vendorType: v.type,
        name: v.name,
        subtitle: v.subtitle,
        x: tx + v.lx,
        z: tz + v.lz,
      });
    });

    worldGroup.add(townGroup);

    [
      [-26, -26 * 0.45 - 8, 0.2],
      [-4, -4 * 0.45 - 8, -0.15],
      [22, 22 * 0.45 - 8, 0.35],
      [48, 48 * 0.45 - 8, -0.25],
    ].forEach(([px, pz, tilt], idx) => {
      const y = groundHeightAt(px, pz, 'yermo');
      const pier = new THREE.Group();
      pier.position.set(px, y, pz);
      pier.rotation.y = Math.atan2(0.45, 1) + tilt * 0.25;
      const column = new THREE.Mesh(new THREE.BoxGeometry(2.2, 5.4, 2.2), concreteMat);
      column.position.y = 2.6;
      pier.add(column);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.85, 2.4), concreteMat);
      cap.position.y = 5.2;
      pier.add(cap);
      if (idx % 2 === 0) {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.55, 8.8), concreteMat);
        slab.position.set(0, 2.8, 3.6);
        slab.rotation.x = 0.52;
        pier.add(slab);
      }
      worldGroup.add(pier);
      colliders.push({ x: px, z: pz, radius: 1.9 });
    });

    const bx = BEACON_POS.x;
    const bz = BEACON_POS.z;
    const beaconY = groundHeightAt(bx, bz, 'yermo');
    const tower = new THREE.Group();
    tower.position.set(bx, beaconY, bz);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.8, 4.4), concreteMat);
    plinth.position.y = 0.4;
    tower.add(plinth);
    for (const [lx, lz] of [
      [-1.4, -1.4],
      [1.4, -1.4],
      [-1.4, 1.4],
      [1.4, 1.4],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 13.5, 6), rustMat);
      leg.position.set(lx * 0.68, 7.1, lz * 0.68);
      leg.rotation.z = lx * 0.065;
      leg.rotation.x = -lz * 0.065;
      tower.add(leg);
    }
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 3.2, 8), rustMat);
    mast.position.y = 14.2;
    tower.add(mast);
    beaconCoreMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xb91c1c,
      emissiveIntensity: 1.4,
      roughness: 0.25,
    });
    const beaconOrb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 12), beaconCoreMat);
    beaconOrb.position.y = 15.8;
    tower.add(beaconOrb);
    beaconLight = new THREE.PointLight(0xef4444, 1.2, 24, 1.6);
    beaconLight.position.set(bx, beaconY + 15.8, bz);
    worldGroup.add(tower, beaconLight);
    colliders.push({ x: bx, z: bz, radius: 2.3 });

    const p1Ring = createPortalArch(worldGroup, 32, 16, 'yermo', 0xef4444, textures);
    portals.push({
      id: 'portal_crimson',
      label: 'Portal: Cañón Carmesí',
      sublabel: 'Viajar a Mapa Nv. 20–50',
      targetMap: 'ruinas_rojas',
      x: 32,
      z: 16,
      colorHex: '#ef4444',
      ringMesh: p1Ring,
    });

    const p2Ring = createPortalArch(worldGroup, -36, -24, 'yermo', 0x38bdf8, textures);
    portals.push({
      id: 'portal_frost',
      label: 'Portal: Fortaleza Glacial',
      sublabel: 'Viajar a Mapa Nv. 100–400',
      targetMap: 'abismo_helado',
      x: -36,
      z: -24,
      colorHex: '#38bdf8',
      ringMesh: p2Ring,
    });

    // 4 Elemental Kingdom Landmarks (Fuego, Agua, Tierra, Aire)
    (['fuego', 'agua', 'aire'] as KingdomId[]).forEach((kId) => {
      const kDef = KINGDOMS[kId];
      const kx = kDef.spawnX;
      const kz = kDef.spawnZ;
      const ky = groundHeightAt(kx, kz, 'yermo');
      const kGroup = new THREE.Group();
      kGroup.position.set(kx, ky, kz);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 0.45, 8), concreteMat);
      base.position.y = 0.22;
      const obelisk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.68, 4.6, 6),
        concreteMat,
      );
      obelisk.position.y = 2.6;
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.62, 0),
        new THREE.MeshStandardMaterial({
          color: kDef.auraHex,
          emissive: kDef.auraHex,
          emissiveIntensity: 1.8,
          roughness: 0.2,
          metalness: 0.5,
        }),
      );
      crystal.position.y = 5.4;
      const halo = new THREE.Mesh(
        new THREE.RingGeometry(3.2, 3.6, 24),
        new THREE.MeshBasicMaterial({
          color: kDef.auraHex,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
        }),
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.14;
      const kLight = new THREE.PointLight(kDef.auraHex, 2.2, 16, 1.6);
      kLight.position.y = 5.4;
      kGroup.add(base, obelisk, crystal, halo, kLight);
      worldGroup.add(kGroup);
      colliders.push({ x: kx, z: kz, radius: 1.6 });
    });
  } else if (mapId === 'ruinas_rojas') {
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xdc2626,
      emissiveIntensity: 1.2,
      roughness: 0.25,
    });
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const ox = Math.cos(ang) * 28;
      const oz = Math.sin(ang) * 28;
      const obelisk = new THREE.Group();
      obelisk.position.set(ox, groundHeightAt(ox, oz, mapId), oz);
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.4, 7.5, 6), concreteMat);
      stone.position.y = 3.7;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), crystalMat);
      shard.position.y = 8.1;
      obelisk.add(stone, shard);
      worldGroup.add(obelisk);
      colliders.push({ x: ox, z: oz, radius: 1.7 });
    }

    const pHome = createPortalArch(worldGroup, 0, -14, 'ruinas_rojas', 0x10b981, textures);
    portals.push({
      id: 'portal_yermo',
      label: 'Portal: Ciudad WarCity',
      sublabel: 'Volver a WarCity',
      targetMap: 'yermo',
      x: 0,
      z: -14,
      colorHex: '#10b981',
      ringMesh: pHome,
    });

    const pFrost = createPortalArch(worldGroup, 36, -18, 'ruinas_rojas', 0x38bdf8, textures);
    portals.push({
      id: 'portal_frost_2',
      label: 'Portal: Fortaleza Glacial',
      sublabel: 'Avanzar a Mapa Nv. 100–400',
      targetMap: 'abismo_helado',
      x: 36,
      z: -18,
      colorHex: '#38bdf8',
      ringMesh: pFrost,
    });
  } else {
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      roughness: 0.18,
      metalness: 0.35,
    });
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      const ix = Math.cos(ang) * 32;
      const iz = Math.sin(ang) * 32;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(1.6, 9.5, 5), iceMat);
      spire.position.set(ix, groundHeightAt(ix, iz, mapId) + 4.4, iz);
      worldGroup.add(spire);
      colliders.push({ x: ix, z: iz, radius: 1.6 });
    }

    const pHome = createPortalArch(worldGroup, 0, 14, 'abismo_helado', 0x10b981, textures);
    portals.push({
      id: 'portal_yermo_3',
      label: 'Portal: Ciudad WarCity',
      sublabel: 'Volver a WarCity',
      targetMap: 'yermo',
      x: 0,
      z: 14,
      colorHex: '#10b981',
      ringMesh: pHome,
    });
  }

  const rockCount = 280;
  const rockGeo = new THREE.DodecahedronGeometry(0.65, 0);
  const rockMat = new THREE.MeshStandardMaterial({
    map: textures.weatheredConcrete,
    roughness: 0.94,
    metalness: 0.05,
  });
  const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rockMesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let seed = mapId === 'yermo' ? 1337 : mapId === 'ruinas_rojas' ? 4099 : 8831;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < rockCount; i++) {
    let x = 0;
    let z = 0;
    for (let tries = 0; tries < 5; tries++) {
      const angle = rand() * Math.PI * 2;
      const rad = 8 + Math.pow(rand(), 0.78) * 110;
      x = Math.cos(angle) * rad;
      z = Math.sin(angle) * rad;
      if (mapId !== 'yermo' || Math.hypot(x - TOWN_POS.x, z - TOWN_POS.z) > 16) break;
    }
    const y = groundHeightAt(x, z, mapId);
    const s = 0.45 + rand() * 1.9;
    dummy.position.set(x, y + s * 0.25, z);
    dummy.rotation.set(rand() * 2, rand() * Math.PI * 2, rand() * 2);
    dummy.scale.set(s * (0.9 + rand() * 0.4), s * (0.55 + rand() * 0.45), s * (0.9 + rand() * 0.4));
    dummy.updateMatrix();
    rockMesh.setMatrixAt(i, dummy.matrix);

    const shade = 0.55 + rand() * 0.35;
    if (mapId === 'ruinas_rojas') color.setRGB(shade * 1.15, shade * 0.6, shade * 0.55);
    else if (mapId === 'abismo_helado') color.setRGB(shade * 0.85, shade * 1.0, shade * 1.15);
    else color.setRGB(shade * 1.05, shade * 0.93, shade * 0.8);
    rockMesh.setColorAt(i, color);
  }
  rockMesh.instanceMatrix.needsUpdate = true;
  if (rockMesh.instanceColor) rockMesh.instanceColor.needsUpdate = true;
  rockMesh.computeBoundingSphere();
  worldGroup.add(rockMesh);

  return { worldGroup, colliders, vendors, portals, beaconCoreMat, beaconLight };
}
