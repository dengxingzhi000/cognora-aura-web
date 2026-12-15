"use client";

import { Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DatasetQueryOrderBy } from "../types";

export interface OrderByOption {
  code: string;
  label: string;
}

interface QueryOrderByProps {
  fields: OrderByOption[];
  value: DatasetQueryOrderBy[];
  onChange: (orderBy: DatasetQueryOrderBy[]) => void;
  disabled?: boolean;
}

export default function QueryOrderBy({
  fields,
  value,
  onChange,
  disabled,
}: QueryOrderByProps) {
  const used = new Set(value.map((order) => order.field));
  const nextField = fields.find((field) => !used.has(field.code));

  const updateAt = (index: number, patch: Partial<DatasetQueryOrderBy>) => {
    onChange(
      value.map((order, current) =>
        current === index ? { ...order, ...patch } : order
      )
    );
  };

  const addOrder = () => {
    if (!nextField) return;
    onChange([...value, { field: nextField.code, direction: "DESC" }]);
  };

  if (fields.length === 0) {
    return (
      <p className="text-muted-foreground text-xs">
        先选择维度或指标，再设置排序。
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {value.length === 0 && (
        <p className="text-muted-foreground text-xs">
          未设置排序，默认按第一个维度升序。
        </p>
      )}

      {value.map((order, index) => (
        <div key={order.field + "-" + index} className="flex flex-wrap items-center gap-2">
          <div className="w-full sm:w-[240px]">
            <Select
              value={order.field}
              onValueChange={(code) => updateAt(index, { field: code })}
              disabled={disabled}
            >
              <SelectTrigger className="w-full" aria-label="排序字段">
                <SelectValue placeholder="选择字段" />
              </SelectTrigger>
              <SelectContent>
                {fields.map((field) => (
                  <SelectItem key={field.code} value={field.code}>
                    {field.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="w-full sm:w-[110px]">
            <Select
              value={order.direction}
              onValueChange={(direction) =>
                updateAt(index, { direction: direction as DatasetQueryOrderBy["direction"] })
              }
              disabled={disabled}
            >
              <SelectTrigger className="w-full" aria-label="排序方向">
                <SelectValue placeholder="方向" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ASC">升序</SelectItem>
                <SelectItem value="DESC">降序</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="删除排序条件"
            disabled={disabled}
            onClick={() => onChange(value.filter((_, current) => current !== index))}
          >
            <X />
          </Button>
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled || !nextField}
        onClick={addOrder}
      >
        <Plus />
        添加排序
      </Button>
    </div>
  );
}
