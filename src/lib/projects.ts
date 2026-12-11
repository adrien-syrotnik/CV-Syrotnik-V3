import { getCollection, type CollectionEntry } from 'astro:content';
import { FAMILY_IDS } from '../content.config';
import type { Locale } from '../i18n/ui';
import { useT } from '../i18n/utils';

export type Project = CollectionEntry<'projects'>;
export type FamilyId = (typeof FAMILY_IDS)[number];

export interface Family {
  id: FamilyId;
  /** "01" to "04": the badge of the family */
  n: string;
  title: { fr: string; en: string };
  /** Label of the mobile tab */
  short: { fr: string; en: string };
  /** Project shown in the intro card; default: the first one with a loop */
  lead?: string;
}

export const FAMILIES: Family[] = [
  { id: 'clients', n: '01', title: { fr: 'Sinortica, projets clients', en: 'Sinortica, client projects' }, short: { fr: 'Clients', en: 'Clients' } },
  { id: 'soft', n: '02', title: { fr: 'Mes logiciels', en: 'My software' }, short: { fr: 'Logiciels', en: 'Software' } },
  { id: 'jeux', n: '03', title: { fr: 'Jeux vidéo', en: 'Video games' }, short: { fr: 'Jeux', en: 'Games' }, lead: 'tanks-io' },
  { id: 'autres', n: '04', title: { fr: 'Autres projets', en: 'Other projects' }, short: { fr: 'Autres', en: 'Other' } },
];

export const familyOf = (p: Project): Family => FAMILIES.find((f) => f.id === p.data.family) ?? FAMILIES[0];
export const familyIndex = (p: Project): number => FAMILIES.findIndex((f) => f.id === p.data.family);

/** All published projects: family by family, then in the order of the corridor. */
export async function getAllProjects(): Promise<Project[]> {
  const list = await getCollection('projects', ({ data }) => !data.draft);
  return list.sort((a, b) => familyIndex(a) - familyIndex(b) || a.data.order - b.data.order);
}

export const inFamily = (all: Project[], id: FamilyId): Project[] => all.filter((p) => p.data.family === id);

/** The project of the intro card of a family. */
export function leadOf(f: Family, items: Project[]): Project {
  return items.find((p) => p.id === f.lead) ?? items.find((p) => p.data.loop) ?? items[0];
}

/** Small line above a title: "Client : bureau d'études", "Jeu vidéo"... */
export function kicker(p: Project, locale: Locale): string {
  const t = useT(locale);
  if (p.data.kind === 'client' && p.data.client) return t('kind.client') + (locale === 'fr' ? ' : ' : ': ') + p.data.client[locale].toLowerCase();
  return t(('kind.' + p.data.kind) as 'kind.game');
}

/** "2026", "2026, en cours", "depuis 2021". */
export function whenLabel(p: Project, locale: Locale): string {
  const t = useT(locale);
  if (p.data.since) return t('since') + ' ' + p.data.since;
  return String(p.data.year) + (p.data.ongoing ? ', ' + t('ongoing') : '');
}

/** Card badge: a playable demo first, then a video. */
export const badgeOf = (p: Project): 'play' | 'video' | null => (p.data.play ? 'play' : p.data.video ? 'video' : null);
