// Pure client-safe blog formatting and category helpers.
// 纯前端安全的博客格式化与分类解析工具函数。
const CATEGORY_DELIMITERS = /[,;]/;

// Parse a raw JSON array string into trimmed non-empty strings.
// 将原始 JSON 数组字符串解析为去空白的非空字符串数组。
function parseJsonArray(value: string): string[] | null {
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) {
      return null;
    }
    return parsed
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter((item) => item !== "");
  } catch {
    return null;
  }
}

// Parse serialized category text (JSON array or comma/semicolon-separated string).
// 解析序列化后的分类文本（支持 JSON 数组或逗号/分号分隔字符串）。
export function parseCategories(raw: string | null | undefined): string[] {
  if (!raw) {
    return [];
  }
  const trimmed = raw.trim();
  if (trimmed === "") {
    return [];
  }
  if (trimmed.startsWith("[")) {
    const parsed = parseJsonArray(trimmed);
    if (parsed) {
      return parsed;
    }
  }
  return trimmed
    .split(CATEGORY_DELIMITERS)
    .map((token) => token.trim())
    .filter((token) => token !== "");
}

// Collect unique sorted categories across a list of blog items.
// 汇总博客列表中的去重并排序后的全部分类。
export function collectCategories(items: ReadonlyArray<{ categories?: string | null }>): string[] {
  const seen = new Set<string>();
  for (const item of items) {
    for (const category of parseCategories(item.categories)) {
      seen.add(category);
    }
  }
  return Array.from(seen).sort((a, b) => a.localeCompare(b));
}

export type BlogLocale = "en" | "zh";

// Normalize locale string to supported blog display locales.
// 将语言标识规范化为博客支持的展示语言。
export function resolveBlogLocale(locale: string): BlogLocale {
  return locale === "zh" ? "zh" : "en";
}

// Format an ISO date string according to the active blog locale.
// 按当前博客语言格式化 ISO 日期字符串。
export function formatBlogDate(dateIso: string, locale: string): string {
  const resolved = resolveBlogLocale(locale);
  return new Intl.DateTimeFormat(resolved === "zh" ? "zh-CN" : "en-US", {
    year: "numeric",
    month: resolved === "zh" ? "long" : "short",
    day: "numeric",
  }).format(new Date(dateIso));
}
