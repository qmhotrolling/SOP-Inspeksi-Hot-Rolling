import { defectsData } from "../data/defects";
import { staticImagesBase64 } from "../staticimages";
import { getCustomImagesDB } from "../utils/db";
import { isValidImageData } from "./firebase";

const DRIVE_API_BASE = "https://www.googleapis.com/drive/v3";
const DRIVE_UPLOAD_BASE = "https://www.googleapis.com/upload/drive/v3";
export const DRIVE_BACKUP_FOLDER_NAME = "SOP Cacat Kualitas RSS - Foto Referensi";

export class DriveAuthExpiredError extends Error {
  constructor(message = "Sesi akses Google Drive berakhir. Silakan masuk ulang dengan Google.") {
    super(message);
    this.name = "DriveAuthExpiredError";
  }
}

export interface DriveBackupProgress {
  completed: number;
  total: number;
  currentCode: string;
  skippedCount: number;
  uploadedCount: number;
  updatedCount: number;
}

export interface DriveBackupResult {
  folderId: string;
  folderUrl: string;
  uploadedCount: number;
  updatedCount: number;
  skippedCount: number;
  failedCodes: string[];
  totalProcessed: number;
  totalInDrive: number;
}

export interface GoogleDriveBackupInfo {
  folderExists: boolean;
  folderId: string | null;
  folderUrl: string | null;
  imageCount: number;
}

interface DriveExistingFile {
  id: string;
  name: string;
  size?: string;
  sha256Checksum?: string;
}

/**
 * Mengumpulkan seluruh foto cacat valid dari katalog bawaan, aset permanen, cache browser, dan server.
 */
export async function collectAllDefectImages(): Promise<Record<string, string>> {
  const catalogImages: Record<string, string> = {};

  for (const defect of defectsData) {
    if (defect.imageUrl && isValidImageData(defect.imageUrl)) {
      catalogImages[defect.code] = defect.imageUrl;
    }
    if (defect.subCodes) {
      for (const sub of defect.subCodes) {
        if (sub.imageUrl && isValidImageData(sub.imageUrl) && sub.imageUrl !== defect.imageUrl) {
          catalogImages[sub.code] = sub.imageUrl;
        }
      }
    }
    if (defect.severities) {
      const levels: Array<"L" | "M" | "H" | "S"> = ["L", "M", "H", "S"];
      for (const lvl of levels) {
        const sev = defect.severities[lvl];
        if (sev?.imageUrl && isValidImageData(sev.imageUrl) && sev.imageUrl !== defect.imageUrl) {
          catalogImages[`${defect.code}-severity-${lvl}`] = sev.imageUrl;
        }
      }
    }
  }

  const [serverRes, localData] = await Promise.all([
    fetch("/api/custom-images")
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({})),
    getCustomImagesDB().catch(() => ({})),
  ]);

  const combined: Record<string, string> = {
    ...catalogImages,
    ...(staticImagesBase64 || {}),
    ...(localData || {}),
    ...(serverRes || {}),
  };

  const validOnly: Record<string, string> = {};
  for (const [code, val] of Object.entries(combined)) {
    if (typeof val === "string" && isValidImageData(val)) {
      validOnly[code] = val;
    }
  }
  return validOnly;
}

async function resolveImageBlob(source: string): Promise<{ blob: Blob; extension: string }> {
  if (source.startsWith("data:image/")) {
    const commaIdx = source.indexOf(",");
    if (commaIdx === -1) {
      throw new Error("Format data gambar tidak valid");
    }
    const header = source.slice(0, commaIdx).toLowerCase();
    const base64Data = source.slice(commaIdx + 1);
    const mimeMatch = header.match(/data:(image\/[a-z0-9.+-]+)/);
    const mime = mimeMatch?.[1] || "image/jpeg";

    const binaryStr = atob(base64Data);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }

    let extension = "jpg";
    if (mime.includes("png")) extension = "png";
    else if (mime.includes("webp")) extension = "webp";
    else if (mime.includes("gif")) extension = "gif";

    return {
      blob: new Blob([bytes], { type: mime }),
      extension,
    };
  }

  const response = await fetch(source);
  if (!response.ok) {
    throw new Error(`Gagal memuat gambar (${response.status})`);
  }
  const blob = await response.blob();
  const mime = (blob.type || "").toLowerCase();

  let extension = "jpg";
  if (mime.includes("png")) extension = "png";
  else if (mime.includes("webp")) extension = "webp";
  else if (mime.includes("gif")) extension = "gif";
  else if (source.toLowerCase().endsWith(".png")) extension = "png";
  else if (source.toLowerCase().endsWith(".jpeg")) extension = "jpeg";

  return {
    blob: blob.type ? blob : new Blob([blob], { type: "image/jpeg" }),
    extension,
  };
}

async function computeBlobSha256Hex(blob: Blob): Promise<string | null> {
  try {
    if (typeof crypto === "undefined" || !crypto.subtle) {
      return null;
    }
    const buffer = await blob.arrayBuffer();
    const digest = await crypto.subtle.digest("SHA-256", buffer);
    const hashArray = Array.from(new Uint8Array(digest));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return null;
  }
}

async function driveFetch(url: string, accessToken: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${accessToken}`);
  const res = await fetch(url, { ...init, headers });
  if (res.status === 401) {
    throw new DriveAuthExpiredError();
  }
  return res;
}

async function findExistingBackupFolder(accessToken: string): Promise<string | null> {
  const escapedName = DRIVE_BACKUP_FOLDER_NAME.replace(/'/g, "\\'");
  const query = encodeURIComponent(
    `name = '${escapedName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
  );
  const searchRes = await driveFetch(
    `${DRIVE_API_BASE}/files?q=${query}&fields=files(id,name)&spaces=drive`,
    accessToken
  );

  if (!searchRes.ok) {
    const errText = await searchRes.text().catch(() => "");
    throw new Error(`Gagal mencari folder Google Drive (${searchRes.status}): ${errText}`);
  }

  const searchJson = (await searchRes.json()) as { files?: Array<{ id: string; name: string }> };
  if (searchJson.files && searchJson.files.length > 0) {
    return searchJson.files[0].id;
  }
  return null;
}

async function findOrCreateBackupFolder(accessToken: string): Promise<string> {
  const existingId = await findExistingBackupFolder(accessToken);
  if (existingId) {
    return existingId;
  }

  const createRes = await driveFetch(`${DRIVE_API_BASE}/files?fields=id`, accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: DRIVE_BACKUP_FOLDER_NAME,
      mimeType: "application/vnd.google-apps.folder",
    }),
  });

  if (!createRes.ok) {
    const errText = await createRes.text().catch(() => "");
    throw new Error(`Gagal membuat folder di Google Drive (${createRes.status}): ${errText}`);
  }

  const created = (await createRes.json()) as { id: string };
  return created.id;
}

async function listFolderFilesMap(accessToken: string, folderId: string): Promise<Map<string, DriveExistingFile>> {
  const existingMap = new Map<string, DriveExistingFile>();
  let pageToken: string | undefined;

  do {
    const q = encodeURIComponent(
      `'${folderId}' in parents and mimeType != 'application/vnd.google-apps.folder' and trashed = false`
    );
    const url =
      `${DRIVE_API_BASE}/files?q=${q}&fields=nextPageToken,files(id,name,size,sha256Checksum)&pageSize=1000` +
      (pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : "");

    const res = await driveFetch(url, accessToken);
    if (!res.ok) {
      break;
    }
    const data = (await res.json()) as {
      nextPageToken?: string;
      files?: Array<DriveExistingFile>;
    };
    for (const file of data.files || []) {
      existingMap.set(file.name, file);
    }
    pageToken = data.nextPageToken;
  } while (pageToken);

  return existingMap;
}

export async function getGoogleDriveBackupInfo(accessToken: string): Promise<GoogleDriveBackupInfo> {
  const folderId = await findExistingBackupFolder(accessToken);
  if (!folderId) {
    return {
      folderExists: false,
      folderId: null,
      folderUrl: null,
      imageCount: 0,
    };
  }
  const filesMap = await listFolderFilesMap(accessToken, folderId);
  return {
    folderExists: true,
    folderId,
    folderUrl: `https://drive.google.com/drive/folders/${folderId}`,
    imageCount: filesMap.size,
  };
}

async function uploadOrUpdateMultipartFile(
  accessToken: string,
  folderId: string,
  fileName: string,
  blob: Blob,
  existingFileId?: string
): Promise<"created" | "updated"> {
  const boundary = `-------sop_drive_boundary_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const metadata = existingFileId
    ? { name: fileName }
    : { name: fileName, parents: [folderId] };

  const mimeType = blob.type || "image/jpeg";
  const prefix =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${mimeType}\r\n\r\n`;
  const suffix = `\r\n--${boundary}--`;

  const body = new Blob([prefix, blob, suffix]);

  const url = existingFileId
    ? `${DRIVE_UPLOAD_BASE}/files/${encodeURIComponent(existingFileId)}?uploadType=multipart`
    : `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart`;

  const res = await driveFetch(url, accessToken, {
    method: existingFileId ? "PATCH" : "POST",
    headers: {
      "Content-Type": `multipart/related; boundary=${boundary}`,
    },
    body,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Upload gagal (${res.status}): ${errText}`);
  }

  return existingFileId ? "updated" : "created";
}

export interface DrivePendingUpload {
  code: string;
  fileName: string;
  blob: Blob;
  existingFileId?: string;
  action: "create" | "update";
}

export interface DriveBackupDelta {
  folderId: string | null;
  folderUrl: string | null;
  pendingUploads: DrivePendingUpload[];
  skippedCount: number;
  totalProcessed: number;
  totalInDrive: number;
}

const localBlobMetaCache = new Map<
  string,
  { signature: string; blob: Blob; extension: string; sha256: string | null }
>();

function getSourceSignature(src: string): string {
  if (src.startsWith("data:")) {
    return `data:${src.length}:${src.slice(0, 80)}:${src.slice(-80)}`;
  }
  return `url:${src}`;
}

async function getResolvedBlobWithHash(
  code: string,
  src: string
): Promise<{ blob: Blob; extension: string; sha256: string | null }> {
  const signature = getSourceSignature(src);
  const cached = localBlobMetaCache.get(code);
  if (cached && cached.signature === signature) {
    return { blob: cached.blob, extension: cached.extension, sha256: cached.sha256 };
  }

  const { blob, extension } = await resolveImageBlob(src);
  const sha256 = await computeBlobSha256Hex(blob);
  localBlobMetaCache.set(code, { signature, blob, extension, sha256 });
  return { blob, extension, sha256 };
}

function findMatchingDriveFile(
  existingMap: Map<string, DriveExistingFile>,
  existingByBase: Map<string, DriveExistingFile>,
  safeCode: string,
  fileName: string
): DriveExistingFile | undefined {
  return (
    existingMap.get(fileName) ||
    existingMap.get(`${safeCode}.jpg`) ||
    existingMap.get(`${safeCode}.jpeg`) ||
    existingMap.get(`${safeCode}.png`) ||
    existingMap.get(`${safeCode}.webp`) ||
    existingByBase.get(safeCode.toLowerCase())
  );
}

function isSameDriveFile(existing: DriveExistingFile, blobSize: number, localSha256: string | null): boolean {
  if (localSha256 && existing.sha256Checksum) {
    return existing.sha256Checksum.toLowerCase() === localSha256.toLowerCase();
  }
  if (existing.size) {
    return existing.size === String(blobSize);
  }
  return false;
}

export async function prepareGoogleDriveDelta(
  images: Record<string, string>,
  accessToken: string
): Promise<DriveBackupDelta> {
  const entries = Object.entries(images).sort(([a], [b]) => a.localeCompare(b));
  const folderId = await findExistingBackupFolder(accessToken);
  const existingMap = folderId
    ? await listFolderFilesMap(accessToken, folderId)
    : new Map<string, DriveExistingFile>();

  const existingByBase = new Map<string, DriveExistingFile>();
  for (const [name, file] of existingMap.entries()) {
    const base = name.replace(/\.[^.]+$/, "").toLowerCase();
    if (!existingByBase.has(base)) {
      existingByBase.set(base, file);
    }
  }

  const pendingUploads: DrivePendingUpload[] = [];
  let skippedCount = 0;

  const CONCURRENCY = 12;
  let index = 0;

  async function inspectWorker() {
    while (index < entries.length) {
      const currentIdx = index++;
      const [code, src] = entries[currentIdx];
      try {
        const { blob, extension, sha256 } = await getResolvedBlobWithHash(code, src);
        const safeCode = code.replace(/[/\\:*?"<>|]/g, "_");
        const fileName = `${safeCode}.${extension}`;
        const existingFile = findMatchingDriveFile(existingMap, existingByBase, safeCode, fileName);

        if (existingFile && isSameDriveFile(existingFile, blob.size, sha256)) {
          skippedCount++;
          continue;
        }

        pendingUploads.push({
          code,
          fileName,
          blob,
          existingFileId: existingFile?.id,
          action: existingFile ? "update" : "create",
        });
      } catch (err) {
        console.warn(`Could not inspect ${code} for Drive delta:`, err);
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, entries.length) }, () => inspectWorker()));

  pendingUploads.sort((a, b) => a.code.localeCompare(b.code));

  return {
    folderId,
    folderUrl: folderId ? `https://drive.google.com/drive/folders/${folderId}` : null,
    pendingUploads,
    skippedCount,
    totalProcessed: entries.length,
    totalInDrive: existingMap.size,
  };
}

export async function backupImagesToGoogleDrive(
  images: Record<string, string>,
  accessToken: string,
  onProgress?: (progress: DriveBackupProgress) => void,
  precomputedDelta?: DriveBackupDelta
): Promise<DriveBackupResult> {
  const delta = precomputedDelta ?? (await prepareGoogleDriveDelta(images, accessToken));

  const folderId = delta.folderId ?? (await findOrCreateBackupFolder(accessToken));
  const pending = delta.pendingUploads;
  const totalToUpload = pending.length;

  if (totalToUpload === 0) {
    return {
      folderId,
      folderUrl: `https://drive.google.com/drive/folders/${folderId}`,
      uploadedCount: 0,
      updatedCount: 0,
      skippedCount: delta.skippedCount,
      failedCodes: [],
      totalProcessed: delta.totalProcessed,
      totalInDrive: delta.totalInDrive,
    };
  }

  let completed = 0;
  let uploadedCount = 0;
  let updatedCount = 0;
  const failedCodes: string[] = [];

  const CONCURRENCY = 4;
  let index = 0;

  async function worker() {
    while (index < pending.length) {
      const currentIdx = index++;
      const item = pending[currentIdx];
      try {
        const resultAction = await uploadOrUpdateMultipartFile(
          accessToken,
          folderId,
          item.fileName,
          item.blob,
          item.existingFileId
        );
        if (resultAction === "updated") updatedCount++;
        else uploadedCount++;
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          throw err;
        }
        console.error(`Failed backing up ${item.code} to Drive:`, err);
        failedCodes.push(item.code);
      } finally {
        completed++;
        onProgress?.({
          completed,
          total: totalToUpload,
          currentCode: item.code,
          skippedCount: delta.skippedCount,
          uploadedCount,
          updatedCount,
        });
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, pending.length) }, () => worker()));

  const latestMap = await listFolderFilesMap(accessToken, folderId);

  return {
    folderId,
    folderUrl: `https://drive.google.com/drive/folders/${folderId}`,
    uploadedCount,
    updatedCount,
    skippedCount: delta.skippedCount,
    failedCodes,
    totalProcessed: delta.totalProcessed,
    totalInDrive: latestMap.size,
  };
}
