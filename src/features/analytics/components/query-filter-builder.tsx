"use client";

import { Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TagsInput } from "@/components/ui/tags-input";
import {
  defaultFilterOperator,
  filterOperators,
  filterValueArity,
  isMultiValueOperator,
  type FilterOperator,
} from "../lib/query-state";
import type { DatasetFieldDefinition, DatasetQueryFilter } from "../types";

const OPERATOR_LABELS: Record<FilterOperator, string> = {
  EQ: "等于",
  NE: "不等于",
  GT: "大于",
  GTE: "大于等于",
  LT: "小于",
  LTE: "小于等于",
  IN: "属于",
  NOT_IN: "不属于",
  BETWEEN: "区间",
  LIKE: "包含",
  NOT_LIKE: "不包含",
  IS_NULL: "为空",
  IS_NOT_NULL: "不为空",
};

interface QueryFilterBuilderProps {
  fields: DatasetFieldDefinition[];
  value: DatasetQueryFilter[];
  onChange: (filters: DatasetQueryFilter[]) => void;
  disabled?: boolean;
}

export default function QueryFilterBuilder({
  fields,
  value,
  onChange,
  disabled,
}: QueryFilterBuilderProps) {
  const fieldMap = new Map(fields.map((field) => [field.fieldCode, field]));

  const updateAt = (index: number, patch: Partial<DatasetQueryFilter>) => {
    onChange(
      value.map((filter, current) =>
        current === index ? { ...filter, ...patch } : filter
      )
    );
  };

  const handleFieldChange = (index: number, code: string) => {
    updateAt(index, {
      field: code,
      operator: defaultFilterOperator(),
      values: [],
    });
  };

  const addFilter = () => {
    const first = fields[0];
    if (!first) return;
    onChange([
      ...value,
      { field: first.fieldCode, operator: defaultFilterOperator(), values: [] },
    ]);
  };

  if (fields.length === 0) {
    return (
      <p className="text-muted-foreground text-xs">
        当前数据集没有可筛选的维度字段。
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {value.length === 0 && (
        <p className="text-muted-foreground text-xs">
          未设置筛选条件，查询将覆盖数据集内全部记录。
        </p>
      )}

      {value.map((filter, index) => {
        const field = fieldMap.get(filter.field);
        const operators = filterOperators(field?.dataType);
        const arity = filterValueArity(filter.operator);

        return (
          <div
            key={filter.field + "-" + index}
            className="flex flex-wrap items-center gap-2"
          >
            <div className="w-full sm:w-[200px]">
              <Select
                value={filter.field || undefined}
                onValueChange={(code) => handleFieldChange(index, code)}
                disabled={disabled}
              >
                <SelectTrigger className="w-full" aria-label="筛选字段">
                  <SelectValue placeholder="选择字段" />
                </SelectTrigger>
                <SelectContent>
                  {fields.map((item) => (
                    <SelectItem key={item.fieldCode} value={item.fieldCode}>
                      {item.fieldName} ({item.fieldCode})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-full sm:w-[130px]">
              <Select
                value={filter.operator}
                onValueChange={(operator) =>
                  updateAt(index, { operator: operator as FilterOperator, values: [] })
                }
                disabled={disabled}
              >
                <SelectTrigger className="w-full" aria-label="筛选运算符">
                  <SelectValue placeholder="运算符" />
                </SelectTrigger>
                <SelectContent>
                  {operators.map((operator) => (
                    <SelectItem key={operator} value={operator}>
                      {OPERATOR_LABELS[operator]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="min-w-[180px] flex-1">
              {arity === 0 ? (
                <div className="text-muted-foreground flex h-9 items-center text-xs">
                  无需填写值
                </div>
              ) : arity === 2 ? (
                <div className="flex items-center gap-1.5">
                  <Input
                    value={filter.values[0] ?? ""}
                    onChange={(event) =>
                      updateAt(index, {
                        values: [event.target.value, filter.values[1] ?? ""],
                      })
                    }
                    placeholder="起始值"
                    disabled={disabled}
                  />
                  <span className="text-muted-foreground text-xs">至</span>
                  <Input
                    value={filter.values[1] ?? ""}
                    onChange={(event) =>
                      updateAt(index, {
                        values: [filter.values[0] ?? "", event.target.value],
                      })
                    }
                    placeholder="结束值"
                    disabled={disabled}
                  />
                </div>
              ) : isMultiValueOperator(filter.operator) ? (
                <TagsInput
                  value={filter.values}
                  onChange={(values) => updateAt(index, { values })}
                  placeholder="输入后回车，可填多个值"
                  disabled={disabled}
                  aria-label="筛选值"
                />
              ) : (
                <Input
                  value={filter.values[0] ?? ""}
                  onChange={(event) => updateAt(index, { values: [event.target.value] })}
                  placeholder="筛选值"
                  disabled={disabled}
                />
              )}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label="删除筛选条件"
              disabled={disabled}
              onClick={() => onChange(value.filter((_, current) => current !== index))}
            >
              <X />
            </Button>
          </div>
        );
      })}

      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled}
        onClick={addFilter}
      >
        <Plus />
        添加筛选条件
      </Button>
    </div>
  );
}
