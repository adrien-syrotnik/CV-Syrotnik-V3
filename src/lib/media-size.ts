// Real pixel size of a media file of public/, read at build time, so every <img> declares its true ratio.
import { resolve } from 'node:path';
import { cwd } from 'node:process';
import sharp from 'sharp';

const cache = new Map<string, Promise<{ width: number; height: number }>>();

/** Path of a file of public/ from its URL (the ?v= version is dropped). */
export const publicPath = (url: string): string => resolve(cwd(), 'public' + decodeURI(url.split('?')[0]));

export function mediaSize(url: string): Promise<{ width: number; height: number }> {
  let s = cache.get(url);
  if (!s) {
    s = sharp(publicPath(url))
      .metadata()
      .then((m) => ({ width: m.width ?? 1280, height: m.height ?? 768 }));
    cache.set(url, s);
  }
  return s;
}
