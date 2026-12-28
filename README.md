# 火车站打卡（内测）

- 在线访问：https://wadesha.github.io/station-checkin/
- 我的身份页：https://wadesha.github.io/station-checkin/profile.html

内测阶段使用模拟数据；页面内置的是公开的前端配置（Supabase publishable key），请勿在仓库中存放任何服务端密钥。

## 本次变更：接入腾讯位置服务

### 涉及位置与地图的页面 / 组件 / 数据结构

| 位置 | 原来 | 现在 |
| --- | --- | --- |
| 首页「打卡附近车站」定位 | 浏览器 GPS；未授权时用 ipwho.is / ipinfo.io 猜城市 | GPS 不变；逆地址解析与 IP 定位优先走腾讯，失败自动回退旧逻辑 |
| 同城范围判断 `nearCity` | 取离定位点最近的已收录车站城市 | 优先用腾讯逆地址解析出的城市（必须能匹配库内城市键），匹配不上仍用最近车站推断 |
| 添加车站确认弹窗（以及保留的内联添加面板）的选点地图 | 纯 SVG 假地图，按像素换算经纬度 | 配置 Key 后换成腾讯地图 JS API GL 真地图 + 图钉；加载失败保留 SVG |
| 添加确认弹窗「位置微调」 | 同上 | 同上，并展示逆地址解析得到的详细地址 |
| 添加确认弹窗「详细地址」 | 服务端字段，缺失时显示“地图未提供详细门牌” | 优先服务端字段；没有时用腾讯逆地址解析补全 |
| 打卡附近车站页「搜索车站并添加」 | 无 | 新增腾讯地点搜索（关键词提示），选中后进入确认添加弹窗 |
| 数据结构 `station` | `{name, city, lng, lat, address?}` | 不变；新增车站时把腾讯解析出的 `address` 一并写入（Supabase 表结构无需改动） |
| 打卡记录 `{lng, lat, distance}` | 客户端 haversine 计算距离 | 不变，2 公里现场判定逻辑不变 |

### 新增文件

- `config.js`：前端运行配置，只放腾讯地图 Key，不放业务逻辑。
- `tencent-map.js`：腾讯位置服务接入层，封装逆地址解析、IP 定位、地点搜索、地图选点器；未配置 Key 时所有方法直接失败，由页面降级。

业务代码只通过 `window.STATION_CONFIG` 和 `window.TencentMapService` 访问腾讯能力，没有把 Key 写进 `index.html`。

顺带修复：确认添加弹窗原来的 `z-index` 低于「打卡附近车站」整页层，从附近页打开时会被遮住；现已调到页面层之上，保证搜索 / 附近卡片进入「确认添加」可见。

## 配置腾讯地图 Key

1. 在 [腾讯位置服务控制台](https://lbs.qq.com/dev/console/application/mine) 创建应用与 Key，勾选「JavaScript API GL」和「WebServiceAPI」。
2. 编辑 `config.js`：

```js
window.STATION_CONFIG = {
  TENCENT_MAP_KEY: '你的 Key',
  TENCENT_MAP_SERVICE_KEY: '' // 可选：WebService 单独用另一个 Key 时填写，留空复用上面
};
```

3. 部署时也可以由环境变量生成（示例，不要把生成后的真实 Key 提交到公开仓库）：

```bash
cat > config.js <<EOF
window.STATION_CONFIG = {
  TENCENT_MAP_KEY: '${TENCENT_MAP_KEY}',
  TENCENT_MAP_SERVICE_KEY: '${TENCENT_MAP_SERVICE_KEY:-}'
};
EOF
```

4. 在控制台给 Key 配置安全域名：本地调试加 `localhost`，线上加 `wadesha.github.io`（或实际部署域名）。Key 会出现在浏览器请求中，属于公开信息，务必同时配置域名白名单与配额。

## 运行方式

纯静态站点，无构建步骤：

```bash
python3 -m http.server 8080
# 打开 http://localhost:8080/
```

- 需要浏览器定位权限；拒绝后会走腾讯 IP 定位 / 旧 IP 服务兜底。
- 需要能访问 `*.supabase.co`、`apis.map.qq.com`、`map.qq.com`。
- 身份、打卡、添加记录仍由 Supabase RPC 提供；本机离线时保留 localStorage 模拟数据。

## 需要启用的腾讯位置服务接口

| 服务 | 接口 | 用途 |
| --- | --- | --- |
| JavaScript API GL | `https://map.qq.com/api/gljs` | 添加车站 / 确认弹窗里的地图展示与点选 |
| WebServiceAPI · 逆地址解析 | `/ws/geocoder/v1/` | 坐标 → 省市区与详细地址；修正同城范围、补全地址 |
| WebServiceAPI · IP 定位 | `/ws/location/v1/ip` | 未授权 GPS 时按 IP 判断城市 |
| WebServiceAPI · 地点搜索（关键词提示） | `/ws/place/v1/suggestion/` | 搜索车站名称，回填站名、城市、坐标、地址 |

WebService 通过 JSONP 调用（静态站点没有后端代理），因此 Key 需要允许浏览器端访问；JS API GL 还需要安全域名白名单。控制台按需设置日配额与并发，避免公开 Key 被刷。

## 降级与已知限制

- **未配置 Key 或接口失败**：地图回退到原 SVG 选点；IP 定位回退 ipwho.is / ipinfo.io；同城范围回退“最近车站城市”；打卡与添加流程不受阻断。
- **坐标系**：腾讯地图返回 GCJ-02；浏览器 GPS 是 WGS84，底库/后端历史坐标来源未统一。选点与距离可能存在几十到数百米偏差，2 公里现场判定一般不受影响，但精确距离仅供参考。
- **IP 定位精度**：只到城市，不能用于距离计算或全站首达判定（沿用原规则：网络定位模式只记日志）。
- **搜索结果是 POI 不是权威站点库**：可能命中景区、地铁站、货场；确认弹窗会提示人工核对，最终以用户提交为准。
- **客户端直连配额**：Key 暴露在前端，无法完全防止盗用；只能靠安全域名、配额与监控降低风险，后续如要严格管控需增加服务端代理。
- **没有真实 Key 的环境无法联调地图渲染**：代码已按上述降级路径保证页面可用，但地图瓦片、逆地址解析、地点搜索的实际效果需在配置 Key 后验证。
- **Supabase 无改动**：本次没有新增表或 RPC，`api_collect_station` 仍按原有结构接收车站字段。
