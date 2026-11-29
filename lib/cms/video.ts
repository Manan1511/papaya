// Video rules shared by the admin uploader in the browser and its server actions, so both refuse the
// same files. This file imports nothing server-only.

export const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"] as const;

// What one upload may weigh. The storefront plays the smaller versions Shopify makes, so this only
// bounds the upload itself. The limit is ours; Shopify accepts larger files.
export const MAX_VIDEO_BYTES = 500 * 1024 * 1024;

// The reason a file can't be used, or null when it can.
export function validateVideoUpload(file: { mimeType: string; size: number }): string | null {
  if (!(VIDEO_TYPES as readonly string[]).includes(file.mimeType)) return "Choose an MP4, WebM or MOV video.";
  if (!(file.size > 0)) return "That file is empty.";
  if (file.size > MAX_VIDEO_BYTES) return "Videos can be up to 500 MB. Shorten or compress the video and try again.";
  return null;
}

export type VideoSource = { url: string; mimeType: string; width?: number | null; height: number | null };

// Shopify makes several MP4 sizes. Use the largest whose short side is up to 720 pixels, or the smallest
// one when every size is bigger. The short side is what decides how sharp a video looks: a phone video
// measured by its height would be picked at only 404 pixels wide. The full 1080 size is roughly twice
// the weight on a phone's data.
const MAX_SHORT_SIDE = 720;

const shortSide = (source: VideoSource) => Math.min(source.width ?? Infinity, source.height ?? 0);

export function pickMp4Url(sources: readonly VideoSource[]): string | undefined {
  const mp4s = sources
    .filter((source) => source.mimeType === "video/mp4")
    .sort((a, b) => shortSide(a) - shortSide(b));
  if (mp4s.length === 0) return undefined;

  const fitting = mp4s.filter((source) => shortSide(source) <= MAX_SHORT_SIDE);
  return (fitting.length > 0 ? fitting[fitting.length - 1] : mp4s[0]).url;
}
