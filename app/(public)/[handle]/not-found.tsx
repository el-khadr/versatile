import Link from "next/link";
import { useTranslations } from "next-intl";

export default function ProfileNotFound() {
    const t = useTranslations("Profile.notFound");

    return (
        <div className="mx-auto flex w-full max-w-md flex-col items-start gap-3 px-6 py-24">
            <h1 className="text-[1.5rem] leading-tight font-bold">{t("title")}</h1>
            <p className="text-sm text-neutral-400 grayscale light:text-neutral-600">{t("body")}</p>
            <Link
                href="/"
                className="mt-4 inline-flex h-12 items-center justify-center rounded-[12px] bg-neutral-700 px-6 text-sm font-semibold leading-none text-neutral-100 select-none transition-colors duration-100 hover:bg-neutral-600 hover:text-white light:bg-neutral-300 light:text-neutral-900 light:hover:bg-neutral-400"
            >
                {t("home")}
            </Link>
        </div>
    );
}
