"use client";

import { PageHeader } from "@/components/ui/page-header";
import DatasetManager from "@/features/analytics/components/dataset-manager";

export default function AnalyticsDatasetsPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="数据洞察"
        title="数据集管理"
        description="维护分析数据集与字段映射，查询引擎只读取这里登记的元数据"
      />
      <DatasetManager />
    </div>
  );
}
