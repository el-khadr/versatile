import type { CardPage, ShowcaseRepository } from "./repository";
import { listCardsParamsSchema, type ShowcaseCard } from "./schema";

const NOW = "2026-11-01T10:00:00.000Z";

// Waveform bars for mock/audio-1.m4a
const PEAKS = [
    0.3, 0.43, 0.39, 0.34, 0.45, 0.42, 0.37, 0.66, 0.9, 0.96, 0.79, 0.46, 0.5, 0.74, 0.78, 0.64, 0.44, 0.31, 0.32, 0.46,
    0.63, 0.68, 0.55, 0.35, 0.7, 0.95, 0.98, 0.79, 0.48, 0.42, 0.56, 0.53, 0.39, 0.33, 0.33, 0.43, 0.67, 0.85, 0.86,
    0.65, 0.31, 0.66, 0.88, 0.87, 0.69, 0.44, 0.34, 0.36,
];

/**
 * Sample posts. Assets live in /public/mock (dev only, remove with this file in M4);
 * keys that do not exist (e.g. "mock/missing.jpg") exercise the placeholder fallbacks.
 */
const CARDS: ShowcaseCard[] = [
    {
        id: "card_1",
        owner: { id: "mock_layla_dev", accountType: "talent", badge: "identity", handle: "layla_dev", displayName: "Layla Hassan", avatarKey: "mock/avatar-1.jpg" },
        skill: { slug: "software" },
        status: "published",
        headline: "Accessible, bilingual interfaces that stay fast.",
        proofs: [
            { id: "p1", kind: "video", assetKey: "mock/video-1.mp4", posterKey: null, durationSec: 4, width: 540, height: 960, caption: "RTL switch demo", createdAt: NOW },
            { id: "p2", kind: "link", url: "https://example.com/portfolio", title: "Design system case study", createdAt: NOW },
            { id: "p3", kind: "update", body: "Shipped RTL support for 40 components.", createdAt: NOW },
        ],
        openToCoffee: true,
        updatedAt: NOW,
    },
    {
        id: "card_2",
        owner: { id: "mock_omar_makes", accountType: "talent", badge: null, handle: "omar_makes", displayName: "Omar Said", avatarKey: "mock/avatar-2.jpg" },
        skill: { slug: "crafts" },
        status: "published",
        headline: "Hand-built tables from reclaimed wood.",
        proofs: [
            { id: "p4", kind: "image", assetKey: "mock/image-1.jpg", alt: "Oak dining table, finished", width: 720, height: 1280, createdAt: NOW },
            { id: "p5", kind: "image", assetKey: "mock/image-2.jpg", alt: "Joinery detail", width: 720, height: 1280, createdAt: NOW },
            { id: "p6", kind: "update", body: "Week 3: oil finish, three coats, two days of curing.", createdAt: NOW },
        ],
        openToCoffee: false,
        updatedAt: NOW,
    },
    {
        id: "card_3",
        owner: { id: "mock_nour_ui", accountType: "talent", badge: null, handle: "nour_ui", displayName: "نور عادل", avatarKey: "mock/avatar-3.jpg" },
        skill: { slug: "design" },
        status: "published",
        headline: "من فكرة أولية إلى نموذج مُختبَر في أسبوع واحد.",
        proofs: [
            { id: "p7", kind: "image", assetKey: "mock/missing.jpg", alt: "نموذج شاشة البداية", width: 720, height: 1280, createdAt: NOW },
            { id: "p8", kind: "link", url: "https://example.com/case", title: "إعادة تصميم تجربة البداية", createdAt: NOW },
            { id: "p9", kind: "update", body: "اختبار قابلية الاستخدام مع 8 مستخدمين: ارتفع الإكمال بنسبة 31%.", createdAt: NOW },
        ],
        openToCoffee: true,
        updatedAt: NOW,
    },
    {
        id: "card_4",
        owner: { id: "mock_sara_sound", accountType: "talent", badge: null, handle: "sara_sound", displayName: "Sara Mansour", avatarKey: "mock/avatar-4.jpg" },
        skill: { slug: "audio" },
        status: "published",
        headline: "A 12-second motif for a meditation app.",
        proofs: [
            { id: "p10", kind: "audio", assetKey: "mock/audio-1.m4a", title: "Morning motif v3", durationSec: 12, peaks: PEAKS, createdAt: NOW },
            { id: "p11", kind: "update", body: "Tuned to 261 Hz so it sits under voice-over.", createdAt: NOW },
        ],
        openToCoffee: true,
        updatedAt: NOW,
    },
    {
        id: "card_5",
        owner: { id: "mock_karim_rs", accountType: "talent", badge: null, handle: "karim_rs", displayName: "Karim Nabil", avatarKey: null },
        skill: { slug: "engineering" },
        status: "published",
        headline: "A lock-free queue that cut p99 latency by 40%.",
        proofs: [
            { id: "p12", kind: "link", url: "https://example.com/queue", title: "Benchmarks and write-up", createdAt: NOW },
            { id: "p13", kind: "update", body: "Merged upstream after two review rounds.", createdAt: NOW },
        ],
        openToCoffee: false,
        updatedAt: NOW,
    },
    {
        id: "card_6",
        owner: { id: "mock_youssef_motion", accountType: "talent", badge: null, handle: "youssef_motion", displayName: "Youssef Fathy", avatarKey: "mock/avatar-6.jpg" },
        skill: { slug: "motion" },
        status: "published",
        headline: "Logo reveal for a local coffee roaster.",
        proofs: [
            { id: "p14", kind: "video", assetKey: "mock/missing.mp4", posterKey: null, durationSec: 8, width: 1080, height: 1920, caption: "Logo reveal", createdAt: NOW },
        ],
        openToCoffee: true,
        updatedAt: NOW,
    },
];

export const mockShowcaseRepository: ShowcaseRepository = {
    async list(params = {}) {
        const { skill, limit, cursor } = listCardsParamsSchema.parse(params);
        const filtered = skill ? CARDS.filter((c) => c.skill.slug === skill) : CARDS;
        const start = cursor ? Number.parseInt(cursor, 10) || 0 : 0;
        const items = filtered.slice(start, start + limit);
        const next = start + limit;
        const page: CardPage = {
            items,
            nextCursor: next < filtered.length ? String(next) : null,
        };
        return page;
    },

    async getByHandle(handle) {
        return CARDS.filter((c) => c.owner.handle === handle);
    },

    async getById(id) {
        return CARDS.find((c) => c.id === id) ?? null;
    },
};
