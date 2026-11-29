/**
 * Shared geometry for the feed, its posts and its skeleton, so nothing jumps when data arrives.
 * Mobile: full-bleed media above a 4rem bottom bar. Desktop: a 9:16 frame centered next to the side rail.
 */
export const FEED_HEIGHT = "h-[calc(100dvh-4rem)] md:h-dvh";
export const POST_SECTION = "flex h-full snap-start snap-always items-center justify-center md:p-4";
// On md+ the width is rounded down to a whole pixel (CSS round()): a fractional-width video layer is a common
// cause of blurry/jagged edges. Browsers without round() ignore it and fall back to aspect-ratio.
export const POST_FRAME =
    "relative aspect-[9/16] h-full max-w-full md:max-h-[56rem] md:w-[round(down,min(calc((100dvh_-_2rem)*9/16),31.5rem),1px)]";
export const ACTIONS_POSITION =
    "absolute end-3 bottom-24 z-10 flex flex-col items-center gap-3 md:end-auto md:start-full md:bottom-4 md:ms-3";
