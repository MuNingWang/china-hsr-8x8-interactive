import { useEffect, useMemo, useRef, useState } from "react";
import { IconArrowUpRight, IconMapPin, IconRoute, IconSearch, IconTopologyStar3, IconX } from "@tabler/icons-react";
import { searchNetwork } from "../lib/network";
import { ui } from "../lib/i18n";

const typeLabel = { segment: { zh: "线路", en: "Line" }, station: { zh: "车站", en: "Station" }, junction: { zh: "线路所", en: "Junction" }, corridor: { zh: "通道", en: "Corridor" } };
const TypeIcon = { segment: IconRoute, station: IconMapPin, junction: IconTopologyStar3, corridor: IconArrowUpRight };

export default function SearchBox({ onSelect, language = "zh" }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef(null);
  const results = useMemo(() => searchNetwork(query), [query]);

  useEffect(() => {
    const close = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  const choose = (item) => {
    onSelect(item);
    setQuery(item.title);
    setOpen(false);
  };

  const onKeyDown = (event) => {
    if (!open && event.key !== "Escape") setOpen(true);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((value) => Math.min(value + 1, results.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((value) => Math.max(value - 1, 0));
    } else if (event.key === "Enter" && results[active]) {
      event.preventDefault();
      choose(results[active]);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className="search" ref={rootRef}>
      <IconSearch size={20} stroke={2} aria-hidden="true" />
      <input
        value={query}
        onChange={(event) => { setQuery(event.target.value); setOpen(true); setActive(0); }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder={ui(language, "searchPlaceholder")}
        aria-label={ui(language, "searchPlaceholder")}
        aria-expanded={open}
        aria-controls="search-results"
      />
      {query && (
        <button className="icon-button search-clear" onClick={() => { setQuery(""); setOpen(false); }} aria-label={ui(language, "clearSearch")}>
          <IconX size={18} />
        </button>
      )}
      {open && query.trim() && (
        <div className="search-results" id="search-results" role="listbox">
          {results.length ? results.map((item, index) => {
            const Icon = TypeIcon[item.type];
            return (
              <button
                type="button"
                role="option"
                aria-selected={index === active}
                className={`search-result ${index === active ? "is-active" : ""}`}
                key={`${item.type}-${item.id}`}
                onPointerEnter={() => setActive(index)}
                onClick={() => choose(item)}
              >
                <span className="result-icon"><Icon size={20} /></span>
                <span className="result-copy"><strong>{item.title}</strong><small>{item.subtitle}</small></span>
                <span className="result-type">{typeLabel[item.type]?.[language] ?? item.type}</span>
              </button>
            );
          }) : <div className="search-empty">{language === "zh" ? "没有匹配结果。可尝试简称，如“赣深”“北京南”或“线路所”。" : "No matches. Try a short name such as Ganshen, Beijing South or junction."}</div>}
        </div>
      )}
    </div>
  );
}
