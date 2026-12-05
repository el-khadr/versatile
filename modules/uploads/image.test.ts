import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { processImage } from "./image";

const solid = (width: number, height: number, channels: 3 | 4 = 3) =>
    sharp({ create: { width, height, channels, background: { r: 200, g: 80, b: 40 } } });

describe("processImage", () => {
    it("re-encodes as WebP within the main and thumbnail sizes", async () => {
        const input = await solid(3000, 2000).png().toBuffer();
        const result = await processImage(input);
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        expect((await sharp(result.main.data).metadata()).format).toBe("webp");
        expect(result.main).toMatchObject({ width: 1600, height: 1067 });
        expect(result.thumb).toMatchObject({ width: 480, height: 320 });
    });
    it("does not enlarge small images", async () => {
        const result = await processImage(await solid(800, 600).jpeg().toBuffer());
        expect(result.ok && result.main.width).toBe(800);
    });
    it("applies orientation and removes metadata", async () => {
        const input = await solid(800, 400)
            .jpeg()
            .withMetadata({ orientation: 6, exif: { IFD0: { Copyright: "private author" } } })
            .toBuffer();
        expect((await sharp(input).metadata()).exif).toBeDefined();
        const result = await processImage(input);
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        expect(result.main).toMatchObject({ width: 400, height: 800 });
        const meta = await sharp(result.main.data).metadata();
        expect(meta.exif).toBeUndefined();
        expect(meta.orientation).toBeUndefined();
        expect(result.main.data.includes(Buffer.from("private author"))).toBe(false);
    });
    it("refuses files that only pretend to be images", async () => {
        expect(await processImage(Buffer.from("not an image at all"))).toEqual({ ok: false, error: "unsupported_image" });
        expect(await processImage(Buffer.alloc(0))).toEqual({ ok: false, error: "unsupported_image" });
        const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><rect width="800" height="800"/></svg>');
        expect(await processImage(svg)).toEqual({ ok: false, error: "unsupported_image" });
    });
    it("refuses other formats", async () => {
        expect(await processImage(await solid(600, 600).gif().toBuffer())).toEqual({ ok: false, error: "unsupported_image" });
        expect(await processImage(await solid(600, 600).tiff().toBuffer())).toEqual({ ok: false, error: "unsupported_image" });
    });
    it("refuses images that are too small or too large", async () => {
        expect(await processImage(await solid(250, 900).png().toBuffer())).toEqual({ ok: false, error: "image_too_small" });
        expect(await processImage(await solid(7000, 7000).png().toBuffer())).toEqual({ ok: false, error: "image_too_large" });
    });
});
