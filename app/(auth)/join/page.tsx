import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthSplitShell } from "@/components/auth/auth-split-shell";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("Metadata");
    return { title: t("join") };
}

export default function JoinPage() {
    return <AuthSplitShell initialMode="join" sideOn="left" />;
}