"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import {
  CalendarDays,
  ClipboardList,
  UserMinus,
  Users,
  UserCheck,
} from "lucide-react";

import {
  LeaveUtilizationChart,
  MonthlyLeaveTrendChart,
} from "@/components/charts/leave-charts";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/shared/stat-card";
import {
  getAdminDashboard,
  type LeaveUtilizationItem,
  type MonthlyLeaveTrendItem,
} from "@/lib/dashboard";

export default function AdminDashboardPage() {
  const [adminStats, setAdminStats] = useState({
    totalEmployees: 0,
    activeEmployees: 0,
    onLeave: 0,
    pendingRequests: 0,
  });
  const [leaveUtilization, setLeaveUtilization] = useState<LeaveUtilizationItem[]>(
    []
  );
  const [monthlyLeaveTrend, setMonthlyLeaveTrend] = useState<MonthlyLeaveTrendItem[]>(
    []
  );

  useEffect(() => {
    let cancelled = false;

    async function fetchDashboard() {
      try {
        const data = await getAdminDashboard();
        if (!cancelled) {
          setAdminStats(data.stats);
          setLeaveUtilization(data.leaveUtilization);
          setMonthlyLeaveTrend(data.monthlyLeaveTrend);
        }
      } catch (error) {
        if (!cancelled) {
          const message =
            error instanceof Error
              ? error.message
              : "Failed to load admin dashboard";
          toast.error(message);
        }
      }
    }

    void fetchDashboard();

    return () => {
      cancelled = true;
    };
  }, []);

  const inactiveEmployees = Math.max(
    0,
    adminStats.totalEmployees - adminStats.activeEmployees
  );

  const activeRate = useMemo(() => {
    if (adminStats.totalEmployees <= 0) {
      return "No employees yet";
    }
    const rate = Math.round(
      (adminStats.activeEmployees / adminStats.totalEmployees) * 100
    );
    return `${rate}% active rate`;
  }, [adminStats.activeEmployees, adminStats.totalEmployees]);

  return (
    <div className="w-full min-w-0 space-y-6">
      <PageHeader
        title="Dashboard"
        description="Overview of your organization's leave management"
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
        <StatCard
          title="Total Employees"
          value={adminStats.totalEmployees}
          change={`${inactiveEmployees} inactive`}
          trend={inactiveEmployees > 0 ? "down" : "neutral"}
          icon={Users}
          href="/admin/employees"
        />
        <StatCard
          title="Active Employees"
          value={adminStats.activeEmployees}
          change={activeRate}
          trend="up"
          icon={UserCheck}
          href="/admin/employees"
        />
        <StatCard
          title="Inactive Employees"
          value={inactiveEmployees}
          change="Deactivated accounts"
          trend={inactiveEmployees > 0 ? "down" : "neutral"}
          icon={UserMinus}
          href="/admin/employees"
        />
        <StatCard
          title="Employees On Leave"
          value={adminStats.onLeave}
          change="Today"
          icon={CalendarDays}
          href="/admin/leave-requests"
        />
        <StatCard
          title="Pending Requests"
          value={adminStats.pendingRequests}
          change="Needs attention"
          trend="down"
          icon={ClipboardList}
          href="/admin/leave-requests"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2 xl:items-stretch">
        <div className="min-w-0 xl:min-h-[480px]">
          <LeaveUtilizationChart data={leaveUtilization} />
        </div>
        <div className="min-w-0 xl:min-h-[480px]">
          <MonthlyLeaveTrendChart data={monthlyLeaveTrend} />
        </div>
      </div>
    </div>
  );
}
