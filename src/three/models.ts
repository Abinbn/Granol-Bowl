import * as THREE from 'three';
import { IngredientSpec, PieceShape } from '../data/ingredients';
import {
  createBraidedJuteTextures,
  createCeramicTextures,
  createContactShadowTexture,
  createHolaPackagingTextures,
  createLeafTexture,
  createOatClusterTextures,
  createPlasterWallTexture,
  createStrawberrySliceTexture,
  createStripedTowelTextures,
  createWindowBackdropTexture,
  createWoodTextures,
} from './proceduralTextures';

export interface SharedMaterials {
  contactShadowTex: THREE.Texture;
  ceramicColor: THREE.Texture;
  ceramicBump: THREE.Texture;
  woodColor: THREE.Texture;
  woodRough: THREE.Texture;
  woodBump: THREE.Texture;
  juteColor: THREE.Texture;
  juteBump: THREE.Texture;
  towelColor: THREE.Texture;
  towelBump: THREE.Texture;
  oatColor: THREE.Texture;
  oatBump: THREE.Texture;
  strawberryTex: THREE.Texture;
  leafTex: THREE.Texture;
  plasterColor: THREE.Texture;
  windowBackdrop: THREE.Texture;
}

export function createSharedTextures(maxAnisotropy: number): SharedMaterials {
  const ceramic = createCeramicTextures(maxAnisotropy, '#F4EDE2');
  const wood = createWoodTextures(maxAnisotropy);
  const jute = createBraidedJuteTextures(maxAnisotropy);
  const towel = createStripedTowelTextures(maxAnisotropy);
  const oat = createOatClusterTextures(maxAnisotropy);

  return {
    contactShadowTex: createContactShadowTexture(),
    ceramicColor: ceramic.colorMap,
    ceramicBump: ceramic.bumpMap,
    woodColor: wood.colorMap,
    woodRough: wood.roughnessMap,
    woodBump: wood.bumpMap,
    juteColor: jute.colorMap,
    juteBump: jute.bumpMap,
    towelColor: towel.colorMap,
    towelBump: towel.bumpMap,
    oatColor: oat.colorMap,
    oatBump: oat.bumpMap,
    strawberryTex: createStrawberrySliceTexture(maxAnisotropy),
    leafTex: createLeafTexture(maxAnisotropy),
    plasterColor: createPlasterWallTexture(maxAnisotropy),
    windowBackdrop: createWindowBackdropTexture(maxAnisotropy),
  };
}

export function createContactShadowPlane(
  tex: THREE.Texture,
  width: number,
  depth: number,
  opacity = 0.45
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, depth);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.002;
  mesh.renderOrder = 1;
  return mesh;
}

export function createPieceAsset(
  shape: PieceShape,
  primaryHex: string,
  secondaryHex: string,
  textures: SharedMaterials
): { geometry: THREE.BufferGeometry; material: THREE.Material; boundingRadius: number } {
  switch (shape) {
    case 'oatCluster': {
      const geo = new THREE.IcosahedronGeometry(0.0215, 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const n = 0.76 + 0.34 * Math.sin(vx * 210 + vy * 170) * Math.cos(vz * 195);
        pos.setXYZ(i, vx * n * 1.18, vy * n * 0.72, vz * n * 1.05);
      }
      geo.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({
        color: '#F6DFB8',
        map: textures.oatColor,
        bumpMap: textures.oatBump,
        bumpScale: 0.005,
        roughness: 0.68,
        metalness: 0.02,
      });
      return { geometry: geo, material: mat, boundingRadius: 0.024 };
    }
    case 'honeyDrop': {
      const geo = new THREE.SphereGeometry(0.012, 16, 14);
      geo.scale(0.95, 1.25, 0.95);
      const mat = new THREE.MeshPhysicalMaterial({
        color: primaryHex,
        roughness: 0.04,
        metalness: 0.0,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        ior: 1.49,
        transparent: true,
        opacity: 0.92,
      });
      return { geometry: geo, material: mat, boundingRadius: 0.015 };
    }
    case 'chocChunk': {
      const s = new THREE.Shape();
      s.moveTo(-0.013, -0.011);
      s.lineTo(0.012, -0.014);
      s.lineTo(0.016, 0.008);
      s.lineTo(-0.004, 0.015);
      s.lineTo(-0.015, 0.004);
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, {
        depth: 0.011,
        bevelEnabled: true,
        bevelThickness: 0.0028,
        bevelSize: 0.0022,
        bevelSegments: 2,
      });
      geo.center();
      const mat = new THREE.MeshStandardMaterial({
        color: primaryHex,
        bumpMap: textures.oatBump,
        bumpScale: 0.0012,
        roughness: 0.34,
        metalness: 0.04,
      });
      return { geometry: geo, material: mat, boundingRadius: 0.019 };
    }
    case 'nutAlmondPecan': {
      const pts = [
        new THREE.Vector2(0, -0.019),
        new THREE.Vector2(0.0085, -0.014),
        new THREE.Vector2(0.0125, -0.004),
        new THREE.Vector2(0.0105, 0.008),
        new THREE.Vector2(0.0045, 0.017),
        new THREE.Vector2(0, 0.021),
      ];
      const geo = new THREE.LatheGeometry(pts, 16);
      geo.scale(1.0, 1.0, 0.58);
      geo.rotateZ(Math.PI / 2);
      const mat = new THREE.MeshStandardMaterial({
        color: primaryHex,
        bumpMap: textures.woodBump,
        bumpScale: 0.0025,
        roughness: 0.56,
        metalness: 0.02,
      });
      return { geometry: geo, material: mat, boundingRadius: 0.02 };
    }
    case 'blueberry': {
      const geo = new THREE.SphereGeometry(0.0145, 18, 16);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const lobe = 1 + 0.07 * Math.sin(vx * 360) * Math.sin(vy * 360) * Math.cos(vz * 360);
        const cap = vy > 0.009 ? 0.88 : 1.0;
        pos.setXYZ(i, vx * lobe * 1.05, vy * lobe * 0.92 * cap, vz * lobe * 1.05);
      }
      geo.computeVertexNormals();
      const mat = new THREE.MeshPhysicalMaterial({
        color: primaryHex,
        roughness: 0.34,
        metalness: 0.02,
        clearcoat: 0.55,
        clearcoatRoughness: 0.25,
        sheen: 0.45,
        sheenColor: new THREE.Color('#6F78B8'),
      });
      return { geometry: geo, material: mat, boundingRadius: 0.0155 };
    }
    case 'strawberrySlice': {
      const geo = new THREE.CylinderGeometry(0.0195, 0.0175, 0.0065, 16);
      geo.scale(1.08, 1, 0.88);
      const mat = new THREE.MeshPhysicalMaterial({
        map: textures.strawberryTex,
        roughness: 0.36,
        clearcoat: 0.38,
        clearcoatRoughness: 0.22,
      });
      return { geometry: geo, material: mat, boundingRadius: 0.021 };
    }
    case 'coconutFlake': {
      const geo = new THREE.PlaneGeometry(0.032, 0.015, 6, 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        pos.setZ(i, Math.sin((x / 0.016) * 1.4) * 0.005 + Math.abs(y) * 0.14);
      }
      geo.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({
        color: primaryHex,
        roughness: 0.72,
        metalness: 0.0,
        side: THREE.DoubleSide,
      });
      return { geometry: geo, material: mat, boundingRadius: 0.018 };
    }
    case 'seedBlend': {
      const pts = [
        new THREE.Vector2(0, -0.013),
        new THREE.Vector2(0.006, -0.008),
        new THREE.Vector2(0.008, 0),
        new THREE.Vector2(0.0045, 0.008),
        new THREE.Vector2(0, 0.013),
      ];
      const geo = new THREE.LatheGeometry(pts, 12);
      geo.scale(1.0, 1.0, 0.34);
      geo.rotateZ(Math.PI / 2);
      const mat = new THREE.MeshStandardMaterial({
        color: secondaryHex === '#2B2D30' ? primaryHex : secondaryHex,
        roughness: 0.45,
        metalness: 0.04,
      });
      return { geometry: geo, material: mat, boundingRadius: 0.014 };
    }
  }
}

export function createTableAndSunlitRoom(
  textures: SharedMaterials,
  isSoftwareGl: boolean
): {
  roomGroup: THREE.Group;
  sunbeamMeshes: THREE.Mesh[];
  dustPoints: THREE.Points;
  spoonGroup: THREE.Group;
  spoonRestPos: THREE.Vector3;
  spoonRestRot: THREE.Euler;
  mugGroup: THREE.Group;
  mugRestPos: THREE.Vector3;
  mugRestRot: THREE.Euler;
  coffeeTop: THREE.Mesh;
  mugHitProxy: THREE.Mesh;
} {
  const roomGroup = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodColor,
    roughnessMap: textures.woodRough,
    bumpMap: textures.woodBump,
    bumpScale: 0.0035,
    roughness: 0.46,
    metalness: 0.02,
  });
  textures.woodColor.repeat.set(1.6, 1.2);
  textures.woodRough.repeat.set(1.6, 1.2);
  textures.woodBump.repeat.set(1.6, 1.2);

  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.08, 2.6), woodMat);
  tableTop.position.set(0, -0.04, 0.05);
  tableTop.receiveShadow = true;
  tableTop.castShadow = true;
  roomGroup.add(tableTop);

  const trimMat = new THREE.MeshStandardMaterial({
    color: '#9C6B3F',
    roughness: 0.55,
    metalness: 0.03,
  });
  const apron = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.11, 2.35), trimMat);
  apron.position.set(0, -0.135, 0.05);
  apron.receiveShadow = true;
  roomGroup.add(apron);

  const legGeo = new THREE.CylinderGeometry(0.052, 0.036, 1.2, 16);
  const legOffsets: [number, number][] = [
    [-1.65, -0.95],
    [1.65, -0.95],
    [-1.65, 1.05],
    [1.65, 1.05],
  ];
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Mesh(legGeo, trimMat);
    leg.position.set(lx, -0.78, lz);
    roomGroup.add(leg);
  }

  const plasterMat = new THREE.MeshStandardMaterial({
    map: textures.plasterColor,
    roughness: 0.9,
    metalness: 0.0,
  });
  textures.plasterColor.repeat.set(2, 2);

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(11, 6.5), plasterMat);
  backWall.position.set(0.3, 1.7, -2.05);
  backWall.receiveShadow = true;
  roomGroup.add(backWall);

  const leftWallX = -2.18;
  const wallLower = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 7.0), plasterMat);
  wallLower.position.set(leftWallX, -0.88, 0.2);
  wallLower.receiveShadow = true;
  roomGroup.add(wallLower);

  const wallUpper = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 7.0), plasterMat);
  wallUpper.position.set(leftWallX, 3.65, 0.2);
  wallUpper.receiveShadow = true;
  roomGroup.add(wallUpper);

  const wallBackPillar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.35, 2.4), plasterMat);
  wallBackPillar.position.set(leftWallX, 1.38, -2.6);
  wallBackPillar.receiveShadow = true;
  roomGroup.add(wallBackPillar);

  const wallFrontPillar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.35, 2.8), plasterMat);
  wallFrontPillar.position.set(leftWallX, 1.38, 2.3);
  wallFrontPillar.receiveShadow = true;
  roomGroup.add(wallFrontPillar);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 6.5), plasterMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(2.38, 1.7, 0.2);
  rightWall.receiveShadow = true;
  roomGroup.add(rightWall);

  // Left-side Window + Exterior Garden + Foliage Shadow Gobos
  const windowGroup = new THREE.Group();
  windowGroup.position.set(leftWallX, 1.38, -0.25);

  const outsideBackdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 3.4),
    new THREE.MeshBasicMaterial({ map: textures.windowBackdrop })
  );
  outsideBackdrop.rotation.y = Math.PI / 2;
  outsideBackdrop.position.set(-0.72, 0.05, 0);
  windowGroup.add(outsideBackdrop);

  const goboMat = new THREE.MeshStandardMaterial({
    color: '#638248',
    roughness: 0.7,
    side: THREE.DoubleSide,
  });
  const goboCoords = [
    [-0.35, 0.52, -0.45, 0.22],
    [-0.35, 0.35, -0.18, 0.18],
    [-0.35, 0.65, 0.35, 0.24],
    [-0.35, 0.22, 0.55, 0.2],
    [-0.35, 0.74, -0.75, 0.2],
  ];
  for (const [gx, gy, gz, gr] of goboCoords) {
    const leafPatch = new THREE.Mesh(new THREE.CircleGeometry(gr, 8), goboMat);
    leafPatch.rotation.y = Math.PI / 2;
    leafPatch.position.set(gx, gy, gz);
    leafPatch.castShadow = true;
    windowGroup.add(leafPatch);
  }

  const frameMat = new THREE.MeshStandardMaterial({
    color: '#D4B692',
    roughness: 0.62,
    metalness: 0.02,
  });

  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 2.45), frameMat);
  sill.position.set(0.06, -1.16, 0);
  sill.castShadow = true;
  sill.receiveShadow = true;
  windowGroup.add(sill);

  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 2.38), frameMat);
  topFrame.position.set(0.02, 1.15, 0);
  windowGroup.add(topFrame);

  const leftJamb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.32, 0.07), frameMat);
  leftJamb.position.set(0.02, 0, -1.15);
  windowGroup.add(leftJamb);

  const rightJamb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.32, 0.07), frameMat);
  rightJamb.position.set(0.02, 0, 1.15);
  windowGroup.add(rightJamb);

  const vMullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.24, 0.048), frameMat);
  vMullion.position.set(0.02, 0, 0);
  vMullion.castShadow = true;
  windowGroup.add(vMullion);

  const hMullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.048, 2.24), frameMat);
  hMullion.position.set(0.02, 0.14, 0);
  hMullion.castShadow = true;
  windowGroup.add(hMullion);

  const glassPane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.22, 2.22),
    new THREE.MeshPhysicalMaterial({
      color: '#FFFDF5',
      roughness: 0.08,
      metalness: 0.0,
      transparent: true,
      opacity: isSoftwareGl ? 0.12 : 0.16,
      reflectivity: 0.85,
      depthWrite: false,
    })
  );
  glassPane.rotation.y = Math.PI / 2;
  glassPane.position.set(0.01, 0, 0);
  windowGroup.add(glassPane);

  const curtainMat = new THREE.MeshStandardMaterial({
    color: '#F5EFE5',
    roughness: 0.94,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  for (const side of [-1, 1]) {
    const curtainGeo = new THREE.CylinderGeometry(0.13, 0.17, 2.5, 12, 6, true, 0, Math.PI * 1.15);
    const curtain = new THREE.Mesh(curtainGeo, curtainMat);
    curtain.position.set(0.14, -0.02, side * 1.14);
    curtain.rotation.y = side > 0 ? Math.PI * 0.7 : -Math.PI * 0.25;
    curtain.castShadow = true;
    windowGroup.add(curtain);
  }
  roomGroup.add(windowGroup);

  const sunbeamMeshes: THREE.Mesh[] = [];
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color('#FFE2A8') },
      uOpacity: { value: 0.08 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform vec3 uColor;
      uniform float uOpacity;
      void main() {
        float edgeX = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
        float fadeY = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        float alpha = edgeX * fadeY * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });

  const beamConfigs = [
    { pos: [-0.95, 0.92, -0.25], rotZ: -0.68, rotY: 0.12, w: 1.4, h: 3.1 },
    { pos: [-0.82, 0.85, 0.18], rotZ: -0.72, rotY: -0.1, w: 1.1, h: 2.9 },
  ];
  for (const cfg of beamConfigs) {
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(cfg.w, cfg.h), beamMat);
    beam.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    beam.rotation.set(0.18, cfg.rotY, cfg.rotZ);
    beam.renderOrder = 5;
    roomGroup.add(beam);
    sunbeamMeshes.push(beam);
  }

  const moteCount = 64;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = -1.7 + Math.random() * 2.5;
    motePos[i * 3 + 1] = 0.15 + Math.random() * 1.35;
    motePos[i * 3 + 2] = -0.85 + Math.random() * 1.4;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: '#FFF4D2',
    size: 0.013,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const dustPoints = new THREE.Points(moteGeo, moteMat);
  roomGroup.add(dustPoints);

  // Carved Warm Wooden Spoon resting cleanly ON TOP of the oak table (zero table sinking!)
  const spoonGroup = new THREE.Group();
  const spoonWoodMat = new THREE.MeshStandardMaterial({
    color: '#9A5B31',
    bumpMap: textures.woodBump,
    bumpScale: 0.0022,
    roughness: 0.4,
    metalness: 0.03,
  });
  // Solid carved concave spoon bowl whose lowest point sits strictly above tabletop y=0.006
  const spoonOuterProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.022, 0.002),
    new THREE.Vector2(0.038, 0.011),
    new THREE.Vector2(0.044, 0.022),
    new THREE.Vector2(0.039, 0.023),
    new THREE.Vector2(0.028, 0.013),
    new THREE.Vector2(0.0, 0.008),
  ];
  const spoonBowlGeo = new THREE.LatheGeometry(spoonOuterProfile, 24);
  spoonBowlGeo.scale(1.28, 1.0, 0.88);
  const spoonBowl = new THREE.Mesh(spoonBowlGeo, spoonWoodMat);
  spoonBowl.position.set(-0.088, 0.006, 0);
  spoonBowl.castShadow = true;
  spoonBowl.receiveShadow = true;
  spoonGroup.add(spoonBowl);

  // Curved wooden handle without scaling away its Y clearance above the tabletop
  const spoonHandlePts = [
    new THREE.Vector3(-0.046, 0.022, 0),
    new THREE.Vector3(0.028, 0.020, 0),
    new THREE.Vector3(0.155, 0.032, 0),
  ];
  const spoonHandleGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(spoonHandlePts),
    16,
    0.0085,
    10,
    false
  );
  // Flatten cross section around handle's mean height (y=0.024) so minY stays >= 0.015!
  const shPos = spoonHandleGeo.attributes.position;
  for (let i = 0; i < shPos.count; i++) {
    const vy = shPos.getY(i);
    shPos.setY(i, 0.022 + (vy - 0.022) * 0.62);
    shPos.setZ(i, shPos.getZ(i) * 1.28);
  }
  spoonHandleGeo.computeVertexNormals();
  const spoonHandle = new THREE.Mesh(spoonHandleGeo, spoonWoodMat);
  spoonHandle.castShadow = true;
  spoonHandle.receiveShadow = true;
  spoonGroup.add(spoonHandle);
  spoonGroup.add(createContactShadowPlane(textures.contactShadowTex, 0.34, 0.14, 0.42));

  const spoonRestPos = new THREE.Vector3(-0.34, 0.003, 0.50);
  const spoonRestRot = new THREE.Euler(0, -0.45, 0);
  spoonGroup.position.copy(spoonRestPos);
  spoonGroup.rotation.copy(spoonRestRot);
  roomGroup.add(spoonGroup);

  // Folded Striped Linen Towel at front-right
  const towelGroup = new THREE.Group();
  const towelMat = new THREE.MeshStandardMaterial({
    map: textures.towelColor,
    bumpMap: textures.towelBump,
    bumpScale: 0.004,
    roughness: 0.92,
  });
  const towelBase = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.02, 0.40), towelMat);
  towelBase.position.y = 0.01;
  towelBase.castShadow = true;
  towelBase.receiveShadow = true;
  towelGroup.add(towelBase);

  const towelFoldTop = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.016, 0.36), towelMat);
  towelFoldTop.position.set(0.01, 0.026, 0.01);
  towelFoldTop.rotation.y = 0.03;
  towelFoldTop.castShadow = true;
  towelFoldTop.receiveShadow = true;
  towelGroup.add(towelFoldTop);
  towelGroup.add(createContactShadowPlane(textures.contactShadowTex, 0.38, 0.48, 0.38));
  towelGroup.position.set(0.62, 0, 0.42);
  towelGroup.rotation.y = -0.34;
  roomGroup.add(towelGroup);

  // Glass Storage Jar with Bamboo Lid filled with Granola (back-left)
  const jarGroup = new THREE.Group();
  const jarOatColor = textures.oatColor.clone();
  jarOatColor.repeat.set(2, 2);
  jarOatColor.needsUpdate = true;
  const jarOatBump = textures.oatBump.clone();
  jarOatBump.repeat.set(2, 2);
  jarOatBump.needsUpdate = true;
  const jarGranolaCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.112, 0.114, 0.22, 24),
    new THREE.MeshStandardMaterial({
      map: jarOatColor,
      bumpMap: jarOatBump,
      bumpScale: 0.008,
      roughness: 0.78,
    })
  );
  jarGranolaCore.position.y = 0.125;
  jarGranolaCore.castShadow = true;
  jarGroup.add(jarGranolaCore);

  const glassBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.124, 0.124, 0.29, 28),
    new THREE.MeshPhysicalMaterial({
      color: '#FFFFFF',
      roughness: 0.06,
      metalness: 0.0,
      clearcoat: 1.0,
      transparent: true,
      opacity: isSoftwareGl ? 0.32 : 0.24,
      depthWrite: false,
    })
  );
  glassBody.position.y = 0.15;
  glassBody.renderOrder = 3;
  jarGroup.add(glassBody);

  const bambooLid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.128, 0.128, 0.032, 28),
    new THREE.MeshStandardMaterial({
      color: '#CFA16B',
      bumpMap: textures.woodBump,
      bumpScale: 0.002,
      roughness: 0.52,
    })
  );
  bambooLid.position.y = 0.305;
  bambooLid.castShadow = true;
  bambooLid.receiveShadow = true;
  jarGroup.add(bambooLid);
  jarGroup.add(createContactShadowPlane(textures.contactShadowTex, 0.36, 0.36, 0.44));
  jarGroup.position.set(-1.12, 0, -0.92);
  roomGroup.add(jarGroup);

  // Matching Speckled Ceramic Coffee Mug (back-right) + Wooden Coaster + Click Hit Proxy
  const mugCoaster = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.108, 0.012, 24),
    new THREE.MeshStandardMaterial({ color: '#B48252', roughness: 0.58 })
  );
  mugCoaster.position.set(1.08, 0.006, -0.82);
  mugCoaster.receiveShadow = true;
  roomGroup.add(mugCoaster);

  const mugGroup = new THREE.Group();
  const mugCeramicMat = new THREE.MeshPhysicalMaterial({
    map: textures.ceramicColor,
    bumpMap: textures.ceramicBump,
    bumpScale: 0.003,
    roughness: 0.26,
    clearcoat: 0.55,
  });
  const mugBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.082, 0.072, 0.155, 28),
    mugCeramicMat
  );
  mugBody.position.y = 0.09;
  mugBody.castShadow = true;
  mugBody.receiveShadow = true;
  mugGroup.add(mugBody);

  const mugRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.08, 0.005, 10, 28),
    new THREE.MeshStandardMaterial({ color: '#5C3B24', roughness: 0.34 })
  );
  mugRim.rotation.x = Math.PI / 2;
  mugRim.position.y = 0.168;
  mugGroup.add(mugRim);

  const coffeeTop = new THREE.Mesh(
    new THREE.CircleGeometry(0.073, 24),
    new THREE.MeshPhysicalMaterial({ color: '#2B180D', roughness: 0.08, clearcoat: 0.8 })
  );
  coffeeTop.rotation.x = -Math.PI / 2;
  coffeeTop.position.y = 0.162;
  mugGroup.add(coffeeTop);

  const mugHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.038, 0.0095, 10, 20, Math.PI),
    mugCeramicMat
  );
  mugHandle.rotation.z = -Math.PI / 2;
  mugHandle.position.set(0.08, 0.09, 0);
  mugHandle.castShadow = true;
  mugGroup.add(mugHandle);

  const mugHitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.125, 0.115, 0.21, 14),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  mugHitProxy.position.y = 0.105;
  mugHitProxy.layers.set(1);
  mugHitProxy.userData.isCoffeeMug = true;
  mugGroup.add(mugHitProxy);

  mugGroup.add(createContactShadowPlane(textures.contactShadowTex, 0.28, 0.28, 0.42));
  const mugRestPos = new THREE.Vector3(1.08, 0.012, -0.82);
  const mugRestRot = new THREE.Euler(0, -0.6, 0);
  mugGroup.position.copy(mugRestPos);
  mugGroup.rotation.copy(mugRestRot);
  roomGroup.add(mugGroup);

  // Potted Variegated Pothos Plant in White Stoneware Planter (far back-left)
  const plantGroup = new THREE.Group();
  const planter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.135, 0.26, 28),
    new THREE.MeshStandardMaterial({ color: '#EDE7DC', roughness: 0.72 })
  );
  planter.position.y = 0.13;
  planter.castShadow = true;
  planter.receiveShadow = true;
  plantGroup.add(planter);

  const leafMat = new THREE.MeshPhysicalMaterial({
    map: textures.leafTex,
    roughness: 0.38,
    clearcoat: 0.35,
    side: THREE.DoubleSide,
  });
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.06, 0.03, 0.08, 0.11, 0, 0.17);
  leafShape.bezierCurveTo(-0.08, 0.11, -0.06, 0.03, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 8);

  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + (i % 2) * 0.2;
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    const r = 0.04 + (i % 3) * 0.045;
    leaf.position.set(Math.cos(a) * r, 0.27 + (i % 4) * 0.045, Math.sin(a) * r);
    leaf.rotation.set(0.55 + (i % 3) * 0.24, a + Math.PI / 2, i % 2 === 0 ? 0.2 : -0.2);
    leaf.scale.setScalar(0.85 + (i % 3) * 0.25);
    leaf.castShadow = true;
    plantGroup.add(leaf);
  }
  plantGroup.add(createContactShadowPlane(textures.contactShadowTex, 0.46, 0.46, 0.45));
  plantGroup.position.set(-0.68, 0, -1.24);
  roomGroup.add(plantGroup);

  return {
    roomGroup,
    sunbeamMeshes,
    dustPoints,
    spoonGroup,
    spoonRestPos,
    spoonRestRot,
    mugGroup,
    mugRestPos,
    mugRestRot,
    coffeeTop,
    mugHitProxy,
  };
}

/**
 * Hero artisanal stoneware ceramic bowl on a braided woven jute placemat.
 * No generic base mound: only actual added pieces + optional concave honey pool!
 */
export function createCeramicBowl(textures: SharedMaterials): {
  bowlGroup: THREE.Group;
  coasterGroup: THREE.Group;
  honeyPoolMesh: THREE.Mesh;
  settledPiecesGroup: THREE.Group;
  bowlHitProxy: THREE.Mesh;
} {
  const coasterGroup = new THREE.Group();

  const matRadius = 0.38;
  const matMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(matRadius, matRadius + 0.012, 0.016, 48),
    new THREE.MeshStandardMaterial({
      map: textures.juteColor,
      bumpMap: textures.juteBump,
      bumpScale: 0.016,
      roughness: 0.9,
      metalness: 0.0,
    })
  );
  matMesh.position.y = 0.008;
  matMesh.receiveShadow = true;
  matMesh.castShadow = true;
  coasterGroup.add(matMesh);

  const matEdge = new THREE.Mesh(
    new THREE.TorusGeometry(matRadius, 0.009, 10, 48),
    new THREE.MeshStandardMaterial({
      color: '#BA966A',
      bumpMap: textures.juteBump,
      bumpScale: 0.012,
      roughness: 0.92,
    })
  );
  matEdge.rotation.x = Math.PI / 2;
  matEdge.position.y = 0.009;
  matEdge.receiveShadow = true;
  coasterGroup.add(matEdge);

  coasterGroup.add(createContactShadowPlane(textures.contactShadowTex, 0.94, 0.94, 0.52));

  const bowlGroup = new THREE.Group();
  bowlGroup.position.set(0, 0.016, 0);

  // Hand-thrown stoneware profile (interior radius strictly checked in GranolaSceneManager!)
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.002),
    new THREE.Vector2(0.145, 0.002),
    new THREE.Vector2(0.158, 0.016),
    new THREE.Vector2(0.185, 0.036),
    new THREE.Vector2(0.245, 0.088),
    new THREE.Vector2(0.288, 0.165),
    new THREE.Vector2(0.306, 0.242),
    new THREE.Vector2(0.308, 0.258),
    new THREE.Vector2(0.298, 0.266),
    new THREE.Vector2(0.288, 0.258),
    new THREE.Vector2(0.272, 0.175),
    new THREE.Vector2(0.228, 0.102),
    new THREE.Vector2(0.152, 0.048),
    new THREE.Vector2(0.065, 0.028),
    new THREE.Vector2(0.0, 0.025),
  ];

  const bowlGeo = new THREE.LatheGeometry(profile, 56);
  bowlGeo.computeVertexNormals();

  const ceramicMat = new THREE.MeshPhysicalMaterial({
    map: textures.ceramicColor,
    bumpMap: textures.ceramicBump,
    bumpScale: 0.004,
    roughness: 0.24,
    metalness: 0.02,
    clearcoat: 0.62,
    clearcoatRoughness: 0.16,
  });

  const bowlMesh = new THREE.Mesh(bowlGeo, ceramicMat);
  bowlMesh.castShadow = true;
  bowlMesh.receiveShadow = true;
  bowlGroup.add(bowlMesh);

  const rimGeo = new THREE.TorusGeometry(0.298, 0.009, 14, 56);
  rimGeo.rotateX(Math.PI / 2);
  const rimMesh = new THREE.Mesh(
    rimGeo,
    new THREE.MeshPhysicalMaterial({
      color: '#5C3B24',
      roughness: 0.28,
      clearcoat: 0.52,
    })
  );
  rimMesh.position.y = 0.261;
  bowlGroup.add(rimMesh);

  // Concave translucent golden amber honey pool (only shown when honey is added!)
  const poolGeo = new THREE.CylinderGeometry(0.175, 0.125, 0.012, 32);
  const poolMat = new THREE.MeshPhysicalMaterial({
    color: '#E59417',
    roughness: 0.04,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    ior: 1.49,
    transparent: true,
    opacity: 0.88,
  });
  const honeyPoolMesh = new THREE.Mesh(poolGeo, poolMat);
  honeyPoolMesh.position.y = 0.036;
  honeyPoolMesh.scale.set(0.01, 0.01, 0.01);
  honeyPoolMesh.visible = false;
  bowlGroup.add(honeyPoolMesh);

  const settledPiecesGroup = new THREE.Group();
  bowlGroup.add(settledPiecesGroup);

  // Click collider for raising & inspecting the bowl up close
  const bowlHitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.30, 0.22, 0.26, 20),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  bowlHitProxy.position.y = 0.13;
  bowlHitProxy.layers.set(1);
  bowlHitProxy.userData.isMainBowl = true;
  bowlGroup.add(bowlHitProxy);

  return { bowlGroup, coasterGroup, honeyPoolMesh, settledPiecesGroup, bowlHitProxy };
}

export interface IngredientStationHandle {
  spec: IngredientSpec;
  rootGroup: THREE.Group;
  visualGroup: THREE.Group;
  hitProxy: THREE.Mesh;
  basePosition: THREE.Vector3;
  setRemainingRatio: (ratio: number) => void;
}

export function createIngredientStation(
  spec: IngredientSpec,
  position: THREE.Vector3,
  textures: SharedMaterials,
  isSoftwareGl: boolean
): IngredientStationHandle {
  const rootGroup = new THREE.Group();
  rootGroup.position.copy(position);

  const visualGroup = new THREE.Group();
  rootGroup.add(visualGroup);

  rootGroup.add(createContactShadowPlane(textures.contactShadowTex, 0.34, 0.34, 0.42));

  const vesselCeramicMat = new THREE.MeshPhysicalMaterial({
    map: textures.ceramicColor,
    bumpMap: textures.ceramicBump,
    bumpScale: 0.0025,
    roughness: 0.26,
    clearcoat: 0.52,
    clearcoatRoughness: 0.18,
  });

  const woodScoopMat = new THREE.MeshStandardMaterial({
    color: '#A57246',
    bumpMap: textures.woodBump,
    bumpScale: 0.002,
    roughness: 0.52,
    metalness: 0.02,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: '#C79B52',
    roughness: 0.26,
    metalness: 0.78,
  });

  const { geometry: pieceGeo, material: pieceMat } = createPieceAsset(
    spec.pieceShape,
    spec.primaryColor,
    spec.secondaryColor,
    textures
  );

  let honeyCore: THREE.Mesh | null = null;
  let moundMesh: THREE.Mesh | null = null;
  let instMesh: THREE.InstancedMesh | null = null;
  const maxPieceCount = 24;

  if (spec.vesselStyle === 'honeyJar') {
    const coaster = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.115, 0.008, 24),
      new THREE.MeshStandardMaterial({ color: '#D3C0A5', roughness: 0.9 })
    );
    coaster.position.y = 0.004;
    coaster.receiveShadow = true;
    visualGroup.add(coaster);

    honeyCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.074, 0.135, 24),
      new THREE.MeshPhysicalMaterial({
        color: '#E59417',
        roughness: 0.04,
        clearcoat: 1.0,
        ior: 1.49,
        transparent: true,
        opacity: 0.92,
      })
    );
    honeyCore.position.y = 0.082;
    honeyCore.castShadow = true;
    visualGroup.add(honeyCore);

    const jarPts = [
      new THREE.Vector2(0.0, 0.008),
      new THREE.Vector2(0.082, 0.008),
      new THREE.Vector2(0.088, 0.025),
      new THREE.Vector2(0.088, 0.145),
      new THREE.Vector2(0.068, 0.168),
      new THREE.Vector2(0.072, 0.185),
    ];
    const jar = new THREE.Mesh(
      new THREE.LatheGeometry(jarPts, 28),
      new THREE.MeshPhysicalMaterial({
        color: '#FFFFFF',
        roughness: 0.06,
        metalness: 0.0,
        transparent: true,
        opacity: isSoftwareGl ? 0.34 : 0.25,
        clearcoat: 1.0,
        depthWrite: false,
      })
    );
    jar.renderOrder = 3;
    visualGroup.add(jar);

    const dipperGroup = new THREE.Group();
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0055, 0.0055, 0.18, 12),
      woodScoopMat
    );
    handle.position.y = 0.095;
    dipperGroup.add(handle);
    for (let r = 0; r < 4; r++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.0135 - Math.abs(r - 1.5) * 0.0012, 0.0042, 10, 18),
        new THREE.MeshPhysicalMaterial({ color: '#D48A25', roughness: 0.12, clearcoat: 0.95 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.012 + r * 0.0105;
      dipperGroup.add(ring);
    }
    dipperGroup.position.set(0.012, 0.108, 0);
    dipperGroup.rotation.z = -0.35;
    dipperGroup.rotation.x = 0.18;
    visualGroup.add(dipperGroup);
  } else if (spec.vesselStyle === 'woodScoop') {
    const basePts = [
      new THREE.Vector2(0, 0.001),
      new THREE.Vector2(0.08, 0.001),
      new THREE.Vector2(0.115, 0.036),
      new THREE.Vector2(0.122, 0.072),
      new THREE.Vector2(0.112, 0.075),
      new THREE.Vector2(0.095, 0.042),
      new THREE.Vector2(0, 0.018),
    ];
    const bowl = new THREE.Mesh(new THREE.LatheGeometry(basePts, 28), woodScoopMat);
    bowl.castShadow = true;
    bowl.receiveShadow = true;
    visualGroup.add(bowl);

    // Resting mini wooden scoop cleanly propped ON TOP of the dish rim (zero table sinking!)
    const scoopHandle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.007, 0.085, 10),
      new THREE.MeshStandardMaterial({ color: '#C29062', roughness: 0.5 })
    );
    scoopHandle.rotation.z = -0.78;
    scoopHandle.position.set(0.105, 0.095, 0.015);
    scoopHandle.castShadow = true;
    visualGroup.add(scoopHandle);
  } else if (spec.vesselStyle === 'glassCup') {
    const cupPts = [
      new THREE.Vector2(0, 0.002),
      new THREE.Vector2(0.075, 0.002),
      new THREE.Vector2(0.098, 0.088),
      new THREE.Vector2(0.088, 0.088),
      new THREE.Vector2(0.068, 0.018),
      new THREE.Vector2(0, 0.016),
    ];
    const cup = new THREE.Mesh(new THREE.LatheGeometry(cupPts, 24), vesselCeramicMat);
    cup.castShadow = true;
    cup.receiveShadow = true;
    visualGroup.add(cup);

    const brassRim = new THREE.Mesh(new THREE.TorusGeometry(0.093, 0.005, 8, 28), brassMat);
    brassRim.rotation.x = Math.PI / 2;
    brassRim.position.y = 0.088;
    visualGroup.add(brassRim);

    const spoonHandle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.006, 0.09, 8),
      brassMat
    );
    spoonHandle.rotation.z = -0.75;
    spoonHandle.position.set(0.092, 0.105, 0);
    visualGroup.add(spoonHandle);
  } else {
    const heightScale = spec.vesselStyle === 'pinchBowl' ? 1.15 : 0.85;
    const dishPts = [
      new THREE.Vector2(0, 0.001),
      new THREE.Vector2(0.072, 0.001),
      new THREE.Vector2(0.112, 0.036 * heightScale),
      new THREE.Vector2(0.12, 0.068 * heightScale),
      new THREE.Vector2(0.11, 0.07 * heightScale),
      new THREE.Vector2(0.094, 0.038 * heightScale),
      new THREE.Vector2(0, 0.016),
    ];
    const dish = new THREE.Mesh(new THREE.LatheGeometry(dishPts, 28), vesselCeramicMat);
    dish.castShadow = true;
    dish.receiveShadow = true;
    visualGroup.add(dish);

    const glazeRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.115, 0.0045, 8, 28),
      new THREE.MeshStandardMaterial({ color: '#5C3B24', roughness: 0.3 })
    );
    glazeRing.rotation.x = Math.PI / 2;
    glazeRing.position.y = 0.069 * heightScale;
    visualGroup.add(glazeRing);
  }

  if (spec.vesselStyle !== 'honeyJar') {
    const moundGeo = new THREE.SphereGeometry(0.092, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48);
    moundGeo.scale(1, 0.44, 1);
    const moundMat =
      spec.id === 'oats'
        ? new THREE.MeshStandardMaterial({
            map: textures.oatColor,
            bumpMap: textures.oatBump,
            bumpScale: 0.008,
            roughness: 0.78,
          })
        : new THREE.MeshStandardMaterial({
            color: spec.primaryColor,
            roughness: 0.74,
            metalness: 0.02,
          });
    moundMesh = new THREE.Mesh(moundGeo, moundMat);
    moundMesh.position.y = 0.036;
    moundMesh.receiveShadow = true;
    moundMesh.castShadow = true;
    visualGroup.add(moundMesh);

    instMesh = new THREE.InstancedMesh(pieceGeo, pieceMat, maxPieceCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < maxPieceCount; i++) {
      const r = Math.sqrt((i + 0.5) / maxPieceCount) * 0.076;
      const theta = i * 2.39996;
      const domeY = 0.056 + Math.cos((r / 0.092) * (Math.PI / 2)) * 0.025;
      dummy.position.set(Math.cos(theta) * r, domeY, Math.sin(theta) * r);
      dummy.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      );
      dummy.scale.setScalar(0.84 + Math.random() * 0.34);
      dummy.updateMatrix();
      instMesh.setMatrixAt(i, dummy.matrix);
    }
    instMesh.instanceMatrix.needsUpdate = true;
    instMesh.computeBoundingSphere();
    instMesh.castShadow = true;
    visualGroup.add(instMesh);
  }

  const hitGeo = new THREE.CylinderGeometry(0.135, 0.135, 0.22, 16);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitProxy = new THREE.Mesh(hitGeo, hitMat);
  hitProxy.position.y = 0.11;
  hitProxy.layers.set(1);
  hitProxy.userData.ingredientId = spec.id;
  rootGroup.add(hitProxy);

  const setRemainingRatio = (ratio: number) => {
    const clamped = THREE.MathUtils.clamp(ratio, 0, 1);
    if (honeyCore) {
      if (clamped <= 0.001) {
        honeyCore.visible = false;
      } else {
        honeyCore.visible = true;
        honeyCore.scale.set(1, clamped, 1);
        honeyCore.position.y = 0.015 + 0.067 * clamped;
      }
    }
    if (moundMesh && instMesh) {
      if (clamped <= 0.001) {
        moundMesh.visible = false;
        instMesh.visible = false;
        instMesh.count = 0;
      } else {
        moundMesh.visible = true;
        moundMesh.scale.set(0.75 + 0.25 * clamped, 0.25 + 0.75 * clamped, 0.75 + 0.25 * clamped);
        moundMesh.position.y = 0.018 + 0.018 * clamped;
        instMesh.visible = true;
        instMesh.count = Math.max(3, Math.round(maxPieceCount * clamped));
        instMesh.position.y = -(1 - clamped) * 0.022;
      }
    }
  };

  return {
    spec,
    rootGroup,
    visualGroup,
    hitProxy,
    basePosition: position.clone(),
    setRemainingRatio,
  };
}

export interface HolaBagHandle {
  bagGroup: THREE.Group;
  frontLabelMat: THREE.MeshPhysicalMaterial;
  backLabelMat: THREE.MeshStandardMaterial;
  topLeftFold: THREE.Mesh;
  topRightFold: THREE.Mesh;
  sealClip: THREE.Mesh;
  bagFillPieces: THREE.Group;
  bagHitProxy: THREE.Mesh;
  bagNameHitProxy: THREE.Mesh;
  updatePackaging: (opts: {
    accentColor: string;
    blendTitle: string;
    netWeightLabel: string;
    customerName: string;
    ingredientsLine: string;
    nutritionLine: string;
  }) => void;
}

/**
 * Authentic Hola Granola gusseted kraft box-pouch matching reference photos
 * with clear front window, strictly interior-contained pieces, folded gable top,
 * and clickable handwritten back signature area.
 */
export function createHolaGranolaBag(
  textures: SharedMaterials,
  maxAnisotropy: number
): HolaBagHandle {
  const bagGroup = new THREE.Group();

  const initialPack = createHolaPackagingTextures(maxAnisotropy, {
    accentColor: '#D93829',
    blendTitle: 'THE\nCLASSIC',
    netWeightLabel: 'NET WT 0g',
    customerName: '',
    ingredientsLine: 'Slow-Roasted Oats',
    nutritionLine: '0 kcal · 0g protein',
  });

  bagGroup.add(createContactShadowPlane(textures.contactShadowTex, 0.56, 0.36, 0.48));

  const bagW = 0.34;
  const bagH = 0.51;
  const bagD = 0.15;

  const sideKraftMat = new THREE.MeshStandardMaterial({
    map: initialPack.sideKraftTex,
    roughness: 0.78,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  // Back face with live handwritten customer name & nutrition back-label
  const backLabelMat = new THREE.MeshStandardMaterial({
    map: initialPack.backTex,
    roughness: 0.72,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const backMesh = new THREE.Mesh(new THREE.PlaneGeometry(bagW, bagH), backLabelMat);
  backMesh.position.set(0, bagH / 2 + 0.004, -bagD / 2);
  backMesh.rotation.y = Math.PI;
  backMesh.castShadow = true;
  backMesh.receiveShadow = true;
  bagGroup.add(backMesh);

  // Bottom floor
  const bottomMesh = new THREE.Mesh(new THREE.PlaneGeometry(bagW, bagD), sideKraftMat);
  bottomMesh.rotation.x = Math.PI / 2;
  bottomMesh.position.set(0, 0.005, 0);
  bagGroup.add(bottomMesh);

  // Left & Right kraft gusset sides
  const sideGeo = new THREE.PlaneGeometry(bagD, bagH);
  const leftSide = new THREE.Mesh(sideGeo, sideKraftMat);
  leftSide.rotation.y = -Math.PI / 2;
  leftSide.position.set(-bagW / 2, bagH / 2 + 0.004, 0);
  leftSide.castShadow = true;
  bagGroup.add(leftSide);

  const rightSide = new THREE.Mesh(sideGeo, sideKraftMat);
  rightSide.rotation.y = Math.PI / 2;
  rightSide.position.set(bagW / 2, bagH / 2 + 0.004, 0);
  rightSide.castShadow = true;
  bagGroup.add(rightSide);

  // Interior-only container for mixed granola pieces (strictly behind z = +0.056 < bagD/2 = 0.075)
  const bagFillPieces = new THREE.Group();
  bagFillPieces.position.set(0, 0.018, 0);
  bagGroup.add(bagFillPieces);

  // Front printed kraft & colored band panel with clear viewing window
  const frontLabelMat = new THREE.MeshPhysicalMaterial({
    map: initialPack.frontTex,
    transparent: true,
    alphaTest: 0.02,
    roughness: 0.56,
    metalness: 0.0,
    clearcoat: 0.25,
    side: THREE.DoubleSide,
  });
  const frontMesh = new THREE.Mesh(new THREE.PlaneGeometry(bagW, bagH), frontLabelMat);
  frontMesh.position.set(0, bagH / 2 + 0.004, bagD / 2);
  frontMesh.castShadow = true;
  frontMesh.renderOrder = 4;
  bagGroup.add(frontMesh);

  // Top gable fold flaps
  const foldGeo = new THREE.PlaneGeometry(bagW, bagD * 0.55);
  const topLeftFold = new THREE.Mesh(foldGeo, sideKraftMat);
  topLeftFold.position.set(0, bagH + 0.004, -bagD * 0.25);
  topLeftFold.rotation.x = -0.35;
  bagGroup.add(topLeftFold);

  const topRightFold = new THREE.Mesh(foldGeo, sideKraftMat);
  topRightFold.position.set(0, bagH + 0.004, bagD * 0.25);
  topRightFold.rotation.x = 0.35;
  bagGroup.add(topRightFold);

  // Small brown kraft top seal tab
  const sealClip = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.022, 0.024),
    new THREE.MeshStandardMaterial({
      color: '#6E4627',
      emissive: '#C47735',
      emissiveIntensity: 0,
      roughness: 0.55,
    })
  );
  sealClip.position.set(0, bagH + 0.012, 0);
  sealClip.visible = false;
  bagGroup.add(sealClip);

  // Click collider for name signature area on the back of the carton
  const bagNameHitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.11, 0.025),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  bagNameHitProxy.position.set(0, 0.295, -bagD / 2 - 0.006);
  bagNameHitProxy.layers.set(1);
  bagNameHitProxy.userData.isBagNameArea = true;
  bagGroup.add(bagNameHitProxy);

  // Invisible hit collider for clicking the bag to flip Front / Back
  const bagHitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(bagW + 0.04, bagH + 0.06, bagD + 0.04),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  bagHitProxy.position.y = bagH / 2;
  bagHitProxy.layers.set(1);
  bagHitProxy.userData.isMainBag = true;
  bagGroup.add(bagHitProxy);

  const updatePackaging: HolaBagHandle['updatePackaging'] = (opts) => {
    const next = createHolaPackagingTextures(maxAnisotropy, opts);
    if (frontLabelMat.map) frontLabelMat.map.dispose();
    if (backLabelMat.map) backLabelMat.map.dispose();
    frontLabelMat.map = next.frontTex;
    backLabelMat.map = next.backTex;
    frontLabelMat.needsUpdate = true;
    backLabelMat.needsUpdate = true;
    next.sideKraftTex.dispose();
  };

  return {
    bagGroup,
    frontLabelMat,
    backLabelMat,
    topLeftFold,
    topRightFold,
    sealClip,
    bagFillPieces,
    bagHitProxy,
    bagNameHitProxy,
    updatePackaging,
  };
}
