"use client";

import { BarChart3, TrendingUp, Users } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface LeaveUtilizationItem {
  id?: string;
  type: string;
  used: number;
  total: number;
}

export interface MonthlyLeaveTrendItem {
  month: string;
  leaves: number;
  approved: number;
}

const UTILIZATION_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

const PIE_SLICE_LIMIT = 5;

function abbreviateMonth(month: string) {
  return month.slice(0, 3);
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function buildPieSlices(items: LeaveUtilizationItem[]) {
  const top = items.slice(0, PIE_SLICE_LIMIT);
  const rest = items.slice(PIE_SLICE_LIMIT);
  const othersTotal = rest.reduce((sum, item) => sum + item.total, 0);

  if (othersTotal > 0) {
    return [
      ...top,
      {
        id: "others",
        type: `Others (${rest.length})`,
        used: 0,
        total: othersTotal,
      },
    ];
  }

  return top;
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name?: string; value?: number; color?: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-lg border bg-popover px-3 py-2 shadow-md">
      <p className="mb-1.5 text-xs font-medium text-muted-foreground">{label}</p>
      <div className="space-y-1">
        {payload.map((entry, index) => (
          <div
            key={`${entry.name ?? "value"}-${index}`}
            className="flex items-center gap-2 text-sm"
          >
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-muted-foreground">{entry.name}:</span>
            <span className="font-semibold">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ChartLegend({
  payload,
}: {
  payload?: { value?: string; color?: string }[];
}) {
  if (!payload?.length) return null;

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-2">
      {payload.map((entry, index) => (
        <div
          key={`${entry.value ?? "legend"}-${index}`}
          className="flex items-center gap-2 text-xs text-muted-foreground"
        >
          <span
            className="size-2.5 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <span>{entry.value}</span>
        </div>
      ))}
    </div>
  );
}

export function LeaveUtilizationChart({
  data,
}: {
  data: LeaveUtilizationItem[];
}) {
  const sorted = [...data].sort((a, b) => b.total - a.total);
  const totalConsumed = sorted.reduce((sum, item) => sum + item.total, 0);
  const pieSlices = buildPieSlices(sorted);
  const chartData =
    totalConsumed > 0
      ? pieSlices.map((item) => ({
          ...item,
          share: Number(((item.total / totalConsumed) * 100).toFixed(1)),
        }))
      : [];

  return (
    <Card className="@container flex h-full min-w-0 flex-col overflow-hidden">
      <CardHeader className="border-b bg-muted/30 pb-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1">
            <CardTitle className="flex items-center gap-2 text-base">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Users className="size-4" />
              </span>
              Leave Utilization
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Consumed leave days by employee
            </p>
          </div>
          {sorted.length > 0 && (
            <div className="shrink-0 self-start rounded-xl border bg-linear-to-br from-primary/10 to-background px-3 py-2 text-right">
              <p className="text-xs font-medium text-muted-foreground">
                Total consumed
              </p>
              <p className="text-xl font-semibold text-primary">
                {totalConsumed}
                <span className="ml-1 text-sm font-normal text-muted-foreground">
                  days
                </span>
              </p>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex min-w-0 flex-1 flex-col pt-6">
        {sorted.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted">
              <Users className="size-5 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium">No utilization data</p>
            <p className="text-xs text-muted-foreground">
              Employee leave consumption will appear here
            </p>
          </div>
        ) : totalConsumed <= 0 ? (
          <p className="flex flex-1 items-center justify-center py-12 text-center text-sm text-muted-foreground">
            Leave data exists but no consumed leaves yet
          </p>
        ) : (
          <div className="flex min-w-0 flex-1 flex-col gap-6 @lg:flex-row @lg:items-stretch">
            <div className="flex shrink-0 flex-col items-center justify-center @lg:w-44 @xl:w-48">
              <div className="relative mx-auto aspect-square w-full max-w-36 @lg:max-w-40 @xl:max-w-44">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="total"
                      nameKey="type"
                      cx="50%"
                      cy="50%"
                      innerRadius="58%"
                      outerRadius="82%"
                      paddingAngle={chartData.length > 1 ? 3 : 0}
                      strokeWidth={0}
                    >
                      {chartData.map((item, index) => (
                        <Cell
                          key={item.id ?? `${item.type}-${index}`}
                          fill={UTILIZATION_COLORS[index % UTILIZATION_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload, label }) => (
                        <ChartTooltip
                          active={active}
                          label={String(
                            label ??
                              payload?.[0]?.payload?.type ??
                              payload?.[0]?.name ??
                              ""
                          )}
                          payload={payload?.map((p) => ({
                            name: "Days consumed",
                            value: p.value as number,
                            color: p.color,
                          }))}
                        />
                      )}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <p className="text-2xl font-semibold tracking-tight">
                    {sorted.length}
                  </p>
                  <p className="text-xs text-muted-foreground">employees</p>
                </div>
              </div>
              <p className="mt-2 text-center text-xs text-muted-foreground">
                Top {Math.min(PIE_SLICE_LIMIT, sorted.length)} contributors
                {sorted.length > PIE_SLICE_LIMIT ? " + others" : ""}
              </p>
            </div>

            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground">
                <span>Employee</span>
                <span>Days used</span>
              </div>
              <div className="max-h-64 min-h-0 flex-1 space-y-2 overflow-y-auto pr-1 @xl:max-h-80 [scrollbar-width:thin]">
                {sorted.map((item, index) => {
                  const share =
                    totalConsumed > 0
                      ? Number(((item.total / totalConsumed) * 100).toFixed(1))
                      : 0;
                  const color =
                    UTILIZATION_COLORS[index % UTILIZATION_COLORS.length];

                  return (
                    <div
                      key={item.id ?? `${item.type}-${index}`}
                      className="rounded-lg border bg-muted/15 px-3 py-2.5 transition-colors hover:bg-muted/30"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                          style={{ backgroundColor: color }}
                        >
                          {getInitials(item.type) || "?"}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-medium">
                              {item.type}
                            </p>
                            <span className="shrink-0 rounded-md bg-background px-2 py-0.5 text-xs font-semibold tabular-nums">
                              {item.total}
                              <span className="ml-0.5 font-normal text-muted-foreground">
                                d
                              </span>
                            </span>
                          </div>
                          <div className="mt-2 flex items-center gap-2">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                              <div
                                className="h-full rounded-full transition-all"
                                style={{
                                  width: `${share}%`,
                                  backgroundColor: color,
                                }}
                              />
                            </div>
                            <span className="w-10 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">
                              {share}%
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function MonthlyLeaveTrendChart({
  data,
}: {
  data: MonthlyLeaveTrendItem[];
}) {
  const chartData = data.map((item) => ({
    ...item,
    monthLabel: abbreviateMonth(item.month),
  }));

  const totalApplied = data.reduce((sum, item) => sum + item.leaves, 0);
  const totalApproved = data.reduce((sum, item) => sum + item.approved, 0);
  const peakMonth = [...data].sort((a, b) => b.leaves - a.leaves)[0];
  const approvalRate =
    totalApplied > 0 ? Math.round((totalApproved / totalApplied) * 100) : 0;
  const yMax = Math.max(
    ...data.map((item) => Math.max(item.leaves, item.approved)),
    1
  );

  return (
    <Card className="@container flex h-full min-w-0 flex-col overflow-hidden">
      <CardHeader className="border-b bg-muted/30 pb-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-1">
            <CardTitle className="flex items-center gap-2 text-base">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <TrendingUp className="size-4" />
              </span>
              Monthly Leave Trend
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Applied vs approved leaves across the year
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1 text-xs">
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: "var(--chart-1)" }}
              />
              Applied: <strong>{totalApplied}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1 text-xs">
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: "var(--chart-2)" }}
              />
              Approved: <strong>{totalApproved}</strong>
            </span>
            {totalApplied > 0 && (
              <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                {approvalRate}% approval rate
              </span>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex min-w-0 flex-1 flex-col pt-6">
        {chartData.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted">
              <BarChart3 className="size-5 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium">No trend data</p>
            <p className="text-xs text-muted-foreground">
              Monthly leave statistics will appear here
            </p>
          </div>
        ) : (
          <div className="flex flex-1 flex-col gap-4">
            {peakMonth && peakMonth.leaves > 0 && (
              <div className="rounded-lg border border-primary/20 bg-linear-to-r from-primary/5 to-transparent px-3 py-2 text-xs md:px-4 md:py-2.5 md:text-sm">
                <span className="text-muted-foreground">Peak month: </span>
                <span className="font-medium">{peakMonth.month}</span>
                <span className="text-muted-foreground">
                  {" "}
                  with {peakMonth.leaves} applied leave
                  {peakMonth.leaves === 1 ? "" : "s"}
                </span>
              </div>
            )}

            <div className="h-56 w-full min-w-0 md:h-64 xl:h-[280px]">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart
                  data={chartData}
                  margin={{ top: 12, right: 12, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="appliedGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="approvedGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    className="stroke-border/50"
                  />
                  <XAxis
                    dataKey="monthLabel"
                    tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={12}
                    tickMargin={8}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                    domain={[0, Math.ceil(yMax * 1.2)]}
                    width={32}
                  />
                  <Tooltip
                    content={({ active, payload, label }) => (
                      <ChartTooltip
                        active={active}
                        label={String(label)}
                        payload={payload?.map((p) => ({
                          name: typeof p.name === "string" ? p.name : String(p.name ?? ""),
                          value: p.value as number,
                          color: p.color,
                        }))}
                      />
                    )}
                  />
                  <Legend content={<ChartLegend />} />
                  <Area
                    type="monotone"
                    dataKey="leaves"
                    name="Applied"
                    stroke="var(--chart-1)"
                    strokeWidth={2.5}
                    fill="url(#appliedGradient)"
                    dot={{ r: 3, fill: "var(--chart-1)", strokeWidth: 0 }}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--background)" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="approved"
                    name="Approved"
                    stroke="var(--chart-2)"
                    strokeWidth={2.5}
                    fill="url(#approvedGradient)"
                    dot={{ r: 3, fill: "var(--chart-2)", strokeWidth: 0 }}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--background)" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function MonthlyUsageBarChart({
  data = [],
}: {
  data?: MonthlyLeaveTrendItem[];
}) {
  const chartData = data.map((item) => ({
    ...item,
    monthLabel: abbreviateMonth(item.month),
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Monthly Leave Usage</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[280px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={280}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/60" />
              <XAxis dataKey="monthLabel" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar
                dataKey="leaves"
                fill="var(--chart-1)"
                name="Leaves"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
