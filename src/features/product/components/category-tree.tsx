'use client'

import { TableLoading } from '@/components/ui/table-shell'
import { EmptyState } from '@/components/ui/empty-state'
import { useState } from 'react'
import { ChevronDown, ChevronRight, Folder, Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useCategoryList } from '../hooks'
import type { Category } from '../types'

function CategoryNode({ node, depth }: { node: Category; depth: number }) {
  const [open, setOpen] = useState(true)
  const hasChildren = Boolean(node.children?.length)

  return (
    <li>
      <div
        className="hover:bg-sunken flex items-center gap-1.5 rounded-sm py-1 pr-2"
        style={{ paddingLeft: depth * 18 }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? '收起' : '展开'}
            className="text-muted-foreground flex size-5 items-center justify-center rounded-sm hover:text-foreground"
          >
            {open ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
          </button>
        ) : (
          <span className="size-5" />
        )}
        <Folder className="text-muted-foreground size-4 shrink-0" />
        <span className="text-sm">{node.name}</span>
      </div>
      {hasChildren && open && (
        <ul>
          {node.children!.map((child) => (
            <CategoryNode key={child.id} node={child} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  )
}

export default function CategoryTree() {
  const { data: categories, isLoading } = useCategoryList()

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>商品分类</CardTitle>
        <Button size="sm" variant="outline">
          <Plus />
          新建分类
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <TableLoading className="p-0" rows={4} />
        ) : (categories ?? []).length === 0 ? (
          <EmptyState compact title="暂无分类" />
        ) : (
          <ul>
            {(categories ?? []).map((category) => (
              <CategoryNode key={category.id} node={category} depth={0} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
