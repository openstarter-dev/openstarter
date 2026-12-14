// Compact tech stack strip and 3-step developer workflow showcase.
// 精简技术栈徽章带与三步启动交付流程展示区。

import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getStackCopy, resolveMarketingLocale } from "@/lib/marketing/content";

export function StackShowcase() {
  const locale = resolveMarketingLocale();
  const copy = getStackCopy(locale);

  return (
    <section className="border-b border-border/50 bg-muted/25 scroll-mt-20" id="stack">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <Badge className="mb-3 font-mono text-xs" variant="secondary">
            {copy.eyebrow}
          </Badge>
          <h2 className="text-balance font-bold text-2xl tracking-tight sm:text-3xl">
            {copy.title}
          </h2>
          <p className="mt-3 text-muted-foreground text-sm sm:text-base">{copy.subtitle}</p>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
          {copy.badges.map((tech) => (
            <span
              className="rounded-full border border-border/70 bg-background px-3.5 py-1 font-medium text-muted-foreground text-xs shadow-2xs transition-colors hover:border-border hover:text-foreground"
              key={tech}
            >
              {tech}
            </span>
          ))}
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {copy.steps.map((item) => (
            <Card
              className="border-border/70 bg-card/80 transition-all duration-200 hover:-translate-y-0.5 hover:border-border hover:shadow-md"
              key={item.step}
            >
              <CardHeader className="gap-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-muted-foreground text-xs">
                    STEP {item.step}
                  </span>
                  <code className="rounded-md border border-border/60 bg-muted px-2 py-0.5 font-mono text-foreground text-xs">
                    {item.command}
                  </code>
                </div>
                <CardTitle className="text-base">{item.title}</CardTitle>
                <CardDescription className="leading-relaxed">{item.description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
