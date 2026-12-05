"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { COUNTRY_OPTIONS, type CountryOption } from "@/constants/countries";
import { normalizeSearch } from "@/i18n/text";
import { Skeleton } from "@/components/ui/skeleton";

const FAST_EASE = [0.22, 1, 0.36, 1] as const;

type SmartPhoneInputProps = {
    inputId: string;
    labelText: string;
    mode: "join" | "signin";
    isLocked: boolean;
    accountRecognized: boolean;
    /** True while the country is being detected from the IP */
    isDetectingCountry?: boolean;
    selectedCountry: CountryOption | null;
    dialDigits: string;
    formattedNationalValue: string;
    countryMenuOpen: boolean;
    nationalInputRef: RefObject<HTMLInputElement | null>;
    onToggleMenu: () => void;
    onSelectCountry: (country: CountryOption) => void;
    onNationalChange: (raw: string) => void;
    onResetIdentifier: () => void;
    onToggleIdentifierKind: () => void;
};

export function SmartPhoneInput({
    inputId,
    labelText,
    mode,
    isLocked,
    accountRecognized,
    isDetectingCountry = false,
    selectedCountry,
    dialDigits,
    formattedNationalValue,
    countryMenuOpen,
    nationalInputRef,
    onToggleMenu,
    onSelectCountry,
    onNationalChange,
    onResetIdentifier,
    onToggleIdentifierKind,
}: SmartPhoneInputProps) {
    const t = useTranslations("Phone");
    const locale = useLocale();
    const [searchQuery, setSearchQuery] = useState("");
    const [wasMenuOpen, setWasMenuOpen] = useState(countryMenuOpen);
    if (wasMenuOpen !== countryMenuOpen) {
        setWasMenuOpen(countryMenuOpen);
        if (!countryMenuOpen) setSearchQuery("");
    }
    const menuWrapperRef = useRef<HTMLDivElement | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const listRef = useRef<HTMLDivElement | null>(null);
    const currentItemRef = useRef<HTMLButtonElement | null>(null);
    const onToggleMenuRef = useRef(onToggleMenu);

    useEffect(() => {
        onToggleMenuRef.current = onToggleMenu;
    }, [onToggleMenu]);

    const countryLetters = (selectedCountry?.code ?? "EG")
        .slice(0, 2)
        .toUpperCase();

    const countryNames = useMemo(() => {
        let displayNames: Intl.DisplayNames | null = null;
        try {
            displayNames = new Intl.DisplayNames([locale], { type: "region" });
        } catch {
            displayNames = null;
        }
        const map = new Map<string, string>();
        for (const item of COUNTRY_OPTIONS) {
            let name = item.label;
            try {
                name =
                    displayNames?.of(item.code.slice(0, 2).toUpperCase()) ?? item.label;
            } catch {
                name = item.label;
            }
            map.set(item.code, name);
        }
        return map;
    }, [locale]);

    const filteredCountries = useMemo(() => {
        const q = normalizeSearch(searchQuery);
        if (!q) return COUNTRY_OPTIONS;

        const dialQuery = /^\+?\d+$/.test(q) ? q.replace(/^\+/, "") : "";

        // Best matches first: exact code/dial, then name prefix, keyword/dial
        // prefix, word prefix, and finally "contains". Ties keep A → Z order,
        // with the primary country of a shared dial code (e.g. US) first.
        const ranked: { item: CountryOption; score: number; index: number }[] = [];

        COUNTRY_OPTIONS.forEach((item, index) => {
            const labels = [
                normalizeSearch(item.label),
                normalizeSearch(countryNames.get(item.code) ?? ""),
            ].filter(Boolean);
            const code = item.code.toLowerCase();
            const keywords = item.keywords ?? [];
            let score: number | null = null;

            if (
                code === q ||
                keywords.includes(q) ||
                (dialQuery && item.dialCode === dialQuery)
            ) {
                score = 0;
            } else if (labels.some((label) => label.startsWith(q))) {
                score = 1;
            } else if (
                keywords.some((k) => k.startsWith(q)) ||
                (dialQuery && item.dialCode.startsWith(dialQuery))
            ) {
                score = 2;
            } else if (
                labels.some((label) =>
                    label.split(/[\s(),.\-،]+/).some((w) => w.startsWith(q))
                )
            ) {
                score = 3;
            } else if (
                labels.some((label) => label.includes(q)) ||
                keywords.some((k) => k.includes(q))
            ) {
                score = 4;
            }

            if (score !== null) ranked.push({ item, score, index });
        });

        ranked.sort(
            (a, b) =>
                a.score - b.score ||
                Number(Boolean(b.item.primary)) - Number(Boolean(a.item.primary)) ||
                a.index - b.index
        );

        return ranked.map((entry) => entry.item);
    }, [searchQuery, countryNames]);

    useEffect(() => {
        if (!countryMenuOpen) return;

        searchInputRef.current?.focus();

        // Open the list with the selected country centered in view
        const list = listRef.current;
        const current = currentItemRef.current;
        if (list && current) {
            list.scrollTop = Math.max(
                0,
                current.offsetTop - list.clientHeight / 2 + current.offsetHeight / 2
            );
        }

        function handlePointerDownOutside(event: PointerEvent) {
            if (
                menuWrapperRef.current &&
                !menuWrapperRef.current.contains(event.target as Node)
            ) {
                onToggleMenuRef.current();
            }
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                onToggleMenuRef.current();
            }
        }

        document.addEventListener("pointerdown", handlePointerDownOutside);
        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("pointerdown", handlePointerDownOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [countryMenuOpen]);

    return (
        <div>
            <div className="mb-2 flex items-center justify-between">
                <span className="block text-xs font-medium leading-none text-neutral-300 light:text-neutral-700 grayscale select-none">
                    {labelText}
                </span>
                <div className="flex items-center gap-3">
                    {mode === "signin" && accountRecognized && (
                        <button
                            type="button"
                            onClick={onResetIdentifier}
                            className="text-xs leading-none text-neutral-400 light:text-neutral-600 grayscale select-none transition-colors duration-100 hover:text-neutral-300 light:hover:text-neutral-700"
                        >
                            {t("change")}
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onToggleIdentifierKind}
                        className="text-xs leading-none text-neutral-400 light:text-neutral-600 grayscale select-none transition-colors duration-100 hover:text-neutral-300 light:hover:text-neutral-700"
                    >
                        {t("useEmail")}
                    </button>
                </div>
            </div>

            <div ref={menuWrapperRef} className="relative">
                <div className="flex h-12 w-full items-center rounded-[12px] border border-neutral-700/80 light:border-neutral-300 transition-colors duration-100 not-focus-within:hover:border-neutral-600/80 focus-within:border-neutral-500/80 focus-within:ring-3 focus-within:ring-neutral-600/40 light:not-focus-within:hover:border-neutral-400 light:focus-within:border-neutral-500 light:focus-within:ring-neutral-400/40">
                    {/* Merged 2-letter country code + +## prefix trigger with tap scale */}
                    <motion.button
                        type="button"
                        dir="ltr"
                        disabled={isLocked}
                        onClick={onToggleMenu}
                        aria-label={t("selectCountry")}
                        aria-expanded={countryMenuOpen}
                        aria-busy={isDetectingCountry}
                        whileTap={isLocked ? undefined : { scale: 0.96 }}
                        transition={{ duration: 0.12, ease: FAST_EASE }}
                        className="ml-1.5 rtl:ml-0 rtl:mr-1.5 inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[8px] px-2.5 text-xs font-medium leading-none select-none transition-colors duration-100 hover:bg-neutral-700/60 light:hover:bg-neutral-200/70 active:bg-neutral-800 light:active:bg-neutral-300 disabled:cursor-default disabled:hover:bg-transparent"
                    >
                        {isDetectingCountry ? (
                            <Skeleton inline className="h-3.5 w-12" />
                        ) : (
                            <>
                                <span className="font-mono text-sm font-medium tracking-wider text-neutral-400 light:text-neutral-600">
                                    {countryLetters}
                                </span>
                                <span
                                    className={`font-mono text-sm leading-none ${dialDigits
                                        ? "text-neutral-300 light:text-neutral-700"
                                        : "text-neutral-500 light:text-neutral-400 grayscale"
                                        }`}
                                >
                                    +{dialDigits || "##"}
                                </span>
                            </>
                        )}
                        {!isLocked && (
                            <ChevronDown
                                size="0.8125rem"
                                strokeWidth={1.5}
                                aria-hidden="true"
                                className={`text-neutral-500 light:text-neutral-400 transition-transform duration-100 ${countryMenuOpen ? "rotate-180" : ""
                                    }`}
                            />
                        )}
                    </motion.button>

                    {/* Separator: shows the country picker is a separate control */}
                    <span
                        aria-hidden="true"
                        className="mx-1 h-5 w-px shrink-0 bg-neutral-700 light:bg-neutral-300"
                    />

                    {/* Centered phone number input */}
                    <input
                        ref={nationalInputRef}
                        id={inputId}
                        name="mobile"
                        dir="ltr"
                        type="tel"
                        autoComplete="tel-national"
                        readOnly={isLocked}
                        spellCheck={false}
                        autoCorrect="off"
                        value={formattedNationalValue}
                        onChange={(e) => onNationalChange(e.target.value)}
                        aria-label={labelText}
                        style={{ lineHeight: "1.125rem" }}
                        className={`h-full w-full rounded-[12px] bg-transparent py-0 pr-4 pl-2 rtl:pr-2 rtl:pl-4 rtl:text-right font-mono text-sm tracking-[0.14em] align-middle focus:outline-none ${isLocked
                            ? "text-neutral-400 light:text-neutral-600 grayscale"
                            : "text-neutral-100 light:text-neutral-900"
                            }`}
                    />
                </div>

                {/* Scrollable country menu */}
                <AnimatePresence initial={false}>
                    {countryMenuOpen && !isLocked && (
                        <motion.div
                            key="country-menu"
                            role="dialog"
                            aria-label={t("selectCountry")}
                            initial={{ opacity: 0, scale: 0.96, y: -4 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: -4 }}
                            transition={{ duration: 0.12, ease: FAST_EASE }}
                            className="absolute top-14 start-0 z-20 w-64 max-w-full origin-top-left rtl:origin-top-right overflow-hidden rounded-[12px] border border-neutral-700/80 light:border-neutral-300 bg-neutral-800 light:bg-neutral-100 p-1.5 shadow-lg select-none"
                        >
                            <div className="mb-1 flex h-8 items-center gap-2 rounded-[9px] bg-neutral-900/70 light:bg-white/70 px-2.5">
                                <Search
                                    size="0.8125rem"
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                    className="shrink-0 text-neutral-500 light:text-neutral-400"
                                />
                                <input
                                    ref={searchInputRef}
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder={t("searchPlaceholder")}
                                    aria-label={t("searchLabel")}
                                    style={{ lineHeight: "1rem" }}
                                    className="h-full min-w-0 flex-1 bg-transparent py-0 text-xs text-neutral-100 light:text-neutral-900 placeholder:text-neutral-500 light:placeholder:text-neutral-500 focus:outline-none"
                                />
                            </div>

                            <div
                                role={filteredCountries.length > 0 ? "listbox" : undefined}
                                aria-label={filteredCountries.length > 0 ? t("countries") : undefined}
                                ref={listRef}
                                className="clean-scrollbar relative max-h-48 overflow-y-auto pe-0.5"
                            >
                                {filteredCountries.length === 0 ? (
                                    <div className="px-3 py-4 text-center text-xs text-neutral-500 light:text-neutral-400">
                                        {t("noResults")}
                                    </div>
                                ) : (
                                    filteredCountries.map((item) => {
                                        const isCurrent =
                                            item.code === selectedCountry?.code;
                                        const itemCodeTwoLetters = item.code
                                            .slice(0, 2)
                                            .toUpperCase();

                                        return (
                                            <button
                                                key={item.code}
                                                type="button"
                                                role="option"
                                                ref={isCurrent ? currentItemRef : undefined}
                                                aria-selected={isCurrent}
                                                onClick={() => {
                                                    onSelectCountry(item);
                                                    setSearchQuery("");
                                                }}
                                                className={`flex w-full items-center justify-between gap-3 rounded-[6px] px-3 py-2 text-xs select-none ${isCurrent
                                                    ? "bg-neutral-700/70 light:bg-neutral-200/70 font-medium text-neutral-100 light:text-neutral-900"
                                                    : "text-neutral-300 light:text-neutral-700 hover:bg-neutral-700/60 light:hover:bg-neutral-200/60 hover:text-neutral-100 light:hover:text-neutral-900"
                                                    }`}
                                            >
                                                <span className="flex items-center gap-2.5 truncate">
                                                    <span className="w-5 shrink-0 font-mono text-[0.6875rem] font-semibold tracking-wider text-neutral-400 light:text-neutral-600">
                                                        {itemCodeTwoLetters}
                                                    </span>
                                                    <span className="truncate">
                                                        {countryNames.get(item.code) ?? item.label}
                                                    </span>
                                                </span>
                                                <span dir="ltr" className="shrink-0 font-mono text-neutral-400 light:text-neutral-600 grayscale">
                                                    +{item.dialCode}
                                                </span>
                                            </button>
                                        );
                                    })
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}