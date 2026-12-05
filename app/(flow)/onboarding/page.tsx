import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { OnboardingSkeleton } from "@/components/onboarding/onboarding-skeleton";
import { requireUser } from "@/modules/identity/current-user";
import { isGeneratedHandle } from "@/modules/onboarding/rules";

// Signed-in page: its content depends on the session, so the dev-only instant-navigation check (which renders without one) does not apply.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("Metadata");
    return { title: t("onboarding") };
}

async function OnboardingGate() {
    const user = await requireUser();
    if (user.onboardingStage === "done") redirect("/explore");

    return (
        <OnboardingFlow
            initial={{
                stage: user.onboardingStage,
                accountType: user.accountType,
                displayName: user.displayName,
                handle: isGeneratedHandle(user.handle) ? "" : user.handle,
                skill: user.skill,
                secondarySkills: user.secondarySkills,
                organization: user.organization ?? "",
                organizationRole: user.organizationRole,
            }}
        />
    );
}

export default function OnboardingPage() {
    return (
        <Suspense fallback={<OnboardingSkeleton />}>
            <OnboardingGate />
        </Suspense>
    );
}
