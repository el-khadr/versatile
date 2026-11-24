"use client";

import type { RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { COUNTRY_OPTIONS, type CountryOption } from "@/constants/countries";
import { CountryFlag } from "@/components/ui/country-flag";

const FAST_EASE = [0.22, 1, 0.36, 1] as const;

type SmartPhoneInputProps = {
    inputId: string;
    labelText: string;
    mode: "join" | "signin";
    isLocked: boolean;
    accountRecognized: boolean;
    selectedCountry: CountryOption | null;
    dialDigits: string;
    formattedNationalValue: string;
    countryMenuOpen: boolean;
    nationalInputRef: RefObject<HTMLInputElement | null>;
    onToggleMenu: () => void;
    onSelectCountry: (country: CountryOption) => void;
    onDialChange: (raw: string) => void;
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
    selectedCountry,
    dialDigits,
    formattedNationalValue,
    countryMenuOpen,
    nationalInputRef,
    onToggleMenu,
    onSelectCountry,
    onDialChange,
    onNationalChange,
    onResetIdentifier,
    onToggleIdentifierKind,
}: SmartPhoneInputProps) {
    return (
        <div>
            <div className="mb-2 flex items-center justify-between">
                <label
                    htmlFor={inputId}
                    className="block text-xs font-medium leading-none text-neutral-300 grayscale select-none"
                >
                    {labelText}
                </label>
                <div className="flex items-center gap-3">
                    {mode === "signin" && accountRecognized && (
                        <button
                            type="button"
                            onClick={onResetIdentifier}
                            className="text-xs leading-none text-neutral-400 grayscale select-none transition-colors duration-100 hover:text-neutral-200"
                        >
                            Change
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onToggleIdentifierKind}
                        className="text-xs leading-none text-neutral-400 grayscale select-none transition-colors duration-100 hover:text-neutral-200"
                    >
                        Use email
                    </button>
                </div>
            </div>

            <div className="relative">
                <div className="flex h-12 w-full items-center rounded-[12px] border border-neutral-800/80 transition-colors duration-100 hover:border-neutral-700/80 focus-within:border-neutral-600/80">
                    {/* Flag trigger */}
                    <button
                        type="button"
                        disabled={isLocked}
                        onClick={onToggleMenu}
                        aria-label="Select country"
                        aria-expanded={countryMenuOpen}
                        className="inline-flex h-12 shrink-0 items-center gap-1.5 rounded-l-[12px] pr-1.5 pl-4 text-xs font-medium text-neutral-200 select-none transition-colors duration-100 hover:text-white disabled:cursor-default"
                    >
                        <CountryFlag code={selectedCountry?.code ?? ""} />
                        {!isLocked && (
                            <ChevronDown
                                size={13}
                                strokeWidth={1.5}
                                aria-hidden="true"
                                className={`text-neutral-500 transition-transform duration-100 ${countryMenuOpen ? "rotate-180" : ""
                                    }`}
                            />
                        )}
                    </button>

                    {/* Merged +## prefix inline with phone input */}
                    <div className="flex shrink-0 items-center font-mono text-sm leading-none">
                        <span
                            aria-hidden="true"
                            className={`leading-none select-none ${dialDigits ? "text-neutral-300" : "text-neutral-600 grayscale"
                                }`}
                        >
                            +
                        </span>
                        <input
                            type="text"
                            inputMode="numeric"
                            aria-label="Country dial code"
                            readOnly={isLocked}
                            spellCheck={false}
                            autoCorrect="off"
                            value={dialDigits}
                            onChange={(e) => onDialChange(e.target.value)}
                            placeholder="##"
                            style={{
                                width: `${Math.max(dialDigits.length, 1) + 0.25}ch`,
                            }}
                            className="h-12 bg-transparent font-mono text-sm leading-none text-neutral-100 placeholder:text-neutral-600/0 focus:outline-none"
                        />
                    </div>

                    {/* Spaced digits input */}
                    <input
                        ref={nationalInputRef}
                        id={inputId}
                        name="mobile"
                        type="tel"
                        autoComplete="tel-national"
                        readOnly={isLocked}
                        spellCheck={false}
                        autoCorrect="off"
                        value={formattedNationalValue}
                        onChange={(e) => onNationalChange(e.target.value)}
                        aria-label={labelText}
                        className={`h-12 w-full rounded-r-[12px] bg-transparent pr-4 pl-1.5 font-mono text-sm leading-none tracking-[0.14em] focus:outline-none ${isLocked ? "text-neutral-400 grayscale" : "text-neutral-100"
                            }`}
                    />
                </div>

                {/* Scrollable country menu */}
                <AnimatePresence initial={false}>
                    {countryMenuOpen && !isLocked && (
                        <motion.div
                            key="country-menu"
                            role="listbox"
                            aria-label="Countries"
                            initial={{ opacity: 0, scale: 0.96, y: -4 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: -4 }}
                            transition={{ duration: 0.12, ease: FAST_EASE }}
                            style={{ transformOrigin: "top left" }}
                            className="absolute top-14 left-0 z-20 max-h-56 w-64 overflow-y-auto rounded-[12px] bg-neutral-900 p-1.5 shadow-lg select-none"
                        >
                            {COUNTRY_OPTIONS.map((item) => {
                                const isCurrent = item.code === selectedCountry?.code;
                                return (
                                    <button
                                        key={item.code}
                                        type="button"
                                        role="option"
                                        aria-selected={isCurrent}
                                        onClick={() => onSelectCountry(item)}
                                        className={`flex w-full items-center justify-between gap-3 rounded-[12px] px-3 py-2 text-xs select-none transition-colors duration-100 ${isCurrent
                                                ? "bg-neutral-800/80 font-medium text-white"
                                                : "text-neutral-300 hover:bg-neutral-800/60 hover:text-white"
                                            }`}
                                    >
                                        <span className="flex items-center gap-2.5 truncate">
                                            <CountryFlag code={item.code} />
                                            <span className="truncate">{item.label}</span>
                                        </span>
                                        <span className="shrink-0 font-mono text-neutral-400 grayscale">
                                            +{item.dialCode}
                                        </span>
                                    </button>
                                );
                            })}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}