import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

const PUBLIC_SITE_URL = "https://www.businesssahayata.com";

export const buildPublicShareUrl = (path?: string): string => {
  if (typeof window === "undefined") {
    return path ? `${PUBLIC_SITE_URL}${path.startsWith("/") ? path : `/${path}`}` : PUBLIC_SITE_URL;
  }

  const normalizedPath = path
    ? path.startsWith("/")
      ? path
      : `/${path}`
    : `${window.location.pathname}${window.location.search}`;

  const origin = window.location.origin || "";
  const isLocalOrCapacitor =
    Capacitor.isNativePlatform() ||
    origin.includes("localhost") ||
    origin.includes("127.0.0.1") ||
    /^http:\/\/(192\.168\.|10\.|172\.)/.test(origin);

  const baseUrl = isLocalOrCapacitor ? PUBLIC_SITE_URL : origin;
  return `${baseUrl}${normalizedPath}`;
};

export const SHARE_SHEET_EVENT = "bs-open-share-sheet";

export interface ShareSheetPayload {
  title: string;
  text: string;
  url: string;
  imageUrl?: string;
}

export interface ShareContentOptions {
  title: string;
  text: string;
  path?: string;
  imageUrl?: string;
  onCopied?: (url: string) => void;
}

const cacheRemoteImageForShare = async (imageUrl?: string): Promise<string | null> => {
  if (!imageUrl || !/^https?:\/\//i.test(imageUrl)) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const response = await fetch(imageUrl, { signal: controller.signal });
    clearTimeout(timer);
    if (!response.ok) return null;

    const blob = await response.blob();
    const base64Data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = String(reader.result || "");
        const commaIdx = result.indexOf(",");
        resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
      };
      reader.onerror = () => reject(new Error("Failed to read image"));
      reader.readAsDataURL(blob);
    });

    if (!base64Data) return null;
    const ext = blob.type?.includes("png") ? "png" : "jpg";
    const fileName = `share_preview.${ext}`;
    const saved = await Filesystem.writeFile({
      path: fileName,
      data: base64Data,
      directory: Directory.Cache,
    });
    return saved.uri || null;
  } catch {
    return null;
  }
};

/**
 * Opens native Android/iOS Share Sheet on Capacitor mobile app & mobile browsers,
 * and opens our Business Sahayata Share Sheet (WhatsApp, Telegram, Facebook, X, Copy Link) on desktop.
 */
export const shareContent = async ({
  title,
  text,
  path,
  imageUrl,
  onCopied,
}: ShareContentOptions): Promise<void> => {
  const url = buildPublicShareUrl(path);

  if (Capacitor.isNativePlatform()) {
    try {
      const localFileUri = await cacheRemoteImageForShare(imageUrl);
      if (localFileUri) {
        await Share.share({
          title,
          text: `${text}\n${url}`,
          files: [localFileUri],
          dialogTitle: title,
        });
      } else {
        await Share.share({ title, text, url, dialogTitle: title });
      }
      return;
    } catch {
      // User dismissed native share sheet; do not open fallback web modal
      return;
    }
  }

  if (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "")
  ) {
    try {
      await navigator.share({ title, text, url });
      return;
    } catch {
      // User dismissed browser native share sheet
      return;
    }
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<ShareSheetPayload>(SHARE_SHEET_EVENT, {
        detail: { title, text, url, imageUrl },
      })
    );
    return;
  }

  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      onCopied?.(url);
    } catch {
      // ignore
    }
  }
};

export const shareNativeSystem = async ({
  title,
  text,
  url,
  imageUrl,
}: ShareSheetPayload): Promise<void> => {
  if (Capacitor.isNativePlatform()) {
    const localFileUri = await cacheRemoteImageForShare(imageUrl);
    if (localFileUri) {
      await Share.share({
        title,
        text: `${text}\n${url}`,
        files: [localFileUri],
        dialogTitle: title,
      });
    } else {
      await Share.share({ title, text, url, dialogTitle: title });
    }
    return;
  }
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    await navigator.share({ title, text, url });
  }
};
