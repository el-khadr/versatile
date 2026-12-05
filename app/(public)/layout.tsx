import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppProviders } from "@/components/app/app-providers";
import { SignedInShell } from "@/components/app/signed-in-shell";
import { PublicHeader } from "@/components/profile/public-header";
import { getCurrentUser } from "@/modules/identity/current-user";

/** Signed-in visitors get the app navigation; everyone else gets a plain header with sign in and join. */
async function PublicShell({ children }: { children: React.ReactNode }) {
    const user = await getCurrentUser();
    if (!user) {
        return (
            <>
                <PublicHeader />
                <main>{children}</main>
            </>
        );
    }
    if (user.onboardingStage !== "done") redirect("/onboarding");
    return <SignedInShell user={user}>{children}</SignedInShell>;
}

export default function PublicLayout({ children }: { children: React.ReactNode }) {
    return (
        <AppProviders>
            <Suspense fallback={<div className="min-h-dvh" />}>
                <PublicShell>{children}</PublicShell>
            </Suspense>
        </AppProviders>
    );
}
