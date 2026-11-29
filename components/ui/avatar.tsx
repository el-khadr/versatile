"use client";

import { useState } from "react";
import Image from "next/image";
import { mediaUrl } from "@/lib/media";

function initialsOf(name: string) {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => Array.from(word)[0] ?? "")
        .join("")
        .toUpperCase();
}

type AvatarProps = {
    name: string;
    avatarKey?: string | null;
    /** Pixels at the default root size; rendered in rem so it follows the text-size setting */
    size?: number;
    className?: string;
};

/** Round avatar with the person's photo; falls back to initials when there is no photo or it fails to load. */
export function Avatar({ name, avatarKey, size = 36, className = "" }: AvatarProps) {
    const src = avatarKey ? mediaUrl(avatarKey) : null;
    const [failed, setFailed] = useState(false);

    return (
        <span
            aria-hidden="true"
            style={{
                width: `${size / 16}rem`,
                height: `${size / 16}rem`,
                fontSize: `${Math.max(11, Math.round(size * 0.36)) / 16}rem`,
            }}
            className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-neutral-800 font-semibold text-neutral-100 select-none light:bg-neutral-200 light:text-neutral-800 ${className}`}
        >
            {src && !failed ? (
                <Image
                    src={src}
                    alt=""
                    fill
                    sizes={`${size}px`}
                    className="object-cover"
                    // An error that fired before hydration never reaches onError, so check on mount too
                    ref={(img) => {
                        if (img?.complete && img.naturalWidth === 0) setFailed(true);
                    }}
                    onError={() => setFailed(true)}
                />
            ) : (
                initialsOf(name)
            )}
        </span>
    );
}
