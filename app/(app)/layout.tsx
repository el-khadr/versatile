import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppProviders } from "@/components/app/app-providers";
import { SignedInShell } from "@/components/app/signed-in-shell";
import { FeedSkeleton } from "@/components/showcase/feed/feed-skeleton";
import { requireUser } from "@/modules/identity/current-user";

/** Verifies the session against the database (the proxy only checks that a cookie exists) and sends new accounts to onboarding. */
async function AppShell({ children }: { children: React.ReactNode }) {
    const user = await requireUser();
    if (user.onboardingStage !== "done") redirect("/onboarding");

    return <SignedInShell user={user}>{children}</SignedInShell>;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
    return (
        <AppProviders>
            <Suspense
                fallback={
                    <div className="min-h-dvh md:ms-[4.5rem] lg:ms-60">
                        <FeedSkeleton />
                    </div>
                }
            >
                <AppShell>{children}</AppShell>
            </Suspense>
        </AppProviders>
    );
}
