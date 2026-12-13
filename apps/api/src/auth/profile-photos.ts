/** A photo fetched for a new account. */
export interface FetchedPhoto {
  image: Buffer;
  contentType: 'image/jpeg' | 'image/png';
}

/**
 * Fetches the photo Google gives with a sign-in, so a new account isn't
 * just initials. An external service, behind an interface; tests use a fake.
 */
export abstract class ProfilePhotos {
  /** The photo, or undefined when it can't be used (any failure). */
  abstract fetch(url: string): Promise<FetchedPhoto | undefined>;
}

/** The most bytes taken, the same limit as a photo the rider uploads. */
export const MAX_PHOTO_BYTES = 512 * 1024;

/**
 * Only Google's photo host is fetched: the address comes from a signed ID
 * token, but the server never follows one anywhere else.
 */
export function photoUrl(url: string): URL | undefined {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return undefined;
  }
  if (parsed.protocol !== 'https:' || !parsed.hostname.endsWith('.googleusercontent.com')) {
    return undefined;
  }
  // Google's photo addresses end in a size, often "=s96-c"; ask for one fit for the avatar.
  parsed.pathname = parsed.pathname.replace(/=s\d+(-c)?$/, '=s400-c');
  return parsed;
}

/** The image type by its first bytes, or undefined for anything but JPEG or PNG. */
export function imageType(image: Buffer): FetchedPhoto['contentType'] | undefined {
  if (image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff) return 'image/jpeg';
  if (image.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'image/png';
  }
  return undefined;
}

export class HttpProfilePhotos extends ProfilePhotos {
  constructor(private readonly timeoutMs = 4000) {
    super();
  }

  async fetch(url: string): Promise<FetchedPhoto | undefined> {
    const target = photoUrl(url);
    if (!target) return undefined;
    try {
      const res = await fetch(target, {
        redirect: 'error',
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      if (!res.ok || !res.body) return undefined;
      const declared = Number(res.headers.get('content-length') ?? 0);
      if (declared > MAX_PHOTO_BYTES) return undefined;
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of res.body as AsyncIterable<Uint8Array>) {
        size += chunk.length;
        if (size > MAX_PHOTO_BYTES) return undefined;
        chunks.push(Buffer.from(chunk));
      }
      const image = Buffer.concat(chunks);
      const contentType = imageType(image);
      return contentType ? { image, contentType } : undefined;
    } catch {
      return undefined;
    }
  }
}
