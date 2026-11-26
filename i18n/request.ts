import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { LOCALE_COOKIE, isLocale, negotiateLocale } from "./config";
import { MESSAGES } from "./messages";

export default getRequestConfig(async () => {
    const store = await cookies();
    const saved = store.get(LOCALE_COOKIE)?.value;
    const locale = isLocale(saved)
        ? saved
        : negotiateLocale((await headers()).get("accept-language"));

    return { locale, messages: MESSAGES[locale] };
});
