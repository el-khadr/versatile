import { Suspense } from "react";
import { AppNav } from "@/components/app/app-nav";
import { AppProviders } from "@/components/app/app-providers";
import { FeedSkeleton } from "@/components/showcase/feed/feed-skeleton";
import { requireUser } from "@/modules/identity/current-user";

/** Verifies the session against the database (the proxy only checks that a cookie exists). */
async function AppShell({ children }: { children: React.ReactNode }) {
    const user = await requireUser();

    return (
        <div className="min-h-dvh">
            <AppNav user={user} />
            <main className="md:ms-[4.5rem] lg:ms-60">{children}</main>
        </div>
    );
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
