"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence } from "motion/react";
import { CardEditorDialog } from "@/components/card-editor/card-editor-dialog";
import type { CurrentUser } from "@/modules/identity/schema";
import type { ShowcaseCard } from "@/modules/showcase/schema";

type CardEditorContextValue = {
    isOpen: boolean;
    openCreate: () => void;
    openEdit: (card: ShowcaseCard) => void;
};

const CardEditorContext = createContext<CardEditorContextValue>({ isOpen: false, openCreate: () => {}, openEdit: () => {} });

export const useCardEditor = () => useContext(CardEditorContext);

type Target = { mode: "create" } | { mode: "edit"; card: ShowcaseCard };

/**
 * Owns the card popup for the whole signed-in area. The popup is mounted only while it is open, so every opening starts from the
 * card being edited (or from an empty form). "/explore?create=1" (the hand-off from onboarding) opens it once and cleans the address.
 */
export function CardEditorProvider({ user, children }: { user: CurrentUser; children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [target, setTarget] = useState<Target | null>(null);
    const requestedByAddress = searchParams.get("create") === "1";
    const active = useMemo<Target | null>(() => target ?? (requestedByAddress ? { mode: "create" } : null), [target, requestedByAddress]);

    const openCreate = useCallback(() => setTarget({ mode: "create" }), []);
    const openEdit = useCallback((card: ShowcaseCard) => setTarget({ mode: "edit", card }), []);
    const close = useCallback(() => {
        setTarget(null);
        if (requestedByAddress) router.replace(pathname, { scroll: false });
    }, [requestedByAddress, router, pathname]);

    function saved(result: { status: "draft" | "published"; created: boolean }) {
        close();
        if (!result.created) return router.refresh();
        router.push(result.status === "published" ? "/explore" : `/${user.handle}`);
        router.refresh();
    }

    const value = useMemo(() => ({ isOpen: active !== null, openCreate, openEdit }), [active, openCreate, openEdit]);

    return (
        <CardEditorContext.Provider value={value}>
            {children}
            <AnimatePresence>
                {active && (
                    <CardEditorDialog
                        key={active.mode === "edit" ? active.card.id : "new"}
                        user={user}
                        card={active.mode === "edit" ? active.card : undefined}
                        onClose={close}
                        onSaved={saved}
                    />
                )}
            </AnimatePresence>
        </CardEditorContext.Provider>
    );
}
