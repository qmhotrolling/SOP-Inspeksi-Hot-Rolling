import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, type User } from "firebase/auth";
import firebaseConfig from "../../firebase-applet-config.json";

const app = getApps().length
  ? getApp()
  : initializeApp({
      apiKey: firebaseConfig.apiKey,
      authDomain: firebaseConfig.authDomain,
      projectId: firebaseConfig.projectId,
      storageBucket: firebaseConfig.storageBucket,
      messagingSenderId: firebaseConfig.messagingSenderId,
      appId: firebaseConfig.appId,
    });

export const ADMIN_EMAIL = "rizhalriady@gmail.com";
export const isAdminEmail = (email?: string | null): boolean =>
  (email || "").trim().toLowerCase() === ADMIN_EMAIL;

export const SCOPES = ["https://www.googleapis.com/auth/drive.file"];

export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  googleAuthProvider.addScope(scope);
}

// Cache Google Workspace OAuth access token in memory only (never in localStorage/sessionStorage)
let cachedDriveAccessToken: string | null = null;
let isSigningInWithGoogle = false;

onAuthStateChanged(auth, (user) => {
  if (!user && !isSigningInWithGoogle) {
    cachedDriveAccessToken = null;
  }
});

export const hasDriveAccessToken = () => !!cachedDriveAccessToken;

export const signInWithGoogle = async () => {
  isSigningInWithGoogle = true;
  try {
    const result = await signInWithPopup(auth, googleAuthProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (credential?.accessToken) {
      cachedDriveAccessToken = credential.accessToken;
    }
    return result;
  } finally {
    isSigningInWithGoogle = false;
  }
};

export const getDriveAccessToken = async (forceReauth = false): Promise<string> => {
  if (!forceReauth && cachedDriveAccessToken) {
    return cachedDriveAccessToken;
  }
  const driveProvider = new GoogleAuthProvider();
  for (const scope of SCOPES) {
    driveProvider.addScope(scope);
  }
  if (forceReauth) {
    driveProvider.setCustomParameters({ prompt: "consent" });
  }
  isSigningInWithGoogle = true;
  try {
    const result = await signInWithPopup(auth, driveProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error("Izin akses Google Drive tidak diperoleh. Silakan coba lagi.");
    }
    cachedDriveAccessToken = credential.accessToken;
    return cachedDriveAccessToken;
  } finally {
    isSigningInWithGoogle = false;
  }
};

export const clearDriveAccessToken = () => {
  cachedDriveAccessToken = null;
};

export const logOut = async () => {
  cachedDriveAccessToken = null;
  return signOut(auth);
};

export const onAuthChange = (cb: (user: User | null) => void) => onAuthStateChanged(auth, cb);

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) {
    throw new Error("Silakan login dengan akun Google terlebih dahulu untuk menyimpan perubahan.");
  }
  const token = await user.getIdToken();
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (typeof init.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return fetch(input, { ...init, headers });
}

// Helper to check if stored image payload is valid (Base64 data URL, local attachment, or external http link)
export const isValidImageData = (val?: string): boolean => {
  if (!val || typeof val !== "string") return false;
  if (val.startsWith("/assets/aistudio/") || val.startsWith("/assets/defect_photos/")) return true;
  if (
    val.startsWith("/src/assets/") ||
    val.startsWith("/assets/") ||
    val.startsWith("src/assets/") ||
    val.startsWith("assets/") ||
    (val.includes("static_") && val.endsWith(".jpg"))
  ) {
    if (!val.startsWith("data:image/") && !val.startsWith("http://") && !val.startsWith("https://")) {
      return false;
    }
  }
  if (!val.startsWith("data:image/") && !val.startsWith("http://") && !val.startsWith("https://")) {
    return false;
  }
  return true;
};
