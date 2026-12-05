"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { ImageIcon, Music, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useTranslations } from "next-intl";
import { useFeed } from "@/components/showcase/feed/feed-context";
import { FLAT_SURFACE, PlaceholderArt } from "@/components/showcase/feed/placeholder-art";
import { formatDuration, isUserContentKey, mediaUrl } from "@/lib/media";
import type { Proof } from "@/modules/showcase/schema";

type Slide<K extends Proof["kind"]> = { proof: Extract<Proof, { kind: K }>; active: boolean };

export function ImageSlide({ proof }: Pick<Slide<"image">, "proof">) {
    const t = useTranslations("Showcase.proof");
    const src = mediaUrl(proof.assetKey);
    const [failed, setFailed] = useState(!src);

    if (failed || !src) {
        return <PlaceholderArt icon={ImageIcon} label={proof.alt || t("image")} />;
    }
    return (
        <Image
            src={src}
            alt={proof.alt}
            fill
            sizes="(min-width: 768px) 416px, 100vw"
            unoptimized={isUserContentKey(proof.assetKey)}
            className="object-cover"
            // An error that fired before hydration is never delivered to onError, so check on mount too
            ref={(img) => {
                if (img?.complete && img.naturalWidth === 0) setFailed(true);
            }}
            onError={() => setFailed(true)}
        />
    );
}

export function MuteButton({ inRing = false }: { inRing?: boolean }) {
    const t = useTranslations("Showcase");
    const { muted, setMuted } = useFeed();

    return (
        <button
            type="button"
            onClick={() => setMuted(!muted)}
            aria-label={muted ? t("unmute") : t("mute")}
            aria-pressed={!muted}
            className={`pointer-events-auto inline-flex items-center justify-center rounded-full text-white transition-colors duration-100 ${
                inRing ? "size-6 hover:bg-white/15" : "size-9 bg-black/45 hover:bg-black/60"
            }`}
        >
            {muted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
        </button>
    );
}

export function VideoSlide({ proof, active }: Slide<"video">) {
    const t = useTranslations("Showcase");
    const { muted, reducedMotion } = useFeed();
    const src = mediaUrl(proof.assetKey);
    const poster = (proof.posterKey && mediaUrl(proof.posterKey)) || undefined;
    const videoRef = useRef<HTMLVideoElement>(null);
    const [failed, setFailed] = useState(!src);
    const [playing, setPlaying] = useState(false);
    const [progress, setProgress] = useState(0);

    // A load error that fired before hydration never reaches onError, but it stays on video.error.
    // (Do not test networkState here: it is NETWORK_NO_SOURCE for an instant even when loading is about to start.)
    useEffect(() => {
        if (videoRef.current?.error) setFailed(true);
    }, []);

    // Only the visible post plays (muted autoplay); reduced motion waits for an explicit tap.
    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;
        if (active && !reducedMotion) {
            video.play().catch(() => {});
        } else {
            video.pause();
            if (!active) video.currentTime = 0;
        }
        // Also runs when the page is hidden or removed (navigation, sign out), so sound never outlives the screen.
        return () => video.pause();
    }, [active, reducedMotion, failed]);

    if (failed || !src) {
        return <PlaceholderArt icon={Play} label={proof.caption ?? t("proof.video")} />;
    }

    function toggle() {
        const video = videoRef.current;
        if (!video) return;
        if (video.paused) video.play().catch(() => {});
        else video.pause();
    }

    return (
        <>
            <video
                ref={videoRef}
                src={src}
                poster={poster}
                muted={muted}
                loop
                playsInline
                preload="metadata"
                aria-label={proof.caption ?? t("proof.video")}
                className="absolute inset-0 h-full w-full object-cover"
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onTimeUpdate={(e) => {
                    const { currentTime, duration } = e.currentTarget;
                    setProgress(duration > 0 ? currentTime / duration : 0);
                }}
                onError={() => setFailed(true)}
            />
            <button
                type="button"
                onClick={toggle}
                aria-label={playing ? t("pause") : t("play")}
                className="absolute inset-0 flex items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-inset"
            >
                {!playing && (
                    <span className="inline-flex size-16 items-center justify-center rounded-full bg-black/50 text-white">
                        <Play size={28} fill="currentColor" aria-hidden="true" />
                    </span>
                )}
            </button>
            <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-white/25">
                <div className="h-full bg-white" style={{ width: `${progress * 100}%` }} />
            </div>
        </>
    );
}

/** Deterministic fallback bars when a proof has no precomputed waveform. */
function fallbackPeaks(seed: string, count = 40) {
    let state = 0;
    for (const char of seed) state = (state * 31 + char.charCodeAt(0)) >>> 0;
    return Array.from({ length: count }, () => {
        state = (state * 1664525 + 1013904223) >>> 0;
        return 0.25 + 0.75 * (state / 0xffffffff);
    });
}

export function AudioSlide({ proof, active }: Slide<"audio">) {
    const t = useTranslations("Showcase");
    const src = mediaUrl(proof.assetKey);
    const audioRef = useRef<HTMLAudioElement>(null);
    const [failed, setFailed] = useState(false);
    const [playing, setPlaying] = useState(false);
    const [time, setTime] = useState(0);
    const unavailable = !src || failed;
    const peaks = proof.peaks ?? fallbackPeaks(proof.id);
    const ratio = proof.durationSec > 0 ? time / proof.durationSec : 0;

    useEffect(() => {
        const audio = audioRef.current;
        if (!active) audio?.pause();
        return () => audio?.pause();
    }, [active]);

    function toggle() {
        const audio = audioRef.current;
        if (!audio) return;
        if (audio.paused) audio.play().catch(() => {});
        else audio.pause();
    }

    function seek(e: ChangeEvent<HTMLInputElement>) {
        const next = Number(e.target.value);
        setTime(next);
        if (audioRef.current) audioRef.current.currentTime = next;
    }

    return (
        <div
            className={`absolute inset-0 flex flex-col items-start justify-center gap-6 px-8 pt-16 pb-44 ${FLAT_SURFACE}`}
        >
            <span
                aria-hidden="true"
                className="inline-flex size-28 items-center justify-center rounded-[24px] bg-neutral-700 text-neutral-100 light:bg-neutral-300 light:text-neutral-900"
            >
                <Music size={44} strokeWidth={1.5} />
            </span>
            <p dir="auto" className="w-full text-lg leading-snug font-semibold">{proof.title}</p>

            {/* Timelines stay left-to-right in RTL, like every audio player */}
            <div
                dir="ltr"
                className="relative h-14 w-full max-w-[18rem] rounded-[8px] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-neutral-100/80 light:has-[:focus-visible]:outline-neutral-900/80"
            >
                <div aria-hidden="true" className="flex h-full items-center gap-[3px]">
                    {peaks.map((peak, i) => (
                        <span
                            key={i}
                            style={{ height: `${Math.max(14, peak * 100)}%` }}
                            className={`flex-1 rounded-full ${i / peaks.length < ratio ? "bg-neutral-100 light:bg-neutral-900" : "bg-neutral-100/30 light:bg-neutral-900/25"}`}
                        />
                    ))}
                </div>
                <input
                    type="range"
                    min={0}
                    max={proof.durationSec}
                    step={0.1}
                    value={time}
                    onChange={seek}
                    disabled={unavailable}
                    aria-label={t("seek")}
                    aria-valuetext={`${formatDuration(time)} / ${formatDuration(proof.durationSec)}`}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
                />
            </div>

            <div className="flex items-center gap-4">
                <button
                    type="button"
                    onClick={toggle}
                    disabled={unavailable}
                    aria-label={playing ? t("pause") : t("play")}
                    className="inline-flex size-14 items-center justify-center rounded-full bg-neutral-100 text-neutral-900 transition-transform duration-100 active:scale-95 disabled:opacity-50 light:bg-neutral-900 light:text-neutral-100"
                >
                    {playing ? (
                        <Pause size={22} fill="currentColor" aria-hidden="true" />
                    ) : (
                        <Play size={22} fill="currentColor" aria-hidden="true" />
                    )}
                </button>
                <span dir="ltr" className="text-xs text-neutral-400 tabular-nums light:text-neutral-600">
                    {formatDuration(time)} / {formatDuration(proof.durationSec)}
                </span>
            </div>

            {src && (
                <audio
                    ref={audioRef}
                    src={src}
                    preload="metadata"
                    onPlay={() => setPlaying(true)}
                    onPause={() => setPlaying(false)}
                    onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
                    onEnded={() => setTime(0)}
                    onError={() => setFailed(true)}
                />
            )}
        </div>
    );
}
