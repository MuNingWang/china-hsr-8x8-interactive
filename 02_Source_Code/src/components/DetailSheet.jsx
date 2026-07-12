import { useMemo, useRef, useState } from "react";
import { IconArrowsExchange, IconChevronDown, IconChevronLeft, IconChevronRight, IconMapPin, IconRoute, IconRulerMeasure, IconTopologyStar3, IconX } from "@tabler/icons-react";
import { corridorById, data, relatedSegmentsForStation, segmentById, segmentsForCorridor, stationById, stationName, statusMeta } from "../lib/network";

function Stat({ label, value, icon: Icon }) {
  return <div className="stat"><Icon size={21} aria-hidden="true" /><span><small>{label}</small><strong>{value}</strong></span></div>;
}

export default function DetailSheet({ detail, selectedSegmentId, activeCorridorId, onModeChange, onClose, onResetNetwork, onSelectSegment, onFeedback }) {
  const [snap, setSnap] = useState("mid");
  const dragRef = useRef(null);
  const segment = selectedSegmentId ? segmentById.get(selectedSegmentId) : null;
  const corridor = activeCorridorId ? corridorById.get(activeCorridorId) : null;
  const corridorSegments = useMemo(() => corridor ? segmentsForCorridor(corridor.id) : [], [corridor]);
  const currentIndex = segment ? corridorSegments.findIndex((item) => item.id === segment.id) : -1;

  const pointerDown = (event) => {
    dragRef.current = { y: event.clientY, start: document.querySelector(".detail-sheet")?.getBoundingClientRect().height ?? 320 };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const pointerMove = (event) => {
    if (!dragRef.current) return;
    const maxHeight = window.innerWidth <= 900 ? window.innerHeight * 0.68 : window.innerHeight * 0.62;
    const height = Math.max(82, Math.min(maxHeight, dragRef.current.start + dragRef.current.y - event.clientY));
    document.documentElement.style.setProperty("--sheet-drag-height", `${height}px`);
  };
  const pointerUp = () => {
    const height = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sheet-drag-height")) || 300;
    setSnap(height < 150 ? "collapsed" : height > window.innerHeight * 0.5 ? "full" : "mid");
    document.documentElement.style.removeProperty("--sheet-drag-height");
    dragRef.current = null;
  };

  if (!detail) return null;

  const goAdjacent = (offset) => {
    if (!corridorSegments.length) return;
    const next = corridorSegments[(currentIndex + offset + corridorSegments.length) % corridorSegments.length];
    onSelectSegment(next.id, true);
  };

  const renderCorridor = () => {
    const counts = corridorSegments.reduce((acc, item) => ({ ...acc, [item.status]: (acc[item.status] ?? 0) + 1 }), {});
    return (
      <>
        <div className="sheet-kicker"><span className="corridor-pill" style={{ "--pill": corridor.color }}>{corridor.axis === "vertical" ? "八纵" : "八横"} · {corridor.short}</span></div>
        <h2>{corridor.name}</h2>
        <p className="corridor-route">{corridor.route}</p>
        <p className="sheet-note">{corridor.summary}</p>
        <div className="why-card"><b>为什么值得关注</b><span>{corridor.axis === "vertical" ? "它把跨区域的南北城市群组织为连续的高速客运骨架。" : "它把东西向城市群和既有纵向通道连接为更完整的网络。"}</span></div>
        <div className="encyclopedia-card"><b>通道百科</b><span>覆盖走向：{corridor.route}</span><span>独立区段：{corridorSegments.length} 个</span><span>实际铁路项目按区段拆分，便于逐段核对。</span></div>
        <div className="status-summary">
          <span><b>{corridorSegments.length}</b> 个独立区段</span>
          {Object.entries(statusMeta).map(([key, item]) => <span key={key}><i style={{ background: item.color }} />{item.label} {counts[key] ?? 0}</span>)}
        </div>
      </>
    );
  };

  const renderSegment = () => (
    <>
      <div className="sheet-kicker"><span className="corridor-pill" style={{ "--pill": corridor?.color }}>{corridor?.short ?? "相关通道"}</span><span className="status-badge" data-status={segment.status}>{statusMeta[segment.status].label}</span></div>
      <h2>{segment.name}</h2>
      <div className="endpoints"><span>{stationName(segment.from)}</span><i /><span>{stationName(segment.to)}</span></div>
      <div className="stats-grid">
        <Stat icon={IconRulerMeasure} label="设计/线路速度" value={segment.speed} />
        <Stat icon={IconRoute} label="开通或建设状态" value={segment.opened} />
        <Stat icon={IconMapPin} label="所属大通道" value={segment.corridorIds.map((id) => corridorById.get(id)?.short).join(" / ")} />
      </div>
      <p className="sheet-note">{segment.note}</p>
      <div className="encyclopedia-card"><b>线路百科</b><span>区间：{stationName(segment.from)} → {stationName(segment.to)}</span><span>所属通道：{segment.corridorIds.map((id) => corridorById.get(id)?.name).join(" / ")}</span><span>线位为面向爱好者的示意配准，不替代工程中心线。</span></div>
      {segment.aliases.length > 0 && <p className="aliases"><b>常用名称：</b>{segment.aliases.join("、")}</p>}
    </>
  );

  const renderStation = () => {
    const station = stationById.get(detail.id);
    const related = relatedSegmentsForStation(station.id);
    return <><div className="sheet-kicker"><span className="neutral-pill"><IconMapPin size={16} />车站</span></div><h2>{station.name}</h2><p className="sheet-note">地图坐标：{station.lat.toFixed(3)}°N，{station.lng.toFixed(3)}°E</p><div className="encyclopedia-card"><b>车站百科</b><span>关联线路：{related.length} 条</span><span>低缩放时同城多站点合并显示，放大后恢复相对位置。</span></div><div className="related-list">{related.slice(0, 8).map((item) => <button key={item.id} onClick={() => onSelectSegment(item.id, true)}>{item.name}<IconChevronRight size={18} /></button>)}</div>{related.length > 8 && <p className="aliases">另有 {related.length - 8} 条关联线路，可通过搜索线路名继续查看。</p>}</>;
  };

  const renderJunction = () => {
    const post = data.junctionPosts.find((item) => item.id === detail.id);
    return <><div className="sheet-kicker"><span className="neutral-pill"><IconTopologyStar3 size={16} />线路所</span></div><h2>{post.name}</h2><p className="sheet-note">{post.description}</p><div className="encyclopedia-card"><b>线路所百科</b><span>用于识别线路交会、联络或接入关系。</span><span>点位为本地图集的显示坐标，欢迎反馈明显偏差。</span></div><p className="aliases">地图坐标：{post.lat.toFixed(3)}°N，{post.lng.toFixed(3)}°E</p></>;
  };

  return (
    <section className={`detail-sheet snap-${snap}`} aria-live="polite">
      <div className="sheet-handle" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onDoubleClick={() => setSnap(snap === "collapsed" ? "mid" : "collapsed")}>
        <span /><button className="icon-button" onClick={() => setSnap(snap === "collapsed" ? "mid" : "collapsed")} aria-label={snap === "collapsed" ? "展开详情" : "收起详情"}><IconChevronDown size={22} /></button>
      </div>
      <button className="icon-button sheet-close" onClick={onClose} aria-label="返回全网并关闭详情"><IconX size={20} /></button>
      <div className="sheet-content">
        {detail.type === "corridor" && corridor && renderCorridor()}
        {detail.type === "segment" && segment && renderSegment()}
        {detail.type === "station" && renderStation()}
        {detail.type === "junction" && renderJunction()}
        <button className="feedback-button" type="button" onClick={() => onFeedback(detail)}>⚑ 反馈勘误</button>
      </div>
      {(detail.type === "corridor" || detail.type === "segment") && corridor && (
        <footer className="sheet-actions">
          <button className="secondary-button" disabled={!segment} onClick={() => goAdjacent(-1)}><IconChevronLeft size={21} />上一段</button>
          <button className="mode-button" onClick={() => onModeChange(detail.type === "corridor" ? "segment" : "corridor")}><IconArrowsExchange size={20} />{detail.type === "corridor" ? "查看区段" : "查看大通道"}</button>
          <button className="primary-button" disabled={!segment} onClick={() => goAdjacent(1)}>下一段<IconChevronRight size={21} /></button>
          <button className="sheet-network-reset" type="button" onClick={onResetNetwork}>↗ 回到全网</button>
        </footer>
      )}
    </section>
  );
}
