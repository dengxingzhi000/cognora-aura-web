"use client";

import { PageHeader } from "@/components/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import DimensionManager from "@/features/analytics/components/dimension-manager";
import MetricManager from "@/features/analytics/components/metric-manager";

export default function AnalyticsCatalogPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="数据洞察"
        title="指标与维度"
        description="维护语义层定义，数据集字段通过这里绑定指标与维度"
      />
      <Tabs defaultValue="metrics">
        <TabsList>
          <TabsTrigger value="metrics">指标</TabsTrigger>
          <TabsTrigger value="dimensions">维度</TabsTrigger>
        </TabsList>
        <TabsContent value="metrics" className="mt-4">
          <MetricManager />
        </TabsContent>
        <TabsContent value="dimensions" className="mt-4">
          <DimensionManager />
        </TabsContent>
      </Tabs>
    </div>
  );
}
