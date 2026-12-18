import {
  BadgeCheck,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Building2,
  ClipboardCheck,
  CloudUpload,
  FileText,
  FolderOpen,
  Gift,
  Globe,
  Inbox,
  LayoutDashboard,
  Package,
  Search,
  ServerCog,
  Settings,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Store,
  Truck,
  User,
  Users,
  Video,
  Wallet,
} from 'lucide-react'

export interface AppMenuItem {
  key: string
  label: string
  /** Native hover title; keeps truncated labels readable in the narrow sidebar. */
  title?: string
  icon?: React.ReactNode
  children?: AppMenuItem[]
  /**
   * 后端 sys_permission 里的 menu:* 权限码（任一命中即展示）。
   * 缺省表示登录即可见——用于后端菜单目录还没登记该路由的场景，
   * 避免前端先藏起来造成"有权限但看不到入口"。
   */
  permissions?: string[]
}

function getItem(
  label: string,
  key: string,
  icon?: React.ReactNode,
  children?: AppMenuItem[],
  permissions?: string[]
): AppMenuItem {
  return { key, label, title: label, icon, children, permissions }
}

export const appMenuItems: AppMenuItem[] = [
  getItem('仪表盘', '/dashboard', <LayoutDashboard />, undefined, ['menu:dashboard']),
  getItem('数据分析', 'group-analytics', <BarChart3 />, [
    getItem('分析查询', '/analytics', undefined, undefined, ['menu:analytics']),
    getItem('数据集管理', '/analytics/datasets', undefined, undefined, ['menu:analytics']),
    getItem('指标与维度', '/analytics/catalog', undefined, undefined, ['menu:analytics']),
  ], ['menu:analytics']),
  getItem('商品管理', 'group-product', <Store />, [
    getItem('商品列表', '/product', undefined, undefined, ['menu:product:list']),
    getItem('商品分类', '/product/category', undefined, undefined, ['menu:product:category']),
    getItem('品牌管理', '/product/brand', undefined, undefined, ['menu:product:brand']),
    getItem('SKU 管理', '/product/sku', undefined, undefined, ['menu:product:sku']),
    getItem('属性模板', '/product/attribute-template', undefined, undefined, ['menu:product:attribute']),
  ], ['menu:product']),
  getItem('订单管理', 'group-order', <ShoppingCart />, [
    getItem('订单列表', '/order', undefined, undefined, ['menu:order:list']),
    getItem('退款管理', '/order/refund', undefined, undefined, ['menu:order:refund']),
    getItem('支付管理', '/order/payment', undefined, undefined, ['menu:order:payment']),
  ], ['menu:order']),
  getItem('库存管理', 'group-inventory', <Inbox />, [
    getItem('库存列表', '/inventory', undefined, undefined, ['menu:inventory:list']),
    getItem('预占管理', '/inventory/reservations'),
    getItem('库存流水', '/inventory/movements'),
    getItem('库存预警', '/inventory/alerts', undefined, undefined, ['menu:inventory:alerts']),
    getItem('效期看板', '/inventory/batches'),
    getItem('智能补货', '/inventory/replenishment'),
  ], ['menu:inventory']),
  getItem('仓库管理', 'group-warehouse', <Building2 />, [
    getItem('仓库列表', '/warehouse', undefined, undefined, ['menu:warehouse:list']),
    getItem('入库管理', '/warehouse/inbound', undefined, undefined, ['menu:warehouse:inbound']),
    getItem('出库管理', '/warehouse/outbound', undefined, undefined, ['menu:warehouse:outbound']),
    getItem('拣货波次', '/warehouse/wave-picking', undefined, undefined, ['menu:warehouse:wave']),
  ], ['menu:warehouse']),
  getItem('采购管理', 'group-purchase', <FileText />, [
    getItem('采购申请', '/purchase/request'),
    getItem('采购订单', '/purchase', undefined, undefined, ['menu:purchase:list']),
    getItem('询价管理', '/purchase/rfq', undefined, undefined, ['menu:purchase:rfq']),
    getItem('报价管理', '/purchase/quotation', undefined, undefined, ['menu:purchase:quotation']),
  ], ['menu:purchase']),
  getItem('供应商管理', 'group-supplier', <Users />, [
    getItem('供应商列表', '/supplier'),
    getItem('准入审核', '/supplier/audit'),
    getItem('分类字典', '/supplier/category'),
  ]),
  getItem('物流管理', 'group-logistics', <Truck />, [
    getItem('运单管理', '/logistics', undefined, undefined, ['menu:logistics:list']),
    getItem('运费对账', '/logistics/reconciliation'),
    getItem('物流跟踪', '/logistics/tracking', undefined, undefined, ['menu:logistics:tracking']),
    getItem('承运商管理', '/logistics/carrier', undefined, undefined, ['menu:logistics:carrier']),
  ], ['menu:logistics']),
  getItem('财务管理', '/finance', <BookOpen />, [
    getItem('结算管理', '/finance/settlement', undefined, undefined, ['menu:finance:settlement']),
    getItem('发票管理', '/finance/invoice', undefined, undefined, ['menu:finance:invoice']),
    getItem('对账管理', '/finance/reconciliation', undefined, undefined, ['menu:finance:reconciliation']),
  ], ['menu:finance']),
  getItem('文档中心', '/document', <FolderOpen />, undefined, ['menu:document']),
  getItem('文件中心', '/file', <CloudUpload />, undefined, ['menu:file']),
  getItem('租户管理', 'group-tenant', <Globe />, [
    getItem('租户列表', '/tenant', undefined, undefined, ['menu:tenant:list']),
    getItem('套餐管理', '/tenant/package', undefined, undefined, ['menu:tenant:package']),
  ], ['menu:tenant']),
  getItem('系统管理', 'group-system', <Settings />, [
    getItem('用户管理', '/system/user', <User />, undefined, ['menu:system:user']),
    getItem('角色管理', '/system/role', <ShieldCheck />, undefined, ['menu:system:role']),
    getItem('权限管理', '/system/permission', undefined, undefined, ['menu:system:permission']),
    getItem('部门管理', '/system/dept', undefined, undefined, ['menu:system:dept']),
    getItem('字典管理', '/system/dictionary', undefined, undefined, ['menu:system:dictionary']),
    getItem('状态字典', '/system/status', undefined, undefined, ['menu:system:status']),
    getItem('决策矩阵', '/system/decision', undefined, undefined, ['menu:system:decision']),
  ], ['menu:system']),
  getItem('通知管理', '/notification', <Bell />, undefined, ['menu:notification']),
  getItem('审批中心', '/approval', <ClipboardCheck />, undefined, ['menu:approval']),
  getItem('审计日志', '/audit', <BadgeCheck />, undefined, ['menu:audit']),
  getItem('AI Agent', '/platform-agent', <Bot />),
  getItem('运维控制台', '/ops', <ServerCog />, undefined, ['menu:ops']),
  getItem('电商中心', 'group-ecommerce', <ShoppingBag />, [
    getItem('会员管理', '/ecommerce/members'),
    getItem('优惠券', '/ecommerce/coupons', <Gift />),
    getItem('秒杀活动', '/ecommerce/flash-sales'),
    getItem('拼团活动', '/ecommerce/group-buys'),
    getItem('支付单', '/ecommerce/payments', <Wallet />),
    getItem('退款单', '/ecommerce/refunds'),
    getItem('订单中心', '/ecommerce/orders', <Package />),
    getItem('履约单', '/ecommerce/fulfillments'),
    getItem('物流跟踪', '/ecommerce/tracking'),
    getItem('搜索运营', '/ecommerce/search', <Search />),
    getItem('商品评价', '/ecommerce/reviews'),
    getItem('卖家管理', '/ecommerce/sellers'),
    getItem('直播管理', 'group-ecommerce-live', <Video />, [
      getItem('直播间', '/ecommerce/live-rooms'),
      getItem('小黄车商品', '/ecommerce/live-products'),
      getItem('直播礼物', '/ecommerce/live-gifts'),
      getItem('直播评价', '/ecommerce/live-reviews'),
      getItem('直播打赏', '/ecommerce/live-tips'),
    ]),
    getItem('电商配置', 'group-ecommerce-config', <Settings />, [
      getItem('卖家店铺', '/ecommerce/shops'),
      getItem('商品展示位', '/ecommerce/product-display'),
      getItem('收藏与足迹', '/ecommerce/member-activity'),
      getItem('套餐与阶梯价', '/ecommerce/promotion-programs'),
      getItem('A/B 与推荐', '/ecommerce/experiments'),
      getItem('支付渠道与对账', '/ecommerce/payment-channels'),
      getItem('订单轨迹', '/ecommerce/order-trace'),
      getItem('履约配置', '/ecommerce/fulfillment-config'),
    ]),
  ]),
  getItem('商城前台', '/shop', <Store />),
]

/**
 * 按用户权限裁剪菜单。
 *
 * - 叶子项没有 permissions → 登录即可见（后端目录还没登记的路由）；
 * - 子菜单只保留至少有一个可见子项的组；
 * - 组本身也是页面（key 以 / 开头，如 /finance）且用户有组权限时，
 *   即使子项都被裁掉也保留为可点击入口，避免"有权限却没有入口"。
 */
export function filterMenuItems(
  items: AppMenuItem[],
  hasPermission: (code: string) => boolean
): AppMenuItem[] {
  const result: AppMenuItem[] = []

  for (const item of items) {
    const permitted = !item.permissions?.length || item.permissions.some(hasPermission)

    if (item.children?.length) {
      const children = filterMenuItems(item.children, hasPermission)
      if (children.length > 0) {
        result.push({ ...item, children })
      } else if (permitted && item.key.startsWith('/')) {
        result.push({ ...item, children: undefined })
      }
      continue
    }

    if (permitted) result.push(item)
  }

  return result
}

const labelMap: Record<string, string> = {}
function collectLabel(items: AppMenuItem[]) {
  for (const item of items) {
    labelMap[item.key] = item.label
    if (item.children) collectLabel(item.children)
  }
}
collectLabel(appMenuItems)

/** Menu key -> key of its parent submenu group (groups included, for nested levels). */
const parentGroupMap: Record<string, string> = {}
function collectParentGroups(items: AppMenuItem[], parentKey?: string) {
  for (const item of items) {
    if (parentKey) parentGroupMap[item.key] = parentKey
    if (item.children && item.children.length > 0) {
      collectParentGroups(item.children, item.key)
    }
  }
}
collectParentGroups(appMenuItems)

export function stripLocale(pathname: string): string {
  return pathname.replace(/^\/[a-z]{2}-[A-Z]{2}/, '') || pathname
}

/** Match the longest menu key that is a path-prefix of the current route. */
export function matchMenuKey(pathname: string): string | null {
  const path = stripLocale(pathname)
  const keys = Object.keys(labelMap)
    .filter((key) => path === key || path.startsWith(key + '/'))
    .sort((a, b) => b.length - a.length)
  return keys[0] ?? null
}

export function getMenuLabel(key: string): string {
  return labelMap[key] ?? key
}

/** Submenu group key that should be open for the current route. */
export function getParentGroupKey(pathname: string): string | null {
  const matched = matchMenuKey(pathname)
  return matched ? parentGroupMap[matched] ?? null : null
}

/**
 * 从菜单 key 逐级向上收集分组（root → … → 直接父级）。
 *
 * 侧边栏有二级分组（电商中心 → 直播管理 / 电商配置）。展开子级时如果只保留
 * 最外层 key，父级会被收起，表现成「点了没反应」，所以这里要给出整条链。
 */
export function getGroupAncestors(key: string | null): string[] {
  const chain: string[] = []
  let current = key
  while (current) {
    const parent = parentGroupMap[current]
    if (!parent) break
    chain.unshift(parent)
    current = parent
  }
  return chain
}

/** 当前路由需要展开的分组链（顶层页面返回空数组）。 */
export function getExpandedGroupKeys(pathname: string): string[] {
  const matched = matchMenuKey(pathname)
  return matched ? getGroupAncestors(matched) : []
}

/** 展开某个分组时要一起打开的 key：祖先链 + 自身。 */
export function getGroupChain(key: string): string[] {
  return [...getGroupAncestors(key), key]
}

/** Breadcrumb trail (root → matched item) for the current route. */
export function getBreadcrumb(pathname: string): { key: string; title: string }[] {
  const matched = matchMenuKey(pathname)
  const trail: { key: string; title: string }[] = [{ key: '/dashboard', title: '首页' }]

  if (!matched || matched === '/dashboard') return trail
  const segments = matched.split('/').filter(Boolean)
  const groupKey = parentGroupMap[matched]
  if (groupKey && segments.length > 1) {
    trail.push({ key: groupKey, title: getMenuLabel(groupKey) })
    trail.push({ key: matched, title: getMenuLabel(matched) })
    return trail
  }
  let current = ''
  for (const seg of segments) {
    current += '/' + seg
    trail.push({ key: current, title: getMenuLabel(current) })
  }
  return trail
}
