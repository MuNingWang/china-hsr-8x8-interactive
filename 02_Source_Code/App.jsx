import { useCallback, useMemo, useRef, useState } from "react";
import { IconInfoCircle, IconMap2, IconRoute2, IconStack2, IconX } from "@tabler/icons-react";
import MapView from "./components/MapView";
import SearchBox from "./components/SearchBox";
import DetailSheet from "./components/DetailSheet";
import { corridorById, data, segmentById, segmentsForCorridor, statusMeta } from "./lib/network";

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
  const [selectionMode, setSelectionMode] = useState("auto");
  const [aboutOpen, setAboutOpen] = useState(false);
  const viewedRef = useRef(loadViewed());
  const mapRef = useRef(null);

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
        <button className="brand" onClick={() => mapRef.current?.resetView()} aria-label="返回全国视图"><IconRoute2 size={28} stroke={2.2} /><span>中国高铁八纵八横</span></button>
        <SearchBox onSelect={onSearchSelect} />
        <nav className="axis-switch" aria-label="通道方向">
          <button className={axis === "all" ? "is-active" : ""} onClick={() => changeAxis("all")}><IconMap2 size={18} />全网</button>
          <button className={axis === "vertical" ? "is-active" : ""} onClick={() => changeAxis("vertical")}><IconRoute2 size={19} />八纵</button>
          <button className={axis === "horizontal" ? "is-active" : ""} onClick={() => changeAxis("horizontal")}><IconRoute2 size={19} className="rotate-icon" />八横</button>
        </nav>
        <button className="icon-button about-button" onClick={() => setAboutOpen(true)} aria-label="数据说明"><IconInfoCircle size={22} /></button>
      </header>

      <div className="corridor-strip" aria-label="八纵八横通道筛选">
        {[['vertical', '八纵'], ['horizontal', '八横']].map(([groupAxis, label]) => (
          <div className={`corridor-row ${axis === groupAxis || axis === 'all' ? 'is-current' : ''}`} key={groupAxis}>
            <button className="corridor-group-label" onClick={() => changeAxis(groupAxis)}>{label}</button>
            <div className="corridor-row-scroll" role="list" aria-label={`${label}通道`}>
              {corridorGroups[groupAxis].map((corridor) => <button key={corridor.id} className={activeCorridorId === corridor.id ? "is-active" : ""} style={{ "--corridor": corridor.color }} onClick={() => { if (axis !== groupAxis) setAxis(groupAxis); selectCorridor(corridor.id); }}><i />{corridor.short}</button>)}
            </div>
          </div>
        ))}
      </div>

      <section className="map-stage">
        <MapView ref={mapRef} axis={axis} statuses={statuses} activeCorridorId={activeCorridorId} selectedSegmentId={selectedSegmentId} detailType={detail?.type ?? null} stationMode={stationMode} selectionMode={selectionMode} onSegmentClick={selectSegment} onStationClick={selectStation} onJunctionClick={selectJunction} />
        <div className={`legend ${legendOpen ? "is-open" : ""}`}>
          <button onClick={() => setLegendOpen((value) => !value)}><IconStack2 size={19} /><span>图例与状态</span></button>
          {legendOpen && <div className="legend-body">
            {Object.entries(statusMeta).map(([key, item]) => <label key={key}><input type="checkbox" checked={statuses.has(key)} onChange={() => toggleStatus(key)} /><span className="line-sample" data-status={key} style={{ "--status": item.color }} />{item.label}</label>)}
            <div className="station-mode" aria-label="车站精细程度">
              <span>车站</span>
              <button className={stationMode === "hub" ? "is-active" : ""} onClick={() => setStationMode("hub")}>枢纽</button>
              <button className={stationMode === "all" ? "is-active" : ""} onClick={() => setStationMode("all")}>全部</button>
            </div>
            <div className="selection-mode" aria-label="点击对象">
              <span>点击</span>
              <button className={selectionMode === "auto" ? "is-active" : ""} onClick={() => setSelectionMode("auto")}>自动</button>
              <button className={selectionMode === "line" ? "is-active" : ""} onClick={() => setSelectionMode("line")}>线路</button>
              <button className={selectionMode === "station" ? "is-active" : ""} onClick={() => setSelectionMode("station")}>车站</button>
            </div>
          </div>}
        </div>
        <div className="map-credit">底图：自然资源部 GS(2023)2765号 · WGS84 线路数据 · 标准图像素配准</div>
      </section>

      <DetailSheet detail={detail} selectedSegmentId={selectedSegmentId} activeCorridorId={activeCorridorId} onModeChange={switchMode} onClose={returnToNetwork} onResetNetwork={returnToNetwork} onSelectSegment={selectSegment} />

      {aboutOpen && <div className="modal-backdrop" onPointerDown={(event) => { if (event.target === event.currentTarget) setAboutOpen(false); }}>
        <section className="about-modal" role="dialog" aria-modal="true" aria-labelledby="about-title">
          <button className="icon-button modal-close" onClick={() => setAboutOpen(false)} aria-label="关闭"><IconX size={21} /></button>
          <IconMap2 size={30} />
          <h2 id="about-title">地图与数据说明</h2>
          <p>本应用按《中长期铁路网规划》中的八纵八横主通道组织线路，并把构成通道的实际铁路项目拆成独立可点区段。</p>
          <p>{data.meta.geometryNote}</p>
          <p>{data.meta.statusNote}</p>
          <p className="compliance-warning"><b>公开发布提示：</b>{data.meta.publicationCompliance}</p>
          <p><b>点击规则：</b>第一次点未读区段先看大通道；再次点进入区段。看过的区段以后直接打开。详情底部可随时切换“大通道/区段”。</p>
          <button className="secondary-action" type="button" onClick={resetViewedHistory}>清除区段已读记录</button>
          <p className="snapshot">数据快照：{data.meta.snapshotDate} · {data.segments.length} 个区段</p>
        </section>
      </div>}
    </main>
  );
}
