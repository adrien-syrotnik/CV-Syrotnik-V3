import type { Locale } from './ui';

export const homeUrl = { fr: '/', en: '/en/' } satisfies Record<Locale, string>;

/** Real URL of a project page: same slug in both languages, the section segment is translated. */
export const projectUrl = (slug: string, locale: Locale): string =>
  locale === 'fr' ? '/projets/' + slug + '/' : '/en/projects/' + slug + '/';

export const cvPdf = {
  fr: '/cv/adrien-syrotnik-cv-fr.pdf',
  en: '/cv/adrien-syrotnik-cv-en.pdf',
} satisfies Record<Locale, string>;
