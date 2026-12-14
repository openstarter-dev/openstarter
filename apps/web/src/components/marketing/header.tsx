import { LanguageSwitcher } from "@/components/app/language-switcher";
import { Drawer } from "@/components/drawer";
import { ThemeToggleIcon } from "@/components/theme/theme-toggle-icon";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";
import { BRAND_NAME } from "@/lib/branding";
import { Layers, Menu, X } from "@/lib/icons";
import { getHeaderCopy, resolveMarketingLocale } from "@/lib/marketing/content";
import { Link } from "@tanstack/react-router";
import { useCallback, useState } from "react";

// Auth action buttons in the marketing navbar (reflects live session state).
// 营销导航栏右侧认证操作区，根据当前会话状态展示控制台或登录/注册入口。
function AuthCta({
  dashboardLabel,
  signInLabel,
  signUpLabel,
  onNavigate,
}: {
  dashboardLabel: string;
  signInLabel: string;
  signUpLabel: string;
  onNavigate?: () => void;
}) {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return <Skeleton className="h-9 w-36 rounded-md" />;
  }
  if (session) {
    return (
      <Button asChild size="sm">
        <Link onClick={onNavigate} to="/dashboard">
          {dashboardLabel}
        </Link>
      </Button>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <Button asChild size="sm" variant="ghost">
        <Link onClick={onNavigate} to="/login">
          {signInLabel}
        </Link>
      </Button>
      <Button asChild size="sm">
        <Link onClick={onNavigate} to="/login">
          {signUpLabel}
        </Link>
      </Button>
    </div>
  );
}

// Sticky translucent header shared across marketing, blog, and legal pages.
// 营销站与博客/协议页面复用的毛玻璃吸顶导航栏。
export function MarketingHeader() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const locale = resolveMarketingLocale();
  const copy = getHeaderCopy(locale);

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          className="group flex items-center gap-2.5 font-semibold tracking-tight transition-opacity hover:opacity-90"
          to="/"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs transition-transform duration-200 group-hover:scale-105">
            <Layers aria-hidden="true" className="size-4" />
          </span>
          <span>{BRAND_NAME}</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {copy.navLinks.map((link) => (
            <Link
              className="rounded-md px-3 py-1.5 font-medium text-muted-foreground text-sm transition-colors hover:bg-muted/70 hover:text-foreground"
              hash={link.hash}
              key={link.label}
              to={link.to}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-1.5 md:flex">
          <LanguageSwitcher />
          <ThemeToggleIcon />
          <div className="ml-1.5">
            <AuthCta
              dashboardLabel={copy.dashboard}
              signInLabel={copy.signIn}
              signUpLabel={copy.signUp}
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 md:hidden">
          <LanguageSwitcher />
          <ThemeToggleIcon />
          <Button
            aria-expanded={open}
            aria-label={copy.openMenu}
            onClick={() => setOpen(true)}
            size="icon"
            type="button"
            variant="ghost"
          >
            <Menu aria-hidden="true" />
          </Button>
        </div>
      </div>

      <Drawer className="gap-5 p-5" label={copy.menuTitle} onClose={close} open={open} side="right">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <span className="flex items-center gap-2 font-semibold">
            <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Layers aria-hidden="true" className="size-3.5" />
            </span>
            {BRAND_NAME}
          </span>
          <Button
            aria-label={copy.closeMenu}
            onClick={close}
            size="icon"
            type="button"
            variant="ghost"
          >
            <X aria-hidden="true" />
          </Button>
        </div>
        <nav className="flex flex-col gap-1">
          {copy.navLinks.map((link) => (
            <Link
              className="rounded-md px-3 py-2 font-medium text-muted-foreground text-sm transition-colors hover:bg-muted hover:text-foreground"
              hash={link.hash}
              key={link.label}
              onClick={close}
              to={link.to}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto border-t border-border/60 pt-4">
          <AuthCta
            dashboardLabel={copy.dashboard}
            onNavigate={close}
            signInLabel={copy.signIn}
            signUpLabel={copy.signUp}
          />
        </div>
      </Drawer>
    </header>
  );
}
