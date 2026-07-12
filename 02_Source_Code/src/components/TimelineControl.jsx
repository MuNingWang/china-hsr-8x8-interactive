const STOPS = [
  { year: 2016, label: "2016", note: "规划提出后" },
  { year: 2020, label: "2020", note: "网络成形" },
  { year: 2024, label: "2024", note: "持续扩展" },
  { year: 2026, label: "2026", note: "数据快照" },
  { year: 2035, label: "远景", note: "含在建与规划" },
];

export default function TimelineControl({ year, onChange }) {
  return <section className="timeline-control" aria-label="铁路网络演化时间线">
    <div><b>网络演化</b><span>{STOPS.find((item) => item.year === year)?.note}</span></div>
    <div className="timeline-stops">
      {STOPS.map((item) => <button key={item.year} className={year === item.year ? "is-active" : ""} onClick={() => onChange(item.year)}>
        <i /><strong>{item.label}</strong>
      </button>)}
    </div>
  </section>;
}
