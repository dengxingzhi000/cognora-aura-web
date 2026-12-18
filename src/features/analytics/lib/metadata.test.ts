import { describe, expect, it } from "vitest";

import {
  buildDatasetInput,
  buildDimensionInput,
  buildFieldInput,
  buildMetricInput,
  requiresDimension,
  requiresMetric,
} from "./metadata";

describe("buildDatasetInput", () => {
  it("trims identifiers and drops blank optional fields", () => {
    expect(
      buildDatasetInput({
        datasetCode: "  sales_daily  ",
        datasetName: "  销售日报  ",
        datasetType: "WIDE_TABLE",
        sourceType: "CLICKHOUSE",
        sourceTable: "   ",
        description: "",
      }),
    ).toEqual({
      datasetCode: "sales_daily",
      datasetName: "销售日报",
      datasetType: "WIDE_TABLE",
      sourceType: "CLICKHOUSE",
      sourceTable: undefined,
      description: undefined,
      sourceConfig: undefined,
      remark: undefined,
      status: 1,
      enabled: true,
    });
  });
});

describe("buildMetricInput", () => {
  it("defaults visibility, status and ordering", () => {
    const input = buildMetricInput({
      metricCode: " gmv ",
      metricName: " 成交额 ",
      metricType: "BASE",
      dataType: "DECIMAL",
      aggFunc: "",
    });

    expect(input).toMatchObject({
      metricCode: "gmv",
      metricName: "成交额",
      aggFunc: undefined,
      visible: true,
      status: 1,
      sortOrder: 0,
    });
  });
});

describe("buildDimensionInput", () => {
  it("defaults hierarchy and requirement flags", () => {
    const input = buildDimensionInput({
      dimCode: "order_date",
      dimName: "下单日期",
      dimType: "TIME",
      dataType: "DATE",
      parentDimId: "",
    });

    expect(input).toMatchObject({
      parentDimId: undefined,
      hierarchyLevel: 1,
      isRequired: false,
      status: 1,
    });
  });
});

describe("buildFieldInput", () => {
  it("keeps only the reference that matches the field type", () => {
    expect(requiresMetric("METRIC")).toBe(true);
    expect(requiresDimension("METRIC")).toBe(false);

    const metricField = buildFieldInput(
      {
        datasetId: "ignored",
        fieldCode: " gmv ",
        fieldName: " 成交额 ",
        fieldType: "METRIC",
        dataType: "DECIMAL",
        metricId: "metric-1",
        dimensionId: "dimension-1",
      },
      "dataset-1",
    );

    expect(metricField).toMatchObject({
      datasetId: "dataset-1",
      fieldCode: "gmv",
      fieldName: "成交额",
      metricId: "metric-1",
      dimensionId: undefined,
      isHidden: false,
      isPartitionKey: false,
      isRequired: false,
      sortOrder: 0,
      status: 1,
    });
  });

  it("keeps the dimension reference for dimension fields", () => {
    const dimensionField = buildFieldInput(
      {
        datasetId: "ignored",
        fieldCode: "status",
        fieldName: "状态",
        fieldType: "DIMENSION",
        dataType: "VARCHAR",
        metricId: "metric-1",
        dimensionId: "dimension-1",
      },
      "dataset-2",
    );

    expect(dimensionField.metricId).toBeUndefined();
    expect(dimensionField.dimensionId).toBe("dimension-1");
  });

  it("drops both references for calculated fields", () => {
    const calculated = buildFieldInput(
      {
        datasetId: "ignored",
        fieldCode: "rate",
        fieldName: "转化率",
        fieldType: "CALCULATED",
        dataType: "DECIMAL",
        metricId: "metric-1",
        dimensionId: "dimension-1",
        expr: " gmv / visits ",
      },
      "dataset-3",
    );

    expect(calculated.metricId).toBeUndefined();
    expect(calculated.dimensionId).toBeUndefined();
    expect(calculated.expr).toBe("gmv / visits");
  });
});
