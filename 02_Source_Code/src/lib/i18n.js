const dictionary = {
  zh: {
    brand: "中国高铁八纵八横", all: "全网", vertical: "八纵", horizontal: "八横", about: "数据说明",
    legend: "图例与状态", station: "车站", hub: "枢纽", allStations: "全部", language: "English",
    searchPlaceholder: "搜索通道、线路、车站或线路所", clearSearch: "清空搜索", backNetwork: "← 返回全网",
    mapCredit: "底图：自然资源部 GS(2023)2765号 · WGS84 线路数据 · 标准图像素配准",
    aboutTitle: "地图与数据说明", compliance: "公开发布提示：", clickRule: "点击规则：",
    clearHistory: "清除区段已读记录", snapshot: "数据快照", feedback: "复制问题地址", close: "关闭"
  },
  en: {
    brand: "China HSR · Eight Verticals & Eight Horizontals", all: "Network", vertical: "8 Verticals", horizontal: "8 Horizontals", about: "Data notes",
    legend: "Legend & status", station: "Stations", hub: "Hubs", allStations: "All", language: "日本語",
    searchPlaceholder: "Search corridors, lines, stations or junctions", clearSearch: "Clear search", backNetwork: "← Back to network",
    mapCredit: "Base map: MNR GS(2023)2765 · WGS84 railway data · pixel-registered display",
    aboutTitle: "Map & data notes", compliance: "Public-release note: ", clickRule: "Click behavior: ",
    clearHistory: "Clear viewed-section history", snapshot: "Data snapshot", feedback: "Copy issue address", close: "Close"
  },
  ja: {
    brand: "中国高速鉄道・八縦八横", all: "全ネットワーク", vertical: "八縦", horizontal: "八横", about: "データ説明",
    legend: "凡例と状態", station: "駅", hub: "拠点駅", allStations: "すべて", language: "中文",
    searchPlaceholder: "回廊・路線・駅・分岐点を検索", clearSearch: "検索をクリア", backNetwork: "← 全ネットワークに戻る",
    mapCredit: "背景地図：中国自然資源部 GS(2023)2765号 · WGS84 鉄道データ",
    aboutTitle: "地図とデータについて", compliance: "公開に関する注意：", clickRule: "クリックの使い方：",
    clearHistory: "閲覧済み区間を消去", snapshot: "データスナップショット", feedback: "問題のアドレスをコピー", close: "閉じる"
  }
};

export function ui(language, key) {
  return dictionary[language]?.[key] ?? dictionary.zh[key] ?? key;
}
