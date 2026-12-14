import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
import { Check, Loader2 } from "@/lib/icons";
import { resolveMarketingLocale } from "@/lib/marketing/content";
import {
  getLocalizedPricingCopy,
  type PricingCheckout,
  type PricingTier,
} from "@/lib/marketing/pricing";
import { cn } from "@/lib/utils";
import { checkout } from "@/modules/checkout/lib/api";
import { useMutation } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, useState } from "react";
import { toast } from "sonner";

import type { WechatQr } from "./wechat-qr-overlay";

const WechatQrOverlay = lazy(() =>
  import("./wechat-qr-overlay").then((m) => ({ default: m.WechatQrOverlay })),
);

function PriceDisplay({
  price,
  freeLabel,
  customLabel,
  perMonthSuffix,
}: {
  price: number | "custom";
  freeLabel: string;
  customLabel: string;
  perMonthSuffix: string;
}) {
  if (price === "custom") {
    return <span className="font-bold text-3xl tracking-tight">{customLabel}</span>;
  }
  if (price === 0) {
    return <span className="font-bold text-3xl tracking-tight">{freeLabel}</span>;
  }
  return (
    <div className="flex items-baseline gap-1.5">
      <span className="font-bold text-4xl tracking-tight">${price}</span>
      <span className="text-muted-foreground text-sm">{perMonthSuffix}</span>
    </div>
  );
}

function TierCard({
  tier,
  popularBadge,
  freeLabel,
  customLabel,
  perMonthSuffix,
  processingLabel,
  isPending,
  isProcessingThisTier,
  onCheckout,
}: {
  tier: PricingTier;
  popularBadge: string;
  freeLabel: string;
  customLabel: string;
  perMonthSuffix: string;
  processingLabel: string;
  isPending: boolean;
  isProcessingThisTier: boolean;
  onCheckout: (tierId: PricingTier["id"], checkout: PricingCheckout) => void;
}) {
  const Icon = tier.icon;
  const { cta } = tier;

  return (
    <Card
      className={cn(
        "relative flex flex-col border-border/70 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md",
        tier.highlight && "border-primary/40 shadow-md ring-2 ring-primary/80",
      )}
    >
      <CardHeader className="gap-3">
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "flex size-9 items-center justify-center rounded-lg border border-border/60",
              tier.highlight ? "bg-primary text-primary-foreground" : "bg-muted/60 text-foreground",
            )}
          >
            <Icon aria-hidden="true" className="size-4" />
          </span>
          {tier.highlight ? <Badge>{popularBadge}</Badge> : null}
        </div>
        <CardTitle className="pt-1 text-xl tracking-tight">{tier.name}</CardTitle>
        <CardDescription className="min-h-10 text-sm leading-relaxed">
          {tier.description}
        </CardDescription>
        <div className="pt-2">
          <PriceDisplay
            customLabel={customLabel}
            freeLabel={freeLabel}
            perMonthSuffix={perMonthSuffix}
            price={tier.priceMonthly}
          />
        </div>
      </CardHeader>

      <CardContent className="flex-1">
        <ul className="flex flex-col gap-2.5 border-t border-border/60 pt-5 text-sm">
          {tier.features.map((feature) => (
            <li className="flex items-start gap-2.5" key={feature}>
              <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Check aria-hidden="true" className="size-3" />
              </span>
              <span className="text-foreground/90">{feature}</span>
            </li>
          ))}
        </ul>
      </CardContent>

      <CardFooter className="pt-2">
        {cta.kind === "link" ? (
          <Button asChild className="w-full" variant={tier.highlight ? "default" : "outline"}>
            <Link to={cta.to}>{cta.label}</Link>
          </Button>
        ) : (
          <Button
            className="w-full"
            disabled={isPending}
            onClick={() => onCheckout(tier.id, cta.checkout)}
            type="button"
            variant={tier.highlight ? "default" : "outline"}
          >
            {isProcessingThisTier ? (
              <>
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                <span>{processingLabel}</span>
              </>
            ) : (
              cta.label
            )}
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}

// Pricing tiers section with optional heading (hidden on standalone /pricing route).
// 定价方案展示区块；支持隐藏内置标题以兼容独立 /pricing 页面页头。
export function PricingSection({ showHeading = true }: { showHeading?: boolean }) {
  const navigate = useNavigate();
  const { data: session } = authClient.useSession();
  const [wechatQr, setWechatQr] = useState<WechatQr | null>(null);
  const [pendingTierId, setPendingTierId] = useState<PricingTier["id"] | null>(null);

  const locale = resolveMarketingLocale();
  const copy = getLocalizedPricingCopy(locale);

  const checkoutMutation = useMutation({
    ...checkout.mutations.create(),
    onSettled: () => {
      setPendingTierId(null);
    },
    onSuccess: (data) => {
      if (data.qrData?.codeUrl) {
        if (!data.orderNo) {
          toast.error(copy.checkoutErrorMissingOrder);
          return;
        }
        setWechatQr({
          amount: data.qrData.amount,
          codeUrl: data.qrData.codeUrl,
          orderNo: data.orderNo,
        });
        return;
      }
      if (data.checkoutUrl) {
        window.location.assign(data.checkoutUrl);
        return;
      }
      toast.error(copy.checkoutErrorGeneric);
    },
  });

  function handleCheckout(tierId: PricingTier["id"], input: PricingCheckout) {
    if (!session?.user) {
      navigate({ to: "/login" });
      return;
    }
    setPendingTierId(tierId);
    checkoutMutation.mutate(input);
  }

  return (
    <section
      className={cn(
        "mx-auto max-w-6xl scroll-mt-20 px-4 sm:px-6",
        showHeading ? "border-t border-border/50 py-20 sm:py-24" : "pt-10 pb-20",
      )}
      id="pricing"
    >
      {showHeading ? (
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <Badge className="mb-3 font-mono text-xs" variant="secondary">
            {copy.eyebrow}
          </Badge>
          <h2 className="text-balance font-bold text-3xl tracking-tight sm:text-4xl">
            {copy.title}
          </h2>
          <p className="mt-3 text-pretty text-muted-foreground sm:text-base">{copy.subtitle}</p>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        {copy.tiers.map((tier) => (
          <TierCard
            customLabel={copy.customLabel}
            freeLabel={copy.freeLabel}
            isPending={checkoutMutation.isPending}
            isProcessingThisTier={checkoutMutation.isPending && pendingTierId === tier.id}
            key={tier.id}
            onCheckout={handleCheckout}
            perMonthSuffix={copy.perMonthSuffix}
            popularBadge={copy.popularBadge}
            processingLabel={copy.processingLabel}
            tier={tier}
          />
        ))}
      </div>

      {wechatQr ? (
        <Suspense fallback={null}>
          <WechatQrOverlay onClose={() => setWechatQr(null)} qr={wechatQr} />
        </Suspense>
      ) : null}
    </section>
  );
}
