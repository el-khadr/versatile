export type CountryOption = {
    code: string;
    label: string;
    dialCode: string; // digits without '+'
    groups: number[];
};

export const COUNTRY_OPTIONS: CountryOption[] = [
    { code: "EG", label: "Egypt", dialCode: "20", groups: [2, 4, 4] },
    { code: "AE", label: "UAE", dialCode: "971", groups: [2, 3, 4] },
    { code: "SA", label: "Saudi Arabia", dialCode: "966", groups: [2, 3, 4] },
    { code: "US", label: "United States", dialCode: "1", groups: [3, 3, 4] },
    { code: "DE", label: "Germany", dialCode: "49", groups: [3, 4, 4] },
    { code: "GB", label: "United Kingdom", dialCode: "44", groups: [4, 6] },
    { code: "FR", label: "France", dialCode: "33", groups: [1, 2, 2, 2, 2] },
];

export const DEFAULT_PHONE_GROUPS = [1, 3, 3];