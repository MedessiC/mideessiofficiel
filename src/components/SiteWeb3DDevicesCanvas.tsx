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
  cashPrice: number;
}

export const SITE_WEB_SPECS: Record<SiteWebTypeKey, SiteScreenSpec> = {
  vitrine: {
    key: 'vitrine',
    tabLabel: 'Vitrine · Présenter',
    title: 'Présenter votre entreprise',
    desc: 'Un site vitrine sobre et crédible pour présenter votre savoir-faire, inspirer confiance et recevoir vos demandes de rendez-vous directement.',
    domain: 'atelierkora.bj',
    cashPrice: 125000,
  },
  'e-commerce': {
    key: 'e-commerce',
    tabLabel: 'Boutique · Vendre',
    title: 'Vendre vos produits 24h/24',
    desc: 'Une boutique épurée pensée pour valoriser vos produits, fluidifier le panier et encaisser par Mobile Money (MTN & Moov) sans interruption.',
    domain: 'maisonnova.bj',
    cashPrice: 150000,
  },
  'application-web': {
    key: 'application-web',
    tabLabel: 'App · Gérer',
    title: 'Gérer votre entreprise',
    desc: 'Une interface métier claire pour suivre vos clients, vos factures, vos revenus et automatiser vos relances depuis mobile comme ordinateur.',
    domain: 'novagestion.bj',
    cashPrice: 250000,
  },
};

export interface DevicesChoreoState {
  phoneVisible: number;
  dropProgress: number;
  dockMix: number;
  trioMix: number;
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

// Exact dimensions from src/components/Phone3DCanvas.tsx (ESSOR iPhone 17 Pro Max)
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
    uv.setXY(i, (pos.getX(i) + width / 2) / width, (pos.getY(i) + height / 2) / height);
  }
  uv.needsUpdate = true;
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

/** Minimalist museum-grade architectural arch illustration (zero clipart) */
function drawArchitecturalVisual(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.clip();

  // Warm travertine plaster wall
  const wallGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  wallGrad.addColorStop(0, '#E3DDD2');
  wallGrad.addColorStop(1, '#CFC6B8');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(x, y, w, h);

  // Diagonal natural sunlight beam
  ctx.fillStyle = 'rgba(255, 252, 246, 0.45)';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.56, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h * 0.85);
  ctx.lineTo(x + w * 0.16, y + h);
  ctx.closePath();
  ctx.fill();

  // Sculpted interior arch recess
  const aw = w * 0.52;
  const ah = h * 0.78;
  const ax = x + (w - aw) / 2;
  const ay = y + h - ah;
  const archR = aw / 2;

  ctx.fillStyle = '#ABA090';
  ctx.beginPath();
  ctx.moveTo(ax, y + h);
  ctx.lineTo(ax, ay + archR);
  ctx.arc(ax + archR, ay + archR, archR, Math.PI, 0, false);
  ctx.lineTo(ax + aw, y + h);
  ctx.closePath();
  ctx.fill();

  // Inner sunlit corridor depth
  const iw = aw * 0.70;
  const ix = x + (w - iw) / 2;
  const iy = ay + aw * 0.16;
  const iR = iw / 2;
  ctx.fillStyle = '#F5F2EC';
  ctx.beginPath();
  ctx.moveTo(ix, y + h);
  ctx.lineTo(ix, iy + iR);
  ctx.arc(ix + iR, iy + iR, iR, Math.PI, 0, false);
  ctx.lineTo(ix + iw, y + h);
  ctx.closePath();
  ctx.fill();

  // Minimal dark travertine plinth
  ctx.fillStyle = '#736B5F';
  ctx.fillRect(x + w * 0.40, y + h * 0.74, w * 0.20, h * 0.26);

  // Subtle ambient shadow on floor
  ctx.fillStyle = 'rgba(20, 20, 19, 0.08)';
  ctx.fillRect(x, y + h * 0.90, w, h * 0.10);

  ctx.restore();
}

/** Minimalist studio object illustration for E-Commerce product tiles */
function drawProductObject(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  kind: 'vase' | 'lamp' | 'tote'
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, Math.min(w, h) * 0.06);
  ctx.fillStyle = '#F3F2EE';
  ctx.fill();

  const cx = x + w * 0.5;
  const cy = y + h * 0.54;
  const s = Math.min(w, h);

  // Ground ellipse shadow
  ctx.fillStyle = 'rgba(17, 17, 17, 0.08)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.26, s * 0.20, s * 0.04, 0, 0, Math.PI * 2);
  ctx.fill();

  if (kind === 'vase') {
    // Matte sculptural ceramic vase
    const g = ctx.createLinearGradient(cx - s * 0.14, cy, cx + s * 0.14, cy);
    g.addColorStop(0, '#D9D2C5');
    g.addColorStop(0.55, '#C4BBAE');
    g.addColorStop(1, '#9E9487');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy + s * 0.06, s * 0.14, s * 0.20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - s * 0.055, cy - s * 0.24, s * 0.11, s * 0.16);
  } else if (kind === 'lamp') {
    // Architectural black & linen desk lamp
    ctx.fillStyle = '#18181B';
    ctx.fillRect(cx - s * 0.015, cy - s * 0.08, s * 0.03, s * 0.34);
    ctx.beginPath();
    ctx.ellipse(cx, cy + s * 0.24, s * 0.12, s * 0.03, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ECE8E1';
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.05, s * 0.19, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(17,17,17,0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    // Structured natural canvas tote bag
    ctx.strokeStyle = '#3F3A34';
    ctx.lineWidth = Math.max(2, s * 0.025);
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.12, s * 0.09, Math.PI, 0, false);
    ctx.stroke();
    ctx.fillStyle = '#DDD6C9';
    drawRoundedRect(ctx, cx - s * 0.16, cy - s * 0.10, s * 0.32, s * 0.34, s * 0.03);
    ctx.fill();
    ctx.fillStyle = 'rgba(17,17,17,0.10)';
    ctx.fillRect(cx - s * 0.16, cy - s * 0.10, s * 0.32, s * 0.03);
  }

  ctx.restore();
}

function renderVitrine(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  topY: number,
  device: 'phone' | 'tablet' | 'laptop',
  scrollPx: number
) {
  // Architectural ivory alabaster backdrop
  ctx.fillStyle = '#F6F4EF';
  ctx.fillRect(0, topY, w, h - topY);

  const padX = device === 'phone' ? w * 0.068 : w * 0.052;
  const navH = Math.round(device === 'phone' ? h * 0.115 : h * 0.10);
  const navOffset = device === 'phone' ? navH * 0.34 : 0;

  // Ultra-clean header
  ctx.fillStyle = '#141413';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${Math.round(device === 'phone' ? w * 0.050 : w * 0.020)}px Georgia, serif`;
  ctx.fillText('ATELIER KORA', padX, topY + navH * 0.54 + navOffset * 0.38);

  if (device !== 'phone') {
    ctx.fillStyle = '#57534E';
    ctx.font = `500 ${Math.round(w * 0.015)}px -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('Projets      Studio      Réalisations', w * 0.52, topY + navH * 0.54);

    // Subtle hairline CTA
    ctx.strokeStyle = '#141413';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, w - padX - w * 0.14, topY + navH * 0.28, w * 0.14, navH * 0.48, 999);
    ctx.stroke();
    ctx.fillStyle = '#141413';
    ctx.font = `600 ${Math.round(w * 0.014)}px -apple-system, sans-serif`;
    ctx.fillText('Rendez-vous', w - padX - w * 0.07, topY + navH * 0.53);
  } else {
    // Minimal 2-line menu icon
    ctx.fillStyle = '#141413';
    ctx.fillRect(w - padX - w * 0.09, topY + navH * 0.44 + navOffset * 0.38, w * 0.09, 3);
    ctx.fillRect(w - padX - w * 0.06, topY + navH * 0.58 + navOffset * 0.38, w * 0.06, 3);
  }

  // Thin bottom rule
  ctx.fillStyle = '#DDD7CB';
  ctx.fillRect(padX, topY + navH, w - padX * 2, 1.5);

  const bodyTop = topY + navH + 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, bodyTop, w, h - bodyTop);
  ctx.clip();
  ctx.translate(0, -scrollPx);

  if (device === 'phone') {
    const ty = bodyTop + h * 0.04;
    ctx.fillStyle = '#78716C';
    ctx.textAlign = 'left';
    ctx.font = `600 ${Math.round(w * 0.032)}px -apple-system, sans-serif`;
    ctx.fillText('COTONOU  ·  ARCHITECTURE', padX, ty);

    ctx.fillStyle = '#141413';
    ctx.font = `600 ${Math.round(w * 0.105)}px Georgia, serif`;
    ctx.fillText('Des espaces', padX, ty + h * 0.068);
    ctx.fillText('pensés pour', padX, ty + h * 0.13);
    ctx.fillStyle = '#7A7265';
    ctx.fillText('durer.', padX, ty + h * 0.192);

    // Minimalist obsidian pill
    ctx.fillStyle = '#141413';
    drawRoundedRect(ctx, padX, ty + h * 0.24, w * 0.46, h * 0.062, 999);
    ctx.fill();
    ctx.fillStyle = '#F6F4EF';
    ctx.font = `500 ${Math.round(w * 0.038)}px -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('Découvrir  →', padX + w * 0.23, ty + h * 0.271);

    drawArchitecturalVisual(ctx, padX, ty + h * 0.33, w - padX * 2, h * 0.36, 20);

    // Clean typographic index
    const fy = ty + h * 0.725;
    ctx.fillStyle = '#DDD7CB';
    ctx.fillRect(padX, fy, w - padX * 2, 1.5);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#141413';
    ctx.font = `500 ${Math.round(w * 0.042)}px -apple-system, sans-serif`;
    ctx.fillText('01   Résidentiel & villas', padX, fy + h * 0.045);
    ctx.fillStyle = '#78716C';
    ctx.fillText('02   Espaces professionnels', padX, fy + h * 0.095);
  } else {
    const heroY = bodyTop + h * 0.055;
    const innerW = w - padX * 2;
    const leftW = innerW * 0.48;
    const imgX = padX + leftW + innerW * 0.05;
    const imgW = innerW - leftW - innerW * 0.05;
    const heroH = h * 0.56;

    // Left editorial typography
    ctx.fillStyle = '#78716C';
    ctx.textAlign = 'left';
    ctx.font = `600 ${Math.round(w * 0.014)}px -apple-system, sans-serif`;
    ctx.fillText('COTONOU  ·  ARCHITECTURE INTÉRIEURE', padX, heroY + heroH * 0.14);

    ctx.fillStyle = '#141413';
    ctx.font = `600 ${Math.round(w * 0.048)}px Georgia, serif`;
    ctx.fillText('Des espaces pensés', padX, heroY + heroH * 0.34, leftW);
    ctx.fillText('pour durer.', padX, heroY + heroH * 0.49, leftW);

    ctx.fillStyle = '#57534E';
    ctx.font = `400 ${Math.round(w * 0.018)}px -apple-system, sans-serif`;
    ctx.fillText('Conception sobre, matériaux naturels et suivi complet', padX, heroY + heroH * 0.64, leftW);
    ctx.fillText('de chantier au Bénin et en Afrique de l’Ouest.', padX, heroY + heroH * 0.71, leftW);

    // Clean obsidian CTA pill
    ctx.fillStyle = '#141413';
    drawRoundedRect(ctx, padX, heroY + heroH * 0.80, w * 0.16, heroH * 0.13, 999);
    ctx.fill();
    ctx.fillStyle = '#F6F4EF';
    ctx.font = `500 ${Math.round(w * 0.015)}px -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('Nos projets  →', padX + w * 0.08, heroY + heroH * 0.865);

    // Right architectural light-and-shadow arch frame
    drawArchitecturalVisual(ctx, imgX, heroY, imgW, heroH, 16);

    // Quiet bottom 3-column hairline index (zero shadowed cards!)
    const rowY = heroY + heroH + h * 0.06;
    ctx.fillStyle = '#DDD7CB';
    ctx.fillRect(padX, rowY, innerW, 1.5);
    const cols: Array<[string, string, string]> = [
      ['01', 'Résidentiel', 'Villas & appartements lumineux'],
      ['02', 'Bureaux', 'Studios calmes & fonctionnels'],
      ['03', 'Mobilier', 'Pièces sur mesure en bois local'],
    ];
    const colW = innerW / 3;
    ctx.textAlign = 'left';
    cols.forEach(([num, title, sub], i) => {
      const cx = padX + i * colW + (i === 0 ? 0 : w * 0.02);
      ctx.fillStyle = '#8C8478';
      ctx.font = `600 ${Math.round(w * 0.013)}px -apple-system, sans-serif`;
      ctx.fillText(num, cx, rowY + h * 0.055);
      ctx.fillStyle = '#141413';
      ctx.font = `600 ${Math.round(w * 0.022)}px Georgia, serif`;
      ctx.fillText(title, cx, rowY + h * 0.105, colW - w * 0.03);
      ctx.fillStyle = '#6B665D';
      ctx.font = `400 ${Math.round(w * 0.014)}px -apple-system, sans-serif`;
      ctx.fillText(sub, cx, rowY + h * 0.155, colW - w * 0.03);
    });
  }

  ctx.restore();
}

function renderEcommerce(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  topY: number,
  device: 'phone' | 'tablet' | 'laptop',
  scrollPx: number
) {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, topY, w, h - topY);

  const padX = device === 'phone' ? w * 0.068 : w * 0.052;
  const navH = Math.round(device === 'phone' ? h * 0.115 : h * 0.10);
  const navOffset = device === 'phone' ? navH * 0.34 : 0;

  ctx.fillStyle = '#111111';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.round(device === 'phone' ? w * 0.048 : w * 0.019)}px -apple-system, sans-serif`;
  ctx.fillText('MAISON NOVA', padX, topY + navH * 0.54 + navOffset * 0.38);

  if (device !== 'phone') {
    ctx.fillStyle = '#71717A';
    ctx.font = `500 ${Math.round(w * 0.015)}px -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('Collection      Nouveautés      À propos', w * 0.52, topY + navH * 0.54);
  }
  ctx.fillStyle = '#111111';
  ctx.textAlign = 'right';
  ctx.font = `600 ${Math.round(device === 'phone' ? w * 0.036 : w * 0.015)}px -apple-system, sans-serif`;
  ctx.fillText('Panier (2)', w - padX, topY + navH * 0.54 + navOffset * 0.38);

  ctx.fillStyle = '#E4E4E7';
  ctx.fillRect(0, topY + navH, w, 1.5);

  const bodyTop = topY + navH + 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, bodyTop, w, h - bodyTop);
  ctx.clip();
  ctx.translate(0, -scrollPx);

  const innerW = w - padX * 2;
  if (device === 'phone') {
    const ty = bodyTop + h * 0.035;
    ctx.fillStyle = '#111111';
    ctx.textAlign = 'left';
    ctx.font = `600 ${Math.round(w * 0.088)}px -apple-system, sans-serif`;
    ctx.fillText('Objets essentiels.', padX, ty + h * 0.04);
    ctx.fillStyle = '#71717A';
    ctx.font = `400 ${Math.round(w * 0.038)}px -apple-system, sans-serif`;
    ctx.fillText('Livraison Cotonou · Mobile Money', padX, ty + h * 0.095);

    const cardW = (innerW - w * 0.04) / 2;
    const cardH = h * 0.30;
    const items: Array<['vase' | 'lamp' | 'tote', string, string]> = [
      ['vase', 'Vase Solis', '18 500 F'],
      ['lamp', 'Lampe Nilo', '32 000 F'],
    ];
    items.forEach(([kind, name, price], i) => {
      const cx = padX + i * (cardW + w * 0.04);
      drawProductObject(ctx, cx, ty + h * 0.14, cardW, cardH, kind);
      ctx.fillStyle = '#111111';
      ctx.font = `600 ${Math.round(w * 0.04)}px -apple-system, sans-serif`;
      ctx.fillText(name, cx, ty + h * 0.465);
      ctx.fillStyle = '#71717A';
      ctx.font = `500 ${Math.round(w * 0.038)}px -apple-system, sans-serif`;
      ctx.fillText(price, cx, ty + h * 0.505);
    });

    // Wide featured tote row
    drawProductObject(ctx, padX, ty + h * 0.555, innerW, h * 0.22, 'tote');
    ctx.fillStyle = '#111111';
    ctx.font = `600 ${Math.round(w * 0.042)}px -apple-system, sans-serif`;
    ctx.fillText('Cabas Lin Brut  —  24 000 F', padX, ty + h * 0.805);
  } else {
    const heroY = bodyTop + h * 0.045;
    const heroH = h * 0.30;
    drawRoundedRect(ctx, padX, heroY, innerW, heroH, 14);
    ctx.fillStyle = '#F3F2EE';
    ctx.fill();

    ctx.fillStyle = '#111111';
    ctx.textAlign = 'left';
    ctx.font = `600 ${Math.round(w * 0.04)}px -apple-system, sans-serif`;
    ctx.fillText('L’essentiel, livré chez vous.', padX + w * 0.04, heroY + heroH * 0.42, innerW * 0.6);
    ctx.fillStyle = '#52525B';
    ctx.font = `400 ${Math.round(w * 0.017)}px -apple-system, sans-serif`;
    ctx.fillText('Paiement MTN MoMo & Moov Money  ·  Livraison 24h', padX + w * 0.04, heroY + heroH * 0.64, innerW * 0.6);

    ctx.fillStyle = '#111111';
    drawRoundedRect(ctx, w - padX - w * 0.18, heroY + heroH * 0.35, w * 0.14, heroH * 0.32, 999);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = `600 ${Math.round(w * 0.014)}px -apple-system, sans-serif`;
    ctx.fillText('Boutique →', w - padX - w * 0.11, heroY + heroH * 0.51);

    const gridY = heroY + heroH + h * 0.05;
    const gap = w * 0.024;
    const colW = (innerW - gap * 2) / 3;
    const imgH = h * 0.36;
    const items: Array<['vase' | 'lamp' | 'tote', string, string]> = [
      ['vase', 'Vase Solis', '18 500 FCFA'],
      ['lamp', 'Lampe Nilo', '32 000 FCFA'],
      ['tote', 'Cabas Lin Brut', '24 000 FCFA'],
    ];
    ctx.textAlign = 'left';
    items.forEach(([kind, name, price], i) => {
      const cx = padX + i * (colW + gap);
      drawProductObject(ctx, cx, gridY, colW, imgH, kind);
      ctx.fillStyle = '#111111';
      ctx.font = `600 ${Math.round(w * 0.018)}px -apple-system, sans-serif`;
      ctx.fillText(name, cx, gridY + imgH + h * 0.045, colW);
      ctx.fillStyle = '#71717A';
      ctx.font = `500 ${Math.round(w * 0.016)}px -apple-system, sans-serif`;
      ctx.fillText(price, cx, gridY + imgH + h * 0.088, colW);
    });
  }

  ctx.restore();
}

function renderAppWeb(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  topY: number,
  device: 'phone' | 'tablet' | 'laptop',
  scrollPx: number
) {
  ctx.fillStyle = '#FAFAFA';
  ctx.fillRect(0, topY, w, h - topY);

  const navOffset = device === 'phone' ? h * 0.042 : 0;

  if (device === 'phone') {
    const padX = w * 0.068;
    const bodyTop = topY + navOffset + h * 0.04;
    ctx.save();
    ctx.translate(0, -scrollPx * 0.6);

    ctx.fillStyle = '#18181B';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.round(w * 0.056)}px -apple-system, sans-serif`;
    ctx.fillText('NovaGestion', padX, bodyTop + h * 0.03);
    ctx.fillStyle = '#71717A';
    ctx.font = `500 ${Math.round(w * 0.035)}px -apple-system, sans-serif`;
    ctx.fillText('Tableau de bord · Décembre', padX, bodyTop + h * 0.075);

    // 2 clean minimal KPI boxes
    const kpiY = bodyTop + h * 0.12;
    const kpiW = (w - padX * 2 - w * 0.035) / 2;
    const kpiH = h * 0.14;
    [
      ['REVENUS', '1,48 M F'],
      ['CLIENTS ACTIFS', '42'],
    ].forEach(([lbl, val], i) => {
      const kx = padX + i * (kpiW + w * 0.035);
      drawRoundedRect(ctx, kx, kpiY, kpiW, kpiH, 16);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#E4E4E7';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#71717A';
      ctx.font = `600 ${Math.round(w * 0.028)}px -apple-system, sans-serif`;
      ctx.fillText(lbl, kx + w * 0.04, kpiY + kpiH * 0.32);
      ctx.fillStyle = '#18181B';
      ctx.font = `700 ${Math.round(w * 0.058)}px -apple-system, sans-serif`;
      ctx.fillText(val, kx + w * 0.04, kpiY + kpiH * 0.68);
    });

    // Clean recent invoices list
    const listY = kpiY + kpiH + h * 0.055;
    ctx.fillStyle = '#18181B';
    ctx.font = `600 ${Math.round(w * 0.042)}px -apple-system, sans-serif`;
    ctx.fillText('Factures récentes', padX, listY);

    const rows = [
      ['Studio Bénin', '250 000 F', 'Payée', '#047857'],
      ['Boutique Akpakpa', '150 000 F', 'En cours', '#71717A'],
      ['Cabinet Kora', '125 000 F', 'Payée', '#047857'],
    ];
    rows.forEach(([client, amt, st, scol], i) => {
      const ry = listY + h * 0.055 + i * h * 0.13;
      drawRoundedRect(ctx, padX, ry, w - padX * 2, h * 0.108, 14);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#E4E4E7';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#18181B';
      ctx.textAlign = 'left';
      ctx.font = `600 ${Math.round(w * 0.04)}px -apple-system, sans-serif`;
      ctx.fillText(client, padX + w * 0.04, ry + h * 0.038);
      ctx.fillStyle = '#71717A';
      ctx.font = `400 ${Math.round(w * 0.036)}px -apple-system, sans-serif`;
      ctx.fillText(amt, padX + w * 0.04, ry + h * 0.075);
      ctx.fillStyle = scol;
      ctx.textAlign = 'right';
      ctx.font = `600 ${Math.round(w * 0.034)}px -apple-system, sans-serif`;
      ctx.fillText(st, w - padX - w * 0.04, ry + h * 0.055);
    });

    ctx.restore();
    return;
  }

  // Desktop / Tablet clean sidebar + workspace
  const sideW = Math.round(w * 0.21);
  ctx.fillStyle = '#F4F4F5';
  ctx.fillRect(0, topY, sideW, h - topY);
  ctx.fillStyle = '#E4E4E7';
  ctx.fillRect(sideW, topY, 1.5, h - topY);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#18181B';
  ctx.font = `700 ${Math.round(w * 0.019)}px -apple-system, sans-serif`;
  ctx.fillText('NovaGestion', w * 0.025, topY + h * 0.065);

  ['Tableau de bord', 'Clients', 'Factures', 'Équipe', 'Paramètres'].forEach((item, i) => {
    const iy = topY + h * 0.145 + i * h * 0.072;
    if (i === 0) {
      drawRoundedRect(ctx, w * 0.016, iy - h * 0.025, sideW - w * 0.032, h * 0.05, 8);
      ctx.fillStyle = '#18181B';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
    } else {
      ctx.fillStyle = '#52525B';
    }
    ctx.font = `500 ${Math.round(w * 0.0145)}px -apple-system, sans-serif`;
    ctx.fillText(item, w * 0.028, iy);
  });

  // Main workspace panel
  const mx = sideW + w * 0.045;
  const mw = w - mx - w * 0.045;
  const headY = topY + h * 0.065;
  ctx.fillStyle = '#18181B';
  ctx.font = `700 ${Math.round(w * 0.024)}px -apple-system, sans-serif`;
  ctx.fillText('Vue d’ensemble', mx, headY);

  // Quiet hairline KPI strip
  const kpiY = topY + h * 0.135;
  const kpiGap = w * 0.022;
  const kpiW = (mw - kpiGap * 2) / 3;
  const kpiH = h * 0.18;
  [
    ['Revenus ce mois', '1,48 M FCFA', '+18 % vs nov.'],
    ['Clients actifs', '42', '6 nouveaux'],
    ['Taux de règlement', '96 %', 'MoMo & virement'],
  ].forEach(([lbl, val, sub], i) => {
    const kx = mx + i * (kpiW + kpiGap);
    drawRoundedRect(ctx, kx, kpiY, kpiW, kpiH, 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#E4E4E7';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#71717A';
    ctx.font = `500 ${Math.round(w * 0.013)}px -apple-system, sans-serif`;
    ctx.fillText(lbl, kx + w * 0.018, kpiY + kpiH * 0.28, kpiW * 0.86);
    ctx.fillStyle = '#18181B';
    ctx.font = `700 ${Math.round(w * 0.026)}px -apple-system, sans-serif`;
    ctx.fillText(val, kx + w * 0.018, kpiY + kpiH * 0.56, kpiW * 0.86);
    ctx.fillStyle = '#71717A';
    ctx.font = `400 ${Math.round(w * 0.012)}px -apple-system, sans-serif`;
    ctx.fillText(sub, kx + w * 0.018, kpiY + kpiH * 0.80, kpiW * 0.86);
  });

  // Clean monochrome invoice table
  const tY = kpiY + kpiH + h * 0.06;
  drawRoundedRect(ctx, mx, tY, mw, h * 0.43, 12);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E4E4E7';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#18181B';
  ctx.font = `600 ${Math.round(w * 0.016)}px -apple-system, sans-serif`;
  ctx.fillText('Dernières factures', mx + w * 0.022, tY + h * 0.055);

  const tableRows = [
    ['#2041', 'Studio Bénin', '250 000 FCFA', 'Payée', '#047857'],
    ['#2042', 'Boutique Akpakpa', '150 000 FCFA', 'En cours', '#52525B'],
    ['#2043', 'Atelier Kora', '125 000 FCFA', 'Payée', '#047857'],
  ];
  tableRows.forEach(([num, client, amt, st, scol], i) => {
    const ry = tY + h * 0.13 + i * h * 0.095;
    ctx.fillStyle = '#F4F4F5';
    ctx.fillRect(mx + w * 0.02, ry - h * 0.036, mw - w * 0.04, 1);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#71717A';
    ctx.font = `500 ${Math.round(w * 0.014)}px -apple-system, sans-serif`;
    ctx.fillText(num, mx + w * 0.022, ry);
    ctx.fillStyle = '#18181B';
    ctx.font = `600 ${Math.round(w * 0.015)}px -apple-system, sans-serif`;
    ctx.fillText(client, mx + mw * 0.16, ry);
    ctx.fillStyle = '#3F3F46';
    ctx.font = `500 ${Math.round(w * 0.0145)}px -apple-system, sans-serif`;
    ctx.fillText(amt, mx + mw * 0.56, ry);
    ctx.fillStyle = scol;
    ctx.textAlign = 'right';
    ctx.font = `600 ${Math.round(w * 0.014)}px -apple-system, sans-serif`;
    ctx.fillText(st, mx + mw - w * 0.022, ry);
  });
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

  let topY = 0;
  if (device === 'laptop') {
    const barH = Math.round(h * 0.068);
    ctx.fillStyle = '#F4F4F5';
    ctx.fillRect(0, 0, w, barH);
    ['#D4D4D8', '#D4D4D8', '#D4D4D8'].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(w * 0.028 + i * (w * 0.018), barH * 0.5, Math.max(4, barH * 0.14), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, w * 0.28, barH * 0.2, w * 0.44, barH * 0.6, barH * 0.3);
    ctx.fill();
    ctx.fillStyle = '#52525B';
    ctx.font = `500 ${Math.round(barH * 0.42)}px -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(spec.domain, w * 0.5, barH * 0.52);
    topY = barH;
  } else if (device === 'tablet') {
    const barH = Math.round(h * 0.062);
    ctx.fillStyle = '#F4F4F5';
    ctx.fillRect(0, 0, w, barH);
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, w * 0.24, barH * 0.18, w * 0.52, barH * 0.64, barH * 0.32);
    ctx.fill();
    ctx.fillStyle = '#52525B';
    ctx.font = `500 ${Math.round(barH * 0.42)}px -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(spec.domain, w * 0.5, barH * 0.52);
    topY = barH;
  }

  const scrollPx = Math.sin(scrollPhase * Math.PI) * h * 0.032;
  if (spec.key === 'vitrine') {
    renderVitrine(ctx, w, h, topY, device, scrollPx);
  } else if (spec.key === 'e-commerce') {
    renderEcommerce(ctx, w, h, topY, device, scrollPx);
  } else {
    renderAppWeb(ctx, w, h, topY, device, scrollPx);
  }
}

/** Exact iPhone 17 Pro Max Forged Deep Blue Unibody from src/components/Phone3DCanvas.tsx */
function buildEssorIPhoneModel(
  screenTexture: THREE.Texture,
  track: <T extends { dispose: () => void }>(r: T) => T
): THREE.Group {
  const group = new THREE.Group();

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

  // Side rail buttons (Action, Volume +/-, Power, sapphire Camera Control)
  const buttonMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3b4d82, metalness: 0.94, roughness: 0.22 })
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
    btn.position.set(side === 'right' ? PHONE_OUTER_W / 2 + protrude : -(PHONE_OUTER_W / 2 + protrude), y, 0);
    group.add(btn);
  };
  addRailButton('left', 0.59, 0.075);
  addRailButton('left', 0.42, 0.145);
  addRailButton('left', 0.24, 0.145);
  addRailButton('right', 0.34, 0.225);
  const camControlMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0x0b1228, metalness: 0.35, roughness: 0.15, clearcoat: 0.9 })
  );
  addRailButton('right', -0.35, 0.17, camControlMat, 0.0008);

  // Bottom USB-C & speaker drills
  const portGeo = track(new THREE.BoxGeometry(0.145, 0.014, 0.038));
  const darkMetalMat = track(new THREE.MeshStandardMaterial({ color: 0x070910, metalness: 0.65, roughness: 0.45 }));
  const usbc = new THREE.Mesh(portGeo, darkMetalMat);
  usbc.position.set(0, -PHONE_OUTER_H / 2 + 0.004, 0);
  group.add(usbc);
  const drillGeo = track(new THREE.CylinderGeometry(0.0065, 0.0065, 0.006, 12));
  [-0.26, -0.22, -0.18, 0.18, 0.22, 0.26].forEach((dx) => {
    const hole = new THREE.Mesh(drillGeo, darkMetalMat);
    hole.position.set(dx, -PHONE_OUTER_H / 2 + 0.002, 0);
    group.add(hole);
  });

  // Front ultra-thin bezel + OLED screen
  const frontSurfaceZ = coreDepth / 2 + bevelThickness;
  const bezelGeo = track(createRoundedPlaneGeometry(0.954, 2.049, 0.148));
  const bezelMat = track(new THREE.MeshStandardMaterial({ color: 0x06070c, metalness: 0.15, roughness: 0.32 }));
  const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
  bezelMesh.position.z = frontSurfaceZ + 0.0008;
  group.add(bezelMesh);

  const screenGeo = track(createRoundedPlaneGeometry(0.922, 2.012, 0.132));
  const screenMat = track(new THREE.MeshBasicMaterial({ map: screenTexture }));
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.z = frontSurfaceZ + 0.002;
  group.add(screenMesh);

  // Authentic Dynamic Island pill + TrueDepth lens
  const islandGeo = track(createRoundedPlaneGeometry(0.258, 0.066, 0.033));
  const islandMat = track(new THREE.MeshBasicMaterial({ color: 0x030408 }));
  const dynamicIsland = new THREE.Mesh(islandGeo, islandMat);
  dynamicIsland.position.set(0, 0.935, frontSurfaceZ + 0.0032);
  group.add(dynamicIsland);

  const frontLensGeo = track(new THREE.CircleGeometry(0.015, 24));
  const frontLensMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0x0d1b48, metalness: 0.35, roughness: 0.06, clearcoat: 1, reflectivity: 1 })
  );
  const frontCam = new THREE.Mesh(frontLensGeo, frontLensMat);
  frontCam.position.set(0.074, 0.935, frontSurfaceZ + 0.0038);
  group.add(frontCam);

  // Ceramic Shield 2 Clearcoat glass layer
  const glassGeo = track(createRoundedPlaneGeometry(0.952, 2.047, 0.146));
  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.08,
      roughness: 0.03,
      metalness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      reflectivity: 0.95,
      depthWrite: false,
    })
  );
  const frontGlass = new THREE.Mesh(glassGeo, glassMat);
  frontGlass.position.z = frontSurfaceZ + 0.0044;
  group.add(frontGlass);

  // Rear two-tone Ceramic Shield inset + full-width Camera Plateau + Triple 48MP Lenses
  const backZ = -(coreDepth / 2 + bevelThickness + 0.0008);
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

  const plateauGeo = track(
    new THREE.ExtrudeGeometry(createRoundedRectShape(0.875, 0.375, 0.09), {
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

  const collarGeo = track(new THREE.CylinderGeometry(0.068, 0.072, 0.018, 32));
  collarGeo.rotateX(Math.PI / 2);
  const collarMat = track(new THREE.MeshStandardMaterial({ color: 0x475994, metalness: 0.96, roughness: 0.18 }));
  const barrelGeo = track(new THREE.CylinderGeometry(0.056, 0.056, 0.019, 32));
  barrelGeo.rotateX(Math.PI / 2);
  const barrelMat = track(new THREE.MeshStandardMaterial({ color: 0x05070e, metalness: 0.3, roughness: 0.4 }));
  const lensGeo = track(new THREE.CylinderGeometry(0.042, 0.042, 0.020, 32));
  lensGeo.rotateX(Math.PI / 2);
  const lensMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0x0b1538, metalness: 0.2, roughness: 0.04, clearcoat: 1 })
  );

  [
    [0.255, 0.84],
    [0.255, 0.685],
    [0.105, 0.762],
  ].forEach(([lx, ly]) => {
    const collar = new THREE.Mesh(collarGeo, collarMat);
    collar.position.set(lx, ly, backZ - 0.03);
    const barrel = new THREE.Mesh(barrelGeo, barrelMat);
    barrel.position.set(lx, ly, backZ - 0.032);
    const lens = new THREE.Mesh(lensGeo, lensMat);
    lens.position.set(lx, ly, backZ - 0.034);
    group.add(collar, barrel, lens);
  });

  return group;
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
    renderer.toneMappingExposure = 1.06;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);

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

    scene.add(new THREE.AmbientLight('#ffffff', 0.52));

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(res: T): T => {
      disposables.push(res);
      return res;
    };

    // High-resolution crisp screen CanvasTextures
    const phoneCanvas = document.createElement('canvas');
    phoneCanvas.width = 580;
    phoneCanvas.height = 1266;
    const phoneTex = track(new THREE.CanvasTexture(phoneCanvas));
    phoneTex.colorSpace = THREE.SRGBColorSpace;
    phoneTex.anisotropy = 8;

    const tabletCanvas = document.createElement('canvas');
    tabletCanvas.width = 1120;
    tabletCanvas.height = 800;
    const tabletTex = track(new THREE.CanvasTexture(tabletCanvas));
    tabletTex.colorSpace = THREE.SRGBColorSpace;
    tabletTex.anisotropy = 8;

    const laptopCanvas = document.createElement('canvas');
    laptopCanvas.width = 1440;
    laptopCanvas.height = 900;
    const laptopTex = track(new THREE.CanvasTexture(laptopCanvas));
    laptopTex.colorSpace = THREE.SRGBColorSpace;
    laptopTex.anisotropy = 8;

    // 1. EXACT ESSOR iPhone 17 Pro Max
    const phoneGroup = buildEssorIPhoneModel(phoneTex, track);
    scene.add(phoneGroup);

    // 2. Slim Horizontal Tablet
    const tabletGroup = new THREE.Group();
    const TAB_W = 2.15;
    const TAB_H = 1.56;
    const TAB_D = 0.056;
    const darkBezelMat = track(new THREE.MeshStandardMaterial({ color: 0x0a0d14, metalness: 0.15, roughness: 0.4 }));
    const slateAlumMat = track(new THREE.MeshStandardMaterial({ color: 0x2b3447, metalness: 0.84, roughness: 0.28 }));
    const tabBodyGeo = track(
      new THREE.ExtrudeGeometry(createRoundedRectShape(TAB_W, TAB_H, 0.10), {
        depth: TAB_D,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.01,
        bevelSegments: 4,
        curveSegments: 16,
      })
    );
    tabBodyGeo.translate(0, 0, -TAB_D / 2);
    const tabBezelGeo = track(createRoundedPlaneGeometry(TAB_W - 0.04, TAB_H - 0.04, 0.08));
    const tabScreenGeo = track(createRoundedPlaneGeometry(TAB_W - 0.13, TAB_H - 0.13, 0.045));
    const tabScreenMat = track(new THREE.MeshBasicMaterial({ map: tabletTex }));
    const tabBezel = new THREE.Mesh(tabBezelGeo, darkBezelMat);
    tabBezel.position.z = TAB_D / 2 + 0.011;
    const tabScreen = new THREE.Mesh(tabScreenGeo, tabScreenMat);
    tabScreen.position.z = TAB_D / 2 + 0.013;
    tabletGroup.add(new THREE.Mesh(tabBodyGeo, slateAlumMat), tabBezel, tabScreen);
    scene.add(tabletGroup);

    // 3. MacBook Pro Laptop with crisp keyboard deck & dark hinge
    const laptopGroup = new THREE.Group();
    const LAP_W = 3.05;
    const LAP_H = 1.94;
    const LAP_D = 0.050;
    const silverAlumMat = track(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.78, roughness: 0.26 }));
    const lapLidGeo = track(
      new THREE.ExtrudeGeometry(createRoundedRectShape(LAP_W, LAP_H, 0.08), {
        depth: LAP_D,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 4,
        curveSegments: 16,
      })
    );
    lapLidGeo.translate(0, 0, -LAP_D / 2);
    const lapBezelGeo = track(createRoundedPlaneGeometry(LAP_W - 0.04, LAP_H - 0.04, 0.06));
    const lapScreenGeo = track(createRoundedPlaneGeometry(LAP_W - 0.14, LAP_H - 0.15, 0.032));
    const lapScreenMat = track(new THREE.MeshBasicMaterial({ map: laptopTex }));
    const lapBezel = new THREE.Mesh(lapBezelGeo, darkBezelMat);
    lapBezel.position.z = LAP_D / 2 + 0.009;
    const lapScreen = new THREE.Mesh(lapScreenGeo, lapScreenMat);
    lapScreen.position.set(0, 0.01, LAP_D / 2 + 0.011);

    const baseW = LAP_W * 1.14;
    const baseH = 0.082;
    const baseD = 1.48;
    const lapBaseGeo = track(new THREE.BoxGeometry(baseW, baseH, baseD));
    const lapBaseMat = track(new THREE.MeshStandardMaterial({ color: 0xd4dbe4, metalness: 0.72, roughness: 0.32 }));
    const lapBaseMesh = new THREE.Mesh(lapBaseGeo, lapBaseMat);
    lapBaseMesh.position.set(0, -LAP_H / 2 - baseH * 0.32, baseD * 0.47);
    lapBaseMesh.rotation.x = 0.04;

    const hingeGeo = track(new THREE.CylinderGeometry(0.034, 0.034, LAP_W * 0.84, 16));
    hingeGeo.rotateZ(Math.PI / 2);
    const hingeMesh = new THREE.Mesh(hingeGeo, darkBezelMat);
    hingeMesh.position.set(0, -LAP_H / 2 - 0.005, 0.02);

    const deckCanvas = document.createElement('canvas');
    deckCanvas.width = 1024;
    deckCanvas.height = 512;
    const dctx = deckCanvas.getContext('2d');
    if (dctx) {
      dctx.fillStyle = '#DCE2EA';
      dctx.fillRect(0, 0, 1024, 512);
      dctx.fillStyle = '#CBD3DE';
      drawRoundedRect(dctx, 84, 42, 856, 252, 14);
      dctx.fill();
      [14, 14, 13, 12, 10].forEach((cols, ri) => {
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
      dctx.fillStyle = '#CFD6E0';
      drawRoundedRect(dctx, 352, 324, 320, 152, 14);
      dctx.fill();
      dctx.strokeStyle = 'rgba(100,116,139,0.28)';
      dctx.lineWidth = 3;
      dctx.stroke();
    }
    const deckTex = track(new THREE.CanvasTexture(deckCanvas));
    deckTex.colorSpace = THREE.SRGBColorSpace;
    deckTex.anisotropy = 4;
    const deckTopMat = track(new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.45, metalness: 0.25 }));
    const keyWellGeo = track(new THREE.PlaneGeometry(baseW * 0.96, baseD * 0.94));
    const keyWellMesh = new THREE.Mesh(keyWellGeo, deckTopMat);
    keyWellMesh.rotation.x = -Math.PI / 2;
    keyWellMesh.position.set(0, baseH / 2 + 0.002, 0);
    lapBaseMesh.add(keyWellMesh);

    const lipGeo = track(new THREE.BoxGeometry(0.56, 0.036, 0.03));
    const lipMesh = new THREE.Mesh(lipGeo, darkBezelMat);
    lipMesh.position.set(0, 0.012, baseD / 2 + 0.004);
    lapBaseMesh.add(lipMesh);

    const notchGeo = track(createRoundedPlaneGeometry(0.38, 0.038, 0.014));
    const notchMesh = new THREE.Mesh(notchGeo, darkBezelMat);
    notchMesh.position.set(0, LAP_H / 2 - 0.055, LAP_D / 2 + 0.012);

    laptopGroup.add(new THREE.Mesh(lapLidGeo, silverAlumMat), lapBezel, lapScreen, notchMesh, hingeMesh, lapBaseMesh);
    scene.add(laptopGroup);

    // Shared studio contact shadow underneath Trio
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 512;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d');
    if (sctx) {
      const grad = sctx.createRadialGradient(256, 64, 18, 256, 64, 240);
      grad.addColorStop(0, 'rgba(15, 23, 42, 0.20)');
      grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.07)');
      grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 512, 128);
    }
    const trioShadowTex = track(new THREE.CanvasTexture(shadowCanvas));
    const trioShadowGeo = track(new THREE.PlaneGeometry(6.8, 0.72));
    const trioShadowMat = track(
      new THREE.MeshBasicMaterial({ map: trioShadowTex, transparent: true, depthWrite: false, opacity: 0 })
    );
    const trioShadowMesh = new THREE.Mesh(trioShadowGeo, trioShadowMat);
    scene.add(trioShadowMesh);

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

      const camZ = camera.position.z;
      const visH = 2 * Math.tan(THREE.MathUtils.degToRad(17)) * camZ;
      const visW = visH * camera.aspect;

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

      // 1) Handoff origin where Flow dropped phone lands
      const handWorldX = (anchor.xNorm - 0.5) * visW + (mob ? 0.36 : 0.34);
      const handWorldY = (0.5 - anchor.yNorm) * visH + 0.18;
      const handScale = mob ? 0.42 : 0.48;

      // 2) Docked showcase position (Act 5: Left on desktop, Center-top on mobile)
      const dockX = mob ? 0 : -visW * 0.24;
      const dockY = mob ? visH * 0.20 : -0.04;
      const dockScale = mob
        ? Math.min(0.72, (visW * 0.40) / PHONE_OUTER_W)
        : Math.min(0.95, (visH * 0.56) / PHONE_OUTER_H);

      // 3) Trio reveal position (Act 6: ONE crisp horizontal baseline!)
      const trioScaleFit = mob
        ? Math.min(0.55, (visW * 0.90) / 4.7)
        : Math.min(0.92, (visW * 0.86) / 5.75);
      const trioGroundY = mob ? -0.46 : -1.04;

      const trioPhoneScale = mob
        ? Math.min(0.46, (visW * 0.21) / PHONE_OUTER_W)
        : 0.63;
      const trioPhoneX = mob ? 0.16 : 0.72;
      const trioPhoneY = trioGroundY + (PHONE_OUTER_H * 0.5) * trioPhoneScale;

      const dropBell = Math.sin(c.dropProgress * Math.PI);
      const dockT = smoothstep01(c.dockMix);
      const trioT = smoothstep01(c.trioMix);

      const targetX = THREE.MathUtils.lerp(THREE.MathUtils.lerp(handWorldX, dockX, dockT), trioPhoneX, trioT);
      const targetY =
        THREE.MathUtils.lerp(THREE.MathUtils.lerp(handWorldY, dockY, dockT), trioPhoneY, trioT) -
        dropBell * (mob ? 0.85 : 1.05);
      const targetZ = THREE.MathUtils.lerp(0.25, 0.70, trioT);
      const targetScale =
        c.phoneVisible < 0.02
          ? 0.001
          : THREE.MathUtils.lerp(THREE.MathUtils.lerp(handScale, dockScale, dockT), trioPhoneScale, trioT) *
            smoothstep01(c.phoneVisible);

      const tumbleRotZ = dropBell * 0.52 + THREE.MathUtils.lerp(-0.06, 0, dockT);
      const tumbleRotY =
        dropBell * 1.35 + (dockT > 0.2 ? curPtrX * 0.14 + (mob ? 0 : (1 - trioT) * 0.18) : -0.14);
      const tumbleRotX = dropBell * 0.30 + (dockT > 0.2 ? -curPtrY * 0.08 : 0.04);

      curPhoneX = damp(curPhoneX, targetX, 16, dt);
      curPhoneY = damp(curPhoneY, targetY, 16, dt);
      curPhoneZ = damp(curPhoneZ, targetZ, 12, dt);
      curPhoneScale = damp(curPhoneScale, targetScale, 14, dt);
      curPhoneRotX = damp(curPhoneRotX, tumbleRotX, 14, dt);
      curPhoneRotY = damp(curPhoneRotY, tumbleRotY, 14, dt);
      curPhoneRotZ = damp(curPhoneRotZ, tumbleRotZ, 14, dt);

      phoneGroup.visible = curPhoneScale > 0.015 && c.phoneVisible > 0.01;
      phoneGroup.position.set(curPhoneX, curPhoneY, curPhoneZ);
      phoneGroup.scale.setScalar(curPhoneScale);
      phoneGroup.rotation.set(curPhoneRotX, curPhoneRotY, curPhoneRotZ);

      if (trioT > 0.01) {
        laptopGroup.visible = true;
        tabletGroup.visible = true;
        trioShadowMesh.visible = true;

        const lapTargetScale = trioScaleFit * smoothstep01(Math.min(1, trioT * 1.15));
        const lapX = THREE.MathUtils.lerp(-visW * 0.35, mob ? -visW * 0.16 : -1.10, trioT);
        const lapY = trioGroundY + (LAP_H * 0.5 + 0.08) * lapTargetScale;
        laptopGroup.position.set(lapX, lapY, -0.48);
        laptopGroup.scale.setScalar(Math.max(0.001, lapTargetScale));
        laptopGroup.rotation.set(0.02 - curPtrY * 0.03, 0.04 + curPtrX * 0.05, 0);

        const tabDelayed = smoothstep01((trioT - 0.10) / 0.90);
        const tabTargetScale = trioScaleFit * 0.88 * tabDelayed;
        const tabX = THREE.MathUtils.lerp(visW * 0.38, mob ? visW * 0.26 : 1.98, trioT);
        const tabY = trioGroundY + (TAB_H * 0.5) * tabTargetScale;
        tabletGroup.position.set(tabX, tabY, 0.05);
        tabletGroup.scale.setScalar(Math.max(0.001, tabTargetScale));
        tabletGroup.rotation.set(0.02 - curPtrY * 0.03, -0.05 + curPtrX * 0.06, 0);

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

  return <div ref={hostRef} aria-hidden="true" className="sw-devices-3d-host" />;
}
