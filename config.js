/**
 * 前端运行配置（部署时按环境填写，禁止把真实 Key 写进业务代码）
 *
 * TENCENT_MAP_KEY         腾讯位置服务 Key，用于「JavaScript API GL」地图。
 * TENCENT_MAP_SERVICE_KEY 可选：单独给 WebService（逆地址解析 / IP 定位 / 地点搜索）用的 Key；
 *                         留空时复用 TENCENT_MAP_KEY。一个 Key 同时勾选两类服务时只填上面一项即可。
 *
 * 也可以用部署环境变量覆盖：
 *   TENCENT_MAP_KEY=xxxx TENCENT_MAP_SERVICE_KEY=yyyy 由流水线生成/覆写本文件。
 */
window.STATION_CONFIG = Object.assign({
  TENCENT_MAP_KEY: '',
  TENCENT_MAP_SERVICE_KEY: ''
}, window.STATION_CONFIG || {});
