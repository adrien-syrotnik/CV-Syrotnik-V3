import type { Locale } from '../i18n/ui';

type L10n = Record<Locale, string>;

export interface Profile {
  name: string;
  title: L10n;
  seeking: L10n;
  intro: L10n;
  location: L10n;
  email: string;
  github: string;
  linkedin: string;
  codingame: string;
  credly: string;
  company: { name: string; url: string };
}

// The phone number stays in the PDF resume only: the HTML is read by robots.
export const profile: Profile = {
  name: 'Adrien Syrotnik',
  title: {
    fr: 'Ingénieur full-stack et IA, fondateur de Sinortica',
    en: 'Full-stack and AI engineer, founder of Sinortica',
  },
  seeking: {
    fr: "À la recherche d'un rôle de CTO ou d'associé technique.",
    en: 'Looking for a CTO or technical co-founder role.',
  },
  intro: {
    fr: 'Je construis des applications web et des outils IA, du cadrage à la mise en ligne. Et des jeux vidéo à côté.',
    en: 'I build web applications and AI tools, from scoping to production. And video games on the side.',
  },
  location: { fr: 'Reims, à distance ou en déplacement.', en: 'Reims, remote or on the road.' },
  email: 'adrien.syrotnik@gmail.com',
  github: 'https://github.com/adrien-syrotnik',
  linkedin: 'https://www.linkedin.com/in/adrien-syrotnik',
  codingame: 'https://www.codingame.com/profile/d315760989a8705b0b09cea559975f003735224',
  credly: 'https://www.credly.com/users/adrien-syrotnik.a294316f/badges',
  company: { name: 'Sinortica', url: 'https://www.sinortica.fr/' },
};
