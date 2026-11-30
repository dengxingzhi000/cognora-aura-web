import type { Department } from "../types";

export interface DeptOption {
  value: string;
  label: string;
}

/** Flatten the dept tree into indented select options (Radix Select has no tree mode). */
export function flattenDeptOptions(
  depts: Department[],
  depth = 0
): DeptOption[] {
  return depts.flatMap((dept) => [
    {
      value: dept.id,
      label: `${"\u00A0\u00A0".repeat(depth)}${dept.name}`,
    },
    ...flattenDeptOptions(dept.children ?? [], depth + 1),
  ]);
}
