import { eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { customImages, users } from './schema.ts';

const CACHE_TTL_MS = 60_000;
let cachedImages: { data: Record<string, string>; expiresAt: number } | null = null;
let inFlightImagesFetch: Promise<Record<string, string>> | null = null;

export function invalidateCustomImagesCache() {
  cachedImages = null;
  inFlightImagesFetch = null;
}

export async function getOrCreateUser(uid: string, email: string) {
  try {
    const result = await db
      .insert(users)
      .values({ uid, email })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getAllCustomImages(forceRefresh = false): Promise<Record<string, string>> {
  if (!forceRefresh && cachedImages && Date.now() < cachedImages.expiresAt) {
    return cachedImages.data;
  }

  if (inFlightImagesFetch) {
    return inFlightImagesFetch;
  }

  inFlightImagesFetch = (async () => {
    try {
      const rows = await db
        .select({
          defectCode: customImages.defectCode,
          imageData: customImages.imageData,
        })
        .from(customImages);

      const images: Record<string, string> = {};
      for (const row of rows) {
        if (row.defectCode && row.imageData) {
          images[row.defectCode] = row.imageData;
        }
      }

      cachedImages = {
        data: images,
        expiresAt: Date.now() + CACHE_TTL_MS,
      };
      return images;
    } catch (error) {
      console.error('Database query failed while fetching custom images:', error);
      throw new Error('Database query failed. Please try again later.', { cause: error });
    } finally {
      inFlightImagesFetch = null;
    }
  })();

  return inFlightImagesFetch;
}

export async function upsertCustomImage(defectCode: string, imageData: string, userId: number) {
  try {
    await db
      .insert(customImages)
      .values({
        defectCode,
        imageData,
        userId,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: customImages.defectCode,
        set: {
          imageData,
          userId,
          updatedAt: new Date(),
        },
      });
    invalidateCustomImagesCache();
  } catch (error) {
    console.error('Database upsert failed for custom image:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function upsertCustomImagesBulk(
  entries: Array<{ defectCode: string; imageData: string }>,
  userId: number,
) {
  if (entries.length === 0) return;

  const CHUNK_SIZE = 20;
  const now = new Date();

  try {
    await db.transaction(async (tx) => {
      for (let i = 0; i < entries.length; i += CHUNK_SIZE) {
        const chunk = entries.slice(i, i + CHUNK_SIZE);
        await tx
          .insert(customImages)
          .values(
            chunk.map((entry) => ({
              defectCode: entry.defectCode,
              imageData: entry.imageData,
              userId,
              updatedAt: now,
            })),
          )
          .onConflictDoUpdate({
            target: customImages.defectCode,
            set: {
              imageData: sql`excluded.image_data`,
              userId: sql`excluded.user_id`,
              updatedAt: sql`excluded.updated_at`,
            },
          });
      }
    });
    invalidateCustomImagesCache();
  } catch (error) {
    console.error('Database bulk upsert failed for custom images:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteCustomImage(defectCode: string) {
  try {
    await db
      .delete(customImages)
      .where(eq(customImages.defectCode, defectCode));
    invalidateCustomImagesCache();
  } catch (error) {
    console.error('Database delete failed for custom image:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteAllCustomImages() {
  try {
    await db.delete(customImages);
    invalidateCustomImagesCache();
  } catch (error) {
    console.error('Database clear failed for custom images:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
