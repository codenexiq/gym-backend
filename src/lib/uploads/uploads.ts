import { randomBytes } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { env } from '../../config/env/index.js';

/** Where uploaded files live on disk, served at /uploads. */
export const UPLOADS_DIR = path.resolve(env.UPLOADS_DIR ?? path.join(process.cwd(), 'uploads'));
export const UPLOADS_URL_PREFIX = '/uploads/';

export type ImageType = 'jpg' | 'png' | 'webp';

/** Reads the file's first bytes, so a renamed non-image is never stored as an image. */
export function detectImageType(data: Buffer): ImageType | null {
  if (data.length > 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return 'jpg';
  if (data.length > 8 && data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (data.length > 12 && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

/** Saves an image under uploads/<folder>/ with an unguessable name and returns its URL path. */
export async function saveImage(folder: string, prefix: string, data: Buffer, type: ImageType): Promise<string> {
  const dir = path.join(UPLOADS_DIR, folder);
  await mkdir(dir, { recursive: true });
  const name = `${prefix}-${randomBytes(8).toString('hex')}.${type}`;
  await writeFile(path.join(dir, name), data);
  return `${UPLOADS_URL_PREFIX}${folder}/${name}`;
}

/** Deletes a file this server stored earlier. Anything else (or a missing file) is ignored. */
export async function deleteUpload(urlPath: string | null): Promise<void> {
  if (!urlPath?.startsWith(UPLOADS_URL_PREFIX)) return;
  const file = path.resolve(UPLOADS_DIR, urlPath.slice(UPLOADS_URL_PREFIX.length));
  if (!file.startsWith(UPLOADS_DIR + path.sep)) return;
  await unlink(file).catch(() => undefined);
}
