"use client";

import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import AnalyticsWorkbench from "@/features/analytics/components/analytics-workbench";

export default function AnalyticsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <AnalyticsWorkbench />
    </Suspense>
  );
}
