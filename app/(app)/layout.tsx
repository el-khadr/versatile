import { AppNav } from "@/components/app/app-nav";
import { AppProviders } from "@/components/app/app-providers";
import { getCurrentUser } from "@/lib/data";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
    const user = await getCurrentUser();

    return (
        <AppProviders>
            <div className="min-h-dvh">
                <AppNav user={user} />
                <main className="md:ms-[4.5rem] lg:ms-60">{children}</main>
            </div>
        </AppProviders>
    );
}
