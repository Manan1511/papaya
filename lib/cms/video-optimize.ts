// Prepares a video in the browser before it is uploaded: the sound is always removed, and a heavy file
// is shrunk to at most 1080 lines on the short side, H.264 in an MP4 at high quality. Shopify
// compresses the upload again, so the shrinking stays generous. It uses the browser's own video tools,
// so the file never leaves the editor's machine and no server does the work. Browser-only.

const MAX_SHORT_SIDE = 1080;
// A file this small and no sharper than that is already light enough, so its picture is left as it is.
const LIGHT_ENOUGH_BYTES = 25 * 1024 * 1024;

// `undecodable` means the browser can't read this video's format (older MPEG-4 files, for one), so it
// could not be shrunk. `soundKept` means the sound is still in `file` because it couldn't be removed.
export type Optimized = { file: File; changed: boolean; undecodable?: boolean; soundKept?: boolean };

// Returns the original file when there is nothing to do or this browser can't do it (the caller then
// applies the plain size limit). Throws only if a started conversion fails.
export async function optimizeVideo(file: File, onProgress: (fraction: number) => void): Promise<Optimized> {
  const { ALL_FORMATS, BlobSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output, QUALITY_HIGH, canEncodeVideo } =
    await import("mediabunny");
  const open = () => new Input({ source: new BlobSource(file), formats: ALL_FORMATS });

  // Writes the video out again as a silent MP4. Without picture settings the picture is copied as it
  // is, so it loses nothing. Null when the browser can't do it.
  async function silentCopy(picture?: { width?: number; height?: number }): Promise<File | null> {
    const input = open();
    try {
      const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() });
      const conversion = await Conversion.init({
        input,
        output,
        video: picture && { ...picture, codec: "avc", quality: QUALITY_HIGH, frameRate: 30 },
        audio: { discard: true },
      });
      if (!conversion.isValid) return null;

      conversion.onProgress = onProgress;
      await conversion.execute();

      const buffer = (output.target as InstanceType<typeof BufferTarget>).buffer;
      if (!buffer) return null;
      const name = file.name.replace(/\.[^.]+$/, "") || "video";
      return new File([buffer], `${name}.mp4`, { type: "video/mp4" });
    } finally {
      input.dispose?.();
    }
  }

  const input = open();
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track) return { file, changed: false };
    const hasSound = (await input.getPrimaryAudioTrack()) !== null;

    const shortSide = Math.min(track.displayWidth, track.displayHeight);
    const light = file.type === "video/mp4" && shortSide <= MAX_SHORT_SIDE && file.size <= LIGHT_ENOUGH_BYTES;
    const encodes = typeof VideoEncoder !== "undefined" && (await canEncodeVideo("avc"));
    const undecodable = encodes && !(await track.canDecode());

    if (!light && encodes && !undecodable) {
      // Set only the short side; the other follows the aspect ratio. Sizes must be even for H.264.
      const scale = Math.min(1, MAX_SHORT_SIDE / shortSide);
      const even = (value: number) => Math.max(2, Math.round((value * scale) / 2) * 2);
      const shrunk = await silentCopy(
        track.displayWidth <= track.displayHeight
          ? { width: even(track.displayWidth) }
          : { height: even(track.displayHeight) },
      );
      if (shrunk && shrunk.size < file.size) return { file: shrunk, changed: true };
    }

    // Not shrunk, but the sound still has to go.
    const silent = hasSound ? await silentCopy() : null;
    if (silent) return { file: silent, changed: true, undecodable };
    return { file, changed: false, undecodable, soundKept: hasSound };
  } finally {
    input.dispose?.();
  }
}

// What a source file may weigh before optimizing. The result still has to fit MAX_VIDEO_BYTES.
export const MAX_SOURCE_BYTES = 1024 * 1024 * 1024;
