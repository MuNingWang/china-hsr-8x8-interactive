import networkData from "../data/network-data.json";

export const data = networkData;
export const corridorById = new Map(data.corridors.map((item) => [item.id, item]));
export const stationById = new Map(data.stations.map((item) => [item.id, item]));
export const segmentById = new Map(data.segments.map((item) => [item.id, item]));

export const statusMeta = {
  operating: { label: "运营中", color: "#138866", dash: null },
  construction: { label: "建设中", color: "#e47d1b", dash: "8 7" },
  planned: { label: "规划中", color: "#7c8797", dash: "4 7" },
};

export function stationName(id) {
  return stationById.get(id)?.name ?? id;
}

export function segmentsForCorridor(corridorId) {
  return data.segments.filter((segment) => segment.corridorIds.includes(corridorId));
}

export function corridorForSegment(segment, preferredCorridorId) {
  if (preferredCorridorId && segment.corridorIds.includes(preferredCorridorId)) {
    return corridorById.get(preferredCorridorId);
  }
  return corridorById.get(segment.corridorIds[0]);
}

export function segmentCoordinates(segment) {
  if (Array.isArray(segment.geometry) && segment.geometry.length >= 2) return segment.geometry;
  return segment.nodes
    .map((id) => stationById.get(id))
    .filter(Boolean)
    .map((station) => [station.lat, station.lng]);
}

function normalize(value) {
  return String(value ?? "")
    .toLocaleLowerCase("zh-CN")
    .replace(/[\s·—–\-（）()]/g, "")
    .replace(/高速铁路|客运专线|城际铁路|铁路|高铁|客专|线路所|车站|站/g, "");
}

function editDistance(a, b) {
  if (!a || !b) return Math.max(a.length, b.length);
  const previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = previous[0];
    previous[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const old = previous[j];
      previous[j] = Math.min(
        previous[j] + 1,
        previous[j - 1] + 1,
        diagonal + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      diagonal = old;
    }
  }
  return previous[b.length];
}

function score(query, candidate) {
  const q = normalize(query);
  const c = normalize(candidate);
  if (!q || !c) return -1;
  if (c === q) return 120;
  if (c.startsWith(q)) return 105 - Math.min(c.length - q.length, 12);
  const at = c.indexOf(q);
  if (at >= 0) return 92 - Math.min(at, 18);
  let cursor = 0;
  for (const char of q) {
    cursor = c.indexOf(char, cursor);
    if (cursor < 0) break;
    cursor += 1;
  }
  if (cursor > 0) return 64 - Math.min(c.length - q.length, 20);
  if (q.length >= 2 && Math.abs(q.length - c.length) <= 2) {
    const distance = editDistance(q, c);
    if (distance <= Math.min(2, Math.ceil(q.length / 3))) return 48 - distance * 8;
  }
  return -1;
}

function bestScore(query, values) {
  return Math.max(...values.map((value) => score(query, value)));
}

export function searchNetwork(query, limit = 24) {
  if (!query.trim()) return [];
  const stationLines = new Map();
  for (const segment of data.segments) {
    for (const node of segment.nodes) {
      const names = stationLines.get(node) ?? [];
      names.push(segment.name, ...segment.aliases);
      stationLines.set(node, names);
    }
  }

  const results = [];
  for (const segment of data.segments) {
    const corridorNames = segment.corridorIds.map((id) => corridorById.get(id)?.name ?? "");
    const s = bestScore(query, [segment.name, ...segment.aliases, ...corridorNames]);
    if (s >= 0) {
      results.push({ type: "segment", id: segment.id, title: segment.name, subtitle: `${stationName(segment.from)} → ${stationName(segment.to)}`, score: s + 4 });
    }
  }
  for (const station of data.stations) {
    const s = bestScore(query, [station.name, ...station.aliases, ...(stationLines.get(station.id) ?? [])]);
    if (s >= 0) {
      results.push({ type: "station", id: station.id, title: station.name, subtitle: `车站 · 关联 ${new Set(stationLines.get(station.id) ?? []).size} 条线路名称`, score: s });
    }
  }
  for (const post of data.junctionPosts) {
    const s = bestScore(query, [post.name, post.description]);
    if (s >= 0) results.push({ type: "junction", id: post.id, title: post.name, subtitle: `线路所 · ${post.description}`, score: s + 2 });
  }
  for (const corridor of data.corridors) {
    const s = bestScore(query, [corridor.name, corridor.short, corridor.route]);
    if (s >= 0) results.push({ type: "corridor", id: corridor.id, title: corridor.name, subtitle: corridor.route, score: s });
  }
  return results.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, "zh-CN")).slice(0, limit);
}

export function relatedSegmentsForStation(stationId) {
  return data.segments.filter((segment) => segment.nodes.includes(stationId));
}
