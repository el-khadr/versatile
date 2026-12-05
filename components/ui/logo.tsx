import type { SVGProps } from "react";

type LogoProps = Omit<SVGProps<SVGSVGElement>, "viewBox"> & {
    /** Base height in pixels; width scales automatically using the 48:32 (3:2) viewBox */
    size?: number;
};

export function Logo({
    size = 24,
    className = "text-neutral-100 light:text-neutral-900",
    ...props
}: LogoProps) {
    const height = size;
    const width = Math.round((size * 48) / 32);

    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 48 32"
            width={width}
            height={height}
            fill="none"
            aria-hidden="true"
            className={`shrink-0 select-none ${className}`}
            {...props}
        >
            <path
                fill="currentColor"
                d="M16,24c0,4.42,3.58,8,8,8,4.42,0,8-3.58,8-8s3.58-8,8-8h0c5.85,0,8-2.15,8-8,0-5.85-2.15-8-8-8-5.85,0-8,2.15-8,8,0,4.42-3.58,8-8,8-4.42,0-8-3.58-8-8C16,2.15,13.85,0,8,0,2.15,0,0,2.15,0,8c0,5.85,2.15,8,8,8h0c4.42,0,8,3.58,8,8Z"
            />
        </svg>
    );
}