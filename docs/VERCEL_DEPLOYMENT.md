# Vercel 部署配置

本文只描述前端仓库 `cognora-aura-web` 的 Vercel 配置。当前仓库**尚未连接 Vercel 项目**，CLI 也未登录；下面是连接前应先同步到仓库的配置与变量清单。

## 1. 已入库的配置

- `vercel.json`：framework=nextjs、`npm ci` + `npm run build`、输出目录 `.next`。不再额外声明 rewrites——所有 API 前缀由 `next.config.ts` 统一生成，避免两处漂移。
- `.env.example`：保留 localhost 默认值供本地开发，并追加 Vercel/生产变量说明。
- Node 版本：Vercel 项目需设为 **22.x**（`npm run typecheck` 使用 `@typescript/native`，Node 20 可能不兼容）。

## 2. 环境变量口径

`NEXT_PUBLIC_API_BASE_URL` 在 Vercel 上保持**空**：请求留在当前 origin，由 `next.config.ts` 的同源 rewrite 转发到网关。

`API_*_TARGET` 是**构建期**变量，会被编译进 standalone bundle。生产环境必须写成「网关地址 + 服务前缀」，例如：

```dotenv
API_ORDER_TARGET=https://api.example.com/scm-order
```

网关按前缀 `StripPrefix=1` 剥离后，服务实际收到 `/api/v1/...`。如果只填网关根地址，路由会丢失服务前缀，全部请求 404。

### 完整映射（25 项）

| 变量 | 网关前缀 | 变量 | 网关前缀 |
|---|---|---|---|
| `API_AUTH_TARGET` | `/auth` | `API_SYSTEM_TARGET` | `/system` |
| `API_PRODUCT_TARGET` | `/scm-product` | `API_INVENTORY_TARGET` | `/scm-inventory` |
| `API_ORDER_TARGET` | `/scm-order` | `API_WAREHOUSE_TARGET` | `/scm-warehouse` |
| `API_LOGISTICS_TARGET` | `/scm-logistics` | `API_SUPPLIER_TARGET` | `/scm-supplier` |
| `API_PURCHASE_TARGET` | `/scm-purchase` | `API_FINANCE_TARGET` | `/scm-finance` |
| `API_APPROVAL_TARGET` | `/scm-approval` | `API_AUDIT_TARGET` | `/scm-audit` |
| `API_NOTIFY_TARGET` | `/scm-notify` | `API_TENANT_TARGET` | `/scm-tenant` |
| `API_DOCUMENT_TARGET` | `/scm-document` | `API_FILE_TARGET` | `/scm-file` |
| `API_PLATFORM_AGENT_TARGET` | `/platform-agent` | `API_ANALYTICS_TARGET` | `/scm-analytics` |
| `API_MALL_TARGET` | `/scm-mall` | `API_MEMBER_TARGET` | `/scm-member` |
| `API_PROMOTION_TARGET` | `/scm-promotion` | `API_PAYMENT_TARGET` | `/scm-payment` |
| `API_ORDER_CENTER_TARGET` | `/scm-order-center` | `API_FULFILLMENT_TARGET` | `/scm-fulfillment` |
| `API_SEARCH_TARGET` | `/scm-search` | — | — |

公开变量（非密钥，可放 Vercel 的 public env）：

- `NEXT_PUBLIC_DEFAULT_TENANT_ID` / `NEXT_PUBLIC_DEFAULT_TENANT_CODE` / `NEXT_PUBLIC_DEFAULT_TENANT_NAME`
- 服务端兜底：`COGNORA_DEFAULT_TENANT_ID` / `COGNORA_DEFAULT_TENANT_CODE`（不要放 `NEXT_PUBLIC_*`）

直播实时化（Web Phase 3 合入后再加；当前分支没有 `liveApi`）：

- `NEXT_PUBLIC_LIVE_REALTIME=true`
- `NEXT_PUBLIC_LIVE_WS_BASE=wss://api.example.com`（直连网关，Next rewrite 不代理 WebSocket Upgrade）
- `API_LIVE_TARGET=https://api.example.com/ecom-live`

## 3. 连接项目与写入变量

```bash
vercel login
vercel link                      # 关联 dengxingzhi000/cognora-aura-web
vercel env pull .env.local       # 拉取现有变量，核对后再改

GATEWAY=https://api.example.com
for pair in \
  "AUTH auth" "SYSTEM system" "PRODUCT scm-product" "INVENTORY scm-inventory" \
  "ORDER scm-order" "WAREHOUSE scm-warehouse" "LOGISTICS scm-logistics" \
  "SUPPLIER scm-supplier" "PURCHASE scm-purchase" "FINANCE scm-finance" \
  "APPROVAL scm-approval" "AUDIT scm-audit" "NOTIFY scm-notify" \
  "TENANT scm-tenant" "DOCUMENT scm-document" "FILE scm-file" \
  "PLATFORM_AGENT platform-agent" "ANALYTICS scm-analytics" \
  "MALL scm-mall" "MEMBER scm-member" "PROMOTION scm-promotion" \
  "PAYMENT scm-payment" "ORDER_CENTER scm-order-center" \
  "FULFILLMENT scm-fulfillment" "SEARCH scm-search"; do
  set -- $pair
  printf '%s\n' "$GATEWAY/$2" | vercel env add "API_${1}_TARGET" production
done
```

Preview 环境重复执行时把 `production` 换成 `preview`，并指向 staging 网关。**改完变量必须重新部署**，因为 rewrite 在 `next build` 时固化。

## 4. 本地验收

```bash
npm ci
npm run typecheck
npm run lint
npm test
npm run build
vercel build          # 用 Vercel 环境模拟构建（可选）
```

## 5. 注意事项

- 不要把tenant UUID 当密钥；它随请求头 `X-Tenant-Id` 公开传输，但不要误放任何 `*_SECRET`。
- WebSocket 不走 Next rewrite；直播 Phase 3 上线后 `NEXT_PUBLIC_LIVE_WS_BASE` 必须指向网关的 ws/wss 地址。
- Vercel region 建议选东京（`hnd1`）以降低中国大陆到网关的往返延迟；如果网关也在国内，需自行评估。
- 本文件只描述配置流程，不代表已创建 Vercel 项目或已部署。
