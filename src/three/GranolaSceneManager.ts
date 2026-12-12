import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { INGREDIENTS, IngredientSpec, MixSelection } from '../data/ingredients';
import { soundEffects } from '../audio/soundEffects';
import {
  createCeramicBowl,
  createHolaGranolaBag,
  createIngredientStation,
  createPieceAsset,
  createSharedTextures,
  createTableAndSunlitRoom,
  HolaBagHandle,
  IngredientStationHandle,
  SharedMaterials,
} from './models';

export type CheckoutStage = 'idle' | 'mixing' | 'entering' | 'pouring' | 'sealing' | 'placed';

export interface HoveredIngredientInfo {
  spec: IngredientSpec;
  screenX: number;
  screenY: number;
  bowlScreenX: number;
  bowlScreenY: number;
}

interface FallingPiece {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  radius: number;
  ingredientId: string;
  isTransientHoney?: boolean;
  landed: boolean;
}

interface TableSpillPiece {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  radius: number;
  ingredientId: string;
  isHoney: boolean;
  isBlueberry: boolean;
  isLargePickable: boolean;
  landed: boolean;
  settled: boolean;
}

interface PourStreamPiece {
  mesh: THREE.Mesh;
  t: number;
  duration: number;
  startPos: THREE.Vector3;
  ctrlPos: THREE.Vector3;
  endPos: THREE.Vector3;
  rotVel: THREE.Vector3;
}

interface HoneyRibbonState {
  mesh: THREE.Mesh;
  age: number;
  duration: number;
}

interface SettledEntry {
  mesh: THREE.Mesh;
  ingredientId: string;
  radius: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _localGrav = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _rollAxis = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _quatInv = new THREE.Quaternion();
const _stirHeadLocal = new THREE.Vector3();

// Exact interior ceramic bowl profile points (r, y) matching LatheGeometry in models.ts
const BOWL_INNER_CURVE: [number, number][] = [
  [0.0, 0.025],
  [0.065, 0.028],
  [0.152, 0.048],
  [0.228, 0.102],
  [0.272, 0.175],
  [0.288, 0.258],
];

const LARGE_PICKABLE_IDS = new Set([
  'strawberry',
  'chocolate',
  'nuts',
  'blueberry',
  'coconut',
]);

function bowlFloorYAt(r: number): number {
  const cr = Math.max(0, r);
  for (let i = 0; i < BOWL_INNER_CURVE.length - 1; i++) {
    const [r0, y0] = BOWL_INNER_CURVE[i];
    const [r1, y1] = BOWL_INNER_CURVE[i + 1];
    if (cr <= r1) {
      const t = (cr - r0) / (r1 - r0);
      return THREE.MathUtils.lerp(y0, y1, t);
    }
  }
  return 0.258;
}

function bowlInnerRadiusAt(y: number): number {
  const cy = THREE.MathUtils.clamp(y, 0.025, 0.258);
  for (let i = 0; i < BOWL_INNER_CURVE.length - 1; i++) {
    const [r0, y0] = BOWL_INNER_CURVE[i];
    const [r1, y1] = BOWL_INNER_CURVE[i + 1];
    if (cy <= y1) {
      const t = (cy - y0) / (y1 - y0);
      return THREE.MathUtils.lerp(r0, r1, t);
    }
  }
  return 0.288;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class GranolaSceneManager {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;

  private sharedTex!: SharedMaterials;
  private stations: IngredientStationHandle[] = [];
  private hitMeshes: THREE.Object3D[] = [];
  private bowlGroup!: THREE.Group;
  private honeyPoolMesh!: THREE.Mesh;
  private settledPiecesGroup!: THREE.Group;
  private spoonGroup!: THREE.Group;
  private spoonRestPos!: THREE.Vector3;
  private spoonRestRot!: THREE.Euler;
  private mugGroup!: THREE.Group;
  private mugRestPos!: THREE.Vector3;
  private mugRestRot!: THREE.Euler;
  private coffeeTop!: THREE.Mesh;
  private bagHandle!: HolaBagHandle;
  private dustPoints!: THREE.Points;

  private pieceAssets = new Map<
    string,
    { geometry: THREE.BufferGeometry; material: THREE.Material; boundingRadius: number }
  >();

  private fallingPieces: FallingPiece[] = [];
  private spillPieces: TableSpillPiece[] = [];
  private pourPieces: PourStreamPiece[] = [];
  private honeyRibbons: HoneyRibbonState[] = [];
  private settledPool: SettledEntry[] = [];

  // Camera & Seated POV
  private pointerNdc = new THREE.Vector2(0, 0);
  private smoothLook = new THREE.Vector2(0, 0);
  private gyroTarget = new THREE.Vector2(0, 0);
  private gyroSmooth = new THREE.Vector2(0, 0);
  private gyroEnabled = false;
  private gyroBaseBeta: number | null = null;
  private gyroBaseGamma: number | null = null;

  private currentCamPos = new THREE.Vector3(0, 1.24, 1.44);
  private currentLookAt = new THREE.Vector3(0, 0.08, -0.10);
  private viewportAspect = 1.6;

  // Bowl Close-Up Inspect & Inertia Tracking
  private bowlInspecting = false;
  private targetBowlPos = new THREE.Vector3(0, 0.016, 0);
  private targetBowlRot = new THREE.Euler(0, 0, 0);
  private prevBowlPos = new THREE.Vector3(0, 0.016, 0);
  private bowlAccelKick = new THREE.Vector3();

  // Coffee Mug Sip Animation
  private coffeeSipping = false;
  private coffeeSipTimer = 0;
  private coffeeLevel = 1.0;

  // Raycasting
  private raycaster = new THREE.Raycaster();
  private hoveredId: string | null = null;
  private hoveredSpill: TableSpillPiece | null = null;
  private lastRaycastTime = 0;
  private pointerDownPos = new THREE.Vector2();
  private isTouchDragging = false;
  private lastTouchPos = new THREE.Vector2();

  // Checkout & Bag Flip / Closeness
  private checkoutStage: CheckoutStage = 'idle';
  private checkoutTimer = 0;
  private mixSelection: MixSelection = {};
  private pourSpawned = false;
  private bagFlipped = false;
  private bagFocusClose = false;
  private bagTargetRotY = 0.34;
  private lastPackMeta = {
    accentColor: '#D93829',
    blendTitle: 'THE\nCLASSIC',
    netWeightLabel: 'NET WT 0g',
    customerName: '',
    ingredientsLine: 'Slow-Roasted Oats',
    nutritionLine: '0 kcal · 0g protein',
  };

  // Callbacks
  public onHoverChange?: (info: HoveredIngredientInfo | null) => void;
  public onIngredientClick?: (ingredientId: string, isMobileTap: boolean) => void;
  public onMobileIngredientTap?: (info: HoveredIngredientInfo) => void;
  public onBowlInspectChange?: (inspecting: boolean) => void;
  public onBagFlipChange?: (flipped: boolean) => void;
  public onBagNameClick?: (screenX: number, screenY: number) => void;
  public onCheckoutStageChange?: (stage: CheckoutStage) => void;
  public onContextLostChange?: (lost: boolean) => void;

  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private elapsed = 0;

  constructor(container: HTMLElement) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.viewportAspect = width / Math.max(height, 1);

    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.scene = new THREE.Scene();
    const horizonColor = new THREE.Color('#EFE3D0');
    this.scene.background = horizonColor;
    this.scene.fog = new THREE.FogExp2(horizonColor.getHex(), 0.075);

    this.camera = new THREE.PerspectiveCamera(
      this.computeResponsiveFov(this.viewportAspect),
      this.viewportAspect,
      0.08,
      30
    );
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);

    this.raycaster.layers.set(1);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.72;
    pmremGenerator.dispose();

    this.setupLighting();
    this.buildSceneObjects();
    this.bindEvents();
    this.tryAutoBindGyro();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.startLoop();
  }

  private computeResponsiveFov(aspect: number): number {
    if (aspect < 0.9) {
      const t = THREE.MathUtils.clamp((aspect - 0.45) / 0.45, 0, 1);
      return THREE.MathUtils.lerp(56, 42, t);
    }
    return 42;
  }

  private setupLighting() {
    const hemiLight = new THREE.HemisphereLight('#E4EFFA', '#B28154', 0.92);
    hemiLight.position.set(0, 4, 0);
    this.scene.add(hemiLight);

    const sunKey = new THREE.DirectionalLight('#FFE0AB', 2.65);
    sunKey.position.set(-3.8, 2.45, -0.18);
    sunKey.target.position.set(0.05, 0, 0.04);
    this.scene.add(sunKey.target);
    sunKey.castShadow = true;
    sunKey.shadow.mapSize.width = 2048;
    sunKey.shadow.mapSize.height = 2048;
    sunKey.shadow.camera.near = 0.8;
    sunKey.shadow.camera.far = 9.5;
    const d = 1.55;
    sunKey.shadow.camera.left = -d;
    sunKey.shadow.camera.right = d;
    sunKey.shadow.camera.top = d;
    sunKey.shadow.camera.bottom = -d;
    sunKey.shadow.radius = 2.6;
    sunKey.shadow.bias = -0.0003;
    sunKey.shadow.normalBias = 0.015;
    this.scene.add(sunKey);

    const bounceLight = new THREE.DirectionalLight('#FFF0D8', 0.82);
    bounceLight.position.set(2.4, 1.85, 2.0);
    this.scene.add(bounceLight);

    const rimLight = new THREE.DirectionalLight('#FFF6E8', 0.56);
    rimLight.position.set(1.5, 1.65, -2.2);
    this.scene.add(rimLight);
  }

  private buildSceneObjects() {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.sharedTex = createSharedTextures(maxAniso);

    const roomBuilt = createTableAndSunlitRoom(this.sharedTex, this.isSoftwareGl);
    this.scene.add(roomBuilt.roomGroup);
    this.dustPoints = roomBuilt.dustPoints;
    this.spoonGroup = roomBuilt.spoonGroup;
    this.spoonRestPos = roomBuilt.spoonRestPos;
    this.spoonRestRot = roomBuilt.spoonRestRot;
    this.mugGroup = roomBuilt.mugGroup;
    this.mugRestPos = roomBuilt.mugRestPos;
    this.mugRestRot = roomBuilt.mugRestRot;
    this.coffeeTop = roomBuilt.coffeeTop;
    this.hitMeshes.push(roomBuilt.mugHitProxy);

    const bowlBuilt = createCeramicBowl(this.sharedTex);
    this.bowlGroup = bowlBuilt.bowlGroup;
    this.honeyPoolMesh = bowlBuilt.honeyPoolMesh;
    this.settledPiecesGroup = bowlBuilt.settledPiecesGroup;
    this.scene.add(bowlBuilt.coasterGroup);
    this.scene.add(this.bowlGroup);
    this.hitMeshes.push(bowlBuilt.bowlHitProxy);

    // 8 Ingredient Stations in a clear semicircle facing the seated user
    const count = INGREDIENTS.length;
    for (let i = 0; i < count; i++) {
      const spec = INGREDIENTS[i];
      const t = i / (count - 1);
      const theta = THREE.MathUtils.lerp(-Math.PI * 0.68, Math.PI * 0.68, t);
      const radius = 0.78 + (i % 2 === 0 ? 0.0 : 0.06);
      const x = Math.sin(theta) * radius;
      const z = -Math.cos(theta) * radius + 0.02;

      const station = createIngredientStation(
        spec,
        new THREE.Vector3(x, 0, z),
        this.sharedTex,
        this.isSoftwareGl
      );
      this.scene.add(station.rootGroup);
      this.stations.push(station);
      this.hitMeshes.push(station.hitProxy);

      const asset = createPieceAsset(
        spec.pieceShape,
        spec.primaryColor,
        spec.secondaryColor,
        this.sharedTex
      );
      this.pieceAssets.set(spec.id, asset);
    }

    this.bagHandle = createHolaGranolaBag(this.sharedTex, maxAniso);
    this.bagHandle.bagGroup.position.set(0.56, 0, -0.04);
    this.bagHandle.bagGroup.visible = false;
    this.bagHandle.bagHitProxy.visible = false;
    this.bagHandle.bagNameHitProxy.visible = false;
    this.scene.add(this.bagHandle.bagGroup);
    this.hitMeshes.push(this.bagHandle.bagNameHitProxy);
    this.hitMeshes.push(this.bagHandle.bagHitProxy);
  }

  private bindEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('pointerleave', this.handlePointerLeave);
    dom.addEventListener('touchstart', this.handleTouchStart, { passive: true });
    dom.addEventListener('touchmove', this.handleTouchMove, { passive: true });
    window.addEventListener('resize', this.handleResize);
  }

  private tryAutoBindGyro() {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return;
    const DevOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DevOrient?.requestPermission !== 'function') {
      window.addEventListener('deviceorientation', this.handleDeviceOrientation, true);
      this.gyroEnabled = true;
    }
  }

  public needsGyroPermission(): boolean {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return false;
    const DevOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    return !this.gyroEnabled && typeof DevOrient?.requestPermission === 'function';
  }

  public async enableGyro(): Promise<boolean> {
    if (this.gyroEnabled) return true;
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return false;
    const DevOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    try {
      if (typeof DevOrient?.requestPermission === 'function') {
        const res = await DevOrient.requestPermission();
        if (res !== 'granted') return false;
      }
      window.addEventListener('deviceorientation', this.handleDeviceOrientation, true);
      this.gyroEnabled = true;
      return true;
    } catch {
      return false;
    }
  }

  private handleDeviceOrientation = (e: DeviceOrientationEvent) => {
    if (e.gamma === null || e.beta === null) return;
    if (this.gyroBaseGamma === null || this.gyroBaseBeta === null) {
      this.gyroBaseGamma = e.gamma;
      this.gyroBaseBeta = e.beta;
    }
    const dGamma = THREE.MathUtils.clamp((e.gamma - this.gyroBaseGamma) / 28, -1.15, 1.15);
    const dBeta = THREE.MathUtils.clamp((e.beta - this.gyroBaseBeta) / 24, -0.75, 0.75);
    this.gyroTarget.set(dGamma, -dBeta);
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.onContextLostChange?.(true);
  };

  private handleContextRestored = () => {
    this.onContextLostChange?.(false);
  };

  private handleResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.viewportAspect = width / Math.max(height, 1);
    this.camera.aspect = this.viewportAspect;
    this.camera.fov = this.computeResponsiveFov(this.viewportAspect);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private updatePointerNdc(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private resolveActiveHit(hits: THREE.Intersection[]): THREE.Intersection | null {
    for (const hit of hits) {
      const data = hit.object.userData;
      if (data.isBagNameArea) {
        if (this.bagHandle.bagGroup.visible && this.checkoutStage === 'placed' && this.bagFlipped) {
          return hit;
        }
        continue;
      }
      if (data.isMainBag) {
        if (this.bagHandle.bagGroup.visible && this.checkoutStage === 'placed') {
          return hit;
        }
        continue;
      }
      if (data.isMainBowl) {
        if (this.checkoutStage === 'idle') return hit;
        continue;
      }
      if (data.isCoffeeMug) {
        if (this.checkoutStage === 'idle' && !this.bowlInspecting) return hit;
        continue;
      }
      if (data.spillPiece) {
        if (this.checkoutStage === 'idle' && !this.bowlInspecting) return hit;
        continue;
      }
      if (data.ingredientId) {
        if (this.checkoutStage === 'idle' && !this.bowlInspecting) return hit;
        continue;
      }
    }
    return null;
  }

  private handlePointerMove = (e: PointerEvent) => {
    this.updatePointerNdc(e.clientX, e.clientY);

    const now = performance.now();
    if (now - this.lastRaycastTime < 34) return;
    this.lastRaycastTime = now;

    this.performHoverRaycast(e.clientX, e.clientY);
  };

  private handlePointerLeave = () => {
    this.pointerNdc.set(0, 0);
    if (this.hoveredId || this.hoveredSpill) {
      this.hoveredId = null;
      this.hoveredSpill = null;
      this.renderer.domElement.style.cursor = 'default';
      this.onHoverChange?.(null);
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos.set(e.clientX, e.clientY);
    this.updatePointerNdc(e.clientX, e.clientY);
  };

  private handlePointerUp = (e: PointerEvent) => {
    const moved = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y
    );
    if (moved > 12) return;

    this.updatePointerNdc(e.clientX, e.clientY);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitMeshes, false);
    const activeHit = this.resolveActiveHit(hits);

    if (activeHit) {
      const data = activeHit.object.userData;

      // 1. Clicking name signature area on back of placed carton focuses inline handwriting input!
      if (data.isBagNameArea) {
        this.setBagFocusClose(true);
        this.onBagNameClick?.(e.clientX, e.clientY);
        return;
      }

      // 2. Clicking anywhere else on placed Hola Granola carton flips Front / Back!
      if (data.isMainBag) {
        this.flipBag();
        return;
      }

      // 3. Clicking a spilled piece on the table picks it up and tosses it into the bowl!
      if (data.spillPiece) {
        this.pickUpSpillPiece(data.spillPiece as TableSpillPiece);
        return;
      }

      // 4. Clicking the coffee mug triggers a warm coffee sip animation!
      if (data.isCoffeeMug) {
        this.triggerCoffeeSip();
        return;
      }

      // 5. Clicking the ceramic bowl raises/lowers it close to the user's face!
      if (data.isMainBowl) {
        this.toggleBowlInspect();
        return;
      }

      // 6. Clicking an ingredient dish adds it (and shows mobile bottom card if touch/narrow screen)
      if (data.ingredientId) {
        const id = data.ingredientId as string;
        const isMobile =
          e.pointerType === 'touch' ||
          (typeof window !== 'undefined' && window.innerWidth < 768);
        this.onIngredientClick?.(id, isMobile);

        if (isMobile) {
          const station = this.stations.find((s) => s.spec.id === id);
          if (station) {
            this.onMobileIngredientTap?.(this.buildStationHoverInfo(station, e.clientX, e.clientY));
          }
        }
        return;
      }
    } else if (this.bowlInspecting && this.checkoutStage === 'idle') {
      this.setBowlInspecting(false);
    } else if (this.bagFocusClose && this.checkoutStage === 'placed') {
      this.setBagFocusClose(false);
    }
  };

  private handleTouchStart = (e: TouchEvent) => {
    if (e.touches.length === 1) {
      this.isTouchDragging = true;
      this.lastTouchPos.set(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  private handleTouchMove = (e: TouchEvent) => {
    if (!this.isTouchDragging || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - this.lastTouchPos.x;
    const dy = e.touches[0].clientY - this.lastTouchPos.y;
    this.lastTouchPos.set(e.touches[0].clientX, e.touches[0].clientY);

    this.pointerNdc.x = THREE.MathUtils.clamp(this.pointerNdc.x + dx * 0.0042, -1.25, 1.25);
    this.pointerNdc.y = THREE.MathUtils.clamp(this.pointerNdc.y - dy * 0.0036, -1, 1);
  };

  private buildStationHoverInfo(
    station: IngredientStationHandle,
    fallbackX: number,
    fallbackY: number
  ): HoveredIngredientInfo {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _vec3A.copy(station.basePosition);
    _vec3A.y += 0.1;
    _vec3A.project(this.camera);
    const sx = rect.left + ((_vec3A.x + 1) / 2) * rect.width;
    const sy = rect.top + ((-_vec3A.y + 1) / 2) * rect.height;

    _vec3B.set(0, 0.12, 0);
    _vec3B.project(this.camera);
    const bx = rect.left + ((_vec3B.x + 1) / 2) * rect.width;
    const by = rect.top + ((-_vec3B.y + 1) / 2) * rect.height;

    return {
      spec: station.spec,
      screenX: Number.isFinite(sx) ? sx : fallbackX,
      screenY: Number.isFinite(sy) ? sy : fallbackY,
      bowlScreenX: Number.isFinite(bx) ? bx : rect.width / 2,
      bowlScreenY: Number.isFinite(by) ? by : rect.height / 2,
    };
  }

  private performHoverRaycast(clientX: number, clientY: number) {
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitMeshes, false);
    const activeHit = this.resolveActiveHit(hits);

    if (activeHit) {
      const data = activeHit.object.userData;
      if (
        data.isMainBowl ||
        data.isMainBag ||
        data.isBagNameArea ||
        data.isCoffeeMug ||
        data.spillPiece
      ) {
        if (this.hoveredId !== null) {
          this.hoveredId = null;
          this.onHoverChange?.(null);
        }
        this.hoveredSpill = (data.spillPiece as TableSpillPiece) || null;
        this.renderer.domElement.style.cursor = 'pointer';
        return;
      }

      const id = data.ingredientId as string;
      const station = this.stations.find((s) => s.spec.id === id);
      if (station) {
        this.hoveredId = id;
        this.hoveredSpill = null;
        this.renderer.domElement.style.cursor = 'pointer';
        this.onHoverChange?.(this.buildStationHoverInfo(station, clientX, clientY));
        return;
      }
    }

    if (this.hoveredId !== null || this.hoveredSpill !== null) {
      this.hoveredId = null;
      this.hoveredSpill = null;
      this.onHoverChange?.(null);
    }
    this.renderer.domElement.style.cursor = 'default';
  }

  public setBowlInspecting(inspect: boolean) {
    this.bowlInspecting = inspect;
    if (inspect) {
      this.hoveredId = null;
      this.onHoverChange?.(null);
    }
    this.onBowlInspectChange?.(inspect);
  }

  public toggleBowlInspect() {
    this.setBowlInspecting(!this.bowlInspecting);
  }

  public setBagFlipped(flipped: boolean) {
    this.bagFlipped = flipped;
    this.bagTargetRotY = flipped ? 0.14 + Math.PI : 0.22;
    this.bagHandle.bagNameHitProxy.visible =
      this.bagHandle.bagGroup.visible && this.checkoutStage === 'placed' && flipped;
    this.onBagFlipChange?.(flipped);
  }

  public flipBag() {
    this.setBagFlipped(!this.bagFlipped);
  }

  public setBagFocusClose(focused: boolean) {
    this.bagFocusClose = focused;
    if (focused && !this.bagFlipped) {
      this.setBagFlipped(true);
    }
  }

  public getBagNameScreenPosition(): { x: number; y: number } {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.bagHandle.bagNameHitProxy.getWorldPosition(_vec3A);
    _vec3A.project(this.camera);
    return {
      x: rect.left + ((_vec3A.x + 1) / 2) * rect.width,
      y: rect.top + ((-_vec3A.y + 1) / 2) * rect.height,
    };
  }

  public updateBagLiveLabels(customerName: string) {
    this.lastPackMeta = {
      ...this.lastPackMeta,
      customerName,
    };
    this.bagHandle.updatePackaging(this.lastPackMeta);
  }

  public triggerCoffeeSip() {
    if (this.coffeeSipping || this.checkoutStage !== 'idle') return;
    this.coffeeSipping = true;
    this.coffeeSipTimer = 0;
    soundEffects.playCoffeeSip();
  }

  private computeSettleHeightAt(
    x: number,
    z: number,
    radius: number
  ): { x: number; y: number; z: number } {
    let sx = x;
    let sz = z;
    let r = Math.hypot(sx, sz);

    let pileY = bowlFloorYAt(r) + radius * 0.65;
    for (const entry of this.settledPool) {
      const dist = Math.hypot(sx - entry.x, sz - entry.z);
      if (dist < radius + entry.radius) {
        const stackedY = entry.y + entry.radius * 0.72 + radius * 0.65;
        if (stackedY > pileY) {
          pileY = stackedY;
        }
      }
    }

    pileY = Math.min(pileY, 0.215);
    const maxRAtY = Math.max(0.015, bowlInnerRadiusAt(pileY) - radius - 0.014);
    if (r > maxRAtY) {
      const scale = maxRAtY / r;
      sx *= scale;
      sz *= scale;
      r = maxRAtY;
      pileY = Math.max(pileY, bowlFloorYAt(r) + radius * 0.65);
    }

    return { x: sx, y: pileY, z: sz };
  }

  private pickUpSpillPiece(sp: TableSpillPiece) {
    // Remove from spill tracking & hitMeshes
    const sIdx = this.spillPieces.indexOf(sp);
    if (sIdx !== -1) this.spillPieces.splice(sIdx, 1);
    const hIdx = this.hitMeshes.indexOf(sp.mesh);
    if (hIdx !== -1) this.hitMeshes.splice(hIdx, 1);
    delete sp.mesh.userData.spillPiece;
    sp.mesh.layers.set(0);

    this.hoveredSpill = null;
    this.renderer.domElement.style.cursor = 'default';
    soundEffects.playDrop('chunk');

    // Launch piece cleanly in an arc up and into the ceramic bowl!
    const px = sp.mesh.position.x;
    const pz = sp.mesh.position.z;
    const targetX = (Math.random() - 0.5) * 0.08;
    const targetZ = (Math.random() - 0.5) * 0.08;
    const flightTime = 0.48;
    this.fallingPieces.push({
      mesh: sp.mesh,
      vel: new THREE.Vector3(
        (targetX - px) / flightTime,
        1.48,
        (targetZ - pz) / flightTime
      ),
      rotVel: new THREE.Vector3(
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10
      ),
      radius: sp.radius,
      ingredientId: sp.ingredientId,
      landed: false,
    });
  }

  /**
   * Drops 3D pieces into the ceramic bowl.
   * - Honey flows as a pure liquid drizzle into the translucent honey pool (zero chunks!).
   * - Oats drop crisp visible toasted golden clusters.
   * - Spilling onto the table has only a 5% chance per drop; large spilled pieces are clickable to pick back up!
   */
  public dropIngredient(ingredientId: string) {
    const spec = INGREDIENTS.find((i) => i.id === ingredientId);
    const asset = this.pieceAssets.get(ingredientId);
    if (!spec || !asset) return;

    if (spec.pieceShape === 'honeyDrop') {
      soundEffects.playDrop('honey');

      // Glossy continuous golden honey drizzle stream
      const ribbonGeo = new THREE.CylinderGeometry(0.0045, 0.0022, 0.5, 14);
      const ribbonMat = new THREE.MeshPhysicalMaterial({
        color: '#E59417',
        roughness: 0.04,
        clearcoat: 1.0,
        ior: 1.49,
        transparent: true,
        opacity: 0.9,
      });
      const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
      ribbon.position.set(
        (Math.random() - 0.5) * 0.06,
        0.65,
        (Math.random() - 0.5) * 0.06
      );
      this.scene.add(ribbon);
      this.honeyRibbons.push({ mesh: ribbon, age: 0, duration: 0.78 });

      // Transient honey droplets that fall and dissolve/merge smoothly into honeyPoolMesh (NO chunks left behind!)
      for (let i = 0; i < 6; i++) {
        const drop = new THREE.Mesh(asset.geometry, asset.material);
        const angle = Math.random() * Math.PI * 2;
        const rad = Math.sqrt(Math.random()) * 0.08;
        drop.position.set(Math.cos(angle) * rad, 0.74 + i * 0.035, Math.sin(angle) * rad);
        drop.scale.set(0.85, 1.35, 0.85);
        this.scene.add(drop);
        this.fallingPieces.push({
          mesh: drop,
          vel: new THREE.Vector3(0, -0.55 - Math.random() * 0.25, 0),
          rotVel: new THREE.Vector3(0, 0, 0),
          radius: asset.boundingRadius,
          ingredientId,
          isTransientHoney: true,
          landed: false,
        });
      }
    } else {
      if (spec.pieceShape === 'chocChunk' || spec.pieceShape === 'nutAlmondPecan') {
        soundEffects.playDrop('chunk');
      } else {
        soundEffects.playDrop('dry');
      }

      const dropCount = spec.id === 'oats' ? 22 : 18;
      for (let i = 0; i < dropCount; i++) {
        const mesh = new THREE.Mesh(asset.geometry, asset.material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const angle = Math.random() * Math.PI * 2;
        const rad = Math.sqrt(Math.random()) * 0.13;
        const startY = 0.76 + i * 0.028 + Math.random() * 0.06;

        mesh.position.set(Math.cos(angle) * rad, startY, Math.sin(angle) * rad);
        mesh.rotation.set(
          Math.random() * Math.PI * 2,
          Math.random() * Math.PI * 2,
          Math.random() * Math.PI * 2
        );
        const s = spec.id === 'oats' ? 0.95 + Math.random() * 0.38 : 0.86 + Math.random() * 0.34;
        mesh.scale.setScalar(s);
        this.scene.add(mesh);

        this.fallingPieces.push({
          mesh,
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * 0.11,
            -0.44 - Math.random() * 0.35,
            (Math.random() - 0.5) * 0.11
          ),
          rotVel: new THREE.Vector3(
            (Math.random() - 0.5) * 8,
            (Math.random() - 0.5) * 8,
            (Math.random() - 0.5) * 8
          ),
          radius: asset.boundingRadius * s,
          ingredientId,
          landed: false,
        });
      }
    }

    // 5% chance of spilling an item around the bowl onto the table!
    if (Math.random() < 0.05) {
      const spillCount = spec.id === 'oats' || spec.id === 'seeds' ? 2 : 1;
      for (let i = 0; i < spillCount; i++) {
        const mesh = new THREE.Mesh(asset.geometry, asset.material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const angle = THREE.MathUtils.lerp(-Math.PI * 0.58, Math.PI * 0.58, Math.random());
        const spawnR = 0.34 + Math.random() * 0.10;
        const sx = Math.sin(angle) * spawnR;
        const sz = Math.cos(angle) * spawnR;
        const startY = 0.70 + Math.random() * 0.14;

        mesh.position.set(sx, startY, sz);
        mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
        const s = 0.95 + Math.random() * 0.25;
        mesh.scale.setScalar(s);
        this.scene.add(mesh);

        const isLargePickable = LARGE_PICKABLE_IDS.has(spec.id);
        const outSpeed =
          spec.id === 'blueberry' ? 0.30 + Math.random() * 0.16 : 0.14 + Math.random() * 0.14;

        const sp: TableSpillPiece = {
          mesh,
          vel: new THREE.Vector3(
            Math.sin(angle) * outSpeed,
            -0.3 - Math.random() * 0.3,
            Math.cos(angle) * outSpeed
          ),
          radius: asset.boundingRadius * s,
          ingredientId,
          isHoney: spec.pieceShape === 'honeyDrop',
          isBlueberry: spec.pieceShape === 'blueberry',
          isLargePickable,
          landed: false,
          settled: false,
        };

        if (isLargePickable) {
          mesh.layers.set(1);
          mesh.userData.spillPiece = sp;
          this.hitMeshes.push(mesh);
        }

        this.spillPieces.push(sp);
      }
    }
  }

  public syncMixSelection(selection: MixSelection) {
    this.mixSelection = { ...selection };

    // 1. Deplete each semicircle ingredient dish according to used scoops vs maxServings
    for (const st of this.stations) {
      const used = selection[st.spec.id] || 0;
      const remainingRatio = Math.max(0, (st.spec.maxServings - used) / st.spec.maxServings);
      st.setRemainingRatio(remainingRatio);
    }

    const totalServings = Object.values(selection).reduce((sum, n) => sum + n, 0);
    if (totalServings <= 0) {
      this.honeyPoolMesh.visible = false;
      this.honeyPoolMesh.scale.set(0.01, 0.01, 0.01);
      for (const item of this.settledPool) {
        this.settledPiecesGroup.remove(item.mesh);
      }
      this.settledPool = [];
      for (const sp of this.spillPieces) {
        this.scene.remove(sp.mesh);
        const hIdx = this.hitMeshes.indexOf(sp.mesh);
        if (hIdx !== -1) this.hitMeshes.splice(hIdx, 1);
      }
      this.spillPieces = [];
      return;
    }

    // 2. Smooth liquid honey pool ONLY if honey was added (zero solid honey chunks!)
    const honeyServings = selection['honey'] || 0;
    if (honeyServings > 0) {
      this.honeyPoolMesh.visible = true;
      const hRatio = Math.min(honeyServings / 3, 1);
      const rScale = 0.65 + hRatio * 0.42;
      const yScale = 0.85 + hRatio * 1.15;
      this.honeyPoolMesh.scale.set(rScale, yScale, rScale);
      this.honeyPoolMesh.position.y = 0.032 + hRatio * 0.008;
    } else {
      this.honeyPoolMesh.visible = false;
    }

    // 3. Remove any settled pieces for ingredients reduced to 0
    for (let i = this.settledPool.length - 1; i >= 0; i--) {
      const p = this.settledPool[i];
      if ((selection[p.ingredientId] || 0) <= 0) {
        this.settledPiecesGroup.remove(p.mesh);
        this.settledPool.splice(i, 1);
      }
    }

    // 4. Trim excess if user clicked "-"
    for (const spec of INGREDIENTS) {
      const count = selection[spec.id] || 0;
      const maxForSpec = count * (spec.id === 'oats' ? 22 : 18);
      let found = 0;
      for (let i = this.settledPool.length - 1; i >= 0; i--) {
        if (this.settledPool[i].ingredientId === spec.id) {
          found++;
          if (found > maxForSpec) {
            this.settledPiecesGroup.remove(this.settledPool[i].mesh);
            this.settledPool.splice(i, 1);
          }
        }
      }
    }
  }

  public startCheckoutSequence(options: {
    netWeightGrams: number;
    customerName: string;
    nutritionLine: string;
  }) {
    if (this.checkoutStage !== 'idle') return;

    if (this.bowlInspecting) {
      this.setBowlInspecting(false);
    }

    const hasChoc = (this.mixSelection['chocolate'] || 0) > 0;
    const hasNuts = (this.mixSelection['nuts'] || 0) > 0;
    const hasBerries =
      (this.mixSelection['blueberry'] || 0) > 0 ||
      (this.mixSelection['strawberry'] || 0) > 0;

    let accentColor = '#D93829';
    let blendTitle = 'THE\nCLASSIC';
    if (hasChoc) {
      accentColor = '#5E3A28';
      blendTitle = 'THE\nCACAO';
    } else if (hasNuts && hasBerries) {
      accentColor = '#EA7D24';
      blendTitle = 'THE\nULTIMATE';
    } else if (Object.keys(this.mixSelection).length >= 3) {
      accentColor = '#EA7D24';
      blendTitle = 'CUSTOM\nBLEND';
    }

    const ingredientsLine = INGREDIENTS.filter((i) => (this.mixSelection[i.id] || 0) > 0)
      .map((i) => i.name)
      .join(', ');

    this.lastPackMeta = {
      accentColor,
      blendTitle,
      netWeightLabel: `NET WT ${options.netWeightGrams}g`,
      customerName: options.customerName || '',
      ingredientsLine: ingredientsLine || 'Artisanal Custom Blend',
      nutritionLine: options.nutritionLine,
    };

    this.bagHandle.updatePackaging(this.lastPackMeta);
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!this.disposed && this.bagHandle?.bagGroup.visible) {
          this.bagHandle.updatePackaging(this.lastPackMeta);
        }
      });
    }
    this.bagHandle.bagGroup.visible = false;
    this.bagHandle.bagHitProxy.visible = false;
    this.bagHandle.bagNameHitProxy.visible = false;
    this.bagHandle.bagGroup.position.set(0.32, 0.0, -0.02);
    this.bagFlipped = false;
    this.bagFocusClose = false;
    this.bagTargetRotY = -0.22;
    this.bagHandle.bagGroup.rotation.set(0, -0.22, 0);
    this.bagHandle.bagGroup.scale.setScalar(0.01);

    while (this.bagHandle.bagFillPieces.children.length > 0) {
      this.bagHandle.bagFillPieces.remove(this.bagHandle.bagFillPieces.children[0]);
    }

    this.bagHandle.topLeftFold.rotation.x = -0.35;
    this.bagHandle.topLeftFold.position.set(0, 0.514, -0.0375);
    this.bagHandle.topRightFold.rotation.x = 0.35;
    this.bagHandle.topRightFold.position.set(0, 0.514, 0.0375);
    this.bagHandle.sealClip.visible = false;

    this.pourSpawned = false;
    this.checkoutStage = 'mixing';
    this.checkoutTimer = 0;
    this.hoveredId = null;
    this.onHoverChange?.(null);
    soundEffects.playStir();
    this.onCheckoutStageChange?.('mixing');
  }

  public returnToMixing() {
    this.checkoutStage = 'idle';
    this.checkoutTimer = 0;
    this.bagFlipped = false;
    this.bagFocusClose = false;
    this.bagHandle.bagGroup.visible = false;
    this.bagHandle.bagHitProxy.visible = false;
    this.bagHandle.bagNameHitProxy.visible = false;
    this.bowlGroup.position.set(0, 0.016, 0);
    this.bowlGroup.rotation.set(0, 0, 0);
    this.spoonGroup.position.copy(this.spoonRestPos);
    this.spoonGroup.rotation.copy(this.spoonRestRot);
    this.settledPiecesGroup.rotation.set(0, 0, 0);
    this.settledPiecesGroup.visible = true;
    this.settledPiecesGroup.scale.setScalar(1);

    for (const p of this.pourPieces) {
      this.scene.remove(p.mesh);
    }
    this.pourPieces = [];

    this.syncMixSelection(this.mixSelection);
    if (this.settledPool.length === 0) {
      for (const spec of INGREDIENTS) {
        if (spec.pieceShape === 'honeyDrop') continue; // Never create solid honey chunks!
        const count = this.mixSelection[spec.id] || 0;
        if (count <= 0) continue;
        const asset = this.pieceAssets.get(spec.id);
        if (!asset) continue;
        const total = Math.min(count * 12, 24);
        for (let i = 0; i < total; i++) {
          const mesh = new THREE.Mesh(asset.geometry, asset.material);
          const angle = Math.random() * Math.PI * 2;
          const r = Math.sqrt(Math.random()) * 0.14;
          const pos = this.computeSettleHeightAt(
            Math.cos(angle) * r,
            Math.sin(angle) * r,
            asset.boundingRadius
          );
          mesh.position.set(pos.x, pos.y, pos.z);
          mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
          mesh.castShadow = true;
          this.settledPiecesGroup.add(mesh);
          this.settledPool.push({
            mesh,
            ingredientId: spec.id,
            radius: asset.boundingRadius,
            x: pos.x,
            y: pos.y,
            z: pos.z,
            vx: 0,
            vy: 0,
            vz: 0,
          });
        }
      }
    }

    this.onCheckoutStageChange?.('idle');
  }

  private spawnPourStreamPieces() {
    soundEffects.playPour();

    // Only solid pieces pour visually (honey pours as liquid golden sheen, never solid balls!)
    const solidIds = Object.entries(this.mixSelection)
      .filter(([id, count]) => count > 0 && id !== 'honey')
      .flatMap(([id, count]) => Array(count).fill(id) as string[]);

    const poolIds = solidIds.length > 0 ? solidIds : ['oats'];
    const totalPieces = 58;

    for (let i = 0; i < totalPieces; i++) {
      const id = poolIds[i % poolIds.length];
      const asset = this.pieceAssets.get(id);
      if (!asset) continue;

      const mesh = new THREE.Mesh(asset.geometry, asset.material);
      mesh.castShadow = true;
      mesh.scale.setScalar(0.85 + Math.random() * 0.35);
      mesh.visible = false;
      this.scene.add(mesh);

      const startPos = new THREE.Vector3(
        0.04 + (Math.random() - 0.5) * 0.06,
        0.58 + (Math.random() - 0.5) * 0.04,
        -0.02 + (Math.random() - 0.5) * 0.06
      );
      const endPos = new THREE.Vector3(
        0.32 + (Math.random() - 0.5) * 0.1,
        0.22 + Math.random() * 0.08,
        -0.02 + (Math.random() - 0.5) * 0.04
      );
      const ctrlPos = new THREE.Vector3(
        0.22 + (Math.random() - 0.5) * 0.04,
        0.64 + Math.random() * 0.06,
        -0.02 + (Math.random() - 0.5) * 0.03
      );

      this.pourPieces.push({
        mesh,
        t: -(i / totalPieces) * 0.95,
        duration: 0.46 + Math.random() * 0.16,
        startPos,
        ctrlPos,
        endPos,
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 12
        ),
      });
    }

    // Guarantee EVERY selected solid ingredient is clearly visible behind the clear window (z = 0.025..0.056)
    const uniqueSolidIds = Array.from(new Set(poolIds));
    const frontShowcaseCount = Math.max(uniqueSolidIds.length * 6, 36);
    const backFillerCount = 46;

    for (let i = 0; i < frontShowcaseCount; i++) {
      const id = uniqueSolidIds[i % uniqueSolidIds.length];
      const asset = this.pieceAssets.get(id);
      if (!asset) continue;
      const pMesh = new THREE.Mesh(asset.geometry, asset.material);
      pMesh.position.set(
        (Math.random() - 0.5) * 0.21,
        0.042 + ((i + 0.5) / frontShowcaseCount) * 0.175,
        0.026 + Math.random() * 0.028 // Strictly behind front window at z = +0.075!
      );
      pMesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      pMesh.scale.setScalar(0.92 + Math.random() * 0.28);
      this.bagHandle.bagFillPieces.add(pMesh);
    }

    for (let i = 0; i < backFillerCount; i++) {
      const id = poolIds[i % poolIds.length];
      const asset = this.pieceAssets.get(id);
      if (!asset) continue;
      const pMesh = new THREE.Mesh(asset.geometry, asset.material);
      pMesh.position.set(
        (Math.random() - 0.5) * 0.22,
        0.028 + (i / backFillerCount) * 0.185,
        -0.036 + Math.random() * 0.056
      );
      pMesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      pMesh.scale.setScalar(0.85 + Math.random() * 0.3);
      this.bagHandle.bagFillPieces.add(pMesh);
    }

    this.bagHandle.bagFillPieces.scale.set(1, 0.01, 1);
  }

  private updateCheckoutSequence(dt: number) {
    if (this.checkoutStage === 'idle') return;
    this.checkoutTimer += dt;

    if (this.checkoutStage === 'mixing') {
      // Upgraded 2.35s multi-phase wooden spoon stirring choreography with real piece churning!
      const dur = 2.35;
      const p = THREE.MathUtils.clamp(this.checkoutTimer / dur, 0, 1);

      if (p < 0.20) {
        // Phase 1: Lift wooden spoon from oak tabletop cleanly over the ceramic bowl rim
        const u = THREE.MathUtils.smoothstep(p, 0, 0.20);
        const arcY = Math.sin(u * Math.PI) * 0.34;
        this.spoonGroup.position.set(
          THREE.MathUtils.lerp(this.spoonRestPos.x, 0.14, u),
          THREE.MathUtils.lerp(this.spoonRestPos.y, 0.25, u) + arcY,
          THREE.MathUtils.lerp(this.spoonRestPos.z, 0.06, u)
        );
        this.spoonGroup.rotation.set(
          THREE.MathUtils.lerp(this.spoonRestRot.x, 0.12, u),
          THREE.MathUtils.lerp(this.spoonRestRot.y, -0.35, u),
          THREE.MathUtils.lerp(this.spoonRestRot.z, -1.08, u)
        );
      } else if (p < 0.84) {
        // Phase 2: Epitrochoid / figure-8 scooping & folding inside the bowl!
        const stir = THREE.MathUtils.clamp((p - 0.20) / 0.64, 0, 1);
        const theta = stir * Math.PI * 6.0; // 3 rich sweeping loops
        const orbitR = 0.095 + 0.038 * Math.sin(theta * 2.0);
        const bowlOffsetX = Math.cos(theta) * orbitR;
        const bowlOffsetZ = Math.sin(theta) * orbitR * 0.86;

        // Spoon group origin is at handle center; offset by +0.088 rotated into bowl so spoonBowl sweeps inside!
        const wristYaw = -theta * 0.35 - 0.25;
        const scoopBob = Math.sin(theta * 2.0) * 0.022;
        this.spoonGroup.position.set(
          bowlOffsetX + 0.065,
          0.165 + scoopBob,
          bowlOffsetZ + 0.015
        );
        this.spoonGroup.rotation.set(
          0.18 * Math.sin(theta),
          wristYaw,
          -1.12 + Math.cos(theta) * 0.14
        );

        // Apply live churn & upward fold velocity to loose pieces near the spoon head!
        _stirHeadLocal.set(bowlOffsetX * 0.85, 0.095, bowlOffsetZ * 0.85);
        for (const entry of this.settledPool) {
          const dx = entry.x - _stirHeadLocal.x;
          const dz = entry.z - _stirHeadLocal.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.14) {
            const strength = (1 - dist / 0.14) * 3.8;
            // Tangential swirl + slight upward fold
            const tx = -Math.sin(theta);
            const tz = Math.cos(theta);
            entry.vx += (tx * strength + dx * 2.4) * dt;
            entry.vz += (tz * strength + dz * 2.4) * dt;
            entry.vy += strength * 0.55 * dt;
          } else {
            // Gentle overall rotation pull in bowl
            entry.vx += (-entry.z * 1.4) * dt;
            entry.vz += (entry.x * 1.4) * dt;
          }
        }
      } else if (p < 0.91) {
        // Phase 3: Lift above rim and gentle tap on rim to clear crumbs
        const u = (p - 0.84) / 0.07;
        const tap = Math.sin(u * Math.PI * 2) * 0.015;
        this.spoonGroup.position.set(0.18, 0.31 + tap, 0.08);
        this.spoonGroup.rotation.set(0.05, -0.3, -0.82 + tap * 3);
      } else {
        // Phase 4: Smoothly return spoon back onto the oak table (strictly >= spoonRestPos.y!)
        const u = THREE.MathUtils.smoothstep(p, 0.91, 1.0);
        const arcY = Math.sin(u * Math.PI) * 0.22;
        this.spoonGroup.position.set(
          THREE.MathUtils.lerp(0.18, this.spoonRestPos.x, u),
          Math.max(this.spoonRestPos.y, THREE.MathUtils.lerp(0.31, this.spoonRestPos.y, u) + arcY),
          THREE.MathUtils.lerp(0.08, this.spoonRestPos.z, u)
        );
        this.spoonGroup.rotation.set(
          THREE.MathUtils.lerp(0.05, this.spoonRestRot.x, u),
          THREE.MathUtils.lerp(-0.3, this.spoonRestRot.y, u),
          THREE.MathUtils.lerp(-0.82, this.spoonRestRot.z, u)
        );
      }

      if (p >= 1) {
        this.spoonGroup.position.copy(this.spoonRestPos);
        this.spoonGroup.rotation.copy(this.spoonRestRot);
        this.bagHandle.bagGroup.visible = true;
        this.checkoutStage = 'entering';
        this.checkoutTimer = 0;
        this.onCheckoutStageChange?.('entering');
      } else {
        // Enforce strict tabletop collision on both spoon bowl tip and handle end
        const sinZ = Math.sin(this.spoonGroup.rotation.z);
        const bowlTipY = this.spoonGroup.position.y + (-0.12) * sinZ;
        const handleTipY = this.spoonGroup.position.y + 0.15 * sinZ;
        const minTipY = Math.min(bowlTipY, handleTipY);
        if (minTipY < 0.008) {
          this.spoonGroup.position.y += 0.008 - minTipY;
        }
      }
    } else if (this.checkoutStage === 'entering') {
      const p = THREE.MathUtils.clamp(this.checkoutTimer / 0.65, 0, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      this.bagHandle.bagGroup.scale.setScalar(0.01 + ease * 0.99);

      if (p >= 1) {
        this.checkoutStage = 'pouring';
        this.checkoutTimer = 0;
        this.onCheckoutStageChange?.('pouring');
      }
    } else if (this.checkoutStage === 'pouring') {
      const dur = 1.85;
      const p = THREE.MathUtils.clamp(this.checkoutTimer / dur, 0, 1);

      const liftPhase = THREE.MathUtils.smoothstep(p, 0, 0.25);
      const pourPhase = THREE.MathUtils.smoothstep(p, 0.22, 0.78);
      const returnPhase = THREE.MathUtils.smoothstep(p, 0.8, 1.0);

      const targetX = THREE.MathUtils.lerp(0, -0.02, liftPhase) * (1 - returnPhase);
      const targetY =
        THREE.MathUtils.lerp(0.016, 0.62, liftPhase) * (1 - returnPhase) +
        0.016 * returnPhase;
      const targetZ = THREE.MathUtils.lerp(0, -0.02, liftPhase) * (1 - returnPhase);
      this.bowlGroup.position.set(targetX, targetY, targetZ);

      const tilt =
        THREE.MathUtils.lerp(0, -1.06, Math.sin(pourPhase * Math.PI * 0.88)) *
        (1 - returnPhase);
      this.bowlGroup.rotation.z = tilt;

      if (p >= 0.2 && !this.pourSpawned) {
        this.pourSpawned = true;
        this.spawnPourStreamPieces();
      }

      const transfer = THREE.MathUtils.smoothstep(p, 0.28, 0.86);
      const bowlRemain = Math.max(0.001, 1 - transfer);
      if (transfer > 0.85) {
        this.honeyPoolMesh.visible = false;
        this.settledPiecesGroup.visible = false;
      } else {
        this.settledPiecesGroup.scale.setScalar(bowlRemain);
        this.honeyPoolMesh.scale.multiplyScalar(0.95);
      }

      if (transfer > 0.05) {
        const fillH = THREE.MathUtils.lerp(0.02, 1.0, transfer);
        this.bagHandle.bagFillPieces.scale.set(1, fillH, 1);
      }

      if (p >= 1) {
        this.bowlGroup.position.set(0, 0.016, 0);
        this.bowlGroup.rotation.set(0, 0, 0);
        this.settledPiecesGroup.visible = true;
        this.settledPiecesGroup.scale.setScalar(1);
        this.settledPiecesGroup.rotation.set(0, 0, 0);
        for (const item of this.settledPool) {
          this.settledPiecesGroup.remove(item.mesh);
        }
        this.settledPool = [];

        this.checkoutStage = 'sealing';
        this.checkoutTimer = 0;
        soundEffects.playSeal();
        this.onCheckoutStageChange?.('sealing');
      }
    } else if (this.checkoutStage === 'sealing') {
      const p = THREE.MathUtils.clamp(this.checkoutTimer / 0.7, 0, 1);
      const ease = 1 - Math.pow(1 - p, 3);

      this.bagHandle.topLeftFold.rotation.x = THREE.MathUtils.lerp(-0.35, -1.45, ease);
      this.bagHandle.topLeftFold.position.z = THREE.MathUtils.lerp(-0.0375, -0.012, ease);
      this.bagHandle.topRightFold.rotation.x = THREE.MathUtils.lerp(0.35, 1.45, ease);
      this.bagHandle.topRightFold.position.z = THREE.MathUtils.lerp(0.0375, 0.012, ease);

      if (p > 0.5) {
        this.bagHandle.sealClip.visible = true;
        const clipMat = this.bagHandle.sealClip.material as THREE.MeshStandardMaterial;
        clipMat.emissiveIntensity = Math.sin((p - 0.5) * 2 * Math.PI) * 1.1;
      }

      if (p >= 1) {
        (this.bagHandle.sealClip.material as THREE.MeshStandardMaterial).emissiveIntensity = 0;
        this.checkoutStage = 'placed';
        this.checkoutTimer = 0;
        this.bagTargetRotY = 0.22;
        this.bagHandle.bagHitProxy.visible = true;
        this.bagHandle.bagNameHitProxy.visible = false;
        this.onCheckoutStageChange?.('placed');
      }
    } else if (this.checkoutStage === 'placed') {
      // Smoothly move carton closer when writing/viewing name on back!
      const targetPos = this.bagFocusClose
        ? _vec3B.set(-0.20, 0.04, 0.44)
        : _vec3B.set(-0.32, 0.008, 0.24);
      const posLambda = 1 - Math.exp(-6.0 * dt);
      this.bagHandle.bagGroup.position.lerp(targetPos, posLambda);

      const rotLambda = 1 - Math.exp(-7.5 * dt);
      this.bagHandle.bagGroup.rotation.y = THREE.MathUtils.lerp(
        this.bagHandle.bagGroup.rotation.y,
        this.bagTargetRotY,
        rotLambda
      );
    }

    for (let i = this.pourPieces.length - 1; i >= 0; i--) {
      const item = this.pourPieces[i];
      item.t += dt / item.duration;
      if (item.t < 0) continue;
      if (item.t >= 1) {
        this.scene.remove(item.mesh);
        this.pourPieces.splice(i, 1);
        continue;
      }
      item.mesh.visible = true;
      const u = item.t;
      const inv = 1 - u;
      item.mesh.position.set(
        inv * inv * item.startPos.x + 2 * inv * u * item.ctrlPos.x + u * u * item.endPos.x,
        inv * inv * item.startPos.y + 2 * inv * u * item.ctrlPos.y + u * u * item.endPos.y,
        inv * inv * item.startPos.z + 2 * inv * u * item.ctrlPos.z + u * u * item.endPos.z
      );
      item.mesh.rotation.x += item.rotVel.x * dt;
      item.mesh.rotation.y += item.rotVel.y * dt;
      item.mesh.rotation.z += item.rotVel.z * dt;
    }
  }

  private updateSettledBowlPhysics(dt: number) {
    if (
      this.settledPool.length === 0 ||
      !this.settledPiecesGroup.visible ||
      this.checkoutStage === 'pouring'
    ) {
      return;
    }

    // Transform world downward gravity into the bowl's current tilted frame!
    _quatInv.copy(this.bowlGroup.quaternion).invert();
    _localGrav.set(0, -6.2, 0).applyQuaternion(_quatInv);
    _localGrav.add(this.bowlAccelKick);

    const damp = Math.exp(-6.2 * dt);

    for (let i = 0; i < this.settledPool.length; i++) {
      const a = this.settledPool[i];
      a.vx = (a.vx + _localGrav.x * dt) * damp;
      a.vy = (a.vy + _localGrav.y * dt) * damp;
      a.vz = (a.vz + _localGrav.z * dt) * damp;

      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.z += a.vz * dt;
    }

    // Loose piece-to-piece separation inside bowl (neighbors nudge each other!)
    const n = this.settledPool.length;
    for (let i = 0; i < n; i++) {
      const a = this.settledPool[i];
      for (let j = i + 1; j < n; j++) {
        const b = this.settledPool[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const minDist = (a.radius + b.radius) * 0.72;
        const distSq = dx * dx + dy * dy + dz * dz;
        if (distSq > 0.000001 && distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq);
          const overlap = (minDist - dist) * 0.45;
          const nx = dx / dist;
          const ny = dy / dist;
          const nz = dz / dist;
          a.x -= nx * overlap;
          a.y -= ny * overlap * 0.55;
          a.z -= nz * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap * 0.55;
          b.z += nz * overlap;
        }
      }
    }

    // Enforce exact ceramic bowl interior floor & rim wall boundaries
    for (let i = 0; i < n; i++) {
      const a = this.settledPool[i];
      const r = Math.hypot(a.x, a.z);
      const floorY = bowlFloorYAt(r) + a.radius * 0.62;
      if (a.y < floorY) {
        a.y = floorY;
        if (a.vy < 0) a.vy *= -0.15;
      }
      if (a.y > 0.225) {
        a.y = 0.225;
        if (a.vy > 0) a.vy *= -0.2;
      }

      const maxR = Math.max(0.015, bowlInnerRadiusAt(a.y) - a.radius - 0.014);
      if (r > maxR && r > 0.0001) {
        const scale = maxR / r;
        a.x *= scale;
        a.z *= scale;
        a.vx *= -0.25;
        a.vz *= -0.25;
      }

      a.mesh.position.set(a.x, a.y, a.z);
      a.mesh.rotation.x += a.vz * 4.5 * dt;
      a.mesh.rotation.z -= a.vx * 4.5 * dt;
    }
  }

  private updateFallingPieces(dt: number) {
    const gravity = -3.8;

    // 1. Bowl-bound falling pieces with strict ceramic interior wall & floor collision
    for (let i = this.fallingPieces.length - 1; i >= 0; i--) {
      const p = this.fallingPieces[i];
      if (!p.landed) {
        p.vel.y += gravity * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.rotation.x += p.rotVel.x * dt;
        p.mesh.rotation.y += p.rotVel.y * dt;
        p.mesh.rotation.z += p.rotVel.z * dt;

        const localY = p.mesh.position.y - this.bowlGroup.position.y;
        const r = Math.hypot(p.mesh.position.x, p.mesh.position.z);

        if (localY < 0.265) {
          const maxR = Math.max(0.015, bowlInnerRadiusAt(localY) - p.radius - 0.014);
          if (r > maxR && r > 0.0001) {
            const nx = p.mesh.position.x / r;
            const nz = p.mesh.position.z / r;
            p.mesh.position.x = nx * maxR;
            p.mesh.position.z = nz * maxR;
            const vDotN = p.vel.x * nx + p.vel.z * nz;
            if (vDotN > 0) {
              p.vel.x -= 1.35 * vDotN * nx;
              p.vel.z -= 1.35 * vDotN * nz;
            }
          }
        }

        const settle = this.computeSettleHeightAt(
          p.mesh.position.x,
          p.mesh.position.z,
          p.radius
        );

        if (localY <= settle.y) {
          p.landed = true;
          this.scene.remove(p.mesh);

          if (p.isTransientHoney) {
            // Honey merges smoothly into liquid pool (never creates solid balls in bowl!)
            this.fallingPieces.splice(i, 1);
            continue;
          }

          p.mesh.position.set(settle.x, settle.y, settle.z);
          this.settledPiecesGroup.add(p.mesh);
          this.settledPool.push({
            mesh: p.mesh,
            ingredientId: p.ingredientId,
            radius: p.radius,
            x: settle.x,
            y: settle.y,
            z: settle.z,
            vx: p.vel.x * 0.25,
            vy: 0,
            vz: p.vel.z * 0.25,
          });

          if (this.settledPool.length > 155) {
            const oldest = this.settledPool.shift();
            if (oldest) this.settledPiecesGroup.remove(oldest.mesh);
          }

          this.fallingPieces.splice(i, 1);
        }
      }
    }

    // 2. Table spill pieces (5% chance) with surface collision & realistic blueberry rolling
    for (let i = this.spillPieces.length - 1; i >= 0; i--) {
      const sp = this.spillPieces[i];
      if (sp.settled) continue;

      const r = Math.hypot(sp.mesh.position.x, sp.mesh.position.z);
      const surfaceY = r <= 0.385 ? 0.016 : 0.0;
      const restY = sp.isHoney ? surfaceY + 0.002 : surfaceY + sp.radius * 0.58;

      if (!sp.landed) {
        sp.vel.y += gravity * dt;
        sp.mesh.position.addScaledVector(sp.vel, dt);

        if (sp.mesh.position.y <= restY) {
          sp.mesh.position.y = restY;

          if (sp.isHoney) {
            sp.mesh.scale.set(1.45, 0.22, 1.45);
            sp.vel.set(0, 0, 0);
            sp.landed = true;
            sp.settled = true;
          } else if (sp.isBlueberry && Math.abs(sp.vel.y) > 0.55) {
            sp.vel.y = Math.abs(sp.vel.y) * 0.28;
            sp.vel.x *= 0.65;
            sp.vel.z *= 0.65;
          } else {
            sp.vel.y = 0;
            sp.landed = true;
            if (!sp.isBlueberry) {
              sp.vel.multiplyScalar(0.35);
            }
          }
        }
      } else {
        if (sp.isBlueberry) {
          const dist = Math.max(0.001, r);
          if (dist > 0.405) {
            const pull = 0.68;
            sp.vel.x += (-sp.mesh.position.x / dist) * pull * dt;
            sp.vel.z += (-sp.mesh.position.z / dist) * pull * dt;
          } else {
            sp.vel.multiplyScalar(0.84);
          }

          sp.vel.multiplyScalar(Math.exp(-1.5 * dt));
          sp.mesh.position.x += sp.vel.x * dt;
          sp.mesh.position.z += sp.vel.z * dt;
          sp.mesh.position.y =
            (Math.hypot(sp.mesh.position.x, sp.mesh.position.z) <= 0.385 ? 0.016 : 0) +
            sp.radius * 0.85;

          const speed = Math.hypot(sp.vel.x, sp.vel.z);
          if (speed > 0.005) {
            _vec3B.set(sp.vel.x, 0, sp.vel.z).normalize();
            _rollAxis.crossVectors(_upVec, _vec3B).normalize();
            sp.mesh.rotateOnWorldAxis(_rollAxis, (speed * dt) / sp.radius);
          } else if (dist <= 0.425) {
            sp.settled = true;
          }
        } else {
          sp.vel.multiplyScalar(Math.exp(-8.0 * dt));
          sp.mesh.position.x += sp.vel.x * dt;
          sp.mesh.position.z += sp.vel.z * dt;
          sp.mesh.position.y = restY;
          if (Math.hypot(sp.vel.x, sp.vel.z) < 0.01) {
            sp.settled = true;
          }
        }
      }

      if (this.spillPieces.length > 24) {
        const oldest = this.spillPieces.shift();
        if (oldest) {
          this.scene.remove(oldest.mesh);
          const hIdx = this.hitMeshes.indexOf(oldest.mesh);
          if (hIdx !== -1) this.hitMeshes.splice(hIdx, 1);
        }
      }
    }

    // 3. Honey drizzle ribbons
    for (let i = this.honeyRibbons.length - 1; i >= 0; i--) {
      const hr = this.honeyRibbons[i];
      hr.age += dt;
      const p = hr.age / hr.duration;
      if (p >= 1) {
        this.scene.remove(hr.mesh);
        hr.mesh.geometry.dispose();
        (hr.mesh.material as THREE.Material).dispose();
        this.honeyRibbons.splice(i, 1);
        continue;
      }
      hr.mesh.position.y = THREE.MathUtils.lerp(0.68, 0.28, p);
      const mat = hr.mesh.material as THREE.MeshPhysicalMaterial;
      mat.opacity = 0.9 * (1 - THREE.MathUtils.smoothstep(p, 0.6, 1.0));
    }
  }

  private updateCoffeeSip(dt: number) {
    if (!this.coffeeSipping) return;
    this.coffeeSipTimer += dt;
    const dur = 2.35;
    const p = THREE.MathUtils.clamp(this.coffeeSipTimer / dur, 0, 1);

    const sipPos = _vec3B.set(0.14, 0.72, 0.94);

    if (p < 0.34) {
      const u = THREE.MathUtils.smoothstep(p, 0, 0.34);
      this.mugGroup.position.lerpVectors(this.mugRestPos, sipPos, u);
      this.mugGroup.position.y += Math.sin(u * Math.PI) * 0.08;
      this.mugGroup.rotation.set(
        THREE.MathUtils.lerp(this.mugRestRot.x, 0.08, u),
        THREE.MathUtils.lerp(this.mugRestRot.y, -0.35, u),
        0
      );
    } else if (p < 0.65) {
      const u = (p - 0.34) / 0.31;
      const tilt = Math.sin(u * Math.PI) * 0.44;
      this.mugGroup.position.copy(sipPos);
      this.mugGroup.position.y += Math.sin(u * Math.PI) * 0.025;
      this.mugGroup.rotation.set(tilt + 0.08, -0.35, 0);
      if (u > 0.45 && u < 0.55) {
        this.coffeeLevel = Math.max(0.28, this.coffeeLevel - 0.16 * dt);
        this.coffeeTop.position.y = 0.06 + this.coffeeLevel * 0.102;
      }
    } else {
      const u = THREE.MathUtils.smoothstep(p, 0.65, 1.0);
      this.mugGroup.position.lerpVectors(sipPos, this.mugRestPos, u);
      this.mugGroup.position.y = Math.max(
        this.mugRestPos.y,
        this.mugGroup.position.y + Math.sin(u * Math.PI) * 0.06
      );
      this.mugGroup.rotation.set(
        THREE.MathUtils.lerp(0.08, this.mugRestRot.x, u),
        THREE.MathUtils.lerp(-0.35, this.mugRestRot.y, u),
        0
      );
    }

    if (p >= 1) {
      this.mugGroup.position.copy(this.mugRestPos);
      this.mugGroup.rotation.copy(this.mugRestRot);
      this.coffeeSipping = false;
      this.coffeeSipTimer = 0;
    }
  }

  private updateStationHoverVisuals(dt: number) {
    const lambda = 1 - Math.exp(-12 * dt);
    for (const st of this.stations) {
      const isHovered =
        this.hoveredId === st.spec.id &&
        this.checkoutStage === 'idle' &&
        !this.bowlInspecting;
      const targetY = isHovered ? 0.028 : 0;
      const targetScale = isHovered ? 1.055 : 1.0;
      st.visualGroup.position.y = THREE.MathUtils.lerp(
        st.visualGroup.position.y,
        targetY,
        lambda
      );
      const s = THREE.MathUtils.lerp(st.visualGroup.scale.x, targetScale, lambda);
      st.visualGroup.scale.setScalar(s);
    }
  }

  private updateBowlInspectTransform(dt: number) {
    if (this.checkoutStage !== 'idle') return;

    this.prevBowlPos.copy(this.bowlGroup.position);
    const lambda = 1 - Math.exp(-6.5 * dt);
    if (this.bowlInspecting) {
      this.targetBowlPos.set(0, 0.66, 0.68);
      this.targetBowlRot.set(0.46 + this.smoothLook.y * 0.16, this.smoothLook.x * 0.55, 0);
    } else {
      this.targetBowlPos.set(0, 0.016, 0);
      this.targetBowlRot.set(0, 0, 0);
    }

    this.bowlGroup.position.lerp(this.targetBowlPos, lambda);
    this.bowlGroup.rotation.x = THREE.MathUtils.lerp(
      this.bowlGroup.rotation.x,
      this.targetBowlRot.x,
      lambda
    );
    this.bowlGroup.rotation.y = THREE.MathUtils.lerp(
      this.bowlGroup.rotation.y,
      this.targetBowlRot.y,
      lambda
    );
    this.bowlGroup.rotation.z = THREE.MathUtils.lerp(
      this.bowlGroup.rotation.z,
      this.targetBowlRot.z,
      lambda
    );

    if (dt > 0.001) {
      this.bowlAccelKick.set(
        -(this.bowlGroup.position.x - this.prevBowlPos.x) / dt * 0.35,
        0,
        -(this.bowlGroup.position.z - this.prevBowlPos.z) / dt * 0.35
      );
    }
  }

  private updateCamera(dt: number) {
    const lookLambda = 1 - Math.exp(-5.5 * dt);
    this.smoothLook.x = THREE.MathUtils.lerp(this.smoothLook.x, this.pointerNdc.x, lookLambda);
    this.smoothLook.y = THREE.MathUtils.lerp(this.smoothLook.y, this.pointerNdc.y, lookLambda);
    this.gyroSmooth.x = THREE.MathUtils.lerp(this.gyroSmooth.x, this.gyroTarget.x, lookLambda);
    this.gyroSmooth.y = THREE.MathUtils.lerp(this.gyroSmooth.y, this.gyroTarget.y, lookLambda);

    const effX = THREE.MathUtils.clamp(this.smoothLook.x + this.gyroSmooth.x, -1.25, 1.25);
    const effY = THREE.MathUtils.clamp(this.smoothLook.y + this.gyroSmooth.y, -1.0, 1.0);

    const posLambda = 1 - Math.exp(-5.0 * dt);

    if (this.bowlInspecting && this.checkoutStage === 'idle') {
      _vec3A.set(effX * 0.05, 1.04, 1.44);
      _lookTarget.set(0, 0.66, 0.68);
    } else if (this.checkoutStage === 'idle') {
      // +25 deg (0.436 rad) extra horizontal span left/right so mobile & desktop see outer dishes cleanly
      const isNarrow = this.viewportAspect < 0.85;
      const yawSpan = isNarrow ? 0.86 : 0.66; // +25 deg (~0.44 rad) wider than original 0.42
      const yawOffset = effX * yawSpan;
      const pitchOffset = effY * 0.24;

      _vec3A.set(effX * (isNarrow ? 0.16 : 0.10), 1.24 + effY * 0.04, 1.44);
      _lookTarget.set(yawOffset, 0.08 + pitchOffset, -0.10);
    } else if (this.checkoutStage === 'mixing') {
      _vec3A.set(effX * 0.05, 1.04, 1.24);
      _lookTarget.set(0, 0.14, 0);
    } else if (this.checkoutStage === 'placed') {
      if (this.bagFocusClose) {
        // Close-up framing on carton back so handwriting font & ingredients read clearly!
        _vec3A.set(-0.20 + effX * 0.04, 0.36 + effY * 0.04, 1.04);
        _lookTarget.set(-0.20 + effX * 0.04, 0.27 + effY * 0.03, 0.44);
      } else {
        _vec3A.set(-0.22 + effX * 0.05, 0.62 + effY * 0.04, 1.22);
        _lookTarget.set(-0.28 + effX * 0.08, 0.26 + effY * 0.06, 0.22);
      }
    } else {
      _vec3A.set(0.08 + effX * 0.05, 0.94, 1.54);
      _lookTarget.set(0.08 + effX * 0.12, 0.22 + effY * 0.08, -0.02);
    }

    this.currentCamPos.lerp(_vec3A, posLambda);
    this.currentLookAt.lerp(_lookTarget, posLambda);

    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);
  }

  private updateDustMotes() {
    if (!this.dustPoints) return;
    const pos = this.dustPoints.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const nextY = y + Math.sin(this.elapsed * 0.7 + i) * 0.00028;
      pos.setY(i, nextY);
    }
    pos.needsUpdate = true;
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;
      this.elapsed += dt;

      this.updateCamera(dt);
      this.updateBowlInspectTransform(dt);
      this.updateCoffeeSip(dt);
      this.updateStationHoverVisuals(dt);
      this.updateFallingPieces(dt);
      this.updateSettledBowlPhysics(dt);
      this.updateCheckoutSequence(dt);
      this.updateDustMotes();

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('pointerleave', this.handlePointerLeave);
    dom.removeEventListener('touchstart', this.handleTouchStart);
    dom.removeEventListener('touchmove', this.handleTouchMove);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('deviceorientation', this.handleDeviceOrientation, true);

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material?.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
