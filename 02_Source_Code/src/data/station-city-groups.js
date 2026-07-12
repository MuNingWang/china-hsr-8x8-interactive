// Only cities with multiple named stations are grouped at the national view.
// At closer zoom levels every station keeps its own geographic position.
export const stationCityGroups = [
  { id: "beijing", name: "北京", stationIds: ["beijing", "beijing_w", "beijing_n", "beijing_cy"] },
  { id: "haikou", name: "海口", stationIds: ["haikou", "haikou_main", "meilan"] },
];

export const stationCityGroupByStation = new Map(
  stationCityGroups.flatMap((group) => group.stationIds.map((stationId) => [stationId, group])),
);
