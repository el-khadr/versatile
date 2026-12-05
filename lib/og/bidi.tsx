import type { CSSProperties, ReactElement } from "react";

const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

/** True when the first letter of the text is Arabic: the paragraph then reads right to left. */
export function isRtlText(text: string): boolean {
    const letter = Array.from(text).find((char) => /\p{L}/u.test(char));
    return letter ? ARABIC.test(letter) : false;
}

export type Run = { rtl: boolean; words: string[] };

/** Groups words into runs of the same direction. Words without letters (digits, symbols) stay with the run before them. */
export function runsOf(text: string): Run[] {
    const runs: Run[] = [];
    for (const word of text.split(/\s+/).filter(Boolean)) {
        const hasLetters = /\p{L}/u.test(word);
        const rtl = hasLetters ? ARABIC.test(word) : (runs[runs.length - 1]?.rtl ?? false);
        const last = runs[runs.length - 1];
        if (last && last.rtl === rtl) last.words.push(word);
        else runs.push({ rtl, words: [word] });
    }
    return runs;
}

/**
 * The share-image renderer shapes Arabic letters but lays out words left to right, so word order is arranged here:
 * runs of the same direction are placed by the paragraph direction, and the words of a right-to-left run are reversed.
 * `paragraphRtl` is the direction of the whole line (usually isRtlText of the same text).
 */
export function BidiText({ text, paragraphRtl, style }: { text: string; paragraphRtl: boolean; style?: CSSProperties }): ReactElement {
    const gap = `${Math.round(Number(style?.fontSize ?? 32) * 0.28)}px`;
    return (
        <div style={{ display: "flex", flexDirection: paragraphRtl ? "row-reverse" : "row", columnGap: gap, ...style }}>
            {runsOf(text).map((run, runIndex) => (
                <div key={runIndex} style={{ display: "flex", flexDirection: run.rtl ? "row-reverse" : "row", columnGap: gap }}>
                    {run.words.map((word, wordIndex) => (
                        <div key={wordIndex} style={{ display: "flex" }}>
                            {word}
                        </div>
                    ))}
                </div>
            ))}
        </div>
    );
}
