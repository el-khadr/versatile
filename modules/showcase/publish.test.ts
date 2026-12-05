import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const dir = mkdtempSync(path.join(os.tmpdir(), "versatile-publish-"));
process.env.PGLITE_DIR = "memory://";
process.env.STORAGE_DIR = path.join(dir, "storage");
delete process.env.DATABASE_URL;
delete process.env.R2_ACCOUNT_ID;

type Actor = import("./publish").PublishActor;
const talent: Actor = { id: "u_talent", accountType: "talent", emailVerified: true, onboardingStage: "done", skills: ["design", "music"] };
const rival: Actor = { id: "u_rival", accountType: "talent", emailVerified: true, onboardingStage: "done", skills: ["software"] };

let publish: typeof import("./publish");
let repo: typeof import("./db-repository").dbShowcaseRepository;
let storage: Awaited<ReturnType<typeof import("@/lib/storage").getStorage>>;
let db: ReturnType<typeof import("@/db/client").getDb>;
let schema: typeof import("@/db/schema");
let counter = 0;

/** A finished upload (what finalizeUpload leaves behind), with its files in storage. */
async function readyUpload(owner: string, status: "ready" | "pending" | "attached" = "ready") {
    const id = `up${++counter}`;
    const assetKey = `images/${owner}/${id}.webp`;
    await storage.put(assetKey, Buffer.from("main"), { contentType: "image/webp" });
    await storage.put(assetKey.replace(".webp", "_thumb.webp"), Buffer.from("thumb"), { contentType: "image/webp" });
    await db.insert(schema.upload).values({ id, userId: owner, rawKey: `uploads/${owner}/${id}`, contentType: "image/jpeg", size: 10, status, assetKey, width: 1200, height: 900 });
    return { id, assetKey };
}

const thumb = (key: string) => key.replace(".webp", "_thumb.webp");
const input = (uploads: { id: string }[], extra: Record<string, unknown> = {}) => ({
    status: "published",
    headline: "  Brand identity   for a local roaster ",
    skill: "design",
    openToCoffee: true,
    proofs: uploads.map((upload, index) => ({ uploadId: upload.id, alt: index === 0 ? "Logo on a bag" : undefined })),
    ...extra,
});
const imageKey = (proofItem: { kind: string } & Record<string, unknown>) => (proofItem.kind === "image" ? (proofItem.assetKey as string) : null);

async function newCard(count = 2, extra: Record<string, unknown> = {}) {
    const uploads = await Promise.all(Array.from({ length: count }, () => readyUpload(talent.id)));
    const result = await publish.saveCard(talent, input(uploads, extra), { storage });
    if (!result.ok) throw new Error(result.error);
    return { cardId: result.cardId, uploads };
}

beforeAll(async () => {
    const { runMigrations } = await import("@/db/migrate");
    await runMigrations();
    db = (await import("@/db/client")).getDb();
    schema = await import("@/db/schema");
    for (const [id, handle, name] of [[talent.id, "layla_dev", "Layla Hassan"], [rival.id, "rival_one", "Rival"]]) {
        await db.insert(schema.user).values({ id, name, email: `${id}@example.com`, emailVerified: true });
        await db.insert(schema.profile).values({ userId: id, handle, displayName: name, accountType: "talent", onboardingStage: "done" });
    }
    await db.insert(schema.badge).values({ id: "b1", userId: talent.id, type: "identity" });
    storage = (await import("@/lib/storage")).getStorage();
    publish = await import("./publish");
    repo = (await import("./db-repository")).dbShowcaseRepository;
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("publishing a card", () => {
    it("creates a card with its images in order and attaches the uploads", async () => {
        const [a, b] = [await readyUpload(talent.id), await readyUpload(talent.id)];
        const result = await publish.saveCard(talent, input([a, b]), { storage });
        if (!result.ok) throw new Error(result.error);
        expect(result.status).toBe("published");

        const card = await repo.getById(result.cardId);
        expect(card).toMatchObject({
            id: result.cardId,
            status: "published",
            headline: "Brand identity for a local roaster",
            skill: { slug: "design" },
            openToCoffee: true,
            owner: { id: talent.id, handle: "layla_dev", displayName: "Layla Hassan", accountType: "talent", badge: "identity" },
        });
        expect(card?.proofs.map((p) => ({ key: imageKey(p), alt: "alt" in p ? p.alt : null }))).toEqual([
            { key: a.assetKey, alt: "Logo on a bag" },
            { key: b.assetKey, alt: "" },
        ]);
        const { eq } = await import("drizzle-orm");
        const [row] = await db.select().from(schema.upload).where(eq(schema.upload.id, a.id));
        expect(row.status).toBe("attached");
    });
    it("only verified talent accounts that finished onboarding can publish", async () => {
        const upload = await readyUpload(talent.id);
        const ask = (actor: Actor) => publish.saveCard(actor, input([upload]), { storage });
        expect(await ask({ ...talent, accountType: "viewer" })).toEqual({ ok: false, error: "role" });
        expect(await ask({ ...talent, accountType: "business" })).toEqual({ ok: false, error: "role" });
        expect(await ask({ ...talent, emailVerified: false })).toEqual({ ok: false, error: "unverified" });
        expect(await ask({ ...talent, onboardingStage: "identity" })).toEqual({ ok: false, error: "onboarding" });
    });
    it("validates status, headline, skill, proofs and alt text", async () => {
        const upload = await readyUpload(talent.id);
        const ask = (extra: Record<string, unknown>) => publish.saveCard(talent, input([upload], extra), { storage });
        expect(await ask({ status: "archived" })).toEqual({ ok: false, error: "status_invalid" });
        expect(await ask({ headline: "   " })).toEqual({ ok: false, error: "headline_invalid" });
        expect(await ask({ headline: "x".repeat(141) })).toEqual({ ok: false, error: "headline_invalid" });
        expect(await ask({ headline: 5 })).toEqual({ ok: false, error: "headline_invalid" });
        expect(await ask({ skill: "software" })).toEqual({ ok: false, error: "skill_invalid" });
        expect(await ask({ skill: "rainbow" })).toEqual({ ok: false, error: "skill_invalid" });
        expect(await ask({ proofs: [] })).toEqual({ ok: false, error: "proofs_invalid" });
        expect(await ask({ proofs: "x" })).toEqual({ ok: false, error: "proofs_invalid" });
        expect(await ask({ proofs: [{ uploadId: upload.id }, { uploadId: upload.id }] })).toEqual({ ok: false, error: "proofs_invalid" });
        expect(await ask({ proofs: [{ uploadId: upload.id, proofId: "x" }] })).toEqual({ ok: false, error: "proofs_invalid" });
        expect(await ask({ proofs: [{}] })).toEqual({ ok: false, error: "proofs_invalid" });
        expect(await ask({ proofs: [{ uploadId: upload.id, alt: "x".repeat(201) }] })).toEqual({ ok: false, error: "alt_invalid" });
        const seven = await Promise.all(Array.from({ length: 7 }, () => readyUpload(talent.id)));
        expect(await publish.saveCard(talent, input(seven), { storage })).toEqual({ ok: false, error: "proofs_invalid" });
    });
    it("refuses uploads that are not ready or belong to someone else", async () => {
        const pending = await readyUpload(talent.id, "pending");
        const attached = await readyUpload(talent.id, "attached");
        const foreign = await readyUpload(rival.id);
        for (const upload of [pending, attached, foreign, { id: "missing" }]) {
            expect(await publish.saveCard(talent, input([upload]), { storage })).toEqual({ ok: false, error: "upload_not_ready" });
        }
    });
    it("limits published cards per day", async () => {
        const busy: Actor = { id: "u_busy", accountType: "talent", emailVerified: true, onboardingStage: "done", skills: ["software"] };
        await db.insert(schema.user).values({ id: busy.id, name: "b", email: "busy@example.com" });
        await db.insert(schema.profile).values({ userId: busy.id, handle: "busy_one", displayName: "Busy" });
        for (let i = 0; i < publish.CARDS_PER_DAY; i++) {
            const result = await publish.saveCard(busy, input([await readyUpload(busy.id)], { skill: "software" }), { storage });
            expect(result.ok).toBe(true);
        }
        const extra = await readyUpload(busy.id);
        expect(await publish.saveCard(busy, input([extra], { skill: "software" }), { storage })).toEqual({ ok: false, error: "rate_limited" });
        expect((await publish.saveCard(busy, input([extra], { skill: "software", status: "draft" }), { storage })).ok).toBe(true);
    });
});

describe("drafts", () => {
    it("can be incomplete, and are visible to their author only", async () => {
        const result = await publish.saveCard(talent, { status: "draft", headline: "", skill: "music", proofs: [] }, { storage });
        if (!result.ok) throw new Error(result.error);
        expect(await repo.getById(result.cardId)).toBeNull();
        expect((await repo.list({ limit: 50 })).items.some((card) => card.id === result.cardId)).toBe(false);
        expect((await repo.getByHandle("layla_dev")).some((card) => card.id === result.cardId)).toBe(false);
        const own = (await repo.getByHandle("layla_dev", { includeDrafts: true })).find((card) => card.id === result.cardId);
        expect(own).toMatchObject({ status: "draft", headline: "", proofs: [], skill: { slug: "music" } });
    });
    it("is published later, which needs a headline and an image and moves it to the top of the feed", async () => {
        const upload = await readyUpload(talent.id);
        const draft = await publish.saveCard(talent, { status: "draft", headline: "Work in progress", skill: "design", proofs: [{ uploadId: upload.id }] }, { storage });
        if (!draft.ok) throw new Error(draft.error);
        const base = { cardId: draft.cardId, skill: "design", openToCoffee: true };
        expect(await publish.saveCard(talent, { ...base, status: "published", headline: "", proofs: [{ uploadId: "x" }] }, { storage })).toEqual({ ok: false, error: "headline_invalid" });
        expect(await publish.saveCard(talent, { ...base, status: "published", headline: "Done", proofs: [] }, { storage })).toEqual({ ok: false, error: "proofs_invalid" });

        const kept = (await repo.getByHandle("layla_dev", { includeDrafts: true })).find((card) => card.id === draft.cardId)!;
        const before = Date.now();
        const published = await publish.saveCard(talent, { ...base, status: "published", headline: "Done", proofs: [{ proofId: kept.proofs[0].id, alt: "Final" }] }, { storage });
        expect(published).toEqual({ ok: true, cardId: draft.cardId, status: "published" });
        const card = await repo.getById(draft.cardId);
        expect(card).toMatchObject({ status: "published", headline: "Done" });
        expect((await repo.list({ limit: 1 })).items[0].id).toBe(draft.cardId);
        expect(Date.now() - before).toBeLessThan(10_000);
    });
    it("a published card can not go back to a draft", async () => {
        const { cardId } = await newCard(1);
        const card = (await repo.getById(cardId))!;
        expect(await publish.saveCard(talent, { cardId, status: "draft", headline: "x", skill: "design", proofs: [{ proofId: card.proofs[0].id }] }, { storage })).toEqual({ ok: false, error: "status_invalid" });
    });
    it("are limited in number", async () => {
        const maker: Actor = { id: "u_drafty", accountType: "talent", emailVerified: true, onboardingStage: "done", skills: ["video"] };
        await db.insert(schema.user).values({ id: maker.id, name: "d", email: "drafty@example.com" });
        await db.insert(schema.profile).values({ userId: maker.id, handle: "drafty_one", displayName: "Drafty" });
        for (let i = 0; i < publish.MAX_DRAFTS; i++) expect((await publish.saveCard(maker, { status: "draft", headline: "", skill: "video", proofs: [] }, { storage })).ok).toBe(true);
        expect(await publish.saveCard(maker, { status: "draft", headline: "", skill: "video", proofs: [] }, { storage })).toEqual({ ok: false, error: "drafts_limit" });
    });
});

describe("the feed", () => {
    it("lists newest first and pages with a cursor", async () => {
        for (let i = 0; i < 3; i++) {
            const result = await publish.saveCard(rival, input([await readyUpload(rival.id)], { skill: "software", headline: `Rival post ${i}` }), { storage, now: () => new Date(Date.UTC(2030, 0, 1 + i)) });
            if (!result.ok) throw new Error(result.error);
        }
        const first = await repo.list({ limit: 2 });
        expect(first.items.map((c) => c.headline)).toEqual(["Rival post 2", "Rival post 1"]);
        expect(first.nextCursor).not.toBeNull();
        const second = await repo.list({ limit: 2, cursor: first.nextCursor! });
        expect(second.items[0].headline).toBe("Rival post 0");
        const bySkill = await repo.list({ skill: "software", limit: 50 });
        expect(bySkill.items.every((c) => c.skill.slug === "software")).toBe(true);
        expect((await repo.getByHandle("rival_one")).length).toBeGreaterThanOrEqual(3);
        expect(await repo.getById("missing")).toBeNull();
    });
});

describe("changing your own cards", () => {
    it("only the author can change or delete (everyone else sees nothing)", async () => {
        const { cardId } = await newCard();
        const intruder: Actor = { ...rival, skills: ["design"] };
        const card = (await repo.getById(cardId))!;
        expect(await publish.saveCard(intruder, { cardId, status: "published", headline: "hacked", skill: "design", proofs: [{ proofId: card.proofs[0].id }] }, { storage })).toEqual({ ok: false, error: "not_found" });
        expect(await publish.deleteCard(intruder, cardId, { storage })).toEqual({ ok: false, error: "not_found" });
        expect((await repo.getById(cardId))?.headline).toBe("Brand identity for a local roaster");
    });
    it("updates headline, field, coffee setting and descriptions, keeping image identity", async () => {
        const { cardId } = await newCard();
        const before = (await repo.getById(cardId))!;
        const keep = before.proofs.map((p) => ({ proofId: p.id, alt: `New ${p.id.slice(0, 4)}` }));
        expect(await publish.saveCard(talent, { cardId, status: "published", headline: "  New   headline ", skill: "music", openToCoffee: false, proofs: keep }, { storage })).toEqual({ ok: true, cardId, status: "published" });
        const after = (await repo.getById(cardId))!;
        expect(after).toMatchObject({ headline: "New headline", skill: { slug: "music" }, openToCoffee: false });
        expect(after.proofs.map((p) => p.id)).toEqual(before.proofs.map((p) => p.id));
        expect(after.proofs.map((p) => ("alt" in p ? p.alt : ""))).toEqual(keep.map((k) => k.alt));
        expect(await publish.saveCard(talent, { cardId, status: "published", headline: "x", skill: "software", proofs: keep }, { storage })).toEqual({ ok: false, error: "skill_invalid" });
    });
    it("reorders, adds up to six and removes images while keeping at least one", async () => {
        const { cardId, uploads } = await newCard(2);
        let card = (await repo.getById(cardId))!;
        const [first, second] = card.proofs;

        const reordered = [{ proofId: second.id }, { proofId: first.id }];
        expect((await publish.saveCard(talent, { cardId, status: "published", headline: "H", skill: "design", proofs: reordered }, { storage })).ok).toBe(true);
        card = (await repo.getById(cardId))!;
        expect(card.proofs.map((p) => p.id)).toEqual([second.id, first.id]);

        const extra = await Promise.all(Array.from({ length: 4 }, () => readyUpload(talent.id)));
        const six = [...card.proofs.map((p) => ({ proofId: p.id })), ...extra.map((u) => ({ uploadId: u.id }))];
        expect((await publish.saveCard(talent, { cardId, status: "published", headline: "H", skill: "design", proofs: six }, { storage })).ok).toBe(true);
        card = (await repo.getById(cardId))!;
        expect(card.proofs).toHaveLength(6);
        const tooMany = [...six, { uploadId: (await readyUpload(talent.id)).id }];
        expect(await publish.saveCard(talent, { cardId, status: "published", headline: "H", skill: "design", proofs: tooMany }, { storage })).toEqual({ ok: false, error: "proofs_invalid" });

        const dropped = card.proofs[2];
        const droppedKey = imageKey(dropped)!;
        expect((await publish.saveCard(talent, { cardId, status: "published", headline: "H", skill: "design", proofs: card.proofs.filter((p) => p.id !== dropped.id).map((p) => ({ proofId: p.id })) }, { storage })).ok).toBe(true);
        expect(await storage.head(droppedKey)).toBeNull();
        expect(await storage.head(thumb(droppedKey))).toBeNull();
        card = (await repo.getById(cardId))!;
        expect(card.proofs).toHaveLength(5);
        expect(imageKey(card.proofs[0])).toBe(uploads[1].assetKey);

        expect(await publish.saveCard(talent, { cardId, status: "published", headline: "H", skill: "design", proofs: [] }, { storage })).toEqual({ ok: false, error: "proofs_invalid" });
        expect(await publish.saveCard(talent, { cardId, status: "published", headline: "H", skill: "design", proofs: [{ proofId: "someone-elses" }] }, { storage })).toEqual({ ok: false, error: "proofs_invalid" });
    });
    it("deleting a card removes its proofs, uploads and stored files", async () => {
        const { cardId, uploads } = await newCard(2);
        expect(await publish.deleteCard(talent, cardId, { storage })).toEqual({ ok: true });
        expect(await repo.getById(cardId)).toBeNull();
        for (const upload of uploads) {
            expect(await storage.head(upload.assetKey)).toBeNull();
            expect(await storage.head(thumb(upload.assetKey))).toBeNull();
        }
        const { eq, inArray } = await import("drizzle-orm");
        expect(await db.select().from(schema.proof).where(eq(schema.proof.cardId, cardId))).toHaveLength(0);
        expect(await db.select().from(schema.upload).where(inArray(schema.upload.id, uploads.map((u) => u.id)))).toHaveLength(0);
        expect(await publish.deleteCard(talent, cardId, { storage })).toEqual({ ok: false, error: "not_found" });
    });
});
