"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight, ImagePlus, Type, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { SKILL_ICONS } from "@/components/skills/skill-badge";
import { mediaUrl, thumbKeyOf } from "@/lib/media";
import { saveCardAction } from "@/modules/showcase/actions";
import { ALT_MAX, HEADLINE_MAX, MAX_PROOFS } from "@/modules/showcase/limits";
import type { ShowcaseCard } from "@/modules/showcase/schema";
import type { SkillSlug } from "@/modules/skills/catalog";
import { finalizeUploadAction, requestUploadAction } from "@/modules/uploads/actions";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, isImageType } from "@/modules/uploads/policy";

const FAST_EASE = [0.22, 1, 0.36, 1] as const;

const KNOWN_ERRORS = [
    "invalid_type", "invalid_size", "too_large", "rate_limited", "too_many_pending", "not_uploaded", "unsupported_image",
    "image_too_small", "image_too_large", "image_invalid", "headline_invalid", "skill_invalid", "proofs_invalid", "alt_invalid",
    "upload_not_ready", "limit_reached", "drafts_limit", "status_invalid", "role", "unverified", "onboarding", "not_found",
] as const;
type ErrorCode = (typeof KNOWN_ERRORS)[number] | "generic";
const asErrorCode = (value: string): ErrorCode => ((KNOWN_ERRORS as readonly string[]).includes(value) ? (value as ErrorCode) : "generic");

type Item = {
    id: string;
    previewUrl: string;
    /** True for a local preview of a file just picked (revoked when removed); existing images use their stored thumbnail. */
    local: boolean;
    status: "uploading" | "processing" | "ready" | "error";
    progress: number;
    /** An image that is already on the card. */
    proofId?: string;
    /** A finished upload that will be added. */
    uploadId?: string;
    alt: string;
    error?: ErrorCode;
};

type SaveKind = "draft" | "published";

function itemsOf(card?: ShowcaseCard): Item[] {
    return (card?.proofs ?? []).flatMap((item) =>
        item.kind === "image"
            ? [{ id: item.id, local: false, previewUrl: mediaUrl(isStored(item.assetKey) ? thumbKeyOf(item.assetKey) : item.assetKey) ?? "", status: "ready" as const, progress: 1, proofId: item.id, alt: item.alt }]
            : [],
    );
}

const isStored = (key: string) => !key.startsWith("mock/");

const INPUT_WRAPPER =
    "relative flex h-12 items-center rounded-[12px] border border-neutral-700/80 transition-colors duration-100 not-focus-within:hover:border-neutral-600/80 focus-within:border-neutral-500/80 focus-within:ring-3 focus-within:ring-neutral-600/40 light:border-neutral-300 light:not-focus-within:hover:border-neutral-400 light:focus-within:border-neutral-500 light:focus-within:ring-neutral-400/40";
const INPUT =
    "h-full w-full rounded-[12px] bg-transparent py-0 pr-4 pl-12 text-sm text-neutral-100 placeholder:text-neutral-500 placeholder:grayscale focus:outline-none rtl:pr-12 rtl:pl-4 rtl:text-right light:text-neutral-900";
const LABEL = "mb-2 block text-xs font-medium leading-none text-neutral-300 grayscale select-none light:text-neutral-700";
const HINT = "mt-2 text-xs text-neutral-500 grayscale";
const CHIP =
    "flex h-10 cursor-pointer items-center gap-2 rounded-[12px] px-3 select-none inset-ring-2 inset-ring-neutral-800 transition-colors duration-100 hover:bg-neutral-800/40 has-[:checked]:bg-neutral-800/70 has-[:checked]:inset-ring-neutral-500 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-neutral-100/80 light:inset-ring-neutral-200 light:hover:bg-neutral-100 light:has-[:checked]:bg-neutral-100 light:has-[:checked]:inset-ring-neutral-500 light:has-[:focus-visible]:outline-neutral-900/80";
const PRIMARY =
    "inline-flex h-12 w-full items-center justify-center rounded-[12px] bg-neutral-700 px-6 text-sm font-semibold leading-none text-neutral-100 select-none transition-colors duration-100 hover:bg-neutral-600 hover:text-white active:bg-neutral-800 active:text-neutral-100 aria-disabled:cursor-not-allowed aria-disabled:opacity-60 light:bg-neutral-300 light:text-neutral-900 light:hover:bg-neutral-400 light:hover:text-neutral-900 light:active:bg-neutral-500 light:active:text-neutral-950";
const GHOST =
    "inline-flex h-12 w-full items-center justify-center rounded-[12px] bg-transparent px-6 text-sm font-semibold leading-none text-neutral-300 select-none transition-colors duration-100 hover:bg-neutral-800/60 hover:text-neutral-200 active:bg-neutral-700/60 active:text-neutral-100 aria-disabled:cursor-not-allowed aria-disabled:opacity-60 light:text-neutral-700 light:hover:bg-neutral-100 light:hover:text-neutral-900 light:active:bg-neutral-200/70 light:active:text-neutral-900";
const TILE_BUTTON =
    "inline-flex size-8 items-center justify-center rounded-full bg-black/55 text-white transition-colors duration-100 hover:bg-black/75 disabled:opacity-35 disabled:hover:bg-black/55";

function snapshotOf(items: Item[], headline: string, skill: string, openToCoffee: boolean) {
    return JSON.stringify([headline.trim(), skill, openToCoffee, items.map((item) => [item.proofId ?? item.uploadId ?? "new", item.alt.trim()])]);
}

function putFile(url: string, headers: Record<string, string>, file: File, onProgress: (ratio: number) => void) {
    return new Promise<boolean>((resolve) => {
        const request = new XMLHttpRequest();
        request.open("PUT", url);
        for (const [name, value] of Object.entries(headers)) request.setRequestHeader(name, value);
        request.upload.onprogress = (event) => event.lengthComputable && onProgress(event.loaded / event.total);
        request.onload = () => resolve(request.status >= 200 && request.status < 300);
        request.onerror = () => resolve(false);
        request.send(file);
    });
}

type CardEditorFormProps = {
    skills: SkillSlug[];
    card?: ShowcaseCard;
    onDirtyChange: (dirty: boolean) => void;
    onSaved: (result: { status: SaveKind; created: boolean }) => void;
};

export function CardEditorForm({ skills, card, onDirtyChange, onSaved }: CardEditorFormProps) {
    const t = useTranslations("Create");
    const ts = useTranslations("Skills");
    const fileInput = useRef<HTMLInputElement>(null);
    const previews = useRef(new Set<string>());
    const [, startTransition] = useTransition();

    const [items, setItems] = useState<Item[]>(() => itemsOf(card));
    const [headline, setHeadline] = useState(card?.headline ?? "");
    const [skill, setSkill] = useState<SkillSlug>(card?.skill.slug ?? skills[0]);
    const [openToCoffee, setOpenToCoffee] = useState(card?.openToCoffee ?? true);
    const [saving, setSaving] = useState<SaveKind | null>(null);
    const initialSnapshot = useRef(snapshotOf(items, headline, skill, openToCoffee));
    const [error, setError] = useState<ErrorCode | null>(null);
    const [dragging, setDragging] = useState(false);

    useEffect(() => {
        onDirtyChange(
            card
                ? snapshotOf(items, headline, skill, openToCoffee) !== initialSnapshot.current
                : items.length > 0 || headline.trim().length > 0,
        );
    }, [card, items, headline, skill, openToCoffee, onDirtyChange]);

    useEffect(() => {
        const urls = previews.current;
        return () => urls.forEach((url) => URL.revokeObjectURL(url));
    }, []);

    const update = (id: string, patch: Partial<Item>) => setItems((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));

    async function upload(id: string, file: File) {
        const requested = await requestUploadAction(file.type, file.size);
        if (!requested.ok) return update(id, { status: "error", error: asErrorCode(requested.error) });
        update(id, { uploadId: requested.uploadId });

        const sent = await putFile(requested.upload.url, requested.upload.headers, file, (ratio) => update(id, { progress: ratio }));
        if (!sent) return update(id, { status: "error", error: "not_uploaded" });

        update(id, { status: "processing", progress: 1 });
        const done = await finalizeUploadAction(requested.uploadId);
        if (!done.ok) return update(id, { status: "error", error: asErrorCode(done.error) });
        update(id, { status: "ready", uploadId: requested.uploadId });
    }

    function addFiles(list: FileList | File[]) {
        setError(null);
        const room = MAX_PROOFS - items.length;
        const files = Array.from(list).slice(0, Math.max(0, room));
        const added: Item[] = files.map((file) => {
            const previewUrl = URL.createObjectURL(file);
            previews.current.add(previewUrl);
            const id = crypto.randomUUID();
            const invalid: ErrorCode | undefined = !isImageType(file.type) ? "invalid_type" : file.size > MAX_IMAGE_BYTES ? "invalid_size" : undefined;
            if (!invalid) void upload(id, file);
            return { id, previewUrl, local: true, status: invalid ? "error" : "uploading", progress: 0, alt: "", error: invalid };
        });
        setItems((current) => [...current, ...added]);
        if (fileInput.current) fileInput.current.value = "";
    }

    function remove(id: string) {
        const item = items.find((entry) => entry.id === id);
        if (item?.local) {
            URL.revokeObjectURL(item.previewUrl);
            previews.current.delete(item.previewUrl);
        }
        setItems((current) => current.filter((entry) => entry.id !== id));
    }

    function move(id: string, direction: -1 | 1) {
        setItems((current) => {
            const index = current.findIndex((entry) => entry.id === id);
            const target = index + direction;
            if (index < 0 || target < 0 || target >= current.length) return current;
            const next = [...current];
            [next[index], next[target]] = [next[target], next[index]];
            return next;
        });
    }

    const busy = items.some((item) => item.status === "uploading" || item.status === "processing");
    const ready = items.filter((item) => item.status === "ready");
    const hasErrors = items.some((item) => item.status === "error");
    const trimmed = headline.trim();
    const isDraftCard = !card || card.status === "draft";
    const canPublish = !saving && !busy && !hasErrors && ready.length > 0 && trimmed.length > 0;
    const canSaveDraft = !saving && !busy && !hasErrors && (ready.length > 0 || trimmed.length > 0);

    function save(status: SaveKind) {
        if (status === "published" ? !canPublish : !canSaveDraft) {
            if (busy) setError("upload_not_ready");
            else if (status === "published" && !ready.length) setError("proofs_invalid");
            else setError("headline_invalid");
            return;
        }
        setError(null);
        setSaving(status);
        startTransition(async () => {
            const result = await saveCardAction({
                cardId: card?.id,
                status,
                headline: trimmed,
                skill,
                openToCoffee,
                proofs: ready.map((item) => (item.proofId ? { proofId: item.proofId, alt: item.alt } : { uploadId: item.uploadId!, alt: item.alt })),
            });
            setSaving(null);
            if (result.ok) return onSaved({ status: result.status, created: !card });
            if (result.error === "unauthenticated") return window.location.replace("/signin");
            setError(asErrorCode(result.error));
        });
    }

    function submit(event: React.FormEvent) {
        event.preventDefault();
        save("published");
    }

    return (
        <form onSubmit={submit} noValidate className="flex min-h-full flex-col">
            <div className="flex-1 space-y-8 p-5 md:p-6">
            <div>
                <span id="create-images-label" className={LABEL}>
                    {t("images.label")}
                </span>

                {items.length > 0 && (
                    <ul className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {items.map((item, index) => (
                            <li key={item.id} className="min-w-0">
                                <div className="relative aspect-[4/5] overflow-hidden rounded-[16px] bg-neutral-800 light:bg-neutral-200">
                                    {/* eslint-disable-next-line @next/next/no-img-element -- a local preview of a file the person just picked */}
                                    <img src={item.previewUrl} alt="" className="size-full object-cover" />
                                    {item.status !== "ready" && (
                                        <div
                                            role={item.status === "error" ? "alert" : "status"}
                                            className="absolute inset-0 flex flex-col items-center justify-end gap-2 bg-black/55 p-3 text-center text-xs text-white"
                                        >
                                            {item.status === "error" ? (
                                                <span>{t(`errors.${item.error ?? "generic"}`)}</span>
                                            ) : (
                                                <>
                                                    <span>{item.status === "uploading" ? t("images.uploading") : t("images.processing")}</span>
                                                    <span aria-hidden="true" className="h-1 w-full overflow-hidden rounded-full bg-white/25">
                                                        <span
                                                            className="block h-full rounded-full bg-white transition-[width] duration-150"
                                                            style={{ width: `${Math.round(item.progress * 100)}%` }}
                                                        />
                                                    </span>
                                                </>
                                            )}
                                        </div>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => remove(item.id)}
                                        aria-label={t("images.remove")}
                                        title={t("images.remove")}
                                        className={`${TILE_BUTTON} absolute end-2 top-2`}
                                    >
                                        <X size={16} aria-hidden="true" />
                                    </button>
                                    <div className="absolute inset-x-2 bottom-2 flex justify-between">
                                        {item.status === "ready" || item.status === "error" ? (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => move(item.id, -1)}
                                                    disabled={index === 0}
                                                    aria-label={t("images.moveEarlier")}
                                                    title={t("images.moveEarlier")}
                                                    className={TILE_BUTTON}
                                                >
                                                    <ChevronLeft size={16} aria-hidden="true" className="rtl:-scale-x-100" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => move(item.id, 1)}
                                                    disabled={index === items.length - 1}
                                                    aria-label={t("images.moveLater")}
                                                    title={t("images.moveLater")}
                                                    className={TILE_BUTTON}
                                                >
                                                    <ChevronRight size={16} aria-hidden="true" className="rtl:-scale-x-100" />
                                                </button>
                                            </>
                                        ) : null}
                                    </div>
                                </div>
                                <input
                                    dir="auto"
                                    value={item.alt}
                                    maxLength={ALT_MAX}
                                    onChange={(event) => update(item.id, { alt: event.target.value })}
                                    placeholder={t("images.altPlaceholder")}
                                    aria-label={t("images.altLabel", { number: index + 1 })}
                                    className="mt-2 h-10 w-full rounded-[12px] border border-neutral-700/80 bg-transparent px-3 text-xs text-neutral-100 placeholder:text-neutral-500 focus:border-neutral-500/80 focus:outline-none light:border-neutral-300 light:text-neutral-900 light:focus:border-neutral-500"
                                />
                            </li>
                        ))}
                    </ul>
                )}

                {items.length < MAX_PROOFS && (
                    <label
                        onDragOver={(event) => {
                            event.preventDefault();
                            setDragging(true);
                        }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={(event) => {
                            event.preventDefault();
                            setDragging(false);
                            addFiles(event.dataTransfer.files);
                        }}
                        className={`flex h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-[16px] text-center select-none inset-ring-2 transition-colors duration-100 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-neutral-100/80 light:has-[:focus-visible]:outline-neutral-900/80 ${
                            dragging
                                ? "bg-neutral-800/60 inset-ring-neutral-500 light:bg-neutral-100"
                                : "inset-ring-neutral-800 hover:bg-neutral-800/40 light:inset-ring-neutral-200 light:hover:bg-neutral-100"
                        }`}
                    >
                        <input
                            ref={fileInput}
                            type="file"
                            multiple
                            accept={IMAGE_TYPES.join(",")}
                            aria-labelledby="create-images-label"
                            onChange={(event) => event.target.files && addFiles(event.target.files)}
                            className="sr-only"
                        />
                        <ImagePlus size={22} strokeWidth={1.85} aria-hidden="true" className="text-neutral-400 grayscale light:text-neutral-600" />
                        <span className="text-sm font-medium">{t("images.add")}</span>
                        <span className="text-xs text-neutral-500 grayscale">{t("images.hint", { max: MAX_PROOFS, size: MAX_IMAGE_BYTES / (1024 * 1024) })}</span>
                    </label>
                )}
            </div>

            <div>
                <label htmlFor="create-headline" className={LABEL}>
                    {t("headline.label")}
                </label>
                <div className={INPUT_WRAPPER}>
                    <Type size="1rem" strokeWidth={2} aria-hidden="true" className="pointer-events-none absolute start-4 text-neutral-400 grayscale light:text-neutral-500" />
                    <input
                        id="create-headline"
                        dir="auto"
                        maxLength={HEADLINE_MAX}
                        value={headline}
                        onChange={(event) => setHeadline(event.target.value)}
                        placeholder={t("headline.placeholder")}
                        style={{ lineHeight: "1.125rem" }}
                        className={INPUT}
                    />
                </div>
                <p className={HINT}>{t("headline.hint", { count: headline.length, max: HEADLINE_MAX })}</p>
            </div>

            <div>
                <span id="create-skill-label" className={LABEL}>
                    {t("skill.label")}
                </span>
                <div role="radiogroup" aria-labelledby="create-skill-label" className="flex flex-wrap gap-2">
                    {skills.map((slug) => {
                        const Icon = SKILL_ICONS[slug];
                        return (
                            <label key={slug} className={CHIP}>
                                <input type="radio" name="skill" value={slug} checked={skill === slug} onChange={() => setSkill(slug)} className="sr-only" />
                                <Icon size={14} strokeWidth={1.85} aria-hidden="true" className="shrink-0 grayscale" />
                                <span className="text-xs font-medium">{ts(slug)}</span>
                            </label>
                        );
                    })}
                </div>
            </div>

            <label className="flex cursor-pointer items-start gap-3 select-none">
                <input type="checkbox" checked={openToCoffee} onChange={(event) => setOpenToCoffee(event.target.checked)} className="peer sr-only" />
                <span
                    aria-hidden="true"
                    className="relative mt-0.5 h-6 w-10 shrink-0 rounded-full bg-neutral-700 transition-colors duration-100 peer-checked:bg-neutral-300 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-neutral-100/80 after:absolute after:start-1 after:top-1 after:size-4 after:rounded-full after:bg-neutral-100 after:transition-transform after:duration-100 peer-checked:after:translate-x-4 peer-checked:after:bg-neutral-900 rtl:peer-checked:after:-translate-x-4 light:bg-neutral-300 light:peer-checked:bg-neutral-700 light:after:bg-white light:peer-checked:after:bg-white light:peer-focus-visible:outline-neutral-900/80"
                />
                <span className="min-w-0">
                    <span className="block text-sm font-medium">{t("coffee.label")}</span>
                    <span className="mt-0.5 block text-xs text-neutral-500 grayscale">{t("coffee.description")}</span>
                </span>
            </label>

            </div>

            <div className="sticky bottom-0 space-y-3 border-t border-neutral-800 bg-neutral-900 px-5 py-4 md:px-6 light:border-neutral-200 light:bg-white">
                {error && (
                    <p role="alert" className="rounded-[12px] bg-neutral-800/60 px-4 py-3 text-xs text-neutral-300 grayscale light:bg-neutral-100 light:text-neutral-700">
                        {t(`errors.${error}`)}
                    </p>
                )}
                <motion.button
                    type="submit"
                    aria-disabled={!canPublish}
                    whileTap={canPublish ? { scale: 0.985 } : undefined}
                    transition={{ duration: 0.12, ease: FAST_EASE }}
                    className={PRIMARY}
                >
                    {saving === "published" ? t(card?.status === "published" ? "saving" : "publishing") : card?.status === "published" ? t("saveChanges") : t("publish")}
                </motion.button>
                {isDraftCard && (
                    <motion.button
                        type="button"
                        onClick={() => save("draft")}
                        aria-disabled={!canSaveDraft}
                        whileTap={canSaveDraft ? { scale: 0.985 } : undefined}
                        transition={{ duration: 0.12, ease: FAST_EASE }}
                        className={GHOST}
                    >
                        {saving === "draft" ? t("saving") : t("saveDraft")}
                    </motion.button>
                )}
            </div>
        </form>
    );
}
