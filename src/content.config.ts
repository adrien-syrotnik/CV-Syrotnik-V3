import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { cwd } from 'node:process';
import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

/** Short bilingual text: both languages are required, the build fails otherwise. */
const l10n = z.object({ fr: z.string().min(1), en: z.string().min(1) });
/** Year and month, "2024-09". Plain strings avoid timezone shifts. */
const yearMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

/**
 * A file served from public/ (media, playable demos). The build fails when the file is missing,
 * so a typo in a path never reaches production.
 */
const publicFile = z
  .string()
  .regex(/^\/(media|demos|dl)\//, 'must start with /media/, /demos/ or /dl/')
  .refine((p) => existsSync(resolve(cwd(), 'public' + decodeURI(p.endsWith('/') ? p + 'index.html' : p))), {
    message: 'file not found in public/',
  });
/** Downloads and WebGL games, in public/dl/ (see DEPLOIEMENT.md). */
const dlFile = publicFile.refine((p) => p.startsWith('/dl/'), { message: 'must start with /dl/' });

/** The four families of the project corridor, in display order. */
export const FAMILY_IDS = ['clients', 'soft', 'jeux', 'autres'] as const;

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '*.yaml' }), // file name = slug
  schema: z
    .object({
      title: l10n,
      summary: l10n, // one line: cards and meta description
      description: l10n, // project page
      family: z.enum(FAMILY_IDS),
      order: z.number(), // global order; inside a family, the corridor follows it
      kind: z.enum(['client', 'product', 'tool', 'personal', 'game', 'xr', 'school', 'learning']),
      year: z.number().int().min(2015).max(2100),
      since: z.number().int().optional(), // first year, when the project spans several
      ongoing: z.boolean().default(false),
      client: l10n.optional(), // "Engineering firm", never a name
      role: l10n,
      stack: z.array(z.string()).default([]),
      links: z
        .object({
          play: dlFile.optional(), // the game alone, full window
          download: z.union([z.url(), dlFile]).optional(),
          demo: z.url().optional(),
          store: z.url().optional(),
          itch: z.url().optional(),
          video: z.url().optional(),
          repo: z.url().optional(),
        })
        .default({}),
      image: z.object({
        src: publicFile, // 1280 px
        small: publicFile.optional(), // 640 px
        alt: l10n,
        fit: z.enum(['cover', 'contain']).default('cover'),
        bg: z.string().regex(/^#[0-9a-f]{6}$/i),
      }),
      loop: publicFile.optional(), // short muted loop for the cards
      placeholderData: z.boolean().default(false), // screens rebuilt with fake data
      video: z.boolean(), // the shots include real footage
      play: z
        .object({
          kind: z.enum(['unity', 'minesweeper', 'tanks']),
          src: publicFile,
          keys: l10n.optional(),
        })
        .optional(),
      shots: z
        .array(
          z.object({
            image: publicFile,
            video: publicFile.optional(),
            poster: publicFile.optional(),
            thumb: publicFile,
            alt: l10n,
            portrait: z.boolean().default(false),
          }),
        )
        .min(1),
      versions: z
        .array(
          z.object({
            name: z.string(),
            period: z.string(),
            stack: z.array(z.string()),
            image: publicFile,
            alt: l10n,
            note: l10n,
            link: z.url().optional(),
          }),
        )
        .default([]),
      draft: z.boolean().default(false),
    })
    .superRefine((p, ctx) => {
      if (p.kind !== 'client') return;
      if (!p.client) ctx.addIssue({ code: 'custom', message: 'A client project needs a neutral client label' });
      if (Object.values(p.links).some(Boolean))
        ctx.addIssue({ code: 'custom', message: 'A client project cannot link anywhere' });
      if (!p.placeholderData)
        ctx.addIssue({ code: 'custom', message: 'A client project only shows screens rebuilt with placeholder data' });
    }),
});

const timeline = defineCollection({
  loader: file('src/content/timeline.yaml'),
  schema: ({ image }) =>
    z.object({
      org: z.union([z.string(), l10n]),
      logo: image(),
      role: l10n,
      start: yearMonth,
      end: yearMonth.optional(), // missing = ongoing
      current: z.boolean().default(false),
      projectsLink: z.boolean().default(false),
      details: z.array(l10n).min(1),
    }),
});

const certificates = defineCollection({
  loader: file('src/content/certificates.yaml'),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      issuer: z.string(),
      date: yearMonth.optional(),
      url: z.url().optional(),
      badge: image().optional(), // with a badge: a card; without: one line under the cards
      label: z.string().optional(),
    }),
});

export const collections = { projects, timeline, certificates };
