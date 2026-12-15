"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function VolumeChart({
  data,
  labels,
}: {
  data: { day: string; reports: number; resolved: number }[];
  labels: { reports: string; resolved: string };
}) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} barGap={2} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
        <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 3" />
        <XAxis dataKey="day" tick={{ fontSize: 11, fill: "var(--muted)" }} tickLine={false} axisLine={false} interval={3} />
        <YAxis tick={{ fontSize: 11, fill: "var(--muted)" }} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip
          cursor={{ fill: "color-mix(in srgb, var(--accent) 8%, transparent)" }}
          contentStyle={{
            borderRadius: 10,
            border: "1px solid var(--line)",
            backgroundColor: "var(--surface)",
            color: "var(--ink)",
            fontSize: 13,
          }}
          labelStyle={{ color: "var(--ink)", fontWeight: 600 }}
          itemStyle={{ color: "var(--ink-2)" }}
        />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 13, color: "var(--muted)" }} />
        <Bar dataKey="reports" name={labels.reports} fill="#0284c7" radius={[3, 3, 0, 0]} />
        <Bar dataKey="resolved" name={labels.resolved} fill="var(--accent)" radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
