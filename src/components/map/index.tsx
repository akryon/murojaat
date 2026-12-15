"use client";

import dynamic from "next/dynamic";

export const CityMap = dynamic(() => import("./CityMap"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-surface-2" />,
});
export type { MapIssue, FlyTarget } from "./CityMap";
