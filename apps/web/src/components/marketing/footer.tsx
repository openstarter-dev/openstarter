import { BRAND_NAME, COPYRIGHT_YEAR_START, SOCIAL_LINKS } from "@/lib/branding";
import { Github, Layers, MessageCircle, Twitter } from "@/lib/icons";
import { getFooterCopy, resolveMarketingLocale } from "@/lib/marketing/content";
import { Link } from "@tanstack/react-router";

function copyrightLabel(): string {
  const now = new Date().getFullYear();
  return now > COPYRIGHT_YEAR_START ? `${COPYRIGHT_YEAR_START}-${now}` : `${now}`;
}

// Marketing footer shared across landing, pricing, blog, and legal pages.
// 营销与博客/法律页面共享的四栏页脚组件。
export function MarketingFooter() {
  const locale = resolveMarketingLocale();
  const copy = getFooterCopy(locale);

  return (
    <footer className="border-t border-border/60 bg-muted/20">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="flex flex-col gap-3">
          <Link className="flex w-fit items-center gap-2 font-semibold tracking-tight" to="/">
            <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Layers aria-hidden="true" className="size-3.5" />
            </span>
            <span>{BRAND_NAME}</span>
          </Link>
          <p className="max-w-xs text-muted-foreground text-sm leading-relaxed">{copy.tagline}</p>
        </div>

        <div className="flex flex-col gap-2.5">
          <span className="font-semibold text-sm">{copy.productTitle}</span>
          {copy.productLinks.map((link) => (
            <Link
              className="w-fit text-muted-foreground text-sm transition-colors hover:text-foreground"
              hash={link.hash}
              key={link.label}
              to={link.to}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex flex-col gap-2.5">
          <span className="font-semibold text-sm">{copy.resourcesTitle}</span>
          {copy.resourceLinks.map((link) => (
            <Link
              className="w-fit text-muted-foreground text-sm transition-colors hover:text-foreground"
              key={link.label}
              to={link.to}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex flex-col gap-3">
          <span className="font-semibold text-sm">{copy.connectTitle}</span>
          <div className="flex items-center gap-2">
            <a
              aria-label="GitHub"
              className="flex size-9 items-center justify-center rounded-md border border-border/60 bg-background text-muted-foreground transition-colors hover:border-border hover:text-foreground"
              href={SOCIAL_LINKS.github}
              rel="noopener noreferrer"
              target="_blank"
            >
              <Github aria-hidden="true" className="size-4" />
            </a>
            <a
              aria-label="X"
              className="flex size-9 items-center justify-center rounded-md border border-border/60 bg-background text-muted-foreground transition-colors hover:border-border hover:text-foreground"
              href={SOCIAL_LINKS.x}
              rel="noopener noreferrer"
              target="_blank"
            >
              <Twitter aria-hidden="true" className="size-4" />
            </a>
            <a
              aria-label="Discord"
              className="flex size-9 items-center justify-center rounded-md border border-border/60 bg-background text-muted-foreground transition-colors hover:border-border hover:text-foreground"
              href={SOCIAL_LINKS.discord}
              rel="noopener noreferrer"
              target="_blank"
            >
              <MessageCircle aria-hidden="true" className="size-4" />
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-border/60 px-4 py-6 text-center text-muted-foreground text-xs">
        © {copyrightLabel()} {BRAND_NAME}. {copy.rights}
      </div>
    </footer>
  );
}
