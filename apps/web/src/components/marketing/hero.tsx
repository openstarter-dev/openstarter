import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { ArrowRight, Check, Sparkles } from "@/lib/icons";
import { getHeroCopy, resolveMarketingLocale } from "@/lib/marketing/content";
import { Link } from "@tanstack/react-router";
import { HeroPreview } from "./hero-preview";

// Primary landing hero with radial spotlight, session-aware CTA, and interactive preview.
// 营销首页首屏区块，包含环境光背景、感知登录态的行动按钮及交互式架构预览。
export function Hero() {
  const { data: session } = authClient.useSession();
  const locale = resolveMarketingLocale();
  const copy = getHeroCopy(locale);

  const primaryTarget = session ? "/dashboard" : "/login";
  const primaryLabel = session ? copy.primaryCtaAuthed : copy.primaryCtaGuest;

  return (
    <section className="relative overflow-hidden border-b border-border/50">
      {/* Subtle atmospheric grid & spotlight backdrop / 轻量网格与径向光晕背景 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_75%_55%_at_50%_-10%,var(--muted),transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-[0.18] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_15%,#000_55%,transparent_100%)]"
      />

      <div className="mx-auto flex max-w-5xl flex-col items-center px-4 pt-16 pb-20 text-center sm:px-6 sm:pt-24 sm:pb-24">
        <Badge
          className="mb-6 gap-1.5 border-border/70 bg-background/80 px-3 py-1 font-mono text-muted-foreground text-xs shadow-2xs backdrop-blur-xs"
          variant="outline"
        >
          <Sparkles aria-hidden="true" className="size-3.5 text-foreground" />
          <span>{copy.badge}</span>
        </Badge>

        <h1 className="max-w-4xl text-balance font-bold text-4xl tracking-tight sm:text-5xl lg:text-6xl lg:leading-[1.08]">
          {copy.titlePrefix}
          <span className="bg-gradient-to-r from-foreground via-foreground/80 to-muted-foreground bg-clip-text text-transparent">
            {copy.titleHighlight}
          </span>
          {copy.titleSuffix}
        </h1>

        <p className="mt-5 max-w-2xl text-pretty text-base text-muted-foreground leading-relaxed sm:text-lg">
          {copy.subtitle}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild className="group shadow-sm" size="lg">
            <Link to={primaryTarget}>
              <span>{primaryLabel}</span>
              <ArrowRight
                aria-hidden="true"
                className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
              />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/pricing">{copy.secondaryCta}</Link>
          </Button>
        </div>

        <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-muted-foreground text-xs sm:text-sm">
          {copy.highlights.map((item) => (
            <li className="flex items-center gap-1.5" key={item}>
              <Check aria-hidden="true" className="size-3.5 shrink-0 text-foreground" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <HeroPreview copy={copy} />
      </div>
    </section>
  );
}
