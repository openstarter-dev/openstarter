import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getFeaturesCopy, resolveMarketingLocale } from "@/lib/marketing/content";

// Six-card feature matrix highlighting full-stack capabilities.
// 六格核心能力矩阵，展示从认证、支付到边缘部署的完整开箱能力。
export function Features() {
  const locale = resolveMarketingLocale();
  const copy = getFeaturesCopy(locale);

  return (
    <section className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6 sm:py-24" id="features">
      <div className="mx-auto mb-12 max-w-2xl text-center">
        <Badge className="mb-3 font-mono text-xs" variant="secondary">
          {copy.eyebrow}
        </Badge>
        <h2 className="text-balance font-bold text-3xl tracking-tight sm:text-4xl">
          {copy.title}
        </h2>
        <p className="mt-3 text-pretty text-muted-foreground sm:text-base">{copy.subtitle}</p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {copy.items.map((feature) => {
          const Icon = feature.icon;
          return (
            <Card
              className="group border-border/70 bg-card/90 transition-all duration-200 hover:-translate-y-0.5 hover:border-border hover:shadow-md"
              key={feature.title}
            >
              <CardHeader className="gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex size-10 items-center justify-center rounded-lg border border-border/60 bg-muted/60 text-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <span className="rounded-full border border-border/60 bg-muted/40 px-2.5 py-0.5 font-mono text-muted-foreground text-[11px]">
                    {feature.tag}
                  </span>
                </div>
                <CardTitle className="pt-1 text-lg tracking-tight">{feature.title}</CardTitle>
                <CardDescription className="text-sm leading-relaxed">
                  {feature.description}
                </CardDescription>
              </CardHeader>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
