import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { AuthSkeleton } from "@/components/auth/auth-skeleton";
import { AuthSplitShell } from "@/components/auth/auth-split-shell";
import { SignedOutOnly } from "@/components/auth/signed-out-only";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("Metadata");
    return { title: t("join") };
}

export default function JoinPage() {
    return (
        <Suspense fallback={<AuthSkeleton mode="join" />}>
            <SignedOutOnly>
                <AuthSplitShell initialMode="join" sideOn="left" />
            </SignedOutOnly>
        </Suspense>
    );
}
