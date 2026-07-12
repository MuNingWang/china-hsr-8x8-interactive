# 中国高铁八纵八横互动地图

## 直接使用

双击 `01_Interactive_Map/index.html` 即可离线打开。无需安装软件，也不依赖网络。建议使用新版 Edge、Chrome、Firefox 或 Safari。

## 操作规则

- 第一次点击未读区段：先显示所属大通道；再次点击：显示该区段。
- 已经查看过的区段：以后直接显示区段资料。
- 详情卡中的“大通道 / 区段”按钮可随时切换。
- 搜索框支持通道、线路/区段、车站和线路所；可用别名和连续关键字搜索。
- 鼠标滚轮或双击缩放；触摸屏双指缩放。线路实际触摸热区宽于可见线。
- 右上角“说明”中可清除区段已读记录，恢复首次点击行为。

## 最简单的数据修改方式

所有业务数据集中在：`02_Source_Code/src/data/network-data.json`

- `corridors`：16 条大通道；`axis` 为 `vertical` 或 `horizontal`。
- `stations`：车站和通道节点，坐标顺序是纬度 `lat`、经度 `lng`。
- `junctionPosts`：线路所。
- `segments`：独立可点击区段。`nodes` 决定地图折线，`corridorIds` 决定所属大通道。
- `status`：只可填 `operating`、`construction`、`planned`。

修改数据后运行 `pnpm validate` 可检查重复 ID、缺失节点、状态值和坐标范围。

## 重新生成单文件 HTML

1. 安装 Node.js 20 或更高版本，并安装 pnpm。
2. 在 `02_Source_Code` 文件夹打开 PowerShell。
3. 运行 `pnpm install`。
4. 运行 `pnpm validate`。
5. 运行 `pnpm build`。
6. 新文件位于 `dist/index.html`，复制替换 `01_Interactive_Map/index.html`。

## 维护边界

地图使用 WGS84 经纬度和 Web Mercator 投影，省级轮廓比例及空间关系可用于交互浏览。线路折线是依据主要车站连接的简化示意，不是工程中心线。面向公开出版或商业发布时，应另行采用带审图号的标准地图底图并履行相应地图审核要求。
