import sharp from "sharp";
import { MAIN_IMAGE_MAX_SIDE, MAX_IMAGE_PIXELS, MIN_IMAGE_SIDE, THUMB_IMAGE_MAX_SIDE } from "./policy";

export type ImageError = "unsupported_image" | "image_too_small" | "image_too_large" | "image_invalid";
export type Encoded = { data: Buffer; width: number; height: number };
export type ProcessedImage = { ok: true; main: Encoded; thumb: Encoded } | { ok: false; error: ImageError };

const FORMATS = new Set(["jpeg", "png", "webp"]);

async function encode(input: Buffer, side: number, quality: number): Promise<Encoded> {
    const { data, info } = await sharp(input, { limitInputPixels: MAX_IMAGE_PIXELS, failOn: "error" })
        .rotate()
        .resize({ width: side, height: side, fit: "inside", withoutEnlargement: true })
        .webp({ quality })
        .toBuffer({ resolveWithObject: true });
    return { data, width: info.width, height: info.height };
}

/**
 * Decodes an upload for real (so a file that only claims to be an image is refused), applies its orientation, drops all metadata
 * (location, camera, author) and re-encodes it as WebP: a main size and a thumbnail. Animated images are refused.
 */
export async function processImage(input: Buffer): Promise<ProcessedImage> {
    try {
        const meta = await sharp(input, { limitInputPixels: MAX_IMAGE_PIXELS, failOn: "error" }).metadata();
        if (!meta.format || !FORMATS.has(meta.format) || (meta.pages ?? 1) > 1) return { ok: false, error: "unsupported_image" };
        const swapped = (meta.orientation ?? 1) >= 5;
        const width = swapped ? meta.height : meta.width;
        const height = swapped ? meta.width : meta.height;
        if (!width || !height) return { ok: false, error: "image_invalid" };
        if (Math.min(width, height) < MIN_IMAGE_SIDE) return { ok: false, error: "image_too_small" };

        const [main, thumb] = await Promise.all([encode(input, MAIN_IMAGE_MAX_SIDE, 82), encode(input, THUMB_IMAGE_MAX_SIDE, 78)]);
        return { ok: true, main, thumb };
    } catch (error) {
        const message = error instanceof Error ? error.message : "";
        return { ok: false, error: /pixel limit|exceeds/i.test(message) ? "image_too_large" : "unsupported_image" };
    }
}
