"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { ArrowLeft, Heart, Radio, Send, ShoppingBag, Trophy } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toApiError } from "@/lib/api/envelope";
import { createRandomId } from "@/lib/api/request-id";
import type {
  LiveGift,
  LiveMessage,
  LiveTip,
} from "@/lib/api/contracts/ecommerce";
import { liveApi } from "@/lib/api/services/ecommerce";
import {
  formatAmount,
  liveMessageTypeMap,
  liveRoomStatusMap,
  liveTipStatusMap,
  textStatusMeta,
} from "@/features/ecommerce/lib/status";
import { cn } from "@/lib/utils";

const POLL_INTERVAL = 3000;
const MAX_KEPT_MESSAGES = 200;
const PAYMENT_CHANNELS = [
  { value: "ALIPAY", label: "支付宝" },
  { value: "WECHAT", label: "微信支付" },
];

function Panel({
  title,
  extra,
  children,
}: {
  title: string;
  extra?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border border-[var(--shop-rule)] bg-white">
      <div className="flex items-center justify-between border-b border-[var(--shop-rule)] px-4 py-3">
        <h2 className="shop-eyebrow">{title}</h2>
        {extra && <span className="shop-meta">{extra}</span>}
      </div>
      {children}
    </section>
  );
}

export default function ShopLiveRoom({ roomId }: { roomId: string }) {
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<LiveMessage[]>([]);
  const [viewers, setViewers] = useState<number | null>(null);
  const [likes, setLikes] = useState<number | null>(null);
  const [giftTarget, setGiftTarget] = useState<LiveGift | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [channel, setChannel] = useState("ALIPAY");
  const [tipMessage, setTipMessage] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState("");
  const [pendingTip, setPendingTip] = useState<LiveTip | null>(null);
  const lastMessageId = useRef<string | null>(null);

  const roomQuery = useQuery({
    queryKey: ["shop", "live", roomId],
    queryFn: () => liveApi.rooms.publicDetail(roomId),
    refetchInterval: 15000,
  });

  const catalogQuery = useQuery({
    queryKey: ["shop", "live", "gifts"],
    queryFn: () => liveApi.gifts.catalog(),
  });

  const rankQuery = useQuery({
    queryKey: ["shop", "live", roomId, "rank"],
    queryFn: () => liveApi.tips.rank(roomId),
    refetchInterval: 10000,
  });

  // 弹幕用游标轮询而不是长连接：房间只提供 REST 的增量消息接口。
  useEffect(() => {
    let cancelled = false;

    const pull = async () => {
      try {
        const batch = await liveApi.messages.list(roomId, {
          afterId: lastMessageId.current ?? undefined,
          limit: 50,
        });
        if (cancelled || batch.length === 0) return;
        lastMessageId.current = batch[batch.length - 1].id;
        setMessages((prev) => {
          const known = new Set(prev.map((item) => item.id));
          const merged = [...prev, ...batch.filter((item) => !known.has(item.id))];
          return merged.slice(-MAX_KEPT_MESSAGES);
        });
      } catch {
        // 轮询失败保留上一帧，不打断观看。
      }
    };

    void pull();
    const timer = window.setInterval(pull, POLL_INTERVAL);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [roomId]);

  useEffect(() => {
    let cancelled = false;
    liveApi.rooms
      .view(roomId)
      .then((count) => {
        if (!cancelled) setViewers(count);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [roomId]);

  const sendMessage = useMutation({
    mutationFn: (content: string) => liveApi.messages.post(roomId, { content }),
    onSuccess: (created) => {
      setDraft("");
      lastMessageId.current = created.id;
      setMessages((prev) =>
        prev.some((item) => item.id === created.id) ? prev : [...prev, created].slice(-MAX_KEPT_MESSAGES)
      );
    },
    onError: (error) => toast.error(toApiError(error).message),
  });

  const like = useMutation({
    mutationFn: () => liveApi.rooms.like(roomId),
    onSuccess: (count) => setLikes(count),
    onError: (error) => toast.error(toApiError(error).message),
  });

  const clickProduct = useMutation({
    mutationFn: (id: string) => liveApi.products.click(id),
    onError: () => undefined,
  });

  const createTip = useMutation({
    mutationFn: () =>
      liveApi.tips.create(roomId, {
        giftId: (giftTarget as LiveGift).id,
        quantity: Number(quantity),
        paymentChannel: channel,
        message: tipMessage.trim() || undefined,
        idempotencyKey,
      }),
    onSuccess: (tip) => {
      setGiftTarget(null);
      setPendingTip(tip);
      toast.success("打赏单已创建，请完成支付");
    },
    onError: (error) => toast.error(toApiError(error).message),
  });

  const tipStatusQuery = useQuery({
    queryKey: ["shop", "live", roomId, "tip", pendingTip?.tipNo],
    queryFn: () => liveApi.tips.byNo(pendingTip?.tipNo as string),
    enabled: Boolean(pendingTip?.tipNo),
    refetchInterval: (query) =>
      query.state.data && query.state.data.status !== "PENDING" ? false : POLL_INTERVAL,
  });

  const room = roomQuery.data?.room;
  const products = roomQuery.data?.products ?? [];
  const gifts = catalogQuery.data ?? [];
  const rank = rankQuery.data ?? [];
  const isLive = room?.status === "LIVE";
  const statusMeta = textStatusMeta(liveRoomStatusMap, room?.status);
  const overlay = useMemo(
    () => messages.filter((item) => item.type !== "SYSTEM").slice(-4),
    [messages]
  );

  const viewerCount = viewers ?? room?.viewerCount ?? 0;
  const likeCount = likes ?? room?.likeCount ?? 0;

  const openTip = (gift: LiveGift) => {
    setGiftTarget(gift);
    setQuantity("1");
    setChannel("ALIPAY");
    setTipMessage("");
    setIdempotencyKey(createRandomId());
  };

  const tipTotal = giftTarget ? Number(giftTarget.price ?? 0) * Number(quantity || "0") : 0;

  const refetchRank = rankQuery.refetch;

  // 支付状态由服务端回写，这里只在转成已支付时提示并刷新榜单；
  // 不进终态就不动本地状态，避免把仍在支付中的单子提前关掉。
  useEffect(() => {
    if (tipStatusQuery.data?.status !== "PAID") return;
    toast.success("打赏成功，感谢支持");
    void refetchRank();
  }, [tipStatusQuery.data, refetchRank]);

  if (roomQuery.isError) {
    return (
      <div className="rounded-2xl border border-[var(--shop-rule)] bg-white px-6 py-16 text-center">
        <p className="text-sm text-[var(--color-text-secondary)]">
          直播间不存在或已下线。
        </p>
        <Button asChild variant="outline" size="sm" className="mt-4">
          <Link href="/shop">返回商城</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="-ml-2 h-7 px-2 text-xs">
              <Link href="/shop">
                <ArrowLeft />
                商城首页
              </Link>
            </Button>
            <Badge variant={statusMeta.tone}>{statusMeta.label}</Badge>
            {room?.roomNo && (
              <span className="text-xs text-[var(--color-text-tertiary)]">
                房间 {room.roomNo}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-semibold tracking-[-0.01em]">
            {room?.title ?? "加载中…"}
          </h1>
          <p className="text-xs text-[var(--color-text-secondary)]">
            主播 {room?.anchorName ?? "—"} · {viewerCount.toLocaleString()} 人观看 · 峰值{" "}
            {(room?.peakViewerCount ?? 0).toLocaleString()} · 点赞 {likeCount.toLocaleString()}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={like.isPending || !isLive}
            onClick={() => like.mutate()}
          >
            <Heart />
            点赞 {likeCount.toLocaleString()}
          </Button>
          {room?.replayUrl && (
            <Button asChild size="sm" variant="outline">
              <a href={room.replayUrl} target="_blank" rel="noreferrer">
                看回放
              </a>
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-3">
          <div className="relative aspect-video overflow-hidden rounded-2xl border border-[var(--shop-rule)] bg-[#0d0d14]">
            {room?.coverUrl ? (
              <div
                className="absolute inset-0 bg-cover bg-center opacity-90"
                style={{ backgroundImage: "url(" + room.coverUrl + ")" }}
              />
            ) : (
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(124,58,237,0.45),transparent_60%),radial-gradient(circle_at_75%_75%,rgba(14,165,233,0.35),transparent_55%)]" />
            )}

            <div className="pointer-events-none absolute inset-0 flex flex-col gap-1.5 p-4 pt-16">
              {overlay.map((item) => (
                <div
                  key={item.id}
                  className="animate-in fade-in slide-in-from-right-4 max-w-[80%] self-start rounded-full bg-black/45 px-3 py-1 text-xs leading-5 text-white duration-500"
                >
                  <span className="text-white/60">{item.nickname ?? "观众"}：</span>
                  {item.content}
                </div>
              ))}
            </div>

            <div className="absolute top-4 left-4 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-xs text-white">
              <Radio className={cn("size-3", isLive ? "text-red-400" : "text-white/50")} />
              {isLive ? "直播中" : statusMeta.label} · {viewerCount.toLocaleString()} 人在看
            </div>

            {!isLive && (
              <div className="absolute inset-0 grid place-items-center bg-black/50">
                <p className="text-sm text-white/90">
                  {room ? "本场直播已结束，可查看回放或小黄车商品" : "正在进入直播间…"}
                </p>
              </div>
            )}
          </div>

          <Panel title="互动" extra={"最近 " + messages.length + " 条"}>
            <div className="max-h-64 space-y-2 overflow-y-auto px-4 py-3">
              {messages.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--color-text-tertiary)]">
                  还没有人说话，来第一条弹幕。
                </p>
              ) : (
                messages.map((item) => {
                  const meta = textStatusMeta(liveMessageTypeMap, item.type);
                  return (
                    <div key={item.id} className="flex items-start gap-2 text-xs leading-5">
                      <span className="text-[var(--color-text-tertiary)]">
                        {item.nickname ?? "观众"}
                      </span>
                      {item.type && item.type !== "CHAT" && (
                        <Badge variant={meta.tone} className="shrink-0 px-1.5 py-0 text-xs">
                          {meta.label}
                        </Badge>
                      )}
                      <span className="min-w-0 break-words">{item.content}</span>
                    </div>
                  );
                })
              )}
            </div>
            <form
              className="flex items-center gap-2 border-t border-[var(--shop-rule)] p-3"
              onSubmit={(event) => {
                event.preventDefault();
                const content = draft.trim();
                if (!content) return;
                sendMessage.mutate(content);
              }}
            >
              <Input
                value={draft}
                maxLength={200}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={isLive ? "说点什么…" : "直播已结束，无法发送弹幕"}
                disabled={!isLive}
              />
              <Button type="submit" disabled={!isLive || !draft.trim() || sendMessage.isPending}>
                <Send />
                发送
              </Button>
            </form>
          </Panel>
        </div>

        <aside className="space-y-3">
          <Panel title="小黄车" extra={products.length + " 件"}>
            <div className="max-h-72 space-y-2 overflow-y-auto p-3">
              {products.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--color-text-tertiary)]">
                  主播还没有上商品。
                </p>
              ) : (
                products.map((product) => (
                  <Link
                    key={product.id}
                    href={"/shop/product/" + (product.productId ?? "")}
                    className="flex items-center gap-2 rounded-xl border border-[var(--shop-rule)] p-2 transition-colors hover:bg-[var(--color-bg-sunken)]"
                    onClick={() => clickProduct.mutate(product.id)}
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary-text)]">
                      <ShoppingBag className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium">
                        {product.productName ?? "商品"}
                      </span>
                      <span className="block text-xs text-[var(--color-text-tertiary)]">
                        {formatAmount(product.price)} · 库存 {product.stock ?? 0}
                      </span>
                    </span>
                    {product.pinned && <Badge variant="success">讲解中</Badge>}
                  </Link>
                ))
              )}
            </div>
          </Panel>

          <Panel title="打赏榜" extra="前 10">
            <div className="space-y-1.5 p-3">
              {rank.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--color-text-tertiary)]">
                  还没有打赏，抢个榜首。
                </p>
              ) : (
                rank.map((item, index) => (
                  <div key={item.userId} className="flex items-center gap-2 text-xs">
                    <span className="w-4 text-[var(--color-text-tertiary)]">{index + 1}</span>
                    <Trophy className="size-3 text-[var(--color-warning)]" />
                    <span className="min-w-0 flex-1 truncate font-mono text-xs">
                      {item.userId}
                    </span>
                    <span className="font-medium">{formatAmount(item.totalAmount)}</span>
                  </div>
                ))
              )}
            </div>
          </Panel>

          <Panel title="送礼物" extra={isLive ? "待支付后到账" : "直播中才可打赏"}>
            <div className="grid grid-cols-3 gap-2 p-3">
              {gifts.length === 0 ? (
                <p className="col-span-3 py-4 text-center text-xs text-[var(--color-text-tertiary)]">
                  礼物目录为空。
                </p>
              ) : (
                gifts.map((gift) => (
                  <button
                    key={gift.id}
                    type="button"
                    disabled={!isLive}
                    onClick={() => openTip(gift)}
                    className="flex flex-col items-center gap-0.5 rounded-xl border border-[var(--shop-rule)] px-2 py-2 text-xs transition-colors hover:bg-[var(--color-bg-sunken)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="text-xs font-medium">{gift.name}</span>
                    <span className="text-[var(--color-primary-text)]">
                      {formatAmount(gift.price)}
                    </span>
                  </button>
                ))
              )}
            </div>
          </Panel>
        </aside>
      </div>

      <Dialog open={giftTarget !== null} onOpenChange={(open) => !open && setGiftTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>送出 {giftTarget?.name ?? "礼物"}</DialogTitle>
            <DialogDescription>
              单价 {formatAmount(giftTarget?.price)}，合计 {formatAmount(tipTotal)}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">数量（1–99）</Label>
              <Input
                type="number"
                min={1}
                max={99}
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">支付方式</Label>
              <Select value={channel} onValueChange={setChannel}>
                <SelectTrigger size="sm" className="w-full text-xs">
                  <SelectValue placeholder="选择支付方式" />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_CHANNELS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">祝福语（可选）</Label>
              <Textarea
                rows={2}
                maxLength={255}
                value={tipMessage}
                onChange={(event) => setTipMessage(event.target.value)}
                placeholder="说点什么给主播"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setGiftTarget(null)}>
              取消
            </Button>
            <Button
              disabled={createTip.isPending || Number(quantity) < 1 || Number(quantity) > 99}
              onClick={() => createTip.mutate()}
            >
              确认打赏 {formatAmount(tipTotal)}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={pendingTip !== null} onOpenChange={(open) => !open && setPendingTip(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>等待支付</DialogTitle>
            <DialogDescription>
              打赏单 {pendingTip?.tipNo} · 支付单 {pendingTip?.paymentNo ?? "—"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[var(--color-text-secondary)]">金额</span>
              <span className="font-semibold">{formatAmount(pendingTip?.amount)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--color-text-secondary)]">状态</span>
              <Badge variant={textStatusMeta(liveTipStatusMap, tipStatusQuery.data?.status ?? pendingTip?.status).tone}>
                {textStatusMeta(liveTipStatusMap, tipStatusQuery.data?.status ?? pendingTip?.status).label}
              </Badge>
            </div>
            <p className="pt-2 text-xs leading-5 text-[var(--color-text-tertiary)]">
              支付结果由支付服务回写，页面会自动刷新状态；关闭窗口不会取消这笔打赏。
            </p>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => void tipStatusQuery.refetch()}
              disabled={tipStatusQuery.isFetching}
            >
              刷新状态
            </Button>
            <Button onClick={() => setPendingTip(null)}>关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
