import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { TrendingDown, TrendingUp } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string | number;
  change?: string;
  trend?: "up" | "down" | "neutral";
  icon: LucideIcon;
  iconClassName?: string;
  href?: string;
}

export function StatCard({
  title,
  value,
  change,
  trend = "neutral",
  icon: Icon,
  iconClassName,
  href,
}: StatCardProps) {
  const TrendIcon = trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : null;

  const card = (
    <Card
      className={cn(
        href &&
          "transition-colors hover:border-primary/50 hover:bg-accent/40 focus-visible:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      )}
    >
      <CardContent className="flex items-start justify-between gap-3 pt-0 md:gap-4">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-medium text-muted-foreground md:text-sm">{title}</p>
          <p className="text-xl font-semibold tracking-tight md:text-2xl">{value}</p>
          {change && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              {TrendIcon && (
                <TrendIcon
                  className={cn(
                    "size-3.5",
                    trend === "up" && "text-emerald-500",
                    trend === "down" && "text-red-500"
                  )}
                />
              )}
              <span>{change}</span>
            </div>
          )}
        </div>
        <div
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary md:size-10",
            iconClassName
          )}
        >
          <Icon className="size-4 md:size-5" />
        </div>
      </CardContent>
    </Card>
  );

  if (href) {
    return (
      <Link
        href={href}
        aria-label={title}
        className="block rounded-xl focus-visible:outline-none"
      >
        {card}
      </Link>
    );
  }

  return card;
}
