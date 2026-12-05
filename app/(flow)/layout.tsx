import { AppProviders } from "@/components/app/app-providers";

/** Focused flows for signed-in users (no navigation): onboarding. */
export default function FlowLayout({ children }: { children: React.ReactNode }) {
    return <AppProviders>{children}</AppProviders>;
}
