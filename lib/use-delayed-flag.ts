"use client";

import { useEffect, useState } from "react";

/**
 * Turns true only after `active` has stayed true for `delayMs`.
 * Used so loading placeholders never flash on fast transitions.
 */
export function useDelayedFlag(active: boolean, delayMs = 150) {
    const [elapsed, setElapsed] = useState(false);

    useEffect(() => {
        if (!active) return;
        const timeoutId = window.setTimeout(() => setElapsed(true), delayMs);
        return () => {
            window.clearTimeout(timeoutId);
            setElapsed(false);
        };
    }, [active, delayMs]);

    return active && elapsed;
}
