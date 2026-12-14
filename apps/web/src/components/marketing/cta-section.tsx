// Bottom conversion banner above the marketing footer.
// 位于页脚上方的收口行动号召区块，引导未登录访客或已登录用户进入下一步。

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { ArrowRight } from "@/lib/icons";
import { getCtaCopy, resolveMarketingLocale } from "@/lib/marketing/content";
import { Link } from "@tanstack/react-router";

export function CtaSection() {
  const { data: session } = authClient.useSession();
  const locale = resolveMarketingLocale();
  const copy = getCtaCopy(locale);

  const primaryTarget = session ? "/dashboard" : "/login";
  const primaryLabel = session ? copy.primaryAuthed : copy.primaryGuest;

  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-gradient-to-br from-muted/60 via-card to-background px-6 py-14 text-center shadow-sm sm:px-12 sm:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_0%,var(--muted),transparent_70%)]"
        />
        <Badge className="mb-4 font-mono text-xs" variant="secondary">
          {copy.eyebrow}
        </Badge>
        <h2 className="mx-auto max-w-2xl text-balance font-bold text-3xl tracking-tight sm:text-4xl">
          {copy.title}
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-pretty text-muted-foreground text-sm leading-relaxed sm:text-base">
          {copy.subtitle}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild className="group" size="lg">
            <Link to={primaryTarget}>
              <span>{primaryLabel}</span>
              <ArrowRight
                aria-hidden="true"
                className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
              />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/blog">{copy.secondary}</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
