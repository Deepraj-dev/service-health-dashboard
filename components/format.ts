const numberFormat = new Intl.NumberFormat("en-US");
const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
export const number = (value: number | null) => value === null ? "—" : numberFormat.format(value);
export const percent = (value: number | null) => value === null ? "—" : value.toFixed(2) + "%";
export const date = (iso: string) => dateFormat.format(new Date(iso));
