import fs from "node:fs";

const data = JSON.parse(fs.readFileSync(new URL("../src/data/network-data.json", import.meta.url), "utf8"));
const stations = new Map(data.stations.map((station) => [station.id, station]));
const problems = [];
const maxHopKm = 350;

for (const segment of data.segments) {
  if (segment.nodes[0] !== segment.from || segment.nodes.at(-1) !== segment.to) {
    problems.push(`${segment.id}: nodes must start at from and end at to`);
  }
  for (const id of segment.nodes) if (!stations.has(id)) problems.push(`${segment.id}: missing station ${id}`);
  for (let index = 1; index < segment.nodes.length; index += 1) {
    const a = stations.get(segment.nodes[index - 1]);
    const b = stations.get(segment.nodes[index]);
    if (!a || !b) continue;
    const km = Math.hypot((a.lat - b.lat) * 111, (a.lng - b.lng) * 90);
    if (km > maxHopKm && segment.status !== "planned") {
      problems.push(`${segment.id}: ${Math.round(km)} km hop ${a.id} -> ${b.id}`);
    }
  }
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Topology audit passed: ${data.segments.length} segments, ${data.stations.length} stations, no endpoint/missing-node/long-hop errors.`);
}
