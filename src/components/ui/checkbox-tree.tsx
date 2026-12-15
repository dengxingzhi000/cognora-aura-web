"use client";

import * as React from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

export interface CheckboxTreeNode {
  key: string;
  title: React.ReactNode;
  children?: CheckboxTreeNode[];
  disabled?: boolean;
}

interface CheckboxTreeProps {
  nodes: CheckboxTreeNode[];
  checkedKeys: string[];
  onCheckedKeysChange: (keys: string[]) => void;
  defaultExpandAll?: boolean;
  emptyText?: string;
  className?: string;
}

function collectKeys(nodes: CheckboxTreeNode[], acc: string[] = []): string[] {
  for (const node of nodes) {
    acc.push(node.key);
    if (node.children?.length) collectKeys(node.children, acc);
  }
  return acc;
}

function collectDescendantKeys(node: CheckboxTreeNode, acc: string[] = []): string[] {
  for (const child of node.children ?? []) {
    acc.push(child.key);
    collectDescendantKeys(child, acc);
  }
  return acc;
}

function isFullyChecked(node: CheckboxTreeNode, checked: Set<string>): boolean {
  if (node.children?.length) {
    return node.children.every((child) => isFullyChecked(child, checked));
  }
  return checked.has(node.key);
}

function hasAnyChecked(node: CheckboxTreeNode, checked: Set<string>): boolean {
  if (checked.has(node.key)) return true;
  return node.children?.some((child) => hasAnyChecked(child, checked)) ?? false;
}

/**
 * Tri-state permission tree. Parents compute their own state from their
 * descendants, so a partially granted subtree renders indeterminate and a
 * parent toggle grants or revokes the whole branch.
 */
export function CheckboxTree({
  nodes,
  checkedKeys,
  onCheckedKeysChange,
  defaultExpandAll = true,
  emptyText = "暂无可选项",
  className,
}: CheckboxTreeProps) {
  const nodeMap = React.useMemo(() => {
    const map = new Map<string, CheckboxTreeNode>();
    const parents = new Map<string, string>();
    const visit = (list: CheckboxTreeNode[], parent?: string) => {
      for (const node of list) {
        map.set(node.key, node);
        if (parent) parents.set(node.key, parent);
        if (node.children?.length) visit(node.children, node.key);
      }
    };
    visit(nodes);
    return { map, parents };
  }, [nodes]);

  const branchKeys = React.useMemo(
    () =>
      collectKeys(nodes).filter((key) => {
        const node = nodeMap.map.get(key);
        return Boolean(node?.children?.length);
      }),
    [nodes, nodeMap]
  );

  const [collapsedKeys, setCollapsedKeys] = React.useState<Set<string>>(
    () => new Set(defaultExpandAll ? [] : branchKeys)
  );

  const checked = React.useMemo(() => new Set(checkedKeys), [checkedKeys]);

  const toggle = (node: CheckboxTreeNode, next: boolean) => {
    if (node.disabled) return;
    const updated = new Set(checked);
    const branch = [node.key, ...collectDescendantKeys(node)];
    for (const key of branch) {
      if (next) updated.add(key);
      else updated.delete(key);
    }

    let parentKey = nodeMap.parents.get(node.key);
    while (parentKey) {
      const parent = nodeMap.map.get(parentKey);
      if (parent?.children?.every((child) => isFullyChecked(child, updated))) {
        updated.add(parentKey);
      } else {
        updated.delete(parentKey);
      }
      parentKey = nodeMap.parents.get(parentKey);
    }

    onCheckedKeysChange([...updated]);
  };

  const toggleCollapsed = (key: string) => {
    setCollapsedKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  if (nodes.length === 0) {
    return <p className="text-muted-foreground py-4 text-sm">{emptyText}</p>;
  }

  const renderNodes = (list: CheckboxTreeNode[], depth: number): React.ReactNode => (
    <ul className="flex flex-col">
      {list.map((node) => {
        const hasChildren = Boolean(node.children?.length);
        const open = !collapsedKeys.has(node.key);
        const fully = isFullyChecked(node, checked);
        const partial = !fully && hasAnyChecked(node, checked);

        return (
          <li key={node.key}>
            <div
              className="hover:bg-sunken flex items-center gap-1.5 rounded-sm py-1 pr-2"
              style={{ paddingLeft: 4 + depth * 16 }}
            >
              {hasChildren ? (
                <button
                  type="button"
                  onClick={() => toggleCollapsed(node.key)}
                  aria-label={open ? "收起" : "展开"}
                  className="text-muted-foreground flex size-5 shrink-0 items-center justify-center rounded-sm hover:text-foreground"
                >
                  {open ? (
                    <ChevronDown className="size-3.5" />
                  ) : (
                    <ChevronRight className="size-3.5" />
                  )}
                </button>
              ) : (
                <span className="size-5 shrink-0" />
              )}
              <Checkbox
                checked={partial ? "indeterminate" : fully}
                disabled={node.disabled}
                onCheckedChange={(value) => toggle(node, value === true)}
                aria-label={typeof node.title === "string" ? node.title : node.key}
              />
              <span
                className={cn(
                  "min-w-0 flex-1 truncate text-sm",
                  node.disabled && "text-muted-foreground"
                )}
              >
                {node.title}
              </span>
            </div>
            {hasChildren && open && renderNodes(node.children!, depth + 1)}
          </li>
        );
      })}
    </ul>
  );

  return <div className={cn("max-h-72 overflow-y-auto pr-1", className)}>{renderNodes(nodes, 0)}</div>;
}
