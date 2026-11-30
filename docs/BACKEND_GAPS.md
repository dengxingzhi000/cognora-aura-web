# 后端接口缺口交接

本文档记录前端「个人中心 / 系统设置」在落地时确认缺失的四组后端接口。来源为仓库内 `openapi/` 的 16 份服务快照与对应服务的控制器实现。

每条包含：前端页面位置、期望的请求/响应字段（建议契约，后端可调整）、现有替代通道的缺陷、以及前端拿到接口后的使用方式。前端**不会**为这些能力伪造数据或调用管理员接口降级实现；当前页面统一渲染「暂未开放」。

## 1. 登录会话列表（已交付）

- **前端页面**：`/[locale]/settings/security` — `src/features/profile/components/security-settings.tsx`
- **期望接口**：`GET /api/auth/sessions`
- **期望响应**：

  ```json
  {
    "data": [
      {
        "sessionId": "string",
        "deviceName": "string",
        "deviceType": "web | mobile | desktop",
        "ip": "string",
        "location": "string",
        "userAgent": "string",
        "createdAt": "ISO-8601",
        "lastActiveAt": "ISO-8601",
        "current": true
      }
    ]
  }
  ```

- **实现说明**：`GET /api/auth/sessions` 已上线。登录/刷新/WebAuthn 升级令牌时会记录 User-Agent 与 `X-Timezone`（浏览器 IANA 时区），会话列表据此返回 `deviceName`（如 `Chrome · Windows`）、`deviceType`、`location`（内网地址显示「本地网络」，否则取时区的本地化名称）和 `userAgent`。`createdAt` 没有单独保存，前端只在有值时展示「登录于」。
- **前端使用方式**：渲染会话列表并标记 `current` 会话；只读，不新增写操作。无会话时展示空态。

## 2. 本人作用域的「退出其他设备」（已交付）

- **前端页面**：`/[locale]/settings/security` — `src/features/profile/components/security-settings.tsx`
- **期望接口**：`POST /api/auth/sessions/logout-others`，响应 `{ "data": { "revokedCount": 0 } }`。当前会话由调用凭证隐式确定，无需前端传 `sessionId`，因此不会出现「误踢自己」。
- **实现说明**：`POST /api/auth/sessions/logout-others` 已上线，返回 `{ revokedCount }`；当前设备由访问令牌的 `deviceId` 隐式确定，不会误踢自己。
- **前端使用方式**：在会话列表加载成功后启用「退出其他设备」按钮，二次确认后调用；成功后刷新会话列表并提示「当前设备的登录已保留」。

## 3. 系统参数（平台级配置）

- **前端页面**：`/[locale]/settings/preferences`（平台级设置）— `src/features/settings/components/system-settings.tsx`
- **期望接口**：
  - `GET /api/system/config`（或带分页的 `GET /api/system/config/page`）返回列表
  - `PUT /api/system/config` 单条 upsert，请求体与响应同下面的字段（前端只写租户覆盖）
- **权限码**：`system:config:view` 查看、`system:config:edit` 编辑。
- **期望字段**：

  ```json
  {
    "configKey": "string",
    "configValue": "string",
    "valueType": "STRING | NUMBER | BOOLEAN | JSON",
    "description": "string",
    "isPublic": false,
    "updateTime": "ISO-8601",
    "scope": "PLATFORM | TENANT",
    "tenantId": "uuid | null"
  }
  ```

  `scope=PLATFORM`（`tenantId` 为 `null`）是平台级默认值；`scope=TENANT` 是当前租户的覆盖值。前端把 `scope` 作为来源的首选判断，缺失时按 `tenantId` 是否为空回退；平台级行永远只读，只有租户覆盖行在 `system:config:edit` 下可编辑。

- **现有替代通道及缺陷**：
  - 现有 `GET /api/system/dicts/types` 及其 items 是「字典类型 + 字典项」的展示型数据，不能承载类型化的全局参数，也不应把平台参数塞进字典造成业务语义污染。
  - 没有任何写入通道；`platform` 侧也没有 `sys_config` 表/实体。
- **前端使用方式**：替换「系统参数」的暂未开放卡片；表格展示参数键/值/类型/来源/说明，编辑对话框按 `valueType` 做校验（BOOLEAN 用开关、NUMBER 用数字输入、JSON 校验可解析）；`system:config:view` 控制能否查看，`system:config:edit` 控制租户覆盖行能否保存。

## 4. 本人资料更新（非管理员通道）

- **前端页面**：`/[locale]/settings/profile` — `src/features/profile/components/profile-overview.tsx`
- **期望接口**：`PUT /api/system/users/me`（已选定；不再考虑 `PUT /api/auth/profile`）
- **期望请求/响应**：请求体只允许本人可改字段，响应返回更新后的 userinfo 子集

  ```json
  {
    "realName": "string",
    "avatar": "string",
    "email": "string",
    "phone": "string",
    "timezone": "string（可选，仅在 userinfo 已返回时提交）"
  }
  ```

  字段省略表示不修改，空字符串表示显式清空；前端只提交与当前值不同的字段。

- **现有替代通道及缺陷**：
  - 前端当前复用 `PUT /api/system/users/{id}`，要求 `system:user:edit`；普通用户调用直接 403，所以页面只能按权限把编辑入口关掉。
  - 该接口按实体更新，MyBatis-Plus 的默认更新策略忽略 `null`，无法通过它清空邮箱、手机号或头像；提交空字符串又可能有别处校验。
  - 它以路径参数接受任意 `id`，作为「本人资料」端点暴露会把权限边界交给调用方，不适合对普通用户开放。
- **前端使用方式**：替换当前基于 `system:user:edit` 的编辑门槛，改为登录用户始终可编辑；表单只提交发生变化的字段；成功后刷新 `GET /api/auth/userinfo` 并同步 auth store 展示名/头像。头像不再填 URL：编辑弹窗上传图片到 `POST /api/system/users/me/avatar`（multipart），后端经 scm-file 存储（`bizType=AVATAR`）并把 `avatar` 写成 `/scm-file/api/public/files/{fileId}/avatar?tenantId=...` 的稳定公开路径。

## 非阻塞但需要后端确认的点

- 已解决：`sys_user_notification_preference.quiet_hours_start/end` 的实体字段改为 `LocalTime`，对外用 `@JsonFormat("HH:mm")` 序列化；前端可在「通知偏好」里按「通知类型 + 渠道」编辑免打扰时段，后端校验开始/结束必须成对且不相同，并支持跨零点。更新走显式 `set`，因此清空免打扰（写回 `NULL`）是有效操作；重复 POST 会 upsert 且保留已有窗口。
- 默认策略：营销消息默认关闭，系统/订单/库存/审批/安全默认开启。未保存过的格子按该默认展示，第一次保存时才写入记录；删除记录即恢复默认。当前 notify 只有站内消息入口，偏好与免打扰时段是外部渠道（邮件/短信/钉钉/企业微信/Webhook）投递方读取的配置，站内消息不读取偏好。

## 当前替代行为的边界

- 所有缺口项在页面上都有明确「暂未开放」文案与所需端点，不渲染会返回 403 的按钮。
- 不改用管理员接口做降级实现，不写假数据。
