import { readFileSync } from "node:fs";

const data = JSON.parse(readFileSync(new URL("../src/data/network-data.json", import.meta.url), "utf8"));
const errors = [];
const requireUnique = (items, label) => {
  const ids = new Set();
  for (const item of items) {
    if (!item.id) errors.push(`${label}: missing id`);
    if (ids.has(item.id)) errors.push(`${label}: duplicate id ${item.id}`);
    ids.add(item.id);
  }
  return ids;
};

const corridorIds = requireUnique(data.corridors, "corridor");
const stationIds = requireUnique(data.stations, "station");
requireUnique(data.segments, "segment");
requireUnique(data.junctionPosts, "junction post");

for (const station of data.stations) {
  if (!Number.isFinite(station.lat) || !Number.isFinite(station.lng)) errors.push(`station ${station.id}: invalid coordinates`);
  if (station.lat < 15 || station.lat > 55 || station.lng < 70 || station.lng > 140) errors.push(`station ${station.id}: coordinates outside China review bounds`);
}

for (const segment of data.segments) {
  for (const field of ["name", "from", "to", "status", "speed", "opened", "note"]) if (!segment[field]) errors.push(`segment ${segment.id}: missing ${field}`);
  if (!["operating", "construction", "planned"].includes(segment.status)) errors.push(`segment ${segment.id}: invalid status ${segment.status}`);
  if (!Array.isArray(segment.nodes) || segment.nodes.length < 2) errors.push(`segment ${segment.id}: needs at least two nodes`);
  for (const node of segment.nodes ?? []) if (!stationIds.has(node)) errors.push(`segment ${segment.id}: unknown node ${node}`);
  for (const corridor of segment.corridorIds ?? []) if (!corridorIds.has(corridor)) errors.push(`segment ${segment.id}: unknown corridor ${corridor}`);
  if (!segment.corridorIds?.length) errors.push(`segment ${segment.id}: no corridor`);
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`Validated ${data.corridors.length} corridors, ${data.segments.length} segments, ${data.stations.length} stations, ${data.junctionPosts.length} junction posts.`);
