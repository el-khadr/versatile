import type { ReactNode } from "react";

const SIZE = 36;
const STROKE = 2;
const RADIUS = 15;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP = 4.5;

type SlideRingProps = {
    count: number;
    current: number;
    media: boolean;
    children?: ReactNode;
};

export function SlideRing({ count, current, media, children }: SlideRingProps) {
    const step = CIRCUMFERENCE / count;
    const length = step - GAP - STROKE;
    const active = media ? "stroke-white" : "stroke-neutral-100 light:stroke-neutral-900";
    const idle = media ? "stroke-white/40" : "stroke-neutral-100/25 light:stroke-neutral-900/20";

    return (
        <span className="relative inline-flex size-9 items-center justify-center">
            <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox={`0 0 ${SIZE} ${SIZE}`}
                width={SIZE}
                height={SIZE}
                fill="none"
                aria-hidden="true"
                className={`absolute inset-0 rtl:-scale-x-100 ${media ? "drop-shadow-[0_0_2px_rgb(0_0_0/0.45)]" : ""}`}
            >
                <g transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}>
                    {Array.from({ length: count }, (_, i) => (
                        <circle
                            key={i}
                            cx={SIZE / 2}
                            cy={SIZE / 2}
                            r={RADIUS}
                            strokeWidth={STROKE}
                            strokeLinecap="round"
                            strokeDasharray={`${length} ${CIRCUMFERENCE - length}`}
                            strokeDashoffset={-(i * step + (GAP + STROKE) / 2)}
                            className={`transition-colors duration-150 ${i === current ? active : idle}`}
                        />
                    ))}
                </g>
            </svg>
            {children}
        </span>
    );
}
