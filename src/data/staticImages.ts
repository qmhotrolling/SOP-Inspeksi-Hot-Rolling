import { staticImagesBase64 } from "../staticimages";

/**
 * Kamus Gambar Statis (Static Images Dictionary)
 *
 * Mengambil gambar Base64 dari src/staticimages.ts
 */
export const staticImages: Record<string, string> = {
  ...staticImagesBase64,
};

export function getStaticImage(code: string): string | undefined {
  return staticImages[code];
}





