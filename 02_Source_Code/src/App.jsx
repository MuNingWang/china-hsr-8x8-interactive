import { useCallback, useMemo, useRef, useState } from "react";
import { IconArrowsDiff, IconInfoCircle, IconMap2, IconRoute2, IconStack2, IconX } from "@tabler/icons-react";
import MapView from "./components/MapView";
import SearchBox from "./components/SearchBox";
import DetailSheet from "./components/DetailSheet";
import FeedbackModal from "./components/FeedbackModal";
import TimelineControl from "./components/TimelineControl";
import ComparePanel from "./components/ComparePanel";
import { corridorById, data, segmentById, segmentsForCorridor, statusMeta } from "./lib/network";
import { ui } from "./lib/i18n";

export default function App() {
  const [axis, setAxis] = useState("all");
  const [statuses, setStatuses] = useState(new Set(Object.keys(statusMeta)));
  const [activeCorridorId, setActiveCorridorId] = useState(null);
  const [selectedSegmentId, setSelectedSegmentId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [legendOpen, setLegendOpen] = useState(true);
  const [stationMode, setStationMode] = useState("hub");
  const [language, setLanguage] = useState(() => localStorage.getItem("china-hsr-language") || "zh");
  const [aboutOpen, setAboutOpen] = useState(false);
  const [feedbackContext, setFeedbackContext] = useState(null);
  const [corridorOpen, setCorridorOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareCorridorIds, setCompareCorridorIds] = useState([]);
  const [timelineYear, setTimelineYear] = useState(2026);
  const mapRef = useRef(null);
  const text = (key) => ui(language, key);

  const corridorGroups = useMemo(() => ({
    vertical: data.corridors.filter((item) => item.axis === "vertical"),
    horizontal: data.corridors.filter((item) => item.axis === "horizontal"),
  }), []);

  const corridorContext = useCallback((segment) => {
    if (activeCorridorId && segment.corridorIds.includes(activeCorridorId)) return activeCorridorId;
    return segment.corridorIds[0];
  }, [activeCorridorId]);

  const selectSegment = useCallback((id) => {
    const segment = segmentById.get(id);
    if (!segment) return;
    const corridorId = corridorContext(segment);
    setSelectedSegmentId(id);
    setActiveCorridorId(corridorId);
    setDetail({ type: "segment", id });
    mapRef.current?.flyToSegment(id);
  }, [corridorContext]);

  const selectCorridor = useCallback((id) => {
    const corridor = corridorById.get(id);
    if (!corridor) return;
    setAxis(corridor.axis);
    setActiveCorridorId(id);
    setSelectedSegmentId(null);
    setDetail({ type: "corridor", id });
    setCorridorOpen(false);
  }, []);

  const selectStation = useCallback((id) => { setDetail({ type: "station", id }); mapRef.current?.flyToStation(id); }, []);
  const selectJunction = useCallback((id) => { setDetail({ type: "junction", id }); mapRef.current?.flyToJunction(id); }, []);
  const onSearchSelect = (item) => {
    if (item.type === "segment") selectSegment(item.id);
    if (item.type === "station") selectStation(item.id);
    if (item.type === "junction") selectJunction(item.id);
    if (item.type === "corridor") selectCorridor(item.id);
  };

  const toggleStatus = (status) => setStatuses((current) => {
    const next = new Set(current);
    if (next.has(status) && next.size > 1) next.delete(status); else next.add(status);
    return next;
  });

  const switchMode = (mode) => {
    if (!activeCorridorId) return;
    if (mode === "segment") {
      const first = selectedSegmentId && segmentsForCorridor(activeCorridorId).some((item) => item.id === selectedSegmentId)
        ? selectedSegmentId : segmentsForCorridor(activeCorridorId)[0]?.id;
      if (first) selectSegment(first);
      return;
    }
    setSelectedSegmentId(null);
    setDetail({ type: "corridor", id: activeCorridorId });
  };

  const returnToNetwork = () => { setAxis("all"); setActiveCorridorId(null); setSelectedSegmentId(null); setDetail(null); };
  const toggleCompare = (id) => setCompareCorridorIds((current) => current.includes(id) ? current.filter((item) => item !== id) : current.length < 2 ? [...current, id] : [current[1], id]);
  const toggleLanguage = () => setLanguage((current) => { const next = current === "zh" ? "en" : "zh"; localStorage.setItem("china-hsr-language", next); return next; });

  return <main className="app-shell">
    <header className="topbar">
      <button className="brand" onClick={() => { returnToNetwork(); mapRef.current?.resetView(); }} aria-label={text("all")}><IconRoute2 size={28} stroke={2.2} /><span>{text("brand")}</span></button>
      <SearchBox onSelect={onSearchSelect} language={language} />
      <nav className="axis-switch" aria-label="通道方向">
        <button className={axis === "all" ? "is-active" : ""} onClick={() => setAxis("all")}><IconMap2 size={18} />{text("all")}</button>
        <button className={axis === "vertical" ? "is-active" : ""} onClick={() => setAxis("vertical")}><IconRoute2 size={19} />{text("vertical")}</button>
        <button className={axis === "horizontal" ? "is-active" : ""} onClick={() => setAxis("horizontal")}><IconRoute2 size={19} className="rotate-icon" />{text("horizontal")}</button>
      </nav>
      <div className="topbar-actions"><button className="text-action" onClick={() => setCorridorOpen((open) => !open)}>选择通道</button><button className={`icon-button compare-trigger ${compareOpen ? "is-active" : ""}`} onClick={() => setCompareOpen((open) => !open)} aria-label="通道对比"><IconArrowsDiff size={21} /></button><button className="language-button" onClick={toggleLanguage}>{text("language")}</button><button className="icon-button about-button" onClick={() => setAboutOpen(true)} aria-label={text("about")}><IconInfoCircle size={22} /></button></div>
    </header>

    {corridorOpen && <section className="corridor-strip" aria-label="八纵八横通道筛选">
      {[['vertical', text('vertical')], ['horizontal', text('horizontal')]].map(([groupAxis, label]) => <div className={`corridor-row ${axis === groupAxis || axis === 'all' ? 'is-current' : ''}`} key={groupAxis}>
        <button className="corridor-group-label" onClick={() => setAxis(groupAxis)}>{label}</button>
        <div className="corridor-row-scroll" role="list" aria-label={`${label}通道`}>{corridorGroups[groupAxis].map((corridor) => <button key={corridor.id} className={activeCorridorId === corridor.id ? "is-active" : ""} style={{ "--corridor": corridor.color }} onClick={() => selectCorridor(corridor.id)}><i />{corridor.short}</button>)}</div>
      </div>)}
    </section>}

    <section className={`map-stage ${corridorOpen ? "with-corridors" : ""}`}>
      <MapView ref={mapRef} axis={axis} statuses={statuses} activeCorridorId={activeCorridorId} compareCorridorIds={compareCorridorIds} selectedSegmentId={selectedSegmentId} detailType={detail?.type ?? null} stationMode={stationMode} timelineYear={timelineYear} onSegmentClick={selectSegment} onStationClick={selectStation} onJunctionClick={selectJunction} />
      {!detail && !corridorOpen && !compareOpen && <section className="atlas-intro"><span>中国高铁八纵八横互动图谱</span><h1>从一条通道开始，读懂全国高铁网络。</h1><p>浏览通道、区段与车站；用时间线看网络如何建成。</p><button onClick={() => setCorridorOpen(true)}>选择一条通道</button></section>}
      <TimelineControl year={timelineYear} onChange={setTimelineYear} />
      {compareOpen && <ComparePanel ids={compareCorridorIds} onToggle={toggleCompare} onClose={() => setCompareOpen(false)} />}
      <div className={`legend ${legendOpen ? "is-open" : ""}`}><button onClick={() => setLegendOpen((value) => !value)}><IconStack2 size={19} /><span>{text("legend")}</span></button>{legendOpen && <div className="legend-body">{Object.entries(statusMeta).map(([key, item]) => <label key={key}><input type="checkbox" checked={statuses.has(key)} onChange={() => toggleStatus(key)} /><span className="line-sample" data-status={key} style={{ "--status": item.color }} />{item.label}</label>)}<div className="station-mode"><span>{text("station")}</span><button className={stationMode === "hub" ? "is-active" : ""} onClick={() => setStationMode("hub")}>{text("hub")}</button><button className={stationMode === "all" ? "is-active" : ""} onClick={() => setStationMode("all")}>{text("allStations")}</button></div></div>}</div>
      <div className="map-credit">{text("mapCredit")}</div>
    </section>

    <DetailSheet detail={detail} selectedSegmentId={selectedSegmentId} activeCorridorId={activeCorridorId} onModeChange={switchMode} onClose={returnToNetwork} onResetNetwork={returnToNetwork} onSelectSegment={selectSegment} onFeedback={(current) => { const title = current.type === "segment" ? segmentById.get(current.id)?.name : current.type === "corridor" ? corridorById.get(current.id)?.name : current.type === "station" ? data.stations.find((item) => item.id === current.id)?.name : data.junctionPosts.find((item) => item.id === current.id)?.name; setFeedbackContext({ ...current, title }); }} />
    {feedbackContext && <FeedbackModal context={feedbackContext} language={language} onClose={() => setFeedbackContext(null)} />}
    {aboutOpen && <div className="modal-backdrop" onPointerDown={(event) => { if (event.target === event.currentTarget) setAboutOpen(false); }}><section className="about-modal" role="dialog" aria-modal="true" aria-labelledby="about-title"><button className="icon-button modal-close" onClick={() => setAboutOpen(false)} aria-label="关闭"><IconX size={21} /></button><IconMap2 size={30} /><h2 id="about-title">{text("aboutTitle")}</h2><p>本图谱按《中长期铁路网规划》的八纵八横主通道组织铁路项目，强调通道、区段和网络演化之间的关系。</p><p>{data.meta.geometryNote}</p><p>{data.meta.statusNote}</p><p className="compliance-warning"><b>{text("compliance")}</b>{data.meta.publicationCompliance}</p><p className="snapshot">{text("snapshot")}：{data.meta.snapshotDate} · {data.segments.length} 个区段</p></section></div>}
  </main>;
}
