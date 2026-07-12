import { useCallback, useMemo, useRef, useState } from "react";
import { IconInfoCircle, IconMap2, IconRoute2, IconStack2, IconX } from "@tabler/icons-react";
import MapView from "./components/MapView";
import SearchBox from "./components/SearchBox";
import DetailSheet from "./components/DetailSheet";
import FeedbackModal from "./components/FeedbackModal";
import { corridorById, data, segmentById, segmentsForCorridor, statusMeta } from "./lib/network";
import { ui } from "./lib/i18n";

const STORAGE_KEY = "china-hsr-8x8-viewed-segments-v1";

function loadViewed() {
  try { return new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]")); }
  catch { return new Set(); }
}

export default function App() {
  const [axis, setAxis] = useState("vertical");
  const [statuses, setStatuses] = useState(new Set(Object.keys(statusMeta)));
  const [activeCorridorId, setActiveCorridorId] = useState(null);
  const [selectedSegmentId, setSelectedSegmentId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [legendOpen, setLegendOpen] = useState(true);
  const [stationMode, setStationMode] = useState("hub");
  const [language, setLanguage] = useState(() => localStorage.getItem("china-hsr-language") || "zh");
  const [aboutOpen, setAboutOpen] = useState(false);
  const [feedbackContext, setFeedbackContext] = useState(null);
  const viewedRef = useRef(loadViewed());
  const mapRef = useRef(null);
  const text = (key) => ui(language, key);

  const toggleLanguage = () => setLanguage((current) => {
    const next = current === "zh" ? "en" : current === "en" ? "ja" : "zh";
    localStorage.setItem("china-hsr-language", next);
    return next;
  });

  const corridorGroups = useMemo(() => ({
    vertical: data.corridors.filter((item) => item.axis === "vertical"),
    horizontal: data.corridors.filter((item) => item.axis === "horizontal"),
  }), []);

  const markViewed = (id) => {
    viewedRef.current.add(id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...viewedRef.current]));
  };

  const corridorContext = useCallback((segment) => {
    if (activeCorridorId && segment.corridorIds.includes(activeCorridorId)) return activeCorridorId;
    const matching = segment.corridorIds.find((id) => axis === "all" || corridorById.get(id)?.axis === axis);
    return matching ?? segment.corridorIds[0];
  }, [activeCorridorId, axis]);

  const selectSegment = useCallback((id, direct = false) => {
    const segment = segmentById.get(id);
    if (!segment) return;
    const corridorId = corridorContext(segment);
    const sameAwaitingSecondTap = selectedSegmentId === id && detail?.type === "corridor";
    const showSegment = direct || viewedRef.current.has(id) || sameAwaitingSecondTap;
    setSelectedSegmentId(id);
    setActiveCorridorId(corridorId);
    if (showSegment) {
      markViewed(id);
      setDetail({ type: "segment", id });
    } else {
      setDetail({ type: "corridor", id: corridorId });
    }
    mapRef.current?.flyToSegment(id);
  }, [corridorContext, selectedSegmentId, detail]);

  const selectCorridor = (id) => {
    setActiveCorridorId(id);
    setDetail({ type: "corridor", id });
    setSelectedSegmentId(null);
  };

  const selectStation = useCallback((id) => { setDetail({ type: "station", id }); mapRef.current?.flyToStation(id); }, []);
  const selectJunction = useCallback((id) => { setDetail({ type: "junction", id }); mapRef.current?.flyToJunction(id); }, []);

  const onSearchSelect = (item) => {
    if (item.type === "segment") selectSegment(item.id, true);
    if (item.type === "station") selectStation(item.id);
    if (item.type === "junction") selectJunction(item.id);
    if (item.type === "corridor") selectCorridor(item.id);
  };

  const changeAxis = (next) => {
    setAxis(next);
    if (next === "all") {
      setActiveCorridorId(null);
      setSelectedSegmentId(null);
      setDetail(null);
      return;
    }
    if (activeCorridorId && next !== "all" && corridorById.get(activeCorridorId)?.axis !== next) {
      setActiveCorridorId(null);
      setSelectedSegmentId(null);
      setDetail(null);
    }
  };

  const toggleStatus = (status) => {
    setStatuses((current) => {
      const next = new Set(current);
      if (next.has(status) && next.size > 1) next.delete(status); else next.add(status);
      return next;
    });
  };

  const switchMode = (mode) => {
    if (!activeCorridorId) return;
    if (mode === "segment") {
      const firstSegment = selectedSegmentId && segmentsForCorridor(activeCorridorId).some((item) => item.id === selectedSegmentId)
        ? selectedSegmentId
        : segmentsForCorridor(activeCorridorId)[0]?.id;
      if (!firstSegment) return;
      markViewed(firstSegment);
      setSelectedSegmentId(firstSegment);
      setDetail({ type: "segment", id: firstSegment });
      mapRef.current?.flyToSegment(firstSegment);
      return;
    }
    setDetail({ type: "corridor", id: activeCorridorId });
  };

  const resetViewedHistory = () => {
    viewedRef.current = new Set();
    localStorage.removeItem(STORAGE_KEY);
    setSelectedSegmentId(null);
    setActiveCorridorId(null);
    setDetail(null);
    setAboutOpen(false);
  };

  const returnToNetwork = () => {
    setAxis("all");
    setActiveCorridorId(null);
    setSelectedSegmentId(null);
    setDetail(null);
  };

  return (
    <main className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => mapRef.current?.resetView()} aria-label={text("all")}><IconRoute2 size={28} stroke={2.2} /><span>{text("brand")}</span></button>
        <SearchBox onSelect={onSearchSelect} language={language} />
        <nav className="axis-switch" aria-label="通道方向">
          <button className={axis === "all" ? "is-active" : ""} onClick={() => changeAxis("all")}><IconMap2 size={18} />{text("all")}</button>
          <button className={axis === "vertical" ? "is-active" : ""} onClick={() => changeAxis("vertical")}><IconRoute2 size={19} />{text("vertical")}</button>
          <button className={axis === "horizontal" ? "is-active" : ""} onClick={() => changeAxis("horizontal")}><IconRoute2 size={19} className="rotate-icon" />{text("horizontal")}</button>
        </nav>
        <div className="topbar-actions"><button className="language-button" onClick={toggleLanguage} aria-label={text("language")}>{text("language")}</button><button className="icon-button about-button" onClick={() => setAboutOpen(true)} aria-label={text("about")}><IconInfoCircle size={22} /></button></div>
      </header>

      <div className="corridor-strip" aria-label="八纵八横通道筛选">
        {[["vertical", text("vertical")], ["horizontal", text("horizontal")]].map(([groupAxis, label]) => (
          <div className={`corridor-row ${axis === groupAxis || axis === 'all' ? 'is-current' : ''}`} key={groupAxis}>
            <button className="corridor-group-label" onClick={() => changeAxis(groupAxis)}>{label}</button>
            <div className="corridor-row-scroll" role="list" aria-label={`${label}通道`}>
              {corridorGroups[groupAxis].map((corridor) => <button key={corridor.id} className={activeCorridorId === corridor.id ? "is-active" : ""} style={{ "--corridor": corridor.color }} onClick={() => { if (axis !== groupAxis) setAxis(groupAxis); selectCorridor(corridor.id); }}><i />{corridor.short}</button>)}
            </div>
          </div>
        ))}
      </div>

      <section className="map-stage">
        <MapView ref={mapRef} axis={axis} statuses={statuses} activeCorridorId={activeCorridorId} selectedSegmentId={selectedSegmentId} detailType={detail?.type ?? null} stationMode={stationMode} onSegmentClick={selectSegment} onStationClick={selectStation} onJunctionClick={selectJunction} />
        <div className={`legend ${legendOpen ? "is-open" : ""}`}>
          <button onClick={() => setLegendOpen((value) => !value)}><IconStack2 size={19} /><span>{text("legend")}</span></button>
          {legendOpen && <div className="legend-body">
            {Object.entries(statusMeta).map(([key, item]) => <label key={key}><input type="checkbox" checked={statuses.has(key)} onChange={() => toggleStatus(key)} /><span className="line-sample" data-status={key} style={{ "--status": item.color }} />{item.label}</label>)}
            <div className="station-mode" aria-label="车站精细程度">
              <span>{text("station")}</span>
              <button className={stationMode === "hub" ? "is-active" : ""} onClick={() => setStationMode("hub")}>{text("hub")}</button>
              <button className={stationMode === "all" ? "is-active" : ""} onClick={() => setStationMode("all")}>{text("allStations")}</button>
            </div>
          </div>}
        </div>
        <div className="map-credit">{text("mapCredit")}</div>
      </section>

      <DetailSheet detail={detail} selectedSegmentId={selectedSegmentId} activeCorridorId={activeCorridorId} onModeChange={switchMode} onClose={returnToNetwork} onResetNetwork={returnToNetwork} onSelectSegment={selectSegment} onFeedback={(current) => {
        const title = current.type === "segment" ? segmentById.get(current.id)?.name : current.type === "corridor" ? corridorById.get(current.id)?.name : current.type === "station" ? data.stations.find((item) => item.id === current.id)?.name : data.junctionPosts.find((item) => item.id === current.id)?.name;
        const issueKey = current.type === "station" || current.type === "junction" ? "alignment" : current.type === "segment" ? "route-shape" : current.type === "corridor" ? "corridor" : null;
        setFeedbackContext({ ...current, title, issueKey });
      }} />

      {feedbackContext && <FeedbackModal context={feedbackContext} language={language} onClose={() => setFeedbackContext(null)} />}

      {aboutOpen && <div className="modal-backdrop" onPointerDown={(event) => { if (event.target === event.currentTarget) setAboutOpen(false); }}>
        <section className="about-modal" role="dialog" aria-modal="true" aria-labelledby="about-title">
          <button className="icon-button modal-close" onClick={() => setAboutOpen(false)} aria-label="关闭"><IconX size={21} /></button>
          <IconMap2 size={30} />
          <h2 id="about-title">{text("aboutTitle")}</h2>
          <p>{language === "zh" ? "本应用按《中长期铁路网规划》中的八纵八横主通道组织线路，并把构成通道的实际铁路项目拆成独立可点区段。" : "This atlas organizes railway projects by the national Eight Verticals and Eight Horizontals corridors, with each constituent project as an independent clickable section."}</p>
          <p>{data.meta.geometryNote}</p>
          <p>{data.meta.statusNote}</p>
          <p className="compliance-warning"><b>{text("compliance")}</b>{data.meta.publicationCompliance}</p>
          <p><b>{text("clickRule")}</b>{language === "zh" ? "第一次点未读区段先看大通道；再次点进入区段。看过的区段以后直接打开。详情底部可随时切换“大通道/区段”。" : "The first click on an unread section opens its corridor; the next click opens the section. Viewed sections open directly, and the footer switches between corridor and section."}</p>
          <button className="secondary-action" type="button" onClick={resetViewedHistory}>{text("clearHistory")}</button>
          <p className="snapshot">{text("snapshot")}：{data.meta.snapshotDate} · {data.segments.length} {language === "zh" ? "个区段" : "sections"}</p>
        </section>
      </div>}
    </main>
  );
}
