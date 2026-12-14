import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface Phone3DSlotRefs {
  slots: (HTMLDivElement | null)[];
  getProgress: () => number;
  previewOutro: boolean;
  overrideScreenIndex: number | null;
}

const SCREEN_URLS = [
  '/essor-screens/cine-chill-event.webp',
  '/essor-screens/blehoun.webp',
  '/essor-screens/momo.webp',
  '/essor-screens/cachepass-map.webp',
  '/essor-screens/outro.webp',
  '/essor-screens/mtn-received.webp',
];

const CAMERA_FOV = 34;
const CAMERA_Z = 5.4;
const PHONE_OUTER_W = 1.0;
const PHONE_OUTER_H = 2.095;

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

function createRoundedPlaneGeometry(width: number, height: number, radius: number): THREE.ShapeGeometry {
  const geo = new THREE.ShapeGeometry(createRoundedRectShape(width, height, radius), 24);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x + width / 2) / width, (y + height / 2) / height);
  }
  uv.needsUpdate = true;
  return geo;
}

function createSoftShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 128);
    ctx.save();
    ctx.translate(128, 64);
    ctx.scale(1, 0.45);
    const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, 118);
    grad.addColorStop(0, 'rgba(6, 10, 32, 0.48)');
    grad.addColorStop(0.55, 'rgba(6, 10, 32, 0.16)');
    grad.addColorStop(1, 'rgba(6, 10, 32, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBackPlateMarkTexture(logoSrc: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const drawLabel = (logoImg?: HTMLImageElement) => {
    if (!ctx) return;
    ctx.clearRect(0, 0, 512, 512);
    if (logoImg) {
      ctx.save();
      ctx.globalAlpha = 0.85;
      const r = 18;
      const x = 216;
      const y = 176;
      const s = 80;
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + s, y, x + s, y + s, r);
      ctx.arcTo(x + s, y + s, x, y + s, r);
      ctx.arcTo(x, y + s, x, y, r);
      ctx.arcTo(x, y, x + s, y, r);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(logoImg, x, y, s, s);
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.font = '700 26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MIDEESSI', 256, 294);
    tex.needsUpdate = true;
  };

  drawLabel();
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => drawLabel(img);
  img.src = logoSrc;
  return tex;
}

function buildSmartphoneModel(
  initialTexture: THREE.Texture,
  backMarkTexture: THREE.Texture
): {
  group: THREE.Group;
  screenMaterial: THREE.ShaderMaterial;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  // 1. iPhone 17 Pro Max Forged Deep Blue Aluminum Unibody
  const bevelSize = 0.014;
  const bevelThickness = 0.014;
  const coreDepth = 0.084;
  const frameShape = createRoundedRectShape(
    PHONE_OUTER_W - bevelSize * 2,
    PHONE_OUTER_H - bevelSize * 2,
    0.165 - bevelSize
  );
  const frameGeo = track(
    new THREE.ExtrudeGeometry(frameShape, {
      depth: coreDepth,
      bevelEnabled: true,
      bevelThickness,
      bevelSize,
      bevelSegments: 10,
      curveSegments: 28,
    })
  );
  frameGeo.translate(0, 0, -coreDepth / 2);

  const deepBlueMetalMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x1d2956,
      metalness: 0.9,
      roughness: 0.24,
      clearcoat: 0.38,
      clearcoatRoughness: 0.2,
    })
  );
  group.add(new THREE.Mesh(frameGeo, deepBlueMetalMat));

  // 2. Authentic iPhone 17 Pro Max Side Hardware (Action + Vol +/- Left, Power + Camera Control Right, USB-C Bottom)
  const buttonMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b4d82,
      metalness: 0.94,
      roughness: 0.22,
    })
  );
  const addRailButton = (side: 'left' | 'right', y: number, h: number, mat: THREE.Material = buttonMat, protrude = 0.004) => {
    const bShape = createRoundedRectShape(0.018, h, 0.008);
    const bGeo = track(
      new THREE.ExtrudeGeometry(bShape, {
        depth: 0.014,
        bevelEnabled: true,
        bevelSize: 0.003,
        bevelThickness: 0.003,
        bevelSegments: 3,
      })
    );
    bGeo.translate(0, 0, -0.007);
    const btn = new THREE.Mesh(bGeo, mat);
    btn.rotation.y = Math.PI / 2;
    const xPos = side === 'right' ? PHONE_OUTER_W / 2 + protrude : -(PHONE_OUTER_W / 2 + protrude);
    btn.position.set(xPos, y, 0);
    group.add(btn);
  };

  // Left rail: Action Button + Volume Up + Volume Down
  addRailButton('left', 0.59, 0.075);
  addRailButton('left', 0.42, 0.145);
  addRailButton('left', 0.24, 0.145);

  // Right rail: Power / Side button + flush sapphire Camera Control button
  addRailButton('right', 0.34, 0.225);
  const camControlMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0b1228,
      metalness: 0.35,
      roughness: 0.15,
      clearcoat: 0.9,
    })
  );
  addRailButton('right', -0.35, 0.17, camControlMat, 0.0008);

  // Bottom USB-C port & precision speaker drills
  const portGeo = track(new THREE.BoxGeometry(0.145, 0.014, 0.038));
  const darkMetalMat = track(
    new THREE.MeshStandardMaterial({ color: 0x070910, metalness: 0.65, roughness: 0.45 })
  );
  const usbc = new THREE.Mesh(portGeo, darkMetalMat);
  usbc.position.set(0, -PHONE_OUTER_H / 2 + 0.004, 0);
  group.add(usbc);

  const drillGeo = track(new THREE.CylinderGeometry(0.0065, 0.0065, 0.006, 12));
  [-0.26, -0.22, -0.18, 0.18, 0.22, 0.26].forEach((dx) => {
    const hole = new THREE.Mesh(drillGeo, darkMetalMat);
    hole.position.set(dx, -PHONE_OUTER_H / 2 + 0.002, 0);
    group.add(hole);
  });

  // 3. Front Ultra-Thin Ceramic Shield Bezel Surround
  const frontSurfaceZ = coreDepth / 2 + bevelThickness;
  const bezelGeo = track(createRoundedPlaneGeometry(0.954, 2.049, 0.148));
  const bezelMat = track(
    new THREE.MeshStandardMaterial({ color: 0x06070c, metalness: 0.15, roughness: 0.32 })
  );
  const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
  bezelMesh.position.z = frontSurfaceZ + 0.0008;
  group.add(bezelMesh);

  // 4. Super Retina XDR 6.9" OLED Shader Mesh
  const screenW = 0.922;
  const screenH = 2.012;
  const screenGeo = track(createRoundedPlaneGeometry(screenW, screenH, 0.132));
  const screenMaterial = track(
    new THREE.ShaderMaterial({
      uniforms: {
        uTexA: { value: initialTexture },
        uTexB: { value: initialTexture },
        uMix: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uTexA;
        uniform sampler2D uTexB;
        uniform float uMix;
        varying vec2 vUv;
        void main() {
          // Gentle cover crop keeping 1:2 UI crisp inside 6.9" iPhone Pro Max aspect ratio
          vec2 uvFit = vec2(vUv.x, (vUv.y - 0.5) * 0.916 + 0.5);
          vec4 colA = texture2D(uTexA, uvFit);
          vec4 colB = texture2D(uTexB, uvFit);
          vec4 blended = mix(colA, colB, clamp(uMix, 0.0, 1.0));
          gl_FragColor = vec4(blended.rgb, 1.0);
          #include <colorspace_fragment>
        }
      `,
    })
  );
  const screenMesh = new THREE.Mesh(screenGeo, screenMaterial);
  screenMesh.position.z = frontSurfaceZ + 0.002;
  group.add(screenMesh);

  // 5. Authentic iPhone 17 Pro Max Dynamic Island Pill + Recessed TrueDepth Camera
  const islandPillGeo = track(createRoundedPlaneGeometry(0.258, 0.066, 0.033));
  const islandPillMat = track(
    new THREE.MeshBasicMaterial({ color: 0x030408 })
  );
  const dynamicIsland = new THREE.Mesh(islandPillGeo, islandPillMat);
  dynamicIsland.position.set(0, 0.935, frontSurfaceZ + 0.0032);
  group.add(dynamicIsland);

  const frontLensGeo = track(new THREE.CircleGeometry(0.015, 24));
  const frontLensMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0d1b48,
      metalness: 0.35,
      roughness: 0.06,
      clearcoat: 1,
      reflectivity: 1,
    })
  );
  const frontCamDot = new THREE.Mesh(frontLensGeo, frontLensMat);
  frontCamDot.position.set(0.074, 0.935, frontSurfaceZ + 0.0038);
  group.add(frontCamDot);

  // 6. Front Ceramic Shield 2 Clearcoat Glass Layer
  const glassGeo = track(createRoundedPlaneGeometry(0.952, 2.047, 0.146));
  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.08,
      roughness: 0.03,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      reflectivity: 0.95,
      depthWrite: false,
    })
  );
  const frontGlass = new THREE.Mesh(glassGeo, glassMat);
  frontGlass.position.z = frontSurfaceZ + 0.0044;
  group.add(frontGlass);

  // 7. iPhone 17 Pro Max Two-Tone Ceramic Shield Back Inset + Full-Width Camera Plateau
  const backZ = -(coreDepth / 2 + bevelThickness + 0.0008);

  // Frosted Deep Blue Ceramic Shield 2 lower glass inset (distinct two-tone finish on forged unibody)
  const backGlassGeo = track(createRoundedPlaneGeometry(0.86, 1.25, 0.095));
  const backGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x16214b,
      metalness: 0.18,
      roughness: 0.44,
      clearcoat: 0.72,
      clearcoatRoughness: 0.2,
    })
  );
  const backGlass = new THREE.Mesh(backGlassGeo, backGlassMat);
  backGlass.rotation.y = Math.PI;
  backGlass.position.set(0, -0.255, backZ - 0.0012);
  group.add(backGlass);

  // Back center ESSOR + MIDEESSI signature decal
  const markGeo = track(new THREE.PlaneGeometry(0.42, 0.42));
  const markMat = track(
    new THREE.MeshStandardMaterial({
      map: backMarkTexture,
      transparent: true,
      roughness: 0.35,
      metalness: 0.35,
    })
  );
  const markMesh = new THREE.Mesh(markGeo, markMat);
  markMesh.rotation.y = Math.PI;
  markMesh.position.set(0, -0.24, backZ - 0.0022);
  group.add(markMesh);

  // 8. Signature Full-Width Horizontal iPhone 17 Pro Max Camera Plateau
  const plateauW = 0.875;
  const plateauH = 0.375;
  const plateauShape = createRoundedRectShape(plateauW, plateauH, 0.09);
  const plateauGeo = track(
    new THREE.ExtrudeGeometry(plateauShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelSize: 0.012,
      bevelThickness: 0.01,
      bevelSegments: 6,
      curveSegments: 20,
    })
  );
  const plateauMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x24336b,
      metalness: 0.86,
      roughness: 0.25,
      clearcoat: 0.55,
      clearcoatRoughness: 0.18,
    })
  );
  const plateau = new THREE.Mesh(plateauGeo, plateauMat);
  plateau.rotation.y = Math.PI;
  plateau.position.set(0, 0.765, backZ - 0.001);
  group.add(plateau);

  // Triple 48MP Pro Fusion Lenses on the LEFT of the plateau (+X in model space = Viewer's LEFT when facing rear)
  const collarGeo = track(new THREE.CylinderGeometry(0.068, 0.072, 0.018, 32));
  collarGeo.rotateX(Math.PI / 2);
  const collarMat = track(
    new THREE.MeshStandardMaterial({ color: 0x475994, metalness: 0.96, roughness: 0.18 })
  );
  const barrelGeo = track(new THREE.CylinderGeometry(0.056, 0.056, 0.019, 32));
  barrelGeo.rotateX(Math.PI / 2);
  const barrelMat = track(
    new THREE.MeshStandardMaterial({ color: 0x05070e, metalness: 0.3, roughness: 0.4 })
  );
  const lensGlassGeo = track(new THREE.CylinderGeometry(0.042, 0.042, 0.020, 32));
  lensGlassGeo.rotateX(Math.PI / 2);
  const lensGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0b1538,
      metalness: 0.25,
      roughness: 0.04,
      clearcoat: 1,
      reflectivity: 1,
    })
  );

  const lensOffsets: [number, number][] = [
    [0.278, 0.848],
    [0.278, 0.682],
    [0.118, 0.765],
  ];
  const plateauTopZ = backZ - 0.036;
  lensOffsets.forEach(([lx, ly]) => {
    const collar = new THREE.Mesh(collarGeo, collarMat);
    collar.position.set(lx, ly, plateauTopZ);
    group.add(collar);

    const barrel = new THREE.Mesh(barrelGeo, barrelMat);
    barrel.position.set(lx, ly, plateauTopZ - 0.001);
    group.add(barrel);

    const glass = new THREE.Mesh(lensGlassGeo, lensGlassMat);
    glass.position.set(lx, ly, plateauTopZ - 0.002);
    group.add(glass);
  });

  // True Tone Flash + Rear Mic + LiDAR Scanner on the RIGHT of the full-width plateau
  const flashGeo = track(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 24));
  flashGeo.rotateX(Math.PI / 2);
  const flashMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0xfef3c7, roughness: 0.18, clearcoat: 0.85 })
  );
  const flash = new THREE.Mesh(flashGeo, flashMat);
  flash.position.set(-0.315, 0.848, plateauTopZ + 0.002);
  group.add(flash);

  const lidarGeo = track(new THREE.CylinderGeometry(0.034, 0.034, 0.012, 24));
  lidarGeo.rotateX(Math.PI / 2);
  const lidarMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0x05070e, roughness: 0.08, clearcoat: 1 })
  );
  const lidar = new THREE.Mesh(lidarGeo, lidarMat);
  lidar.position.set(-0.315, 0.682, plateauTopZ + 0.002);
  group.add(lidar);

  const micGeo = track(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 16));
  micGeo.rotateX(Math.PI / 2);
  const mic = new THREE.Mesh(micGeo, darkMetalMat);
  mic.position.set(-0.315, 0.765, plateauTopZ + 0.002);
  group.add(mic);

  return {
    group,
    screenMaterial,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

export function Phone3DCanvas({ controllerRef }: { controllerRef: MutableRefObject<Phone3DSlotRefs> }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglReady(false);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      CAMERA_FOV,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      40
    );
    camera.position.set(0, 0, CAMERA_Z);

    // Studio PBR environment reflections (key to metallic titanium chamfers)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
    keyLight.position.set(3.5, 4.5, 4.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x818cf8, 0.95);
    rimLight.position.set(-4.0, 2.0, -3.5);
    scene.add(rimLight);

    const warmFill = new THREE.DirectionalLight(0xfef3c7, 0.45);
    warmFill.position.set(2.5, -2.5, 2.0);
    scene.add(warmFill);

    // Load 5 crisp ESSOR screen textures
    const loader = new THREE.TextureLoader();
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const textures = SCREEN_URLS.map((url) => {
      const tex = loader.load(url);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      return tex;
    });

    const backMarkTex = createBackPlateMarkTexture('/projects/essor-logo.png');
    const phone = buildSmartphoneModel(textures[0], backMarkTex);
    scene.add(phone.group);

    // Soft grounded shadow under the phone
    const shadowTex = createSoftShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(1.55, 0.55);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI * 0.42;
    scene.add(shadowMesh);

    const onResize = () => {
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const smoothstep = (t: number) => {
      const c = Math.max(0, Math.min(1, t));
      return c * c * (3 - 2 * c);
    };
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const damp = (curr: number, target: number, lambda: number, dt: number) =>
      lerp(curr, target, 1 - Math.exp(-lambda * dt));

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let pointerNX = 0;
    let pointerNY = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || reducedMotion) return;
      pointerNX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerNY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let curX = 0;
    let curY = 0;
    let curZ = 0;
    let curScale = 0.85;
    let curRotX = 0.12;
    let curRotY = -0.24;
    let curRotZ = -0.025;
    let curPtrX = 0;
    let curPtrY = 0;
    let curScreenA = 0;
    let curScreenB = 0;
    let curScreenMix = 0;
    let curMixOutro = 0;
    let curOverrideMix = 0;
    let lastOverrideIdx = 0;
    let initialized = false;
    let lastTime = performance.now();
    let rafId = 0;

    /**
     * 3 transitions 3D distinctes et calibrées (jamais répétitives, sans effet bounce) :
     * - S1 -> S2 : tour complet 360° révélant le dos triple capteur + pose à gauche (+18°)
     * - S2 -> S3 : traversée latérale gauche -> droite sans tour complet (+18° -> -18°, roulis doux)
     * - S3 -> S4 : approche en profondeur Z + tangage vertical droite -> gauche (-18° -> +16°)
     */
    const evaluateTransitionPose = (segIdx: number, u: number, mobile: boolean) => {
      const deg = THREE.MathUtils.degToRad;
      const arch = Math.sin(u * Math.PI);

      if (segIdx === 0) {
        // S1 (centre -14°) -> S2 (360° spin révélant le dos -> gauche +18° desktop / +12° mobile)
        const endYaw = mobile ? 372 : 378;
        return {
          ry: deg(lerp(-14, endYaw, u)),
          rx: deg(lerp(7, 4, u)),
          rz: deg(lerp(-2, 0, u)),
          pz: arch * 0.18,
          blendMode: 'flip' as const,
        };
      }

      if (segIdx === 1) {
        // S2 -> S3 : traversée fluide sans tour complet (+18° -> -18° desktop, +12° -> -12° mobile)
        const startYaw = mobile ? 372 : 378;
        const endYaw = mobile ? 348 : 342;
        return {
          ry: deg(lerp(startYaw, endYaw, u)),
          rx: deg(lerp(4, 3, u) + arch * 7),
          rz: deg(arch * (mobile ? -3 : -5.5)),
          pz: 0,
          blendMode: 'crossfade' as const,
        };
      }

      // S3 -> S4 : approche en profondeur Z + tangage vertical vers la tranche basse (sans 360°)
      const startYaw = mobile ? 348 : 342;
      const endYaw = mobile ? 360 : 376;
      return {
        ry: deg(lerp(startYaw, endYaw, u)),
        rx: deg(lerp(3, 4, u) - arch * (mobile ? 10 : 14)),
        rz: deg(arch * (mobile ? 2.5 : 4.5)),
        pz: arch * (mobile ? 0.32 : 0.48),
        blendMode: 'crossfade' as const,
      };
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const vw = window.innerWidth;
      const vh = Math.max(1, window.innerHeight);
      const isMobile = vw < 768;
      const ctrl = controllerRef.current;
      const p = Math.max(0, Math.min(3, ctrl.getProgress()));

      const segIdx = Math.min(2, Math.floor(p));
      const frac = p - segIdx;
      const easedU = smoothstep(frac);

      const slotA = ctrl.slots[segIdx]?.getBoundingClientRect();
      const slotB = ctrl.slots[segIdx + 1]?.getBoundingClientRect();

      let targetWorldX = 0;
      let targetWorldY = 0;
      let targetScale = 0.85;

      if (slotA && slotB) {
        const ax = slotA.left + slotA.width / 2;
        const ay = slotA.top + slotA.height / 2;
        const bx = slotB.left + slotB.width / 2;
        const by = slotB.top + slotB.height / 2;

        const screenX = lerp(ax, bx, easedU);
        const screenY = lerp(ay, by, easedU);
        const targetPxH = lerp(slotA.height, slotB.height, easedU);

        const visibleH = 2 * Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2)) * CAMERA_Z;
        const visibleW = visibleH * (vw / vh);

        targetWorldX = (screenX / vw - 0.5) * visibleW;
        targetWorldY = (0.5 - screenY / vh) * visibleH;
        targetScale = Math.max(0.28, (targetPxH / vh) * (visibleH / PHONE_OUTER_H));
      }

      const pose = reducedMotion
        ? {
            ry: THREE.MathUtils.degToRad(segIdx === 0 && easedU < 0.5 ? -10 : isMobile ? 0 : segIdx === 1 && easedU > 0.5 ? -16 : 16),
            rx: THREE.MathUtils.degToRad(4),
            rz: 0,
            pz: 0,
            blendMode: 'crossfade' as const,
          }
        : evaluateTransitionPose(segIdx, easedU, isMobile);

      if (!initialized) {
        curX = targetWorldX;
        curY = targetWorldY;
        curZ = pose.pz;
        curScale = targetScale;
        curRotX = pose.rx;
        curRotY = pose.ry;
        curRotZ = pose.rz;
        initialized = true;
      } else {
        curX = damp(curX, targetWorldX, 20, dt);
        curY = damp(curY, targetWorldY, 26, dt);
        curZ = damp(curZ, pose.pz, 14, dt);
        curScale = damp(curScale, targetScale, 20, dt);
        curRotX = damp(curRotX, pose.rx, 14, dt);
        curRotY = damp(curRotY, pose.ry, 14, dt);
        curRotZ = damp(curRotZ, pose.rz, 14, dt);
      }

      curPtrX = damp(curPtrX, pointerNX, 8, dt);
      curPtrY = damp(curPtrY, pointerNY, 8, dt);

      phone.group.position.set(curX, curY, curZ);
      phone.group.scale.setScalar(curScale);
      phone.group.rotation.set(
        curRotX - curPtrY * 0.035,
        curRotY + curPtrX * 0.055,
        curRotZ,
        'YXZ'
      );

      // Ombre portée au sol ajustée au déplacement Z et à l'angle
      const yawMod = Math.abs(Math.sin(curRotY));
      shadowMesh.position.set(curX, curY - PHONE_OUTER_H * curScale * 0.54, curZ - 0.08);
      shadowMesh.scale.set(curScale * (1 - yawMod * 0.35), curScale, 1);
      shadowMat.opacity = 0.85 - yawMod * 0.35;

      // Écran actif : coupe masquée derrière le dos sur S1->S2, puis fondu GPU fluide sur S2->S3 et S3->S4
      if (pose.blendMode === 'flip') {
        const sIdx = frac > 0.5 ? segIdx + 1 : segIdx;
        curScreenA = sIdx;
        curScreenB = sIdx;
        curScreenMix = 0;
      } else {
        curScreenA = segIdx;
        curScreenB = segIdx + 1;
        curScreenMix = smoothstep((frac - 0.22) / 0.56);
      }

      const outroTarget = p > 2.65 && ctrl.previewOutro ? 1 : 0;
      curMixOutro = damp(curMixOutro, outroTarget, 10, dt);

      const hasOverride = ctrl.overrideScreenIndex !== null && ctrl.overrideScreenIndex >= 0 && ctrl.overrideScreenIndex < textures.length;
      if (hasOverride && ctrl.overrideScreenIndex !== null) {
        lastOverrideIdx = ctrl.overrideScreenIndex;
      }
      curOverrideMix = damp(curOverrideMix, hasOverride ? 1 : 0, 11, dt);

      const baseTex = textures[curScreenMix > 0.5 ? curScreenB : curScreenA];
      if (curMixOutro > 0.01) {
        phone.screenMaterial.uniforms.uTexA.value = curOverrideMix > 0.5 ? textures[lastOverrideIdx] : baseTex;
        phone.screenMaterial.uniforms.uTexB.value = textures[4];
        phone.screenMaterial.uniforms.uMix.value = curMixOutro;
      } else if (curOverrideMix > 0.01) {
        phone.screenMaterial.uniforms.uTexA.value = baseTex;
        phone.screenMaterial.uniforms.uTexB.value = textures[lastOverrideIdx];
        phone.screenMaterial.uniforms.uMix.value = curOverrideMix;
      } else {
        phone.screenMaterial.uniforms.uTexA.value = textures[curScreenA];
        phone.screenMaterial.uniforms.uTexB.value = textures[curScreenB];
        phone.screenMaterial.uniforms.uMix.value = curScreenMix;
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      phone.dispose();
      textures.forEach((t) => t.dispose());
      backMarkTex.dispose();
      shadowTex.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [controllerRef]);

  if (!webglReady) {
    return (
      <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center opacity-20">
        <img src="/essor-screens/home.webp" alt="" className="max-h-[420px] rounded-[32px]" />
      </div>
    );
  }

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
    />
  );
}
