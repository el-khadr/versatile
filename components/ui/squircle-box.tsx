"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";

type SquircleBoxProps = {
    children: ReactNode;
    className?: string;
    interactive?: boolean;
};


export function SquircleBox({
    children,
    className = "",
    interactive = false,
}: SquircleBoxProps) {
    const baseClass = `rounded-[24px] border border-neutral-800/90 bg-neutral-900/85 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] ${className}`;

    if (!interactive) {
        return <div className={baseClass}>{children}</div>;
    }

    return (
        <motion.div
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.985 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
            className={baseClass}
        >
            {children}
        </motion.div>
    );
}