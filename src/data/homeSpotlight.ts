import { getRoute } from '../utils/routes';

export type SpotlightPlacement = 'top' | 'after-learn';

export interface HomeSpotlightConfig {
  id: string;
  active: boolean;
  startDate?: string;
  endDate?: string;
  placement?: SpotlightPlacement;
  /** Jusqu'à cette date, garde `placement` puis bascule vers `fallbackPlacement`. */
  placementUntil?: string;
  fallbackPlacement?: SpotlightPlacement;
  replacesLabsCard?: boolean;
  theme?: 'dark-stage' | 'default';
  cornerRibbon?: string;
  /** Jusqu'à cette date, affiche le ruban puis le retire automatiquement. */
  ribbonUntil?: string;
  eyebrow?: string;
  logoSrc?: string;
  title: string;
  /** Mot ou segment du titre mis en valeur avec une couleur d’accentuation (ex. 'innovation'). */
  titleAccent?: string;
  description: string;
  ctaLabel: string;
  href: string;
  external?: boolean;
  secondaryCtaLabel?: string;
  secondaryHref?: string;
  secondaryExternal?: boolean;
  visualType: 'essor-hand-video';
}

/**
 * Evolutionary homepage product/event spotlight registry.
 * Updating `active` or date windows switches the flagship homepage card without recoding `NewHome`.
 */
export const HOME_SPOTLIGHTS: HomeSpotlightConfig[] = [
  {
    id: 'essor-launch',
    active: true,
    startDate: '2026-12-14T00:00:00+01:00',
    placement: 'top',
    // 4 semaines en 1re carte (14 déc. 2026 → 11 janv. 2027), puis descente automatique après Learn
    placementUntil: '2027-01-11T23:59:59+01:00',
    fallbackPlacement: 'after-learn',
    replacesLabsCard: true,
    theme: 'dark-stage',
    cornerRibbon: 'Nouveau',
    ribbonUntil: '2027-01-11T23:59:59+01:00',
    eyebrow: 'essor.bj',
    logoSrc: '/projects/essor-logo.png',
    title: 'Découvrez notre dernière innovation',
    titleAccent: 'innovation',
    description:
      'Avec essor.bj, créez votre événement à partir d’une affiche, encaissez par Mobile Money et lancez des jeux autour.',
    ctaLabel: 'Découvrir essor.bj',
    href: getRoute.essor(),
    external: false,
    secondaryCtaLabel: 'Autres innovations',
    secondaryHref: getRoute.laboratoire(),
    visualType: 'essor-hand-video',
  },
];

export function isSpotlightVisible(item: HomeSpotlightConfig, now = new Date()): boolean {
  if (!item.active) return false;
  if (item.startDate && now < new Date(item.startDate)) return false;
  if (item.endDate && now > new Date(item.endDate)) return false;
  return true;
}

export function getSpotlightPlacement(item: HomeSpotlightConfig, now = new Date()): SpotlightPlacement {
  if (item.placementUntil && now > new Date(item.placementUntil)) {
    return item.fallbackPlacement ?? 'after-learn';
  }
  return item.placement ?? 'top';
}

export function getSpotlightRibbon(item: HomeSpotlightConfig, now = new Date()): string | undefined {
  if (!item.cornerRibbon) return undefined;
  if (item.ribbonUntil && now > new Date(item.ribbonUntil)) return undefined;
  return item.cornerRibbon;
}

export function resolveSpotlight(item: HomeSpotlightConfig, now = new Date()): HomeSpotlightConfig {
  return {
    ...item,
    placement: getSpotlightPlacement(item, now),
    cornerRibbon: getSpotlightRibbon(item, now),
  };
}
