import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import mnrMapUrl from "virtual:mnr-standard-map";
import { corridorById, data, segmentById, segmentCoordinates, stationById, statusMeta } from "../lib/network";
import { stationCityGroupByStation } from "../data/station-city-groups";
import { MAP_IMAGE_BOUNDS, MAP_VIEW_BOUNDS, projectPath, toMapPoint } from "../lib/mapProjection";

function fitNationalView(map) {
  map.fitBounds(MAP_VIEW_BOUNDS, { padding: [10, 10] });
}

function segmentColor(segment, activeCorridorId) {
  const id = activeCorridorId && segment.corridorIds.includes(activeCorridorId)
    ? activeCorridorId
    : segment.corridorIds[0];
  return corridorById.get(id)?.color ?? "#65738c";
}

function visibleInYear(segment, year) {
  if (year >= 2035) return true;
  if (segment.status !== "operating") return year >= 2026;
  const match = String(segment.opened ?? "").match(/(19|20)\d{2}/);
  return !match || Number(match[0]) <= year;
}

const MapView = forwardRef(function MapView({ axis, statuses, activeCorridorId, compareCorridorIds = [], selectedSegmentId, detailType, stationMode, timelineYear, onSegmentClick, onStationClick, onJunctionClick }, ref) {
  const hostRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const [zoomLevel, setZoomLevel] = useState(-2);

  useImperativeHandle(ref, () => ({
    flyToSegment(id) {
      const segment = segmentById.get(id);
      if (!segment || !mapRef.current) return;
      mapRef.current.flyToBounds(L.latLngBounds(projectPath(segmentCoordinates(segment))), { paddingTopLeft: [40, 100], paddingBottomRight: [40, 270], maxZoom: 4, duration: 0.7 });
    },
    flyToStation(id) {
      const station = stationById.get(id);
      if (station && mapRef.current) mapRef.current.flyTo(toMapPoint(station.lat, station.lng), 2, { duration: 0.7 });
    },
    flyToJunction(id) {
      const post = data.junctionPosts.find((item) => item.id === id);
      if (post && mapRef.current) mapRef.current.flyTo(toMapPoint(post.lat, post.lng), 2, { duration: 0.7 });
    },
    resetView() {
      if (mapRef.current) fitNationalView(mapRef.current);
    },
  }), []);

  useEffect(() => {
    if (!hostRef.current || mapRef.current) return undefined;
    const map = L.map(hostRef.current, {
      crs: L.CRS.Simple,
      zoomControl: false,
      attributionControl: false,
      minZoom: -2,
      maxZoom: 4,
      maxBounds: MAP_IMAGE_BOUNDS,
      maxBoundsViscosity: 0.72,
      preferCanvas: false,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
      touchZoom: true,
      scrollWheelZoom: true,
      wheelDebounceTime: 40,
      wheelPxPerZoomLevel: 96,
      doubleClickZoom: true,
      boxZoom: true,
      keyboard: true,
      zoomAnimation: false,
      fadeAnimation: false,
    });
    map.createPane("segmentHitPane");
    map.getPane("segmentHitPane").style.zIndex = 420;
    map.createPane("stationPane");
    map.getPane("stationPane").style.zIndex = 650;
    fitNationalView(map);
    setZoomLevel(map.getZoom());
    map.on("zoomend", () => setZoomLevel(map.getZoom()));
    L.control.zoom({ position: "bottomright" }).addTo(map);
    map.createPane("mnrBase");
    map.getPane("mnrBase").style.zIndex = 120;
    L.imageOverlay(mnrMapUrl, MAP_IMAGE_BOUNDS, {
      pane: "mnrBase",
      opacity: 0.96,
      interactive: false,
      alt: "自然资源部标准地图：中国地图 1∶1000万（界线版）",
    }).addTo(map);

    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    const resize = new ResizeObserver(() => map.invalidateSize({ animate: false }));
    resize.observe(hostRef.current);
    return () => { resize.disconnect(); map.off("zoomend"); map.remove(); mapRef.current = null; };
  }, []);

  useEffect(() => {
    const group = layerRef.current;
    if (!group) return;
    group.clearLayers();
    const corridor = activeCorridorId ? corridorById.get(activeCorridorId) : null;
    const axisIds = new Set(data.corridors.filter((item) => axis === "all" || item.axis === axis).map((item) => item.id));

    const visible = data.segments.filter((segment) => statuses.has(segment.status) && visibleInYear(segment, timelineYear) && segment.corridorIds.some((id) => axisIds.has(id)));
    for (const segment of visible) {
      const isSelected = detailType === "segment" && segment.id === selectedSegmentId;
      const isActiveCorridor = (detailType === "corridor" && activeCorridorId && segment.corridorIds.includes(activeCorridorId)) || compareCorridorIds.some((id) => segment.corridorIds.includes(id));
      const isDimmed = (corridor && !segment.corridorIds.includes(corridor.id)) || (compareCorridorIds.length === 2 && !compareCorridorIds.some((id) => segment.corridorIds.includes(id)));
      const compareId = compareCorridorIds.find((id) => segment.corridorIds.includes(id));
      const color = segmentColor(segment, compareId ?? activeCorridorId);
      const path = projectPath(segmentCoordinates(segment));
      const style = statusMeta[segment.status];
      const line = L.polyline(path, {
        color,
        weight: isSelected ? 6.5 : isActiveCorridor ? 5.5 : 3.2,
        opacity: isDimmed ? 0.12 : 0.84,
        dashArray: style.dash,
        lineCap: "round",
        lineJoin: "round",
        interactive: false,
      }).addTo(group);
      if (isSelected || isActiveCorridor) line.bringToFront();
      const hit = L.polyline(path, { pane: "segmentHitPane", color: "#000", weight: 13, opacity: 0.001, lineCap: "round", bubblingMouseEvents: false, className: "segment-hit" }).addTo(group);
      hit.getElement()?.setAttribute("data-segment-id", segment.id);
      hit.on("click", (event) => { L.DomEvent.stopPropagation(event); onSegmentClick(segment.id); });
      hit.bindTooltip(`${segment.name}<br><span>${style.label}</span>`, { sticky: true, direction: "top", className: "route-tooltip", opacity: 0.96 });
    }

    const stationUseCount = new Map();
    for (const segment of visible) for (const id of segment.nodes) stationUseCount.set(id, (stationUseCount.get(id) ?? 0) + 1);
    const endpointStations = new Set(visible.flatMap((segment) => [segment.from, segment.to]));
    const usedStations = new Set(visible.flatMap((segment) => segment.nodes));
    const groupedStations = new Map();
    for (const id of usedStations) {
      const group = stationCityGroupByStation.get(id);
      if (zoomLevel <= 0.5 && group) {
        const list = groupedStations.get(group.id) ?? { group, ids: [] };
        list.ids.push(id);
        groupedStations.set(group.id, list);
      } else {
        groupedStations.set(`station:${id}`, { ids: [id] });
      }
    }
    for (const { group: cityGroup, ids } of groupedStations.values()) {
      const id = ids[0];
      const station = stationById.get(id);
      if (!station) continue;
      // In hub-only mode, keep every segment endpoint visible even when the
      // endpoint is not itself a named interchange. This prevents a line
      // from appearing to end in open space at low detail.
      const isGroupedCity = Boolean(cityGroup);
      const isHub = isGroupedCity || station.hub === true || (stationUseCount.get(id) ?? 0) >= 2 || endpointStations.has(id);
      if (stationMode === "hub" && !isHub) continue;
      const baseRadius = isGroupedCity ? 6.5 : selectedSegmentId && segmentById.get(selectedSegmentId)?.nodes.includes(id) ? 6 : stationMode === "all" ? 4.5 : 4;
      const marker = L.circleMarker(toMapPoint(station.lat, station.lng), {
        pane: "stationPane",
        radius: baseRadius,
        color: "#172231",
        weight: 1.5,
        fillColor: "#ffffff",
        fillOpacity: 1,
      }).addTo(group);
      marker.bindTooltip(isGroupedCity ? `${cityGroup.name} · ${ids.length}个车站` : station.name, { direction: "top", offset: [0, -5], className: "station-tooltip" });
      marker.on("mouseover", () => { marker.setStyle({ radius: baseRadius + 2.5, weight: 2.5 }); marker.bringToFront(); marker.openTooltip(); });
      marker.on("mouseout", () => { marker.setStyle({ radius: baseRadius, weight: 1.5 }); marker.closeTooltip(); });
      marker.on("click", (event) => { L.DomEvent.stopPropagation(event); onStationClick(id); });
    }

    for (const post of data.junctionPosts) {
      const marker = L.circleMarker(toMapPoint(post.lat, post.lng), { pane: "stationPane", radius: 5, color: "#7239b3", weight: 2, fillColor: "#fff", fillOpacity: 1 }).addTo(group);
      marker.bindTooltip(post.name, { direction: "top", className: "station-tooltip" });
      marker.on("mouseover", () => { marker.setStyle({ radius: 7, weight: 2.5 }); marker.bringToFront(); marker.openTooltip(); });
      marker.on("mouseout", () => { marker.setStyle({ radius: 5, weight: 2 }); marker.closeTooltip(); });
      marker.on("click", (event) => { L.DomEvent.stopPropagation(event); onJunctionClick(post.id); });
    }
  }, [axis, statuses, activeCorridorId, compareCorridorIds, selectedSegmentId, detailType, stationMode, timelineYear, zoomLevel, onSegmentClick, onStationClick, onJunctionClick]);

  return <div className="map" ref={hostRef} aria-label="中国高铁八纵八横互动地图" />;
});

export default MapView;
