# China HSR Eight Verticals & Eight Horizontals

> A searchable, clickable, offline atlas for understanding and checking China's Eight Verticals and Eight Horizontals high-speed rail corridors.

[中文](README.md) · **English** · [日本語](README.ja.md)

## Start in 30 seconds

Open [`01_Interactive_Map/index.html`](01_Interactive_Map/index.html) directly. Search or click corridors, sections, stations and junctions. The app starts in Chinese; use the language button to cycle through 中文, English and 日本語.

Offline demo: `01_Interactive_Map/index.html` · Live demo: <https://MuNingWang.github.io/china-hsr-8x8-interactive/>

## Feedback

Feedback is intentionally copy-only: click “Copy issue address” in the detail panel and email a grouped list to **bi1xro@163.com**.

```text
Issue A  https://MuNingWang.github.io/china-hsr-8x8-interactive/#issue=...
Issue B  https://MuNingWang.github.io/china-hsr-8x8-interactive/#issue=...
```

Please include the location, current behavior, and expected correction. No automatic upload is used.

## Build

```powershell
cd 02_Source_Code
pnpm install
pnpm validate
pnpm audit:topology
pnpm build
```

See the [Chinese README](README.md) for the complete project map, data notes, release boundaries, and version history.
