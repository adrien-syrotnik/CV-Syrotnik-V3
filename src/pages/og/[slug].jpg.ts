// Open Graph image of each project (1200 x 630 JPEG), cut from its card image at build time.
// JPEG rather than WebP: every network that builds link previews reads it.
import type { APIRoute, GetStaticPaths } from 'astro';
import { resolve } from 'node:path';
import { cwd } from 'node:process';
import sharp from 'sharp';
import { getAllProjects, type Project } from '../../lib/projects';

export const getStaticPaths: GetStaticPaths = async () =>
  (await getAllProjects()).map((project) => ({ params: { slug: project.id }, props: { project } }));

export const GET: APIRoute = async ({ props }) => {
  const { data } = props.project as Project;
  const img = sharp(resolve(cwd(), 'public' + data.image.src)).resize(1200, 630, {
    fit: data.image.fit === 'contain' ? 'contain' : 'cover',
    background: data.image.bg,
  });
  const buf = await img.flatten({ background: data.image.bg }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(buf), { headers: { 'Content-Type': 'image/jpeg' } });
};
