/**
 * Evens out what phones and copy-paste do to a typed code: capitals, curly quotes, long dashes,
 * extra spaces, and quote marks around the whole value.
 */
export function normaliseCode(code: string): string {
  return code
    .normalize("NFKC")
    .replace(/[\u2018\u2019\u201B`\u00B4]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(["'])(.*)\1$/, "$2")
    .trim()
    .toLowerCase();
}
