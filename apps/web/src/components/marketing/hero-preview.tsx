// Interactive product architecture preview displayed below the hero CTAs.
// Hero 下方的交互式架构预览面板（支持切换 Tab 与一键复制启动命令）。

import { Badge } from "@/components/ui/badge";
import { Check, Copy, Terminal } from "@/lib/icons";
import type { HeroCopy, HeroPreviewTabId } from "@/lib/marketing/content";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { useState } from "react";
import { toast } from "sonner";

const COPY_FEEDBACK_MS = 1800;

function RpcPanel({ copy }: { copy: HeroCopy }) {
  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <div className="flex flex-col overflow-hidden rounded-lg border border-border/60 bg-muted/40 lg:col-span-3">
        <div className="flex items-center justify-between border-b border-border/60 px-3.5 py-2 font-mono text-muted-foreground text-xs">
          <span>{copy.rpcSnippetTitle}</span>
          <span className="rounded bg-background px-1.5 py-0.5 text-[11px]">TypeScript</span>
        </div>
        <pre className="overflow-x-auto p-4 text-left font-mono text-foreground/90 text-xs leading-relaxed sm:text-[13px]">
          <code>{copy.rpcSnippetLines.join("\n")}</code>
        </pre>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:col-span-2">
        {copy.rpcMetrics.map((metric) => (
          <div
            className="flex flex-col justify-between rounded-lg border border-border/60 bg-background/80 p-3.5 text-left transition-colors hover:border-border"
            key={metric.label}
          >
            <span className="text-muted-foreground text-xs">{metric.label}</span>
            <span className="mt-2 font-semibold text-lg tracking-tight sm:text-xl">
              {metric.value}
            </span>
            <span className="mt-1 text-muted-foreground text-[11px] leading-snug">
              {metric.hint}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AuthBillingPanel({ copy }: { copy: HeroCopy }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {copy.authModules.map((mod) => (
        <div
          className="flex flex-col justify-between rounded-lg border border-border/60 bg-background/80 p-4 text-left transition-colors hover:border-border"
          key={mod.name}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-sm">{mod.name}</span>
            <Badge className="text-[11px]" variant="secondary">
              {mod.status}
            </Badge>
          </div>
          <p className="mt-2.5 text-muted-foreground text-xs leading-relaxed">{mod.detail}</p>
        </div>
      ))}
    </div>
  );
}

function PlatformsPanel({ copy }: { copy: HeroCopy }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {copy.platformItems.map((platform) => (
        <div
          className="flex flex-col justify-between rounded-lg border border-border/60 bg-background/80 p-4 text-left transition-colors hover:border-border"
          key={platform.name}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-sm">{platform.name}</span>
            <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-muted-foreground text-[11px]">
              {platform.stack}
            </span>
          </div>
          <span className="mt-2.5 font-mono text-muted-foreground text-xs">
            {platform.endpoint}
          </span>
        </div>
      ))}
    </div>
  );
}

// Strategy lookup map to render active preview tab with flat control flow.
// 使用策略映射表按激活 Tab 渲染面板内容，保持低圈复杂度。
const PREVIEW_RENDERERS: Record<HeroPreviewTabId, (copy: HeroCopy) => ReactNode> = {
  rpc: (copy) => <RpcPanel copy={copy} />,
  auth: (copy) => <AuthBillingPanel copy={copy} />,
  platforms: (copy) => <PlatformsPanel copy={copy} />,
};

export function HeroPreview({ copy }: { copy: HeroCopy }) {
  const [activeTab, setActiveTab] = useState<HeroPreviewTabId>("rpc");
  const [copied, setCopied] = useState(false);
  const currentTab =
    copy.previewTabs.find((tab) => tab.id === activeTab) ?? copy.previewTabs[0];

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(copy.previewCommand);
      setCopied(true);
      toast.success(copy.previewCopiedToast);
      window.setTimeout(() => setCopied(false), COPY_FEEDBACK_MS);
    } catch {
      toast.error(copy.previewCommand);
    }
  };

  return (
    <div className="mt-10 w-full rounded-2xl border border-border/70 bg-gradient-to-b from-muted/50 via-muted/20 to-background p-2 shadow-lg dark:shadow-[0_0_40px_-15px_rgba(255,255,255,0.12)]">
      <div className="overflow-hidden rounded-xl border border-border/60 bg-card text-card-foreground">
        {/* Simulated window chrome / 仿真终端窗口顶栏 */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-muted/30 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5" aria-hidden="true">
              <span className="size-2.5 rounded-full bg-border" />
              <span className="size-2.5 rounded-full bg-border" />
              <span className="size-2.5 rounded-full bg-border" />
            </span>
            <span className="ml-2 hidden font-mono text-muted-foreground text-xs sm:inline">
              {currentTab?.path}
            </span>
          </div>

          <button
            className="inline-flex max-w-full items-center gap-2 rounded-md border border-border/60 bg-background/80 px-2.5 py-1 font-mono text-muted-foreground text-xs transition-colors hover:border-border hover:text-foreground"
            onClick={handleCopyCommand}
            type="button"
          >
            <Terminal aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="truncate">{copy.previewCommand}</span>
            {copied ? (
              <Check aria-hidden="true" className="size-3.5 shrink-0 text-emerald-500" />
            ) : (
              <Copy aria-hidden="true" className="size-3.5 shrink-0" />
            )}
          </button>
        </div>

        {/* Interactive architecture tabs / 可切换架构预览标签 */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-border/60 px-4 py-2">
          {copy.previewTabs.map((tab) => {
            const isActive = tab.id === activeTab;
            return (
              <button
                aria-pressed={isActive}
                className={cn(
                  "rounded-md px-3 py-1 font-medium text-xs transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                type="button"
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-4 sm:p-5">{PREVIEW_RENDERERS[activeTab](copy)}</div>
      </div>
    </div>
  );
}
