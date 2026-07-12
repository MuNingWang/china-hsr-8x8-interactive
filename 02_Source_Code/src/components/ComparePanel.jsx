import { IconArrowsDiff, IconX } from "@tabler/icons-react";
import { data, segmentsForCorridor, statusMeta } from "../lib/network";

function CorridorCard({ corridor }) {
  const segments = segmentsForCorridor(corridor.id);
  const counts = segments.reduce((total, item) => ({ ...total, [item.status]: (total[item.status] ?? 0) + 1 }), {});
  return <article className="compare-card" style={{ "--compare": corridor.color }}>
    <span>{corridor.axis === "vertical" ? "八纵" : "八横"} · {corridor.short}</span>
    <h3>{corridor.name}</h3>
    <p>{corridor.summary}</p>
    <div>{Object.entries(statusMeta).map(([key, meta]) => <small key={key}><i style={{ background: meta.color }} />{meta.label} {counts[key] ?? 0}</small>)}</div>
  </article>;
}

export default function ComparePanel({ ids, onToggle, onClose }) {
  const selected = data.corridors.filter((item) => ids.includes(item.id));
  return <section className="compare-panel" aria-label="通道对比">
    <div className="compare-heading"><span><IconArrowsDiff size={19} />通道对比</span><button onClick={onClose} aria-label="关闭对比"><IconX size={18} /></button></div>
    <p>选择两条通道，在地图上并列高亮并比较其建设状态。</p>
    <div className="compare-choice">{data.corridors.map((item) => <button key={item.id} className={ids.includes(item.id) ? "is-active" : ""} style={{ "--corridor": item.color }} onClick={() => onToggle(item.id)}><i />{item.short}</button>)}</div>
    {selected.length === 2 && <div className="compare-cards"><CorridorCard corridor={selected[0]} /><CorridorCard corridor={selected[1]} /></div>}
  </section>;
}
