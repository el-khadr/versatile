"use client";

type CountryFlagProps = {
    code: string;
    className?: string;
};

export function CountryFlag({ code, className = "" }: CountryFlagProps) {
    switch (code.toUpperCase()) {
        case "EG":
            return (
                <svg
                    viewBox="0 0 24 16"
                    width={20}
                    height={14}
                    aria-hidden="true"
                    className={`shrink-0 rounded-[3px] ${className}`}
                >
                    <rect width="24" height="5.33" y="0" fill="#CE1126" />
                    <rect width="24" height="5.34" y="5.33" fill="#FFFFFF" />
                    <rect width="24" height="5.33" y="10.67" fill="#000000" />
                    <circle cx="12" cy="8" r="1.6" fill="#C09300" />
                </svg>
            );

        case "AE":
            return (
                <svg
                    viewBox="0 0 24 16"
                    width={20}
                    height={14}
                    aria-hidden="true"
                    className={`shrink-0 rounded-[3px] ${className}`}
                >
                    <rect width="18" height="5.33" x="6" y="0" fill="#00732F" />
                    <rect width="18" height="5.34" x="6" y="5.33" fill="#FFFFFF" />
                    <rect width="18" height="5.33" x="6" y="10.67" fill="#000000" />
                    <rect width="6" height="16" x="0" y="0" fill="#FF0000" />
                </svg>
            );

        case "SA":
            return (
                <svg
                    viewBox="0 0 24 16"
                    width={20}
                    height={14}
                    aria-hidden="true"
                    className={`shrink-0 rounded-[3px] ${className}`}
                >
                    <rect width="24" height="16" fill="#165B33" />
                    <rect x="6" y="7" width="12" height="1.6" rx="0.8" fill="#FFFFFF" />
                    <rect x="7.5" y="10.2" width="9" height="1.1" rx="0.55" fill="#FFFFFF" />
                </svg>
            );

        case "US":
            return (
                <svg
                    viewBox="0 0 24 16"
                    width={20}
                    height={14}
                    aria-hidden="true"
                    className={`shrink-0 rounded-[3px] ${className}`}
                >
                    <rect width="24" height="16" fill="#FFFFFF" />
                    <rect width="24" height="2.28" y="0" fill="#B22234" />
                    <rect width="24" height="2.28" y="4.57" fill="#B22234" />
                    <rect width="24" height="2.28" y="9.14" fill="#B22234" />
                    <rect width="24" height="2.28" y="13.71" fill="#B22234" />
                    <rect width="10.5" height="9.14" fill="#3C3B6E" />
                </svg>
            );

        case "DE":
            return (
                <svg
                    viewBox="0 0 24 16"
                    width={20}
                    height={14}
                    aria-hidden="true"
                    className={`shrink-0 rounded-[3px] ${className}`}
                >
                    <rect width="24" height="5.33" y="0" fill="#000000" />
                    <rect width="24" height="5.34" y="5.33" fill="#DD0000" />
                    <rect width="24" height="5.33" y="10.67" fill="#FFCE00" />
                </svg>
            );

        case "GB":
            return (
                <svg
                    viewBox="0 0 24 16"
                    width={20}
                    height={14}
                    aria-hidden="true"
                    className={`shrink-0 rounded-[3px] ${className}`}
                >
                    <rect width="24" height="16" fill="#012169" />
                    <path d="M0 0L24 16M24 0L0 16" stroke="#FFFFFF" strokeWidth="2.6" />
                    <path d="M0 0L24 16M24 0L0 16" stroke="#C8102E" strokeWidth="1.3" />
                    <path d="M12 0V16M0 8H24" stroke="#FFFFFF" strokeWidth="4.2" />
                    <path d="M12 0V16M0 8H24" stroke="#C8102E" strokeWidth="2.4" />
                </svg>
            );

        case "FR":
            return (
                <svg
                    viewBox="0 0 24 16"
                    width={20}
                    height={14}
                    aria-hidden="true"
                    className={`shrink-0 rounded-[3px] ${className}`}
                >
                    <rect width="8" height="16" x="0" fill="#0055A4" />
                    <rect width="8" height="16" x="8" fill="#FFFFFF" />
                    <rect width="8" height="16" x="16" fill="#EF4135" />
                </svg>
            );

        default:
            return (
                <svg
                    viewBox="0 0 24 16"
                    width={20}
                    height={14}
                    aria-hidden="true"
                    className={`shrink-0 rounded-[3px] ${className}`}
                >
                    <rect width="24" height="16" fill="#262626" />
                    <circle cx="12" cy="8" r="4" fill="#737373" />
                </svg>
            );
    }
}