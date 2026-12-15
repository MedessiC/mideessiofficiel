import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { HandAnchor } from './SiteWebPresenterCanvas';

export type SiteWebTypeKey = 'vitrine' | 'e-commerce' | 'application-web';

export interface SiteScreenSpec {
  key: SiteWebTypeKey;
  tabLabel: string;
  title: string;
  desc: string;
  domain: string;
  badge: string;
  headline: string;
  cta: string;
  heroBg: string;
  accent: string;
  cards: [string, string, string];
  cashPrice: number;
}

export const SITE_WEB_SPECS: Record<SiteWebTypeKey, SiteScreenSpec> = {
  vitrine: {
    key: 'vitrine',
    tabLabel: 'Vitrine · Présenter',
    title: 'Présenter votre entreprise',
    desc: 'Un site vitrine clair et crédible pour présenter votre activité, rassurer vos visiteurs et recevoir vos demandes clients directement sur WhatsApp.',
    domain: 'votre-site.bj',
    badge: 'SITE VITRINE',
    headline: 'Votre marque mérite sa place sur le web.',
    cta: 'Demander un devis',
    heroBg: '#191970',
    accent: '#FFD700',
    cards: ['Présentation claire', 'Avis clients 5★', 'Devis WhatsApp'],
    cashPrice: 75000,
  },
  'e-commerce': {
    key: 'e-commerce',
    tabLabel: 'Boutique · Vendre',
    title: 'Vendre vos produits 24h/24',
    desc: 'Une boutique en ligne rapide avec fiches produits, panier fluide et paiement Mobile Money (MTN & Moov) pour vendre sans interruption.',
    domain: 'maboutique.bj',
    badge: 'E-COMMERCE',
    headline: 'Vendez vos produits même pendant que vous dormez.',
    cta: 'Voir le catalogue',
    heroBg: '#0F172A',
    accent: '#F59E0B',
    cards: ['MTN & Moov MoMo', 'Panier express', 'Suivi livraison'],
    cashPrice: 150000,
  },
  'application-web': {
    key: 'application-web',
    tabLabel: 'App · Gérer',
    title: 'Gérer votre entreprise',
    desc: 'Une application web sur mesure pour centraliser vos clients, devis, factures, stocks et automatisations IA depuis n’importe quel écran.',
    domain: 'app.votre-site.bj',
    badge: 'APPLICATION WEB',
    headline: 'Pilotez toute votre gestion en temps réel.',
    cta: 'Ouvrir l’espace',
    heroBg: '#111827',
    accent: '#38BDF8',
    cards: ['Clients (42)', 'Revenus +34%', 'Relances IA'],
    cashPrice: 250000,
  },
};

export interface DevicesChoreoState {
  /** 0 = hidden, 1 = phone fully revealed */
  phoneVisible: number;
  /** 0 = resting in hand, 1 = free-falling/tumbled -> docked */
  dropProgress: number;
  /** 0 = held at presenter's wrist, 1 = docked in left/centered Act 5 pose */
  dockMix: number;
  /** 0 = single phone focus, 1 = trio with MacBook & Tablet deployed */
  trioMix: number;
  /** Inner website preview scroll progress 0..1 */
  screenScroll: number;
}

interface SiteWeb3DDevicesCanvasProps {
  choreoRef: React.MutableRefObject<DevicesChoreoState>;
  handAnchorRef: React.MutableRefObject<HandAnchor>;
  siteType: SiteWebTypeKey;
  isMobile: boolean;
}

const damp = (curr: number, target: number, lambda: number, dt: number) =>
  THREE.MathUtils.lerp(curr, target, 1 - Math.exp(-lambda * dt));

const smoothstep01 = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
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
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const sizeX = bb.max.x - bb.min.x;
  const sizeY = bb.max.y - bb.min.y;
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) - bb.min.x) / sizeX;
    uv[i * 2 + 1] = (pos.getY(i) - bb.min.y) / sizeY;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function renderWebsiteToCanvas(
  canvas: HTMLCanvasElement,
  spec: SiteScreenSpec,
  device: 'phone' | 'tablet' | 'laptop',
  scrollPhase: number
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Page clean backdrop
  ctx.fillStyle = '#FAFAFA';
  ctx.fillRect(0, 0, w, h);

  // Browser URL bar only for Laptop (clean modern mobile/tablet chrome without macOS traffic lights on Tablet!)
  let topY = 0;
  if (device === 'laptop') {
    const barH = Math.round(h * 0.08);
    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(0, 0, w, barH);
    const dotColors = ['#F87171', '#FBBF24', '#34D399'];
    dotColors.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(w * 0.032 + i * (w * 0.02), barH * 0.5, Math.max(4, barH * 0.14), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, w * 0.25, barH * 0.2, w * 0.5, barH * 0.6, barH * 0.3);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.font = `600 ${Math.round(barH * 0.4)}px -apple-system, BlinkMacSystemFont, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(spec.domain, w * 0.5, barH * 0.52);
    topY = barH;
  } else if (device === 'tablet') {
    const barH = Math.round(h * 0.072);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, w, barH);
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, w * 0.22, barH * 0.18, w * 0.56, barH * 0.64, barH * 0.32);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.font = `600 ${Math.round(barH * 0.4)}px -apple-system, BlinkMacSystemFont, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(spec.domain, w * 0.5, barH * 0.52);
    topY = barH;
  }

  // App navbar inside viewport
  const navH = Math.round(device === 'phone' ? h * 0.105 : h * 0.09);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, topY, w, navH);
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(0, topY + navH - 2, w, 2);

  // Dynamic Island clearance on Phone
  const navOffset = device === 'phone' ? navH * 0.34 : 0;
  ctx.fillStyle = '#191970';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${Math.round(device === 'phone' ? w * 0.052 : w * 0.028)}px -apple-system, sans-serif`;
  ctx.fillText(spec.domain, w * 0.06, topY + navH * 0.5 + navOffset * 0.45, w * 0.58);

  // Navbar pill button / hamburger
  ctx.fillStyle = '#191970';
  drawRoundedRect(ctx, w * 0.72, topY + navH * 0.30 + navOffset * 0.25, w * 0.22, navH * 0.42, 999);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `600 ${Math.round(device === 'phone' ? w * 0.034 : w * 0.017)}px -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(device === 'phone' ? 'Menu' : 'Contact', w * 0.83, topY + navH * 0.51 + navOffset * 0.25, w * 0.19);

  // Scrollable body content below sticky site header
  const scrollPx = Math.sin(scrollPhase * Math.PI) * h * 0.045;
  const bodyTop = topY + navH;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, bodyTop, w, h - bodyTop);
  ctx.clip();
  ctx.translate(0, -scrollPx);

  // Hero Banner inside site
  const heroPadX = w * 0.055;
  const heroY = bodyTop + h * 0.032;
  const heroW = w - heroPadX * 2;
  const heroH = device === 'phone' ? h * 0.34 : h * 0.36;

  const heroGrad = ctx.createLinearGradient(heroPadX, heroY, heroPadX + heroW, heroY + heroH);
  heroGrad.addColorStop(0, spec.heroBg);
  heroGrad.addColorStop(1, '#111847');
  ctx.fillStyle = heroGrad;
  drawRoundedRect(ctx, heroPadX, heroY, heroW, heroH, w * 0.035);
  ctx.fill();

  // Accent pill
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  drawRoundedRect(
    ctx,
    heroPadX + w * 0.045,
    heroY + heroH * 0.14,
    device === 'phone' ? w * 0.38 : w * 0.18,
    heroH * 0.15,
    999
  );
  ctx.fill();
  ctx.fillStyle = spec.accent;
  ctx.font = `700 ${Math.round(device === 'phone' ? w * 0.032 : w * 0.016)}px -apple-system, sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillText(spec.badge, heroPadX + w * 0.07, heroY + heroH * 0.215);

  // Hero Headline inside mockup
  ctx.fillStyle = '#FFFFFF';
  const headFont = Math.round(device === 'phone' ? w * 0.064 : w * 0.034);
  ctx.font = `800 ${headFont}px -apple-system, sans-serif`;
  const words = spec.headline.split(' ');
  let line = '';
  let ty = heroY + heroH * 0.42;
  const maxTextW = device === 'phone' ? heroW * 0.86 : heroW * 0.62;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxTextW && line) {
      ctx.fillText(line, heroPadX + w * 0.045, ty);
      line = word;
      ty += headFont * 1.2;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, heroPadX + w * 0.045, ty);

  // Hero CTA Button
  const ctaW = device === 'phone' ? w * 0.5 : w * 0.22;
  const ctaH = heroH * 0.19;
  const ctaY = heroY + heroH - ctaH - heroH * 0.1;
  ctx.fillStyle = spec.accent;
  drawRoundedRect(ctx, heroPadX + w * 0.045, ctaY, ctaW, ctaH, ctaH * 0.45);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.font = `700 ${Math.round(device === 'phone' ? w * 0.038 : w * 0.018)}px -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(spec.cta, heroPadX + w * 0.045 + ctaW * 0.5, ctaY + ctaH * 0.52);

  // Visual decoration widget on right side for Tablet / Laptop
  if (device !== 'phone') {
    const widgetX = heroPadX + heroW * 0.68;
    const widgetY = heroY + heroH * 0.16;
    const widgetW = heroW * 0.27;
    const widgetH = heroH * 0.68;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    drawRoundedRect(ctx, widgetX, widgetY, widgetW, widgetH, 14);
    ctx.fill();
    // Mini analytics / product graphic bars
    ctx.fillStyle = spec.accent;
    [0.42, 0.72, 0.55, 0.88].forEach((barRatio, bi) => {
      const bw = widgetW * 0.14;
      const bx = widgetX + widgetW * 0.14 + bi * (bw * 1.45);
      const bh = widgetH * 0.55 * barRatio;
      drawRoundedRect(ctx, bx, widgetY + widgetH * 0.8 - bh, bw, bh, 4);
      ctx.fill();
    });
  }

  // Feature Rows / Columns cleanly spaced below hero
  const cardsY = heroY + heroH + h * 0.036;
  const gap = w * 0.03;

  if (device === 'phone') {
    const cardH = h * 0.115;
    spec.cards.forEach((label, idx) => {
      const cy = cardsY + idx * (cardH + h * 0.022);
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, heroPadX, cy, heroW, cardH, w * 0.03);
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Icon bullet
      ctx.fillStyle = idx === 0 ? '#191970' : idx === 1 ? '#F59E0B' : '#10B981';
      drawRoundedRect(ctx, heroPadX + w * 0.04, cy + cardH * 0.26, cardH * 0.48, cardH * 0.48, 10);
      ctx.fill();

      ctx.fillStyle = '#111827';
      ctx.font = `700 ${Math.round(w * 0.042)}px -apple-system, sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(label, heroPadX + w * 0.16, cy + cardH * 0.5, heroW * 0.78);
    });
  } else {
    const colW = (heroW - gap * 2) / 3;
    const cardH = h * 0.34;
    spec.cards.forEach((label, idx) => {
      const cx = heroPadX + idx * (colW + gap);
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, cx, cardsY, colW, cardH, 16);
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = idx === 0 ? '#191970' : idx === 1 ? '#F59E0B' : '#10B981';
      drawRoundedRect(ctx, cx + colW * 0.1, cardsY + cardH * 0.14, colW * 0.2, colW * 0.2, 10);
      ctx.fill();

      ctx.fillStyle = '#111827';
      ctx.font = `700 ${Math.round(w * 0.019)}px -apple-system, sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(label, cx + colW * 0.1, cardsY + cardH * 0.54, colW * 0.8);

      // Subtle wireframe lines below card title
      ctx.fillStyle = '#CBD5E1';
      drawRoundedRect(ctx, cx + colW * 0.1, cardsY + cardH * 0.68, colW * 0.72, 6, 3);
      ctx.fill();
      drawRoundedRect(ctx, cx + colW * 0.1, cardsY + cardH * 0.78, colW * 0.5, 6, 3);
      ctx.fill();
    });
  }

  // Soft WhatsApp pill footer in phone view
  if (device === 'phone') {
    const footY = cardsY + spec.cards.length * (h * 0.115 + h * 0.022) + h * 0.015;
    ctx.fillStyle = '#191970';
    drawRoundedRect(ctx, heroPadX, footY, heroW, h * 0.075, w * 0.03);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `600 ${Math.round(w * 0.036)}px -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('Réalisé par MIDEESSI · Bénin', w * 0.5, footY + h * 0.038);
  }

  ctx.restore();
}

export default function SiteWeb3DDevicesCanvas({
  choreoRef,
  handAnchorRef,
  siteType,
  isMobile,
}: SiteWeb3DDevicesCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const siteTypeRef = useRef<SiteWebTypeKey>(siteType);
  const isMobileRef = useRef<boolean>(isMobile);
  const textureDirtyRef = useRef<boolean>(true);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    siteTypeRef.current = siteType;
    textureDirtyRef.current = true;
  }, [siteType]);

  useEffect(() => {
    isMobileRef.current = isMobile;
  }, [isMobile]);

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
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);

    // Environment reflection studio lighting (Apple-grade reflections on aluminum & glass)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const keyLight = new THREE.DirectionalLight('#ffffff', 2.2);
    keyLight.position.set(3.5, 4.5, 5.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#bfd7ff', 1.25);
    rimLight.position.set(-4.2, 2.0, -2.5);
    scene.add(rimLight);

    const fillLight = new THREE.AmbientLight('#ffffff', 0.55);
    scene.add(fillLight);

    const disposables: Array<{ dispose: () => void }> = [];

    // Dynamic CanvasTextures for Phone, Tablet, MacBook
    const phoneCanvas = document.createElement('canvas');
    phoneCanvas.width = 512;
    phoneCanvas.height = 1024;
    const phoneTex = new THREE.CanvasTexture(phoneCanvas);
    phoneTex.colorSpace = THREE.SRGBColorSpace;
    phoneTex.anisotropy = 8;

    const tabletCanvas = document.createElement('canvas');
    tabletCanvas.width = 960;
    tabletCanvas.height = 700;
    const tabletTex = new THREE.CanvasTexture(tabletCanvas);
    tabletTex.colorSpace = THREE.SRGBColorSpace;
    tabletTex.anisotropy = 8;

    const laptopCanvas = document.createElement('canvas');
    laptopCanvas.width = 1200;
    laptopCanvas.height = 760;
    const laptopTex = new THREE.CanvasTexture(laptopCanvas);
    laptopTex.colorSpace = THREE.SRGBColorSpace;
    laptopTex.anisotropy = 8;

    disposables.push(phoneTex, tabletTex, laptopTex);

    // ─────────────────────────────────────────────
    // 1. 3D IPHONE HARDWARE (Midnight Indigo Blue)
    // ─────────────────────────────────────────────
    const phoneGroup = new THREE.Group();
    const PHONE_W = 0.96;
    const PHONE_H = 1.98;
    const PHONE_D = 0.082;

    const frameMat = new THREE.MeshStandardMaterial({
      color: '#1D2956',
      metalness: 0.88,
      roughness: 0.24,
    });
    const darkBezelMat = new THREE.MeshStandardMaterial({
      color: '#0A0D14',
      metalness: 0.15,
      roughness: 0.45,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.12,
      roughness: 0.06,
      metalness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      depthWrite: false,
    });

    const bodyGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(PHONE_W, PHONE_H, 0.145), {
      depth: PHONE_D,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 4,
      curveSegments: 16,
    });
    bodyGeo.translate(0, 0, -PHONE_D / 2);

    const bezelGeo = createRoundedPlaneGeometry(PHONE_W - 0.04, PHONE_H - 0.04, 0.125);
    const phoneScreenGeo = createRoundedPlaneGeometry(PHONE_W - 0.09, PHONE_H - 0.09, 0.105);
    const islandGeo = createRoundedPlaneGeometry(0.24, 0.052, 0.026);
    const glassGeo = createRoundedPlaneGeometry(PHONE_W - 0.04, PHONE_H - 0.04, 0.125);
    const phoneScreenMat = new THREE.MeshBasicMaterial({ map: phoneTex });

    const phoneBodyMesh = new THREE.Mesh(bodyGeo, frameMat);
    const phoneBezelMesh = new THREE.Mesh(bezelGeo, darkBezelMat);
    phoneBezelMesh.position.z = PHONE_D / 2 + 0.013;

    const phoneScreenMesh = new THREE.Mesh(phoneScreenGeo, phoneScreenMat);
    phoneScreenMesh.position.z = PHONE_D / 2 + 0.0145;

    const islandMesh = new THREE.Mesh(islandGeo, darkBezelMat);
    islandMesh.position.set(0, PHONE_H / 2 - 0.11, PHONE_D / 2 + 0.016);

    const phoneGlassMesh = new THREE.Mesh(glassGeo, glassMat);
    phoneGlassMesh.position.z = PHONE_D / 2 + 0.0175;

    // Back camera bump minimal detail (visible during tumble!)
    const camBumpGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(0.32, 0.34, 0.06), {
      depth: 0.02,
      bevelEnabled: false,
      curveSegments: 10,
    });
    const camBumpMat = new THREE.MeshStandardMaterial({
      color: '#151E42',
      metalness: 0.85,
      roughness: 0.25,
    });
    const camBumpMesh = new THREE.Mesh(camBumpGeo, camBumpMat);
    camBumpMesh.position.set(0.2, PHONE_H / 2 - 0.26, -PHONE_D / 2 - 0.022);

    phoneGroup.add(
      phoneBodyMesh,
      phoneBezelMesh,
      phoneScreenMesh,
      islandMesh,
      phoneGlassMesh,
      camBumpMesh
    );
    scene.add(phoneGroup);
    disposables.push(
      frameMat,
      darkBezelMat,
      glassMat,
      bodyGeo,
      bezelGeo,
      phoneScreenGeo,
      islandGeo,
      glassGeo,
      phoneScreenMat,
      camBumpGeo,
      camBumpMat
    );

    // ─────────────────────────────────────────────
    // 2. 3D HORIZONTAL TABLET
    // ─────────────────────────────────────────────
    const tabletGroup = new THREE.Group();
    const TAB_W = 2.15;
    const TAB_H = 1.56;
    const TAB_D = 0.058;

    const slateAlumMat = new THREE.MeshStandardMaterial({
      color: '#2B3447',
      metalness: 0.82,
      roughness: 0.28,
    });
    const tabBodyGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(TAB_W, TAB_H, 0.10), {
      depth: TAB_D,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 3,
      curveSegments: 14,
    });
    tabBodyGeo.translate(0, 0, -TAB_D / 2);

    const tabBezelGeo = createRoundedPlaneGeometry(TAB_W - 0.04, TAB_H - 0.04, 0.08);
    const tabScreenGeo = createRoundedPlaneGeometry(TAB_W - 0.14, TAB_H - 0.14, 0.05);
    const tabScreenMat = new THREE.MeshBasicMaterial({ map: tabletTex });

    const tabBodyMesh = new THREE.Mesh(tabBodyGeo, slateAlumMat);
    const tabBezelMesh = new THREE.Mesh(tabBezelGeo, darkBezelMat);
    tabBezelMesh.position.z = TAB_D / 2 + 0.011;
    const tabScreenMesh = new THREE.Mesh(tabScreenGeo, tabScreenMat);
    tabScreenMesh.position.z = TAB_D / 2 + 0.013;

    tabletGroup.add(tabBodyMesh, tabBezelMesh, tabScreenMesh);
    scene.add(tabletGroup);
    disposables.push(slateAlumMat, tabBodyGeo, tabBezelGeo, tabScreenGeo, tabScreenMat);

    // ─────────────────────────────────────────────
    // 3. 3D MACBOOK PRO LAPTOP
    // ─────────────────────────────────────────────
    const laptopGroup = new THREE.Group();
    const LAP_W = 3.05;
    const LAP_H = 1.94;
    const LAP_D = 0.052;

    const silverAlumMat = new THREE.MeshStandardMaterial({
      color: '#CBD5E1',
      metalness: 0.78,
      roughness: 0.26,
    });
    const lapLidGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(LAP_W, LAP_H, 0.08), {
      depth: LAP_D,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 3,
      curveSegments: 14,
    });
    lapLidGeo.translate(0, 0, -LAP_D / 2);

    const lapBezelGeo = createRoundedPlaneGeometry(LAP_W - 0.04, LAP_H - 0.04, 0.06);
    const lapScreenGeo = createRoundedPlaneGeometry(LAP_W - 0.15, LAP_H - 0.17, 0.035);
    const lapScreenMat = new THREE.MeshBasicMaterial({ map: laptopTex });

    const lapLidMesh = new THREE.Mesh(lapLidGeo, silverAlumMat);
    const lapBezelMesh = new THREE.Mesh(lapBezelGeo, darkBezelMat);
    lapBezelMesh.position.z = LAP_D / 2 + 0.009;
    const lapScreenMesh = new THREE.Mesh(lapScreenGeo, lapScreenMat);
    lapScreenMesh.position.set(0, 0.012, LAP_D / 2 + 0.011);

    // Lower angled MacBook Pro aluminum deck with real drawn multi-row keyboard + glass trackpad + dark hinge!
    const baseW = LAP_W * 1.14;
    const baseH = 0.082;
    const baseD = 1.48;
    const lapBaseGeo = new THREE.BoxGeometry(baseW, baseH, baseD);
    const lapBaseMat = new THREE.MeshStandardMaterial({
      color: '#D4DBE4',
      metalness: 0.72,
      roughness: 0.32,
    });
    const lapBaseMesh = new THREE.Mesh(lapBaseGeo, lapBaseMat);
    lapBaseMesh.position.set(0, -LAP_H / 2 - baseH * 0.32, baseD * 0.47);
    lapBaseMesh.rotation.x = 0.04;

    // Dark anodized hinge cylinder connecting lid and base cleanly (zero bright seam!)
    const hingeGeo = new THREE.CylinderGeometry(0.034, 0.034, LAP_W * 0.84, 16);
    hingeGeo.rotateZ(Math.PI / 2);
    const hingeMesh = new THREE.Mesh(hingeGeo, darkBezelMat);
    hingeMesh.position.set(0, -LAP_H / 2 - 0.005, 0.02);

    // High-res keyboard & trackpad CanvasTexture
    const deckCanvas = document.createElement('canvas');
    deckCanvas.width = 1024;
    deckCanvas.height = 512;
    const dctx = deckCanvas.getContext('2d');
    if (dctx) {
      dctx.fillStyle = '#DCE2EA';
      dctx.fillRect(0, 0, 1024, 512);
      // Recessed keyboard well
      dctx.fillStyle = '#CBD3DE';
      drawRoundedRect(dctx, 84, 42, 856, 252, 14);
      dctx.fill();
      // 5 rows of Apple scissor-switch keys
      const rows = [14, 14, 13, 12, 10];
      rows.forEach((cols, ri) => {
        const ky = 56 + ri * 46;
        const kw = (824 - (cols - 1) * 8) / cols;
        for (let ci = 0; ci < cols; ci++) {
          let x = 100 + ci * (kw + 8);
          let wKey = kw;
          if (ri === 4 && ci === 4) wKey = kw * 2.6;
          if (ri === 4 && ci > 4) x += kw * 1.6;
          if (ri === 4 && ci >= 8) continue;
          dctx.fillStyle = '#1E2430';
          drawRoundedRect(dctx, x, ky, wKey, 36, 5);
          dctx.fill();
        }
      });
      // Centered glass Force Touch trackpad
      dctx.fillStyle = '#CFD6E0';
      drawRoundedRect(dctx, 352, 324, 320, 152, 14);
      dctx.fill();
      dctx.strokeStyle = 'rgba(100,116,139,0.28)';
      dctx.lineWidth = 3;
      dctx.stroke();
    }
    const deckTex = new THREE.CanvasTexture(deckCanvas);
    deckTex.colorSpace = THREE.SRGBColorSpace;
    deckTex.anisotropy = 4;
    const deckTopMat = new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.45, metalness: 0.25 });
    const keyWellGeo = new THREE.PlaneGeometry(baseW * 0.96, baseD * 0.94);
    const keyWellMesh = new THREE.Mesh(keyWellGeo, deckTopMat);
    keyWellMesh.rotation.x = -Math.PI / 2;
    keyWellMesh.position.set(0, baseH / 2 + 0.002, 0);
    lapBaseMesh.add(keyWellMesh);

    // Thin front lip notch on MacBook front edge
    const lipGeo = new THREE.BoxGeometry(0.56, 0.036, 0.03);
    const lipMesh = new THREE.Mesh(lipGeo, darkBezelMat);
    lipMesh.position.set(0, 0.012, baseD / 2 + 0.004);
    lapBaseMesh.add(lipMesh);

    const notchGeo = createRoundedPlaneGeometry(0.38, 0.038, 0.014);
    const notchMesh = new THREE.Mesh(notchGeo, darkBezelMat);
    notchMesh.position.set(0, LAP_H / 2 - 0.055, LAP_D / 2 + 0.012);

    laptopGroup.add(lapLidMesh, lapBezelMesh, lapScreenMesh, notchMesh, hingeMesh, lapBaseMesh);
    scene.add(laptopGroup);
    disposables.push(
      silverAlumMat,
      lapLidGeo,
      lapBezelGeo,
      lapScreenGeo,
      lapScreenMat,
      lapBaseGeo,
      lapBaseMat,
      hingeGeo,
      deckTex,
      deckTopMat,
      keyWellGeo,
      lipGeo,
      notchGeo
    );

    // Soft studio ground contact shadow shared under the Trio (eliminates floating feel!)
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 512;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d');
    if (sctx) {
      const grad = sctx.createRadialGradient(256, 64, 18, 256, 64, 240);
      grad.addColorStop(0, 'rgba(15, 23, 42, 0.22)');
      grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.08)');
      grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 512, 128);
    }
    const trioShadowTex = new THREE.CanvasTexture(shadowCanvas);
    const trioShadowGeo = new THREE.PlaneGeometry(6.8, 0.72);
    const trioShadowMat = new THREE.MeshBasicMaterial({
      map: trioShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    });
    const trioShadowMesh = new THREE.Mesh(trioShadowGeo, trioShadowMat);
    trioShadowMesh.position.set(0.28, -1.24, -0.35);
    scene.add(trioShadowMesh);
    disposables.push(trioShadowTex, trioShadowGeo, trioShadowMat);

    // Subtle pointer tilt tracking
    let ptrX = 0;
    let ptrY = 0;
    let curPtrX = 0;
    let curPtrY = 0;

    const onPointerMove = (e: PointerEvent) => {
      ptrX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      ptrY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const syncViewport = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      renderer.setSize(w, h, true);
      camera.aspect = w / h;
      camera.position.set(0, 0, isMobileRef.current ? 10.6 : 8.2);
      camera.updateProjectionMatrix();
    };
    syncViewport();
    window.addEventListener('resize', syncViewport);

    // Smooth interpolated render state
    let lastTime = performance.now();
    let lastDrawnScroll = -1;
    let curPhoneX = 0;
    let curPhoneY = -2.2;
    let curPhoneZ = 0;
    let curPhoneScale = 0.001;
    let curPhoneRotX = 0;
    let curPhoneRotY = 0;
    let curPhoneRotZ = 0;

    let rafId = 0;

    const renderLoop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const c = choreoRef.current;
      const anchor = handAnchorRef.current;
      const mob = isMobileRef.current;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      if (renderer.domElement.clientWidth !== w || renderer.domElement.clientHeight !== h) {
        syncViewport();
      }

      // Compute visible world dimensions at z = 0
      const camZ = camera.position.z;
      const visH = 2 * Math.tan(THREE.MathUtils.degToRad(17)) * camZ;
      const visW = visH * camera.aspect;

      // Redraw textures only when type switches or screenScroll advances significantly
      if (textureDirtyRef.current || Math.abs(c.screenScroll - lastDrawnScroll) > 0.03) {
        const activeSpec = SITE_WEB_SPECS[siteTypeRef.current];
        renderWebsiteToCanvas(phoneCanvas, activeSpec, 'phone', c.screenScroll);
        renderWebsiteToCanvas(tabletCanvas, activeSpec, 'tablet', c.screenScroll);
        renderWebsiteToCanvas(laptopCanvas, activeSpec, 'laptop', c.screenScroll);
        phoneTex.needsUpdate = true;
        tabletTex.needsUpdate = true;
        laptopTex.needsUpdate = true;
        lastDrawnScroll = c.screenScroll;
        textureDirtyRef.current = false;
      }

      curPtrX = damp(curPtrX, ptrX, 7, dt);
      curPtrY = damp(curPtrY, ptrY, 7, dt);

      // ─── PHONE KINEMATICS ───
      // 1) Anchor in presenter's right hand (z = 0.15 above body plane)
      const handWorldX = (anchor.xNorm - 0.5) * visW + (mob ? 0.36 : 0.34);
      const handWorldY = (0.5 - anchor.yNorm) * visH + 0.18;
      const handScale = mob ? 0.44 : 0.50;

      // 2) Docked showcase position (Act 5: Left on desktop, Center-top on mobile)
      const dockX = mob ? 0 : -visW * 0.24;
      const dockY = mob ? visH * 0.20 : -0.04;
      const dockScale = mob
        ? Math.min(0.76, (visW * 0.42) / PHONE_W)
        : Math.min(0.98, (visH * 0.56) / PHONE_H);

      // 3) Trio reveal position (Act 6: crisp horizontal baseline, zero text clipping on MacBook cards!)
      const trioScaleFit = mob
        ? Math.min(0.55, (visW * 0.90) / 4.7)
        : Math.min(0.92, (visW * 0.86) / 5.75);
      const trioGroundY = mob ? -0.46 : -1.04;

      // Grounded vertical centers: center = baseline + halfHeight * scale
      const trioPhoneScale = mob
        ? Math.min(0.48, (visW * 0.22) / PHONE_W)
        : 0.65;
      const trioPhoneX = mob ? 0.16 : 0.72;
      const trioPhoneY = trioGroundY + (PHONE_H * 0.5) * trioPhoneScale;

      // Parabolic drop dip during the handoff (dropProgress 0 -> 0.55 dips down, 0.55 -> 1 rebounds up)
      const dropBell = Math.sin(c.dropProgress * Math.PI);
      const dockT = smoothstep01(c.dockMix);
      const trioT = smoothstep01(c.trioMix);

      const baseTargetX = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(handWorldX, dockX, dockT),
        trioPhoneX,
        trioT
      );
      const baseTargetY =
        THREE.MathUtils.lerp(THREE.MathUtils.lerp(handWorldY, dockY, dockT), trioPhoneY, trioT) -
        dropBell * (mob ? 0.95 : 1.15);

      const targetZ = THREE.MathUtils.lerp(0.25, 0.72, trioT);
      const targetScale =
        c.phoneVisible < 0.02
          ? 0.001
          : THREE.MathUtils.lerp(THREE.MathUtils.lerp(handScale, dockScale, dockT), trioPhoneScale, trioT) *
            smoothstep01(c.phoneVisible);

      // 3D tumble twist during the drop! Zero tumble when resting or docked
      const tumbleRotZ = dropBell * 0.58 + THREE.MathUtils.lerp(-0.07, 0, dockT);
      const tumbleRotY =
        dropBell * 1.45 +
        (dockT > 0.2 ? curPtrX * 0.14 + (mob ? 0 : (1 - trioT) * 0.16) : -0.14);
      const tumbleRotX = dropBell * 0.35 + (dockT > 0.2 ? -curPtrY * 0.08 : 0.04);

      curPhoneX = damp(curPhoneX, baseTargetX, 16, dt);
      curPhoneY = damp(curPhoneY, baseTargetY, 16, dt);
      curPhoneZ = damp(curPhoneZ, targetZ, 12, dt);
      curPhoneScale = damp(curPhoneScale, targetScale, 14, dt);
      curPhoneRotX = damp(curPhoneRotX, tumbleRotX, 14, dt);
      curPhoneRotY = damp(curPhoneRotY, tumbleRotY, 14, dt);
      curPhoneRotZ = damp(curPhoneRotZ, tumbleRotZ, 14, dt);

      phoneGroup.visible = curPhoneScale > 0.015 && c.phoneVisible > 0.01;
      phoneGroup.position.set(curPhoneX, curPhoneY, curPhoneZ);
      phoneGroup.scale.setScalar(curPhoneScale);
      phoneGroup.rotation.set(curPhoneRotX, curPhoneRotY, curPhoneRotZ);

      // ─── MACBOOK PRO & HORIZONTAL TABLET (Act 6 Trio — grounded on shared baseline!) ───
      if (trioT > 0.01) {
        laptopGroup.visible = true;
        tabletGroup.visible = true;
        trioShadowMesh.visible = true;

        const lapTargetScale = trioScaleFit * smoothstep01(Math.min(1, trioT * 1.15));
        const lapX = THREE.MathUtils.lerp(-visW * 0.35, mob ? -visW * 0.16 : -1.10, trioT);
        const lapY = trioGroundY + (LAP_H * 0.5 + 0.08) * lapTargetScale;
        laptopGroup.position.set(lapX, lapY, -0.48);
        laptopGroup.scale.setScalar(Math.max(0.001, lapTargetScale));
        laptopGroup.rotation.set(
          0.02 - curPtrY * 0.03,
          0.04 + curPtrX * 0.05,
          0
        );

        const tabDelayed = smoothstep01((trioT - 0.10) / 0.90);
        const tabTargetScale = trioScaleFit * 0.88 * tabDelayed;
        const tabX = THREE.MathUtils.lerp(visW * 0.38, mob ? visW * 0.26 : 1.98, trioT);
        const tabY = trioGroundY + (TAB_H * 0.5) * tabTargetScale;
        tabletGroup.position.set(tabX, tabY, 0.05);
        tabletGroup.scale.setScalar(Math.max(0.001, tabTargetScale));
        tabletGroup.rotation.set(
          0.02 - curPtrY * 0.03,
          -0.05 + curPtrX * 0.06,
          0
        );

        trioShadowMesh.position.set(mob ? 0.06 : 0.32, trioGroundY - 0.06, -0.35);
        trioShadowMesh.scale.set(mob ? 0.55 : 1.04, mob ? 0.65 : 1.0, 1);
        trioShadowMat.opacity = smoothstep01(trioT) * 0.92;
      } else {
        laptopGroup.visible = false;
        tabletGroup.visible = false;
        trioShadowMesh.visible = false;
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderLoop);
    };

    rafId = requestAnimationFrame(renderLoop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('pointermove', onPointerMove);
      disposables.forEach((d) => d.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [choreoRef, handAnchorRef]);

  if (!webglReady) {
    return null;
  }

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="sw-devices-3d-host"
    />
  );
}
