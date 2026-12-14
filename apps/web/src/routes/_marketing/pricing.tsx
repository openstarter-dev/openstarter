import { PricingSection } from "@/components/marketing/pricing-section";
import { Badge } from "@/components/ui/badge";
import { resolveMarketingLocale } from "@/lib/marketing/content";
import { getLocalizedPricingCopy } from "@/lib/marketing/pricing";
import { buildPageHead } from "@/lib/page-head";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_marketing/pricing")({
  head: () =>
    buildPageHead({
      title: "Pricing",
      description: "Choose the plan that fits where you are today.",
      path: "/pricing",
    }),
  component: PricingPage,
});

function PricingPage() {
  const locale = resolveMarketingLocale();
  const copy = getLocalizedPricingCopy(locale);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-16 text-center sm:px-6">
      <Badge className="mb-3 font-mono text-xs" variant="secondary">
        {copy.eyebrow}
      </Badge>
      <h1 className="text-balance font-bold text-4xl tracking-tight sm:text-5xl">{copy.title}</h1>
      <p className="mx-auto mt-3 max-w-2xl text-pretty text-muted-foreground sm:text-base">
        {copy.subtitle}
      </p>
      <PricingSection showHeading={false} />
    </div>
  );
}
