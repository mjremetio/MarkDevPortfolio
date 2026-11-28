import { MEDIA_EXT } from "./mediaManifest";

export const normalizeImagePath = (value?: string | null) => {
  if (!value) {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  // Legacy DB images exported to static files (scripts/export-media.mjs) are
  // served from the CDN instead of the API.
  const legacy = trimmed.match(/^\/api\/uploads\/(\d+)$/);
  if (legacy && MEDIA_EXT[Number(legacy[1])]) {
    return `/media/${legacy[1]}.${MEDIA_EXT[Number(legacy[1])]}`;
  }

  if (trimmed.startsWith("/uploads/")) {
    return `/api/uploads/${trimmed.replace(/^\/uploads\//, "")}`;
  }

  return trimmed;
};

export const getRenderableImageSource = (value?: string | null) => {
  const normalized = normalizeImagePath(value);

  if (
    !normalized ||
    !(
      normalized.startsWith("/api/uploads") ||
      normalized.startsWith("/media/") ||
      normalized.startsWith("http") ||
      normalized.startsWith("data:")
    )
  ) {
    return null;
  }

  return normalized;
};
