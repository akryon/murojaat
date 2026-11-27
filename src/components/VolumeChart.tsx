"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function VolumeChart({ data, labels }: { data: { day: string; reports: number; resolved: number }[]; labels: { reports: string; resolved: string } }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} barGap={2} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
        <CartesianGrid vertical={false} stroke="#e8ecf1" />
        <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#66758c" }} tickLine={false} axisLine={false} interval={3} />
        <YAxis tick={{ fontSize: 11, fill: "#66758c" }} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip
          cursor={{ fill: "rgba(30,79,216,0.06)" }}
          contentStyle={{ borderRadius: 10, border: "1px solid #dce2ea", fontSize: 13 }}
        />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 13, color: "#3d4f6b" }} />
        <Bar dataKey="reports" name={labels.reports} fill="#1e4fd8" radius={[3, 3, 0, 0]} />
        <Bar dataKey="resolved" name={labels.resolved} fill="#0f8f9a" radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
