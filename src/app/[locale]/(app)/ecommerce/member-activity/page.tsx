"use client";

import { useState } from "react";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import type { BrowsingHistory, Favorite } from "@/lib/api/contracts/ecommerce";
import { mallCatalogApi } from "@/lib/api/services/ecommerce";
import CrudPanel, {
  type CrudColumn,
} from "@/features/ecommerce/components/crud-panel";
import { formatDateTime } from "@/features/ecommerce/lib/status";

const favoriteColumns: CrudColumn<Favorite>[] = [
  { key: "productId", header: "商品 ID", render: (row) => row.productId },
  {
    key: "userId",
    header: "用户 ID",
    render: (row) => (
      <span className="font-mono text-[11px]">{row.userId}</span>
    ),
  },
  {
    key: "createdAt",
    header: "收藏时间",
    render: (row) => formatDateTime(row.createdAt),
  },
];

const historyColumns: CrudColumn<BrowsingHistory>[] = [
  { key: "productId", header: "商品 ID", render: (row) => row.productId },
  { key: "categoryId", header: "类目 ID", render: (row) => row.categoryId ?? "—" },
  {
    key: "userId",
    header: "用户 ID",
    render: (row) => (
      <span className="font-mono text-[11px]">{row.userId}</span>
    ),
  },
  {
    key: "createdAt",
    header: "浏览时间",
    render: (row) => formatDateTime(row.createdAt),
  },
];

/**
 * 收藏与足迹只读页：数据由前台用户自助写入（同一商品只保留最新一条足迹），
 * 后台走 `/api/v1/mall/member-activity/**` 跨用户核对，不提供编辑入口。
 */
export default function MemberActivityPage() {
  const [userIdDraft, setUserIdDraft] = useState("");
  const [userId, setUserId] = useState("");

  const apply = () => setUserId(userIdDraft.trim());

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="电商配置"
        title="收藏与浏览足迹"
        description="按用户核对收藏商品与最近浏览；足迹对同一商品只保留最新一条。"
      />

      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          apply();
        }}
      >
        <Input
          className="h-8 w-72 text-xs"
          value={userIdDraft}
          onChange={(event) => setUserIdDraft(event.target.value)}
          placeholder="用户 ID（留空查看全部）"
        />
        <Button type="submit" size="sm" variant="outline">
          <Search />
          查询
        </Button>
        <span className="text-muted-foreground text-[11px]">
          当前用户：{userId || "全部"}
        </span>
      </form>

      <CrudPanel<Favorite>
        title="商品收藏"
        description="只读；收藏/取消收藏由前台用户操作。"
        queryKey="favorites"
        queryParams={{ userId }}
        load={(page, size) =>
          mallCatalogApi.memberActivity.favoritesPage({
            page,
            size,
            userId: userId || undefined,
          })
        }
        columns={favoriteColumns}
        rowKey={(row) => row.id}
        emptyHint="该用户没有收藏记录。"
      />

      <CrudPanel<BrowsingHistory>
        title="浏览足迹"
        description="只读；同一用户对同一商品只保留最新一条记录。"
        queryKey="browsing-history"
        queryParams={{ userId }}
        load={(page, size) =>
          mallCatalogApi.memberActivity.historyPage({
            page,
            size,
            userId: userId || undefined,
          })
        }
        columns={historyColumns}
        rowKey={(row) => row.id}
        emptyHint="该用户没有浏览记录。"
      />
    </div>
  );
}
