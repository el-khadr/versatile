const FSI = "\u2068";
const PDI = "\u2069";

export function isolate(value: string) {
    return `${FSI}${value}${PDI}`;
}
