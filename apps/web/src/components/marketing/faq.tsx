import { Badge } from "@/components/ui/badge";
import { ChevronDown } from "@/lib/icons";
import { resolveMarketingLocale } from "@/lib/marketing/content";
import { getLocalizedFaqCopy } from "@/lib/marketing/faq";

// Accordion FAQ section using native <details> with exclusive group behavior.
// 基于原生 `<details>` 的常见问题手风琴区块，具备顺滑展开图标与焦点环提示。
export function Faq() {
  const locale = resolveMarketingLocale();
  const copy = getLocalizedFaqCopy(locale);

  return (
    <section
      className="border-t border-border/50 bg-muted/20 scroll-mt-20"
      id="faq"
    >
      <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 sm:py-24">
        <div className="mb-12 text-center">
          <Badge className="mb-3 font-mono text-xs" variant="secondary">
            {copy.eyebrow}
          </Badge>
          <h2 className="text-balance font-bold text-3xl tracking-tight sm:text-4xl">
            {copy.title}
          </h2>
          <p className="mt-3 text-pretty text-muted-foreground sm:text-base">{copy.subtitle}</p>
        </div>

        <div className="flex flex-col gap-3">
          {copy.entries.map((entry) => (
            <details
              className="group rounded-xl border border-border/70 bg-card/90 px-5 py-4 transition-colors hover:border-border open:border-border open:bg-card open:shadow-xs"
              key={entry.question}
              name="faq"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-sm font-medium text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-base [&::-webkit-details-marker]:hidden">
                <span>{entry.question}</span>
                <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted/60 text-muted-foreground transition-colors group-hover:text-foreground">
                  <ChevronDown
                    aria-hidden="true"
                    className="size-4 transition-transform duration-200 group-open:rotate-180"
                  />
                </span>
              </summary>
              <p className="mt-3 border-t border-border/50 pt-3 text-muted-foreground text-sm leading-relaxed">
                {entry.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
