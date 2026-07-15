# 中国高铁八纵八横互动地图

> 把“八纵八横”从一张静态线路图，变成可以搜索、点击、核对和学习的离线地图。

[![Open offline HTML](https://img.shields.io/badge/Open-Offline_HTML-0b7285)](01_Interactive_Map/index.html) [![Live Demo](https://img.shields.io/badge/Live-GitHub_Pages-24292f)](https://muningwang.github.io/china-hsr-8x8-interactive/)

**中文（默认）** · [English](README.en.md) · [日本語](README.ja.md)

## 30 秒开始

1. 直接打开 [`01_Interactive_Map/index.html`](01_Interactive_Map/index.html)。
2. 点线路、车站或线路所；也可以在顶部搜索。
3. 点右上角语言按钮，在中文、English、日本語之间切换。

不需要安装软件、不需要启动服务器、不需要联网。在线版本：<https://muningwang.github.io/china-hsr-8x8-interactive/>

## 它能做什么

- 按八纵、八横和全网查看 16 条通道。
- 在通道、区段、车站、线路所之间搜索和跳转。
- 区分运营中、建设中、规划中线路。
- 记住已经查看过的区段；记录只保存在当前浏览器。
- 打开详情后复制问题地址，方便提交数据勘误。

## 问题反馈：只复制地址

本项目没有在线反馈表单，也不会自动上传截图或浏览器信息。遇到问题时，打开对应详情面板，点击“复制问题地址”，然后发邮件到 **bi1xro@163.com**。

推荐这样整理：

```text
问题A  https://muningwang.github.io/china-hsr-8x8-interactive/#issue=...
问题B  https://muningwang.github.io/china-hsr-8x8-interactive/#issue=...
```

每个问题最好补充：问题位置、现在看到的情况、你认为应该是什么。请不要发送密码、身份证号等敏感信息。

## 完整项目内容

| 目录 | 用途 |
| --- | --- |
| `01_Interactive_Map/` | 双击即用的单文件 HTML |
| `02_Source_Code/` | React/Vite 源码、数据、校验脚本和构建产物 |
| `03_Documentation/` | 线路资料与数据说明 |
| `DATA_SOURCES.md` | 数据来源与处理边界 |
| `PUBLIC_RELEASE_COMPLIANCE.md` | 公开发布注意事项 |
| `VERSION.md` | 版本记录 |

## 开发与重新构建

```powershell
cd 02_Source_Code
pnpm install
pnpm validate
pnpm audit:topology
pnpm build
```

构建完成后，将 `02_Source_Code/dist/index.html` 复制到 `01_Interactive_Map/index.html`。验证标准是：16 corridors、133 segments、227 stations、7 junction posts，且拓扑审计通过。

## 在线地址 / Live URLs

- Repository: <https://github.com/MuNingWang/china-hsr-8x8-interactive>
- GitHub Pages: <https://MuNingWang.github.io/china-hsr-8x8-interactive/>
- Feedback: `bi1xro@163.com`

## 许可与地图说明

发布或修改地图资产前，请阅读 [`DATA_SOURCES.md`](DATA_SOURCES.md)、[`PUBLIC_RELEASE_COMPLIANCE.md`](PUBLIC_RELEASE_COMPLIANCE.md) 和 [`VERSION.md`](VERSION.md)。线路折线是用于浏览和学习的简化表达，不等同于工程中心线。
