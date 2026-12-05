import Link from "next/link";
import { useTranslations } from "next-intl";
import { Logo } from "@/components/ui/logo";

const LINK =
    "inline-flex h-10 items-center justify-center rounded-[12px] px-4 text-sm font-semibold leading-none select-none transition-colors duration-100";

/** Top bar for visitors who are not signed in. */
export function PublicHeader() {
    const t = useTranslations("Metadata");

    return (
        <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-6 py-5">
            <Link href="/" aria-label={t("siteTitle")} className="inline-flex">
                <Logo size={18} />
            </Link>
            <nav className="flex items-center gap-2">
                <Link href="/signin" className={`${LINK} text-neutral-300 hover:bg-neutral-800/60 hover:text-neutral-100 light:text-neutral-700 light:hover:bg-neutral-100 light:hover:text-neutral-900`}>
                    {t("signin")}
                </Link>
                <Link href="/join" className={`${LINK} bg-neutral-700 text-neutral-100 hover:bg-neutral-600 hover:text-white light:bg-neutral-300 light:text-neutral-900 light:hover:bg-neutral-400`}>
                    {t("join")}
                </Link>
            </nav>
        </header>
    );
}
