"use client";

import { FEATURES } from "@/lib/features";
import { ComingSoonPage } from "@/components/coming-soon";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { TrendingUp, PieChart } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/page-header";
import { SectionHeader } from "@/components/home/section-header";
import { signupsByWeek, platformCategoryBreakdown } from "@/lib/mock-data";

function AdminAnalyticsPageContent() {
  return (
    <AdminShell>
      <PageHeader title="Platform Analytics" subtitle="Last 6 weeks" />

      <div className="flex flex-col gap-6 p-4 lg:p-6">
        <section className="rounded-2xl border border-line bg-surface p-5">
          <SectionHeader icon={TrendingUp} title="Signups" subtitle="Students vs. Businesses, by week" />
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={signupsByWeek} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6E9E4" />
                <XAxis dataKey="week" tick={{ fontSize: 12, fill: "#8B968F" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: "#8B968F" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, borderColor: "#E6E9E4", fontSize: 13 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="students" name="Students" stroke="#1F5D3C" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="businesses" name="Businesses" stroke="#C98A3A" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-surface p-5">
          <SectionHeader icon={PieChart} title="Marketplace Categories" subtitle="Active listings by category" />
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={platformCategoryBreakdown} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6E9E4" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 12, fill: "#8B968F" }} axisLine={false} tickLine={false} />
                <YAxis
                  dataKey="category"
                  type="category"
                  width={110}
                  tick={{ fontSize: 12, fill: "#8B968F" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={{ borderRadius: 12, borderColor: "#E6E9E4", fontSize: 13 }} />
                <Bar dataKey="count" fill="#1F5D3C" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </AdminShell>
  );
}

export default function AdminAnalyticsPage() {
  if (!FEATURES.adminAnalytics) {
    return (
      <ComingSoonPage
        shell={AdminShell}
        title="Analytics"
        message="Analytics will switch on once there is real usage data to measure." backHref="/admin" backLabel="Back to dashboard"
      />
    );
  }
  return <AdminAnalyticsPageContent />;
}
