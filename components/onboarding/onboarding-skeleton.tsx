import { useTranslations } from "next-intl";
import { Logo } from "@/components/ui/logo";
import { Skeleton } from "@/components/ui/skeleton";

/** Loading state of the onboarding flow: same wrappers and control heights as OnboardingFlow. */
export function OnboardingSkeleton() {
    const tc = useTranslations("Common");

    return (
        <div className="flex min-h-dvh w-full items-center justify-center bg-neutral-900 px-6 text-neutral-100 light:bg-white light:text-neutral-900 lg:px-8">
            <section className="relative flex min-h-dvh w-full max-w-md flex-col py-10">
                <span role="status" className="sr-only">
                    {tc("loading")}
                </span>
                <header aria-hidden="true" className="flex items-center justify-between py-2">
                    <Logo size={16} />
                    <Skeleton className="h-3 w-16" />
                </header>
                <div aria-hidden="true" className="my-auto py-12">
                    <div className="mb-6 flex gap-1.5">
                        <Skeleton radius="full" className="h-1 flex-1" />
                        <Skeleton radius="full" className="h-1 flex-1" />
                        <Skeleton radius="full" className="h-1 flex-1" />
                    </div>
                    <div className="mb-8 space-y-2">
                        <Skeleton radius="md" className="h-7 w-56 max-w-full" />
                        <Skeleton className="h-3.5 w-72 max-w-full" />
                    </div>
                    <div className="space-y-3">
                        <Skeleton radius="lg" className="h-[5.5rem] w-full" />
                        <Skeleton radius="lg" className="h-[5.5rem] w-full" />
                        <Skeleton radius="lg" className="h-[5.5rem] w-full" />
                    </div>
                    <Skeleton radius="lg" className="mt-6 h-12 w-full" />
                </div>
            </section>
        </div>
    );
}
