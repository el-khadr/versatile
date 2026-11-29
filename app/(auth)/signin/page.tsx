import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthSplitShell } from "@/components/auth/auth-split-shell";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("Metadata");
    return { title: t("signin") };
}

export default function SignInPage() {
    return <AuthSplitShell initialMode="signin" sideOn="left" />;
}