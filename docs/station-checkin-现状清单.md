# 火车站打卡 · 仓库现状清单（只读梳理）

> 梳理对象：`station-checkin` 仓库当前 HEAD（单次提交 `6b6834f`，分支 `trae/agent-5e0955372b202332`，工作区干净）
> 梳理方式：只读阅读 4 个页面文件与 1 份 README，未修改任何代码
> 说明：仓库内**没有后端代码、SQL、迁移文件、需求文档或设计稿**，接口与数据模型均由前端调用方式反推，已逐项标注「推断」

---

## 0. 结论先行

1. 这是一个**纯静态前端**产品：4 个 HTML（首页/我的/分享/联系），业务数据全部走 Supabase 的 RPC 接口，无自建服务端、无构建流程，可直接托管（当前线上是 GitHub Pages）。
2. 产品核心是「**点亮车站 + 全站首达**」：不是上下班考勤式的签到/签退，而是「到站打卡」——在车站 2 公里内打卡可拿该站永久「全站首达」荣誉；超距或未定位只能记一条个人日志。
3. **仓库中不存在「签退」功能，也不存在「退出登录 / 切换账号」入口**（代码里有 `switchToIdentity` 但从未被调用）。这是需求整理时必须先确认的两个缺口。
4. 主要未完成点集中在：首页头部/搜索/标签页被从 DOM 移除但 JS 仍在引用（死代码）、「我的打卡」「我的添加」两个视图只能靠 URL hash 进入、留言板仅存本机且是演示数据、未打卡站点的「第 N 个到达」是哈希生成的**模拟数字**。
5. 没有任何 `TODO/FIXME` 关键字；但代码注释里保留了 4 处明确的未完成/临时逻辑（含「补丁 10 还没执行」这类依赖后端的占位分支）。

---

## 1. 仓库概览

| 文件 | 行数/体积 | 作用 | 备注 |
|---|---|---|---|
| `index.html` | 3303 行 / 约 426 KB | 主应用：全部车站、附近打卡、登录、添加、分享、留言板 | 其中第 655 行内嵌 4901 条车站底库（约 232 KB 单行数据） |
| `profile.html` | 782 行 / 46 KB | 「我的」：昵称、登录与安全、荣誉勋章、设置 | 独立页面，与首页共享 `localStorage` 身份 |
| `share.html` | 200 行 / 11 KB | 只读分享页 `?u=<share_id>` | 独立页，仅调用 `api_share_get` |
| `contact.html` | 44 行 / 3 KB | 联系开发者（忘记手机号/PIN 的兜底） | 纯静态 mailto |
| `README.md` | 6 行 | 项目说明 | 内测阶段用模拟数据；禁止在仓库放服务端密钥/地图 Key |
| `.nojekyll` | 空 | GitHub Pages 跳过 Jekyll | — |

技术形态：原生 HTML + 原生 JS（IIFE、ES5 风格）+ 内联 CSS；无框架、无打包、无 Service Worker、无 manifest；数据请求用 `fetch`。响应式按移动端 480px 宽设计。

线上地址（README 记录）：`https://wadesha.github.io/station-checkin/`。

---

## 2. 功能模块清单

| 模块 | 入口 | 现状 | 代码位置 |
|---|---|---|---|
| 全部车站（省→市→站三级树） | 首页主体 | 可用；按客流/站台数排序，整省分页 | index 2434-2530 |
| 大区筛选（10 个大区） | 首页吸顶条 | 可用；默认「江浙沪皖」，再点一次取消 | index 2233-2279 |
| 搜索 | 代码内 | **入口已从 DOM 删除**，`searchInput` 为 null，仅剩死代码 | index 1690-1694、2157-2174 |
| 打卡附近车站（全屏页 A） | 底部 FAB「打卡附近车站」 | 可用；GPS 同城列表 / 网络定位城市 / 未定位默认省会站 | index 443-513、2393-2431 |
| 定位（GPS + IP 兜底） | 页 A 底部「开始寻找」「刷新」 | 可用；拒绝授权走 IP 定位弹窗 | index 1453-1476、2718-2833 |
| 打卡（含 2 公里软限制） | 站内留言板顶部「打卡」、附近卡片「打卡」 | 可用；打卡即写本地 + 云端 | index 1612-1766 |
| 全站首达荣誉 | 站名红色、首页「第 N 个到达」、勋章页 | 可用；服务端为准，离线有本地兜底 | index 1317-1341；profile 639-678 |
| 添加新车站（补录） | 附近卡片「更多 → 添加」 | 可用；含重复检测、风险提示、地图微调、建设中标记 | index 1870-2049 |
| 车站反馈/排除 | 卡片「更多 → 不办客/货运站/重复/地名错误/其他」 | 可用；已收录只记反馈，未收录本地隐藏 500m 内点位 | index 1793-1853 |
| 登录/注册（手机号 + PIN 分步向导） | 任意写操作前弹出 | 可用；老用户 2 步、新用户 3 步 | index 909-1210；profile 402-627 |
| 昵称 | 「我的」点昵称 | 可用；2～12 字，需已登录 | profile 717-749 |
| 分享（只读分享页 + 隐私开关） | 页 A 顶部「分享我的打卡与全站首达」 | 可用；三项隐私开关、可关闭失效 | index 2332-2801；share.html |
| 我的打卡记录（单站） | 卡片「打卡 N 次 ›」记录条 | 可用；可逐条删除，荣誉不回收 | index 2534-2558、1856-1867 |
| 车站留言板（纯聊天） | 点站名/卡片空白 | 可用但**仅本机**，9 座站有演示对话，其余站有模板占位 | index 2960-3250 |
| 我的添加记录 | hash `#added` | 有渲染逻辑，**无可见入口**（按钮节点已不生成） | index 2128-2136、2737-2746 |
| 我的打卡/荣誉列表 | hash `#mine` | 同上，仅 hash 可达 | index 2139-2155 |
| 标签页（全部/附近/我的/添加） | 代码内 | **DOM 中已无 `.tab` 节点**，点击事件绑定为空转 | index 670、2105、2836-2845 |

---

## 3. 页面与路由

### 3.1 页面级

| 路由 | 页面 | 说明 |
|---|---|---|
| `index.html` | 主应用（单页） | 首页列表 + 全屏「打卡附近车站」页 A + 多个弹层 |
| `index.html#all` `#nearby` `#mine` `#added` | 哈希子路由 | `#nearby/#mine/#added` 会直接打开页 A；见 index 3254-3268 |
| `profile.html` | 我的 | 无哈希路由 |
| `share.html?u=<share_id>` | 只读分享页 | 缺 `u` 或缺数据都走「分享不存在」态 |
| `contact.html` | 联系开发者 | 静态说明 + mailto |

### 3.2 页内视图（全屏/弹层）

| 视图 | 类型 | 触发 | 代码 |
|---|---|---|---|
| 打卡附近车站 | 全屏覆盖页 `#nearbyPage` | FAB / hash | 443-513 |
| 车站留言板 | 全屏弹层 `#forumModal` | 点站名或卡片空白 | 585-612 |
| 登录向导 | 底部滑出 `#loginModal` | 写操作门禁 | 618-652 |
| 分享设置 | 居中弹窗 `#shareModal` | 页 A 分享按钮 | 405-425 |
| 添加车站确认 | 居中弹窗 `#confirmModal` | 卡片「更多 → 添加」 | 523-569 |
| 打卡二次确认 | 居中弹窗 `#ckAskModal` | 点「打卡」 | 393-402 |
| 超距/未定位确认 | 吸底内联条 `#farBar` | 距离判定失败 | 372-378 |
| 手动选城市 | 居中弹窗 `#ipCityModal` | 定位失败 | 381-390 |
| 本机身份与设置 | 独立页 | 右上头像 / FAB 头像 | 跳 `profile.html` |
| 标记结果 | 居中弹窗 `#excludeModal` | 提交反馈后 | 571-583 |

### 3.3 首页结构现状（重要）

`index.html` 的 `<main>` 从 362 行开始，**没有页面标题、没有标签栏、没有搜索框**，实际可见内容只有：
1. 吸顶的大区按钮条（`#regionBar`，10 个按钮）；
2. 省→市→站的三级站名列表（`#list`）；
3. 「显示更多」分页按钮；
4. 底部固定 FAB：「打卡附近车站」+ 圆形头像按钮。

CSS 里仍保留 `h1/.subtitle/.tabs/.tab/.search-row/.top-id-chip` 等样式，JS 也仍在 `querySelectorAll('.tab')`、`getElementById('searchInput')`，属于**改版后残留**。

---

## 4. 主要用户流程

### 4.1 谁在什么场景下打卡

| 角色 | 场景 | 结果 |
|---|---|---|
| 到站旅客 | 在车站 2 公里内，开启定位打卡 | 记录 1 次打卡；若是全站第一个，得「全站首达」（永久） |
| 铁路爱好者/收藏型用户 | 在城市里浏览同城车站，补录未收录车站 | 记录「首添」荣誉（该站第一位补进公共库的人） |
| 不在现场的用户 | 未开定位 / 距站 > 2 公里仍要打卡 | 只记个人日志，不产生全站首达（需二次确认） |
| 未登录访客 | 浏览车站、看留言板 | 可浏览；一写数据就弹登录向导 |

**没有「签退」概念**：一次到访 = 一条打卡记录，可删除；荣誉不受删除影响。

### 4.2 主流程 A：浏览 → 定位 → 打卡 → 拿首达

```
打开首页（默认大区「江浙沪皖」，展示省→市→站树）
  └─ 点「打卡附近车站」FAB → 进入页 A
       ├─ 底部「开始寻找附近的火车站」
       │    ├─ GPS 成功 → 取定位点最近已收录站所属城市 → 列该城市全部车站（按距离升序，带距离）
       │    │      └─ 同时调 api_nearby（50km/50 条）把云端多出的站并入
       │    ├─ GPS 拒绝/超时 → IP 定位（ipwho.is → ipinfo.io）
       │    │      ├─ 识别到城市 → 弹窗问「用 XX 查看同城全部车站吗？」
       │    │      └─ 识别失败 → 直接看「全国以省会命名的火车站」
       │    └─ 都不行 → 默认省会站列表（不显示距离）
       └─ 点某站「打卡」
            ├─ 首次确认弹窗：继续打卡 / 完成打卡并查看记录
            ├─ 未登录 → 登录向导 → 成功后自动续做刚才的打卡
            ├─ 无昵称 → 先 ensureNickCode() 生成昵称再继续
            ├─ 判定距离
            │    ├─ 有 GPS 且 ≤ 2000m → 直接 doCheckin
            │    ├─ 有 GPS 且 > 2000m → 底部红条「超距可记日志，但拿不到首达」→ 确定/再想想
            │    └─ 无 GPS（IP 模式或未定位）→ 底部红条提示只记日志 → 确定（距离按 50000m 记）
            └─ doCheckin：先写本地记录 → 调 api_checkin
                 ├─ 成功：is_first_checkin → 提示「全站首达达成」；is_onsite → 提示首达已被谁拿走；否则提示超距日志
                 ├─ 失败(need_login)：保留本地荣誉兜底 + 提示登录
                 └─ 断网：走离线模拟（本地判首达）
            └─ 打卡后：若在首页触发 → 自动切到该站所在大区、滚顶、闪一下该站；
               若在页 A → 返回首页时同样跳转并闪烁
```

### 4.3 主流程 B：补录新车站（首添）

```
页 A 附近列表 → 某「未收录」候选卡片「更多 → 添加」
  ├─ 未登录 → 登录向导
  ├─ 确认弹窗展示：详细地址、地图标注类别、最近已收录站及距离、风险疑点（risk_tips）、
  │   高德备用库交叉核验通过与否、建设中车站勾选、站名/城市可改、点位小地图可微调
  ├─ 提交校验：站名必填（规范化后不能只有「站」）、城市必填、库内同名 → 拒绝、命中历史排除点 → 拒绝
  ├─ 调 api_collect_station（p_way='nearby'）
  │    ├─ already_in_library=false → 本地写入自定义站 + 添加记录 + 首添荣誉 → 提示「你是本站首添（永久）」
  │    └─ 已存在 → 提示可直接打卡
  └─ 断网 → 本地视为新增（带本地 id）
```

### 4.4 主流程 C：登录 / 注册（手机号 + PIN）

```
写操作门禁 requireLogin / withNicknameReady
  └─ 第 1 步：11 格手机号（1 开头 11 位）
       └─ api_phone_status
            ├─ exists + pin_set → 第 2 步「输入 PIN」→ api_login_with_code_pin
            ├─ exists 但没设 PIN → 报错「请先在原设备设好 PIN」（无自助找回）
            └─ 不存在 → 第 2 步「设置 PIN」→ 第 3 步「再输一遍 PIN」→ api_set_credentials
  └─ 登录成功：写本机身份（authed=true, phone）→ 拉荣誉/打卡/添加记录 → 执行挂起的操作
```

补充规则：
- 新用户注册时优先把手机号绑到**当前设备已有的匿名身份**上（`api_set_credentials`），使匿名期间的打卡记录跟着手机号走；若该身份已设过手机号，则自动转为登录该手机号。
- PIN 输错 **1 次**即锁定该账号登录 **24 小时**（1440 分钟），弹层进入「已被锁定」态。
- 忘记手机号/PIN 无自动重置，只能去 `contact.html` 发邮件。

### 4.5 主流程 D：分享

```
页 A 顶部「分享我的打卡与全站首达」
  ├─ 未登录 → 登录；无打卡记录 → 提示先去打卡
  ├─ api_share_mine 读取已存设置（回填三个开关 + 已有 share_id）
  ├─ 勾选：显示昵称 / 分享全部站名清单 / 展示全站首达 → api_share_save
  ├─ 展示 share.html?u=<share_id>，一键复制
  └─ 「关闭分享」→ api_share_revoke → 旧链接立即失效
```

### 4.6 主流程 E：删除打卡 / 反馈 / 留言

- 删除：卡片「打卡 N 次 ›」记录条逐条删 → `api_delete_checkin`；**若持有全站首达，荣誉仍永久保留**（提示语明确）。
- 反馈：已收录站只写反馈不改库；未收录候选会从当前附近列表移除并在本地记排除规则（同点位 500m 内、或同名同城），可撤销（`api_exclude` / `api_exclude_revoke`）。
- 留言：站内纯聊天，回复引用一条；**只写本机 localStorage**，不落库、不跨设备。

---

## 5. 校验规则清单（可直接转为验收标准）

### 5.1 打卡

| 规则 | 值/判定 | 位置 |
|---|---|---|
| 登录门禁 | 必须已登录（`authed && secret`）才能打卡/添加/反馈/删除/分享/改昵称 | index 1602-1610、925-929 |
| 昵称前置 | 无昵称先自动生成 8 位随机码再继续 | index 787-808 |
| 首达距离阈值 | `distance ≤ 2000m` 且为 GPS 实时定位 | index 1680、1713、1534 |
| 无定位 | 不产生首达，距离按 50000m 记录，需确认 | index 1668-1677、2899 |
| 超距 | 弹吸底确认条，需人工确认后才写入 | index 1679-1687 |
| 建设中车站 | 场景标记「建设中探访」/ 展示「建设期间打卡」 | index 1715、1740 |
| 重复提交 | 每次生成 `client_request_id`，服务端据此去重（推断） | index 1377-1383、1739 |

### 5.2 账号与安全

| 规则 | 值 |
|---|---|
| 手机号 | 11 位、`^1\d{10}$` |
| PIN | 4 位数字；不能 4 位相同；不能顺子/倒顺（1234、4321）；不能等于手机号后 4 位 |
| PIN 错误 | 1 次即锁 24 小时 |
| 昵称 | 2～12 字（输入框 maxlength=16），保存走 `api_set_nick`，服务端可能因重名拒绝 |
| 改手机号 | 需新手机号 + 当前 PIN；改后其它设备登录失效（文案） |
| 改 PIN | 需当前 PIN + 新 PIN + 再输一遍；新 PIN 不能与当前相同 |
| 找回 | 无自动重置，人工邮件 |

### 5.3 添加车站

| 规则 | 值 |
|---|---|
| 站名 | 必填，`maxlength=25`，规范化（去空格、补「站」）后不能只有「站」 |
| 城市 | 必填，`maxlength=15` |
| 同名 | 库内已存在则拒绝（提示改为给已有站打卡） |
| 排除点 | 同站名同城，或该点位 500m 内已被标过不收录 → 拒绝 |
| 分类提示 | 提示不要收录货运站、线路所、站区内部小点 |
| 建设中 | 勾选后 `open_status='building'` |
| 输入即查重 | 站名输入框实时提示「库里已有这座站」并可跳转 |

### 5.4 分享与留言

| 规则 | 值 |
|---|---|
| 分享前置 | 已登录 + 至少 1 条打卡 |
| 隐私开关 | 昵称 / 站名清单 / 全站首达，三项独立 |
| 不公开昵称 | 分享页显示「一位打卡旅行者」并标注「对方选择不公开昵称」 |
| 不公开站名 | 只显示站数与次数，文案「对方选择不公开具体站名」 |
| 关闭分享 | 旧链接立即失效；`share.html` 走「不存在或已被关闭」态 |
| 留言长度 | textarea maxlength=500，Enter 发送、Shift+Enter 换行 |
| 留言内容 | 仅本机，含演示种子对话（9 座站有手写文案，其余站用模板生成） |

---

## 6. 接口清单（Supabase RPC，全部为 `POST /rest/v1/rpc/<fn>`）

请求头统一：`apikey` + `Authorization: Bearer <publishable key>`，body 为 JSON。前端超时 3～10 秒，失败基本都降级到本地逻辑。

| RPC | 主要入参 | 主要出参 | 调用处 | 失败/降级 |
|---|---|---|---|---|
| `api_ensure_profile` | `p_user_key`, `p_secret` | `ok, user_key, nickname, secret, login_code_set, login_code_tail, pin_set, code` | index 878-907；profile 693-715 | 换成匿名身份；再失败 1.5s 重试 1 次后离线 |
| `api_phone_status` | `p_code` | `ok, exists, pin_set, message` | index 1073-1098；profile 550-566 | 404/400 → 退回「手动选新老用户」 |
| `api_set_credentials` | `p_user_key, p_secret, p_code, p_pin` | `ok, tail, pin_set, message` | index 1119-1156；profile 579-587 | 提示「已经设过」→ 自动转登录 |
| `api_login_with_code_pin` | `p_code, p_pin` | `ok, user_key, nickname, secret, login_code_set, login_code_tail, pin_set, locked, message` | index 1106-1118；profile 589-600 | `locked` → 锁定态 |
| `api_change_login_code` | `p_user_key, p_secret, p_new_code, p_pin` | `ok, tail, message` | profile 602-611 | 表单内报错 |
| `api_change_pin` | `p_user_key, p_secret, p_old_pin, p_new_pin` | `ok, message` | profile 613-620 | 表单内报错 |
| `api_set_nick` | `p_user_key, p_secret, p_new_nick` | `ok, nickname, message` | index 798；profile 249、735 | 重试 2 次 / 报错 |
| `api_honors` | `p_uid` | `items[{name, add_nick, add_uid, ck_nick, ck_uid, ck_time, ck_honor_is_me}], ranks{key:{total, my_rank}}` | index 1327-1341；profile 666-678 | 用本地荣誉兜底 |
| `api_nearby` | `p_lng, p_lat, p_radius(50000), p_uid, p_limit(50)` | `items[{id, name, city, lng, lat, address, category, open_status, status, in_library, distance_m, nearest_lib_name, nearest_lib_dist_m, risk_tips, amap_backup, verified_by_backup, add_honor_nick, ck_honor_nick}]` | index 1573-1597 | 只用本地库 |
| `api_checkin` | `p_user_key, p_secret, p_station_id, p_station_name, p_station_lng/lat, p_user_lng/lat, p_checked_at, p_client_request_id, p_distance_m, p_scene_tag, p_over_confirmed` | `ok, cid, is_first_checkin, is_onsite, ck_honor_nick, nickname, need_login, message` | index 1735-1759 | 本地荣誉兜底 |
| `api_my_checkins` | `p_user_key, p_secret` | `items[{cid, owner, station_id, station_name_snapshot, checked_at, distance_m, scene_tag, client_request_id}]` | index 1372-1388 | 忽略 |
| `api_delete_checkin` | `p_user_key, p_secret, p_cid` | `ok` | index 1861-1865 | 只本地删 |
| `api_collect_station` | `p_user_key, p_secret, p_way('nearby'|'manual'), p_station{name, city, lng, lat, address, building, open_status}` | `ok, item, already_in_library, nickname, message` | index 1993-2003、2023-2035 | 本地视为新增 |
| `api_my_add_history` | `p_user_key, p_secret` | `items[{station_id, name, city, way, created_at, status, open_status}]` | index 1349-1361 | 忽略 |
| `api_exclude` | `p_user_uid, p_user_key, p_secret, p_name, p_city, p_lng, p_lat, p_reason` | `ok, id` | index 1800、1824-1826 | 只本地排除 |
| `api_exclude_revoke` | `p_id, p_user_key, p_secret` | `ok` | index 1843 | 只本地撤销 |
| `api_share_mine` | `p_user_key, p_secret` | `ok, options{nick, stations, honors}, active, share_id, message` | index 2380-2389 | 静默 |
| `api_share_save` | `p_user_key, p_secret, p_options{nick, stations, honors}` | `ok, share_id, message` | index 2754-2769 | 弹窗内报错 |
| `api_share_revoke` | `p_user_key, p_secret` | `ok, message` | index 2785-2800 | 弹窗内报错 |
| `api_share_get` | `p_id`（share_id） | `ok, nickname, show_stations, show_honors, station_count, checkin_count, honor_count, stations[{name, count, honor}], honors[{name}], updated_at, message` | share.html 132-196 | 8s 超时 → 网络失败态 |

外部依赖（非本项目后端）：`https://ipwho.is/`、`https://ipinfo.io/json` 两个免费 IP 定位服务（4.5 秒超时，依次尝试）。

---

## 7. 数据模型（从前端调用反推，仓库内无表结构）

> 字段名来自 RPC 入参/出参，仅能确认前端使用到的部分；主键、约束、触发器、RLS 均未知。

| 实体（推断名） | 关键字段 | 说明 |
|---|---|---|
| 账号/身份 `profile` | `user_key`(uid), `secret`, `nickname`, `code`(手机号), `pin`, `pin_set`, `login_code_set`, `login_code_tail` | 匿名身份由 `api_ensure_profile` 自动发放；`secret` 是设备身份钥匙，仅存本机 localStorage |
| 车站 `station` | `id`, `name`, `city`, `lng`, `lat`, `address`, `category`, `open_status`(open/building), `status`(active/offline), `in_library` | 公共库 + 云端候选；同名同库唯一（前端按「去空格、去尾部站」做名称键） |
| 打卡 `checkin` | `cid`, `client_request_id`, `owner/user_key`, `station_id`, `station_name_snapshot`, `checked_at`, `distance_m`, `scene_tag`, `over_confirmed`, 软删标记 | 快照站名，站点改名不影响历史；`client_request_id` 做幂等 |
| 荣誉 `honor` | `name_key`/站名, `add_uid`, `add_nick`, `add_time`, `ck_uid`, `ck_nick`, `ck_time`, `ck_honor_is_me` | 两类荣誉：首添（add_*）与全站首达（ck_*），首达永久不可转移 |
| 添加记录 `add_history` | `station_id`, `name`, `city`, `way`(nearby/manual), `created_at`, `status`, `open_status` | 「我的添加记录」数据源 |
| 反馈/排除 `exclusion` | `id`, `user_uid`, `name`, `city`, `lng`, `lat`, `reason` | reason 枚举：不办客 / 货运站 / 重复 / 地名错误 / 其他 |
| 分享 `share` | `share_id`, `user_key`, `options{nick, stations, honors}`, `active`, `updated_at` | `share_id` 为随机串，不含身份钥匙；关闭后 active=false |
| 留言 `board` | 仅本机：`{stationKey: [{id, author, time, text, replyTo, quote, mine}]}` | **无服务端表** |

### 7.1 前端本地存储（清理浏览器即丢失）

| localStorage key | 内容 |
|---|---|
| `station-grabnick-identities-v1` | `{currentUid, map:{uid:{uid, nickname, secret, authed, phone}}}`（首页与我的页共用） |
| `station-grabnick-onepage-v1` | `{customStations, localAddHistory, localCheckins, localHonors, localExclusions, regionFilter}` |
| `station-board-stream-v1` | 本机留言板数据 |
| `station-local-nick-fallback` | 「我的」页昵称兜底随机码 |

---

## 8. 关键配置与常量

| 配置 | 值 | 位置 |
|---|---|---|
| Supabase 地址 | `https://bkcfqnhlaviuhdeobxrv.supabase.co` | index 661；profile 218；share 101 |
| 公开 key | `sb_publishable_mTAQGM5yyXF85TI16kOpkg_h4K1Sko5` | index 662 等 3 处（README 声明这是公开前端配置；安全性完全依赖后端 RPC 的 secret 校验） |
| 首达距离阈值 | 2000 米 | index 1534、1680、1713 |
| 无定位占位距离 | 50000 米 | index 2899 |
| 排除点位半径 | 500 米 | index 1397、1809 |
| 附近接口半径/条数 | 50000 米 / 50 条 | index 1573 |
| 列表分页 | `PAGE=40`；按省分页 `PROV_PAGE=240` | index 665-666 |
| 首屏置顶省 | 广东、上海、北京、四川、浙江、江苏、山东、陕西、湖南、湖北 | index 668 |
| 大区划分 | 10 组（黑吉辽蒙/京津冀/晋鲁豫/陕甘宁/青藏新/云贵川渝/湘鄂赣/江浙沪皖/闽粤桂琼/港澳台） | index 2233-2244 |
| 默认大区 | 江浙沪皖（记忆在 `state.regionFilter`） | index 2249-2257 |
| 底库规模 | SEED 4901 条，跳过 46 条脏数据 → 实际 4855 站；城市字段 388 种 | index 655、675 |
| 排序权重 | 6 座客流大站数值 + 44 座「8 台及以上」站台数，仅用于排序不展示 | index 1235-1294 |
| 默认地图中心 | 116.990642, 36.666053（济南） | index 731 |
| 留言种子站 | 济南站、济南西站、济南东站、北京南站、上海虹桥站、广州南站、青岛站、泰安站、大明湖站 | index 2978-3089 |

---

## 9. 文档与设计稿要点

仓库内文档只有 `README.md` 6 行：

1. 产品名「火车站打卡（内测）」，线上地址 GitHub Pages；
2. 「我的身份页」独立地址 `profile.html`；
3. 内测阶段使用模拟数据；
4. 页面顶部内置公开前端配置，**禁止在仓库存放服务端密钥或地图 Key**。

代码注释里还引用了**仓库中不存在的设计稿**（需求输入时应补齐或确认口径）：
- `index.html:99` 「按 注册登录页/index.html 稿」
- `index.html:616` 「按 注册登录页/index.html 稿」登录弹层分步
- `profile.html:55` 「按 我的页-登录与安全/index.html 稿」
- `index.html:673` 「46 条脏数据与江苏站名审计去重」的清理记录

---

## 10. 未完成逻辑 / 死代码 / 临时实现

> 全仓无 `TODO`/`FIXME`/`XXX` 关键字，以下为人工识别的「明显未完成或有坑」项。

| # | 位置 | 现象 | 影响 |
|---|---|---|---|
| 1 | index 1088-1095；profile 562-564 | 注释「补丁 10 还没执行（函数不存在）：退回手动选新老用户」 | 登录识别依赖后端补丁；未执行时用户要自己选「老用户/新用户」，且默认走「设置 PIN」可能把老用户带错 |
| 2 | index 2105、2836-2845、1692 | DOM 已无 `.tab` 与 `#searchInput`，JS 仍在绑定/查询 | 标签页与搜索功能整体失效；`#mine`/`#added` 只能手改 URL |
| 3 | index 2128-2136、2737-2746 | 「我的打卡」「我的添加」视图仍在渲染，但页 A 顶部不再生成 `data-np-view` 按钮 | 两个视图无可见入口（隐性功能） |
| 4 | index 2621-2627、2676-2677、2504-2509 | `mockStationRankNum` 用站名哈希生成 1～30 的「第 N 个到达」 | **未打卡的站也显示看似真实的排名**，易被误解为真实数据；属演示遗留 |
| 5 | index 1212-1224 | `switchToIdentity` 定义了多身份切换，但全文件仅此一处定义、无调用 | 无法切换/退出身份；同一浏览器只能一个身份 |
| 6 | index 2960-3250 | 留言板全部走 localStorage，注释也写「演示内容，发言存在本机」 | 无跨设备、无审核、无持久化；上线前需重做 |
| 7 | index 3104-3105 | 模板文案里出现乱码字符「来来往往Ĉ的车」，靠下一行 `pool[6][2] = ...` 覆盖修正 | 代码卫生问题，说明是临时修补 |
| 8 | profile 631-638；index 2319 | 无勋章/无打卡时展示「北京（示例）」「济南站 2 次 · …（示例）」占位 | 真实功能未完成时的演示态，需在正式版移除或明确标注 |
| 9 | index 2665 | 卡片站名使用 `ck-done` / `ck-samecity` 类，但 CSS 中**未定义**这两个类 | 卡片视图下的「已打卡实线/同城虚线」下划线不生效（仅首页 chip 生效） |
| 10 | index 433-435 | 注释「『全部车站 · 共 N 座 · 32 省』不再展示（节点保留隐藏）」 | 首页标题与计数缺失，用户不知道当前列表规模 |
| 11 | index 455-457 | `#npAddWrap` 恒为 `hidden`，注释「手动添加新车站：页面 A 不展示」 | 手动添加面板与地图选点代码仍在，但入口不可达；添加只能依赖云端候选卡片 |
| 12 | index 1668-1677 | 无定位时按 50000m 记录距离并 `p_over_confirmed=true` | 该记录会进入统计与分享「打卡次数」，口径需产品确认 |
| 13 | index 1770 | 反馈门禁提示「登录后才能反馈」，但 `runCardMenuAction` 只对 add 与其他 reason 用同一句 | 文案与实际操作不完全匹配，属细节欠打磨 |

---

## 11. 现状风险与需求整理待确认问题

### 11.1 产品/规则层面

1. **「签到/签退」口径**：当前只有「打卡（到站）+ 删除记录」，没有离站/签退、没有停留时长、没有当日次数上限。是否需要签退？
2. **无退出登录**：多设备/换账号场景缺失；`switchToIdentity` 未接线，是否需要「退出登录」「切换身份」？
3. **首达判定完全依赖客户端距离**：`p_distance_m` 与 `p_user_lng/lat` 由前端计算上送，前端可篡改；服务端是否有二次校验（本仓库不可见）？若无，属于刷榜漏洞。
4. **PIN 一次错误即锁 24 小时**：对真实用户过于激进（尤其新用户记错），且无自助找回，只能邮件；需确认是否为最终规则。
5. **无定位也能打卡**：会污染「累计打卡次数」「分享次数」；是否应区分「现场打卡」与「日志」两套统计口径？
6. **同名车站按名称去重**：`keyOf` 只做「去空格 + 去尾部站」，跨城市同名站无法共存（底库已用跳过清单规避）；用户补录同名站会被直接拒绝。
7. **「第 N 个到达」模拟数字**：上线前必须移除或明确标注，否则构成误导。
8. **留言板本地演示数据**：无服务端、无内容安全机制，若要上线需重新定义为正式需求。

### 11.2 体验/信息架构层面

9. 首页没有标题、没有搜索、没有标签栏，仅「大区 + 站名树 + FAB」；用户无法知道站点总数，也找不到「我的」之外的入口（我的入口在右下角圆形头像）。
10. 首页打卡路径偏长：点站名 → 打开留言板 → 顶部「打卡」；附近页才有直接「打卡」按钮。
11. 「完成打卡并查看记录」按钮实际**也会完成打卡**，文案容易被理解为「不打卡只看记录」。
12. 页 A 未定位时默认展示「全国省会命名车站」，与「附近」语义不符，需确认默认态是否合理。
13. 「我的」页只有昵称/账号/勋章/设置，没有打卡总数、点亮站数等概览（数据在页 A 顶部）。

### 11.3 技术与交付层面

14. 无后端代码与 SQL，**无法评审权限模型**（RPC 是否 SECURITY DEFINER、是否有 RLS、secret 如何校验、锁定时长的实现）。
15. 公开 key 硬编码在 3 个文件里；README 已声明合规，但仍需确认 key 的权限最小化（只能调 RPC、不能直读表）。
16. 4901 条底库以单行内联在 HTML 中，首屏解析成本高；无数据版本号/更新机制，改库需改代码。
17. 无测试、无 CI、无错误监控；所有接口失败都静默降级到本地，线上问题难发现。
18. 签名/分享页 `share.html` 与主应用样式各自复制一套，存在样式漂移风险。

---

## 12. 建议的下一步（供版本拆分参考）

| 优先级 | 事项 | 产出 |
|---|---|---|
| P0 | 确认「签到/签退」定义、首达服务端校验方式、PIN 锁定策略 | 需求说明 + 验收标准 |
| P0 | 移除或标注「第 N 个到达」模拟数字 | 前端修复任务 |
| P1 | 补「退出登录」（至少清本机身份），清理死代码（tabs/search/npAddWrap/switchToIdentity） | 前端任务 |
| P1 | 恢复首页标题/计数与搜索入口，或明确「只保留大区树」的产品意图 | 原型 + 任务 |
| P1 | 为「我的打卡」「我的添加」补可见入口 | 交互稿 |
| P2 | 留言板转正式需求（服务端存储、审核、举报） | 需求评估 |
| P2 | 统计口径拆分（现场打卡 / 超距日志），分享页同步调整 | 规则文档 |
| P2 | 补关键校验的服务端二次确认（距离、幂等、频率限制） | 技术方案（需后端仓库） |

---

## 13. 核对方式（可复现）

- 车站底库规模：解析 `index.html` 第 655 行 `SEED` 数组 → 4901 条；`SEED_SKIP_IDS` 46 个 id；去重后 4855 站，388 种城市字段。
- 接口枚举：`grep "sbRpc('" index.html profile.html` + `grep "api_" share.html`。
- 死代码：`switchToIdentity` / `ckIsMeOrHonor` 全文件仅出现 1 次（定义处）；`data-tab`、`searchInput` 在 DOM 中无对应节点。
- 路由：`VALID_TABS = ['all','nearby','mine','added']`（index 670）+ `hashchange` 监听（index 3254）。
