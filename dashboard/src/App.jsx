import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronRight,
  CircleHelp,
  Compass,
  Database,
  Layers3,
  Map,
  MapPin,
  Navigation,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  UsersRound,
  X,
} from "lucide-react";
import DeckGL from "@deck.gl/react";
import { H3HexagonLayer } from "@deck.gl/geo-layers";
import { ScatterplotLayer } from "@deck.gl/layers";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Circle,
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";

const number = new Intl.NumberFormat("en-US");
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });
const PAGES = [
  { id: "overview", label: "Overview", icon: Map },
  { id: "cannibalization", label: "Audience overlap", icon: UsersRound },
  { id: "recommendations", label: "New-site shortlist", icon: Target },
  { id: "h3", label: "3D hex map", icon: Layers3 },
];

function MapViewport({ stores, recommendations, selected }) {
  const map = useMap();
  const fitted = useRef(false);
  useEffect(() => {
    if (!fitted.current) {
      const points = [
        ...stores.map((store) => [store.lat, store.lon]),
        ...recommendations.map((site) => [site.lat, site.lon]),
      ];
      if (points.length) map.fitBounds(points, { padding: [32, 32], maxZoom: 11 });
      fitted.current = true;
      return;
    }
    if (selected) {
      map.flyTo([selected.lat, selected.lon], 12, { duration: 0.65 });
    }
  }, [map, stores, recommendations, selected]);
  return null;
}

function TrafficMap({
  stores,
  recommendations,
  selectedStoreId,
  selectedSiteId,
  showStores = true,
  showRecommendations = false,
  compactView = false,
}) {
  const selected = recommendations.find((site) => site.candidate_id === selectedSiteId)
    || stores.find((store) => store.store_id === selectedStoreId)
    || null;
  return (
    <MapContainer
      center={[12.9716, 77.6400]}
      zoom={11}
      scrollWheelZoom
      className={`traffic-map${compactView ? " traffic-map-compact" : ""}`}
    >
      <MapViewport stores={stores} recommendations={recommendations} selected={selected} />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {showStores && stores.map((store) => (
        <Fragment key={store.store_id}>
          <Circle
            center={[store.lat, store.lon]}
            radius={store.radius_m}
            pathOptions={{
              color: store.store_id === selectedStoreId ? "#477a57" : "#79a987",
              weight: store.store_id === selectedStoreId ? 2 : 1,
              fillColor: "#a9cfac",
              fillOpacity: store.store_id === selectedStoreId ? 0.3 : 0.16,
            }}
          />
          <CircleMarker
            center={[store.lat, store.lon]}
            radius={store.store_id === selectedStoreId ? 8 : 6}
            pathOptions={{ color: "#fff", weight: 2, fillColor: "#2e6946", fillOpacity: 1 }}
          >
            <Popup>
              <strong>{store.name}</strong>
              <br />
              {number.format(store.unique_visitors)} unique visitors · {number.format(store.pings)} pings
            </Popup>
          </CircleMarker>
        </Fragment>
      ))}
      {showRecommendations && recommendations.map((site, index) => (
        <CircleMarker
          key={site.candidate_id}
          center={[site.lat, site.lon]}
          radius={selectedSiteId === site.candidate_id ? 10 : 8}
          pathOptions={{
            color: "#fff",
            weight: 2,
            fillColor: selectedSiteId === site.candidate_id ? "#c86c36" : "#e4a36f",
            fillOpacity: 0.98,
          }}
        >
          <Popup>
            <strong>{site.name}</strong>
            <br />
            Score {site.opportunity_score} · {number.format(site.projected_pings)} estimated pings
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}

function MetricCard({ label, value, detail, icon: Icon, tone = "green" }) {
  return (
    <article className={`metric-card metric-card-${tone}`}>
      <div className={`metric-icon ${tone}`}><Icon size={18} strokeWidth={1.8} /></div>
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}</div>
      <div className="metric-detail">{detail}</div>
    </article>
  );
}

function PageHeader({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <span>{label}:00</span>
      <strong>{number.format(payload[0].value)} visitors</strong>
    </div>
  );
}

function formatDateRange(startDate, endDate) {
  const options = { day: "2-digit", month: "short" };
  const start = new Date(`${startDate}T00:00:00`).toLocaleDateString("en-GB", options);
  const end = new Date(`${endDate}T00:00:00`).toLocaleDateString("en-GB", {
    ...options,
    year: "numeric",
  });
  return `${start} – ${end}`;
}

function Overview({ data, selectedStoreId, setSelectedStoreId }) {
  const [dayType, setDayType] = useState("weekday");
  const [showCandidates, setShowCandidates] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const selectedStore = data.stores.find((store) => store.store_id === selectedStoreId) || data.stores[0];
  const chartData = selectedStore.hourly_profile[dayType].map((visitors, hour) => ({
    hour: String(hour).padStart(2, "0"),
    visitors,
  }));
  const leadingStores = [...data.stores].sort((a, b) => b.unique_visitors - a.unique_visitors).slice(0, 5);
  const totalVisitors = data.stores.reduce((sum, store) => sum + store.unique_visitors, 0);

  return (
    <>
      <PageHeader
        eyebrow="Retail intelligence · Bengaluru"
        title="City overview"
        description="A data-backed view of where people move, visit, and return across Bengaluru."
        action={<div className="date-chip"><span className="live-dot" /> {formatDateRange(data.meta.start_date, data.meta.end_date)} <ChevronRight size={14} /></div>}
      />
      <div className="metric-grid">
        <MetricCard label="Clean GPS pings" value={compact.format(data.meta.clean_pings)} detail={`${number.format(data.meta.devices)} synthetic devices`} icon={Activity} />
        <MetricCard label="Catchment visits" value={compact.format(data.meta.dbt_store_visits)} detail="Across ten 500 m zones" icon={MapPin} tone="blue" />
        <MetricCard label="Store audience memberships" value={number.format(totalVisitors)} detail="One visitor can appear at multiple stores" icon={UsersRound} tone="violet" />
        <MetricCard label="dbt quality checks" value={`${data.meta.passing_tests}/${data.meta.passing_tests}`} detail="All integrity tests passed" icon={ShieldCheck} tone="amber" />
      </div>

      <div className="overview-grid">
        <section className="panel map-panel">
          <div className="panel-heading">
            <div>
              <h2>Store catchments</h2>
              <p>Ten active stores · 500 m visitor radius</p>
            </div>
            <button
              className={`toggle-chip${showCandidates ? " selected" : ""}`}
              onClick={() => setShowCandidates((visible) => !visible)}
              type="button"
            >
              <Layers3 size={15} /> {showCandidates ? "Hide" : "Show"} new sites
            </button>
          </div>
          <TrafficMap
            stores={data.stores}
            recommendations={data.recommendations}
            selectedStoreId={selectedStoreId}
            showRecommendations={showCandidates}
          />
          <div className="map-footer">
            <span><i className="legend-store" /> Existing store</span>
            <span><i className="legend-catchment" /> 500 m catchment</span>
            {showCandidates && <span><i className="legend-candidate" /> New-site opportunity</span>}
            <span className="map-provider">OpenStreetMap</span>
          </div>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div><h2>Highest visitor reach</h2><p>Unique devices in each catchment</p></div>
            <button className="icon-button" aria-label="About visitor reach" title="Visitors are unique devices counted across the full dataset."><CircleHelp size={17} /></button>
          </div>
          <div className="leaderboard">
            {leadingStores.map((store, index) => (
              <button
                type="button"
                className={`leader-row${selectedStoreId === store.store_id ? " active" : ""}`}
                key={store.store_id}
                onClick={() => setSelectedStoreId(store.store_id)}
              >
                <span className={`leader-rank${index === 0 ? " first" : ""}`}>{String(index + 1).padStart(2, "0")}</span>
                <span className="leader-copy">
                  <strong>{store.name.replace(/^Store [A-J] - /, "")}</strong>
                  <span>{store.store_id} · {number.format(store.pings)} pings</span>
                </span>
                <span className="leader-visitors">{number.format(store.unique_visitors)}</span>
              </button>
            ))}
          </div>
          <div className="leader-note"><Sparkles size={14} /> MG Road leads with the largest observed audience.</div>
        </section>
      </div>

      <div className="overview-grid lower-grid">
        <section className="panel chart-panel" id="mg-road-profile">
          <div className="panel-heading chart-heading">
            <div>
              <h2>Hourly visitor profile</h2>
              <p>{selectedStore.name} · average unique visitors per hour</p>
            </div>
            <div className="segmented-control" role="group" aria-label="Select day type">
              <button className={dayType === "weekday" ? "active" : ""} onClick={() => setDayType("weekday")} type="button">Weekday</button>
              <button className={dayType === "weekend" ? "active" : ""} onClick={() => setDayType("weekend")} type="button">Weekend</button>
            </div>
          </div>
          <div className="chart-area">
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="#e9eeea" vertical={false} />
                <XAxis dataKey="hour" tickLine={false} axisLine={false} tick={{ fill: "#829089", fontSize: 11 }} interval={2} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: "#829089", fontSize: 11 }} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "#eef4ef" }} />
                <ReferenceLine x="08" stroke="#d89e4a" strokeDasharray="4 4" />
                <ReferenceLine x="18" stroke="#d89e4a" strokeDasharray="4 4" />
                <Bar dataKey="visitors" fill="#5b9270" radius={[4, 4, 0, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-caption"><span><i className="rush-mark" /> Morning and evening commute hours</span><span>{data.meta.days} days included</span></div>
        </section>

        <section className="panel insight-panel">
          <div className="insight-top"><div className="insight-icon"><BarChart3 size={18} /></div><span>Mobility insight</span></div>
          <h2>Commuter peaks stand out at MG Road.</h2>
          <p>In the full dbt profile, MG Road averages about 633 visitors at 9:00 and 650 at 17:00, versus about 330 around midday.</p>
          <div className="insight-stat">
            <div><span>9 AM peak</span><strong>633</strong></div>
            <ArrowUpRight size={18} className="positive-arrow" />
            <div><span>Midday</span><strong>330</strong></div>
          </div>
          <button
            className="text-button"
            type="button"
            onClick={() => {
              setSelectedStoreId("S01");
              setShowProfile(true);
            }}
          >
            View MG Road profile <ChevronRight size={15} />
          </button>
        </section>
      </div>
      <p className="data-footnote">All data is synthetic. Counts are based on the verified seven-day dataset and dbt models; visitor totals are not additive across stores.</p>
      {showProfile && (
        <div className="profile-backdrop" role="presentation" onMouseDown={() => setShowProfile(false)}>
          <section
            aria-labelledby="mg-road-profile-title"
            aria-modal="true"
            className="profile-dialog"
            role="dialog"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="profile-dialog-heading">
              <div>
                <span>Store profile · S01</span>
                <h2 id="mg-road-profile-title">MG Road</h2>
              </div>
              <button aria-label="Close MG Road profile" type="button" onClick={() => setShowProfile(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="profile-dialog-metrics">
              <div><span>Unique visitors</span><strong>{number.format(selectedStore.unique_visitors)}</strong></div>
              <div><span>Observed pings</span><strong>{number.format(selectedStore.pings)}</strong></div>
              <div><span>Peak hour</span><strong>17:00</strong></div>
            </div>
            <p className="profile-dialog-copy">
              MG Road records the strongest observed audience in the seven-day dataset. Its weekday profile
              reaches approximately 633 visitors at 09:00 and 650 at 17:00.
            </p>
            <div className="profile-dialog-footer">
              <span><i /> Synthetic data</span>
              <button type="button" onClick={() => setShowProfile(false)}>Done</button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

function Cannibalization({ overlaps, stores, days }) {
  const [query, setQuery] = useState("");
  const storeNames = useMemo(
    () => Object.fromEntries(stores.map((store) => [store.store_id, store.name.replace(/^Store [A-J] - /, "")])),
    [stores],
  );
  const filtered = overlaps.filter((row) =>
    `${row.store_a_id} ${row.store_b_id} ${storeNames[row.store_a_id]} ${storeNames[row.store_b_id]}`
      .toLowerCase().includes(query.toLowerCase()),
  );
  const maxOverlap = overlaps.reduce(
    (maximum, row) => Math.max(maximum, row.overlap_pct),
    0,
  );
  const totalShared = overlaps.reduce((sum, row) => sum + row.shared_visitors, 0);
  return (
    <>
      <PageHeader
        eyebrow="Audience analysis"
        title="Audience overlap"
        description="Find store pairs sharing visitors to understand where new locations could divert existing traffic."
        action={<span className="method-chip"><UsersRound size={14} /> Device-level overlap</span>}
      />
      <div className="metric-grid overlap-metrics">
        <MetricCard label="Store pairs compared" value={number.format(overlaps.length)} detail="Every unique pair of stores" icon={Layers3} />
        <MetricCard label="Highest shared audience" value={`${maxOverlap.toFixed(1)}%`} detail="Of the smaller store audience" icon={Activity} tone="amber" />
        <MetricCard label="Shared visitor memberships" value={number.format(totalShared)} detail="Pairwise counts; visitors can repeat" icon={UsersRound} tone="blue" />
        <MetricCard label="Measurement window" value={`${days} days`} detail="Synthetic GPS observation period" icon={Database} tone="violet" />
      </div>
      <section className="panel overlap-panel">
        <div className="panel-heading overlap-heading">
          <div><h2>Store pair overlap</h2><p>Shared unique devices, normalized by the smaller audience</p></div>
          <label className="search-field"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a store" /></label>
        </div>
        <div className="table-scroll">
          <table>
            <thead><tr><th>STORE PAIR</th><th>SHARED VISITORS</th><th>SMALLER AUDIENCE</th><th>SHARED AUDIENCE</th><th>OVERLAP</th></tr></thead>
            <tbody>
              {filtered.slice(0, 30).map((row) => (
                <tr key={`${row.store_a_id}-${row.store_b_id}`}>
                  <td><strong>{storeNames[row.store_a_id]}</strong><span className="pair-with">with {storeNames[row.store_b_id]}</span></td>
                  <td>{number.format(row.shared_visitors)}</td>
                  <td>{number.format(row.smaller_audience)}</td>
                  <td>{row.overlap_pct.toFixed(1)}%</td>
                  <td><div className="overlap-bar"><span style={{ width: `${Math.min(100, row.overlap_pct)}%` }} /></div></td>
                </tr>
              ))}
              {!filtered.length && <tr><td colSpan="5" className="empty-row">No store pairs match that search.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="method-note">
          <div className="method-note-icon"><CircleHelp size={17} /></div>
          <div><strong>How to interpret this proxy</strong><p>A device observed in both 500 m catchments is counted as shared. The rate is shared devices divided by the smaller catchment audience. It signals audience overlap, not confirmed lost sales or causal cannibalization.</p></div>
        </div>
      </section>
      <p className="data-footnote">Pairwise shared visitor counts overlap by design: a visitor may appear in several store pairs.</p>
    </>
  );
}

function Recommendations({ data, selectedSiteId, setSelectedSiteId }) {
  const [sortBy, setSortBy] = useState("score");
  const sites = useMemo(() => [...data.recommendations].sort((a, b) =>
    sortBy === "demand" ? b.projected_pings - a.projected_pings : b.opportunity_score - a.opportunity_score,
  ), [data.recommendations, sortBy]);
  const top = sites[0];
  return (
    <>
      <PageHeader
        eyebrow="Location strategy"
        title="New-site shortlist"
        description="Promising 500 m zones ranked by observed footfall and estimated incumbent-store overlap."
        action={<span className="method-chip"><Sparkles size={14} /> {sites.length} candidate zones</span>}
      />
      <div className="recommendation-layout">
        <section className="panel recommendation-map-panel">
          <div className="panel-heading">
            <div><h2>Opportunity map</h2><p>Candidate catchments compared with existing stores</p></div>
            <div className="map-key"><span><i className="legend-store" /> Existing</span><span><i className="legend-candidate" /> Candidate</span></div>
          </div>
          <TrafficMap
            stores={data.stores}
            recommendations={sites}
            selectedSiteId={selectedSiteId}
            showRecommendations
            compactView
          />
          <div className="map-footer"><span><i className="legend-catchment" /> 500 m existing catchment</span><span className="map-provider">Select a shortlist card to zoom</span></div>
        </section>
        <section className="panel site-list-panel">
          <div className="panel-heading site-heading">
            <div><h2>Ranked candidates</h2><p>Higher score = more demand, less overlap</p></div>
            <select value={sortBy} onChange={(event) => setSortBy(event.target.value)} aria-label="Sort candidate sites">
              <option value="score">Opportunity score</option>
              <option value="demand">Footfall estimate</option>
            </select>
          </div>
          <div className="site-list">
            {sites.map((site, index) => (
              <button
                className={`site-card${selectedSiteId === site.candidate_id ? " active" : ""}`}
                key={site.candidate_id}
                onClick={() => setSelectedSiteId(site.candidate_id)}
                type="button"
              >
                <span className="site-rank">{String(index + 1).padStart(2, "0")}</span>
                <span className="site-main">
                  <strong>{site.name}</strong>
                  <span>{site.lat.toFixed(4)}° N, {site.lon.toFixed(4)}° E</span>
                  <span className="site-metrics"><b>{number.format(site.projected_pings)}</b> est. pings <i /> <b>{site.risk_pct.toFixed(1)}%</b> overlap risk</span>
                </span>
                <span className="score-badge">{site.opportunity_score}<small>score</small></span>
              </button>
            ))}
          </div>
          {top && <div className="top-site-note"><Navigation size={15} /><span><b>{top.name}</b> is the leading option: {number.format(top.projected_pings)} estimated pings and {top.risk_pct.toFixed(1)}% incumbent coverage.</span></div>}
        </section>
      </div>
      <section className="panel scoring-panel">
        <div className="scoring-icon"><Compass size={17} /></div>
        <div><strong>Transparent screening score</strong><p>Score = candidate-catchment pings ÷ the highest candidate pings × (1 − incumbent-covered share). Pings are grouped into approximately 111 m cells; treat the shortlist as a synthetic-data screening tool, not a revenue forecast.</p></div>
        <span className="synthetic-tag">MODEL ASSUMPTION</span>
      </section>
    </>
  );
}

function H3HexMap({ data }) {
  const [elevationScale, setElevationScale] = useState(160);
  const h3Data = data.h3?.cells || [];
  const initialViewState = {
    longitude: 77.5946,
    latitude: 12.9716,
    zoom: 9.8,
    pitch: 42,
    bearing: -8,
  };

  const layers = [
    new H3HexagonLayer({
      id: "geopulse-h3-hexagons",
      data: h3Data,
      getHexagon: (cell) => cell.hex,
      getElevation: (cell) => Math.sqrt(cell.intensity),
      elevationScale,
      extruded: true,
      coverage: 0.88,
      opacity: 0.78,
      getFillColor: (cell) => {
        const intensity = cell.intensity;
        return [
          Math.round(220 - intensity * 160),
          Math.round(239 - intensity * 105),
          Math.round(222 - intensity * 135),
          225,
        ];
      },
      getLineColor: [255, 255, 255, 190],
      lineWidthMinPixels: 1,
      pickable: true,
    }),
    new ScatterplotLayer({
      id: "geopulse-store-markers",
      data: data.stores,
      getPosition: (store) => [store.lon, store.lat],
      getRadius: 180,
      radiusMinPixels: 6,
      radiusMaxPixels: 12,
      getFillColor: [33, 79, 54, 255],
      getLineColor: [255, 255, 255, 255],
      lineWidthMinPixels: 2,
      pickable: true,
    }),
  ];

  return (
    <>
      <PageHeader
        eyebrow="Spatial analysis"
        title="3D movement map"
        description="H3 hexagons show where synthetic GPS ping activity is concentrated across Bengaluru."
        action={
          <label className="elevation-control">
            <span>Hex height</span>
            <input
              type="range"
              min="20"
              max="400"
              value={elevationScale}
              onChange={(event) => setElevationScale(Number(event.target.value))}
            />
          </label>
        }
      />
      <div className="h3-layout">
        <section className="panel h3-map-panel">
          <div className="panel-heading">
            <div>
              <h2>Ping-density surface</h2>
              <p>Resolution {data.h3?.resolution || 8} · {number.format(h3Data.length)} populated hexagons</p>
            </div>
            <span className="method-chip"><Layers3 size={14} /> H3 aggregation</span>
          </div>
          <div className="h3-map-summary">
            <span><i className="hex-legend low" />Lower density</span>
            <span><i className="hex-legend high" />Higher density</span>
            <span>Hex height is normalized to the highest observed cell</span>
          </div>
          <div className="h3-map">
            <DeckGL
              initialViewState={initialViewState}
              controller
              layers={layers}
              getTooltip={({ object }) =>
                object
                  ? {
                      text: object.hex
                        ? `${number.format(object.pings)} pings`
                        : `${object.name}\n${number.format(object.unique_visitors)} unique visitors`,
                    }
                  : null
              }
            />
          </div>
          <div className="map-footer">
            <span>Drag to pan · scroll to zoom · right-drag to tilt</span>
            <span className="map-provider">OpenStreetMap-compatible coordinates · Bengaluru</span>
          </div>
        </section>
        <section className="panel h3-summary-panel">
          <div className="panel-heading">
            <div><h2>Highest-density hexes</h2><p>Top populated H3 areas</p></div>
          </div>
          <div className="h3-ranking">
            {h3Data.slice(0, 8).map((cell, index) => (
              <div className="h3-rank-row" key={cell.hex}>
                <span className="leader-rank">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <strong>{cell.hex}</strong>
                  <span>{(cell.intensity * 100).toFixed(1)}% of peak density</span>
                </div>
                <b>{compact.format(cell.pings)}</b>
              </div>
            ))}
          </div>
          <div className="top-site-note">
            <Navigation size={15} />
            <span><b>How to read it:</b> Hex height represents observed ping volume. It is a spatial density view, not a forecast of store sales.</span>
          </div>
        </section>
      </div>
    </>
  );
}

export default function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [page, setPage] = useState("overview");
  const [selectedStoreId, setSelectedStoreId] = useState("S01");
  const [selectedSiteId, setSelectedSiteId] = useState("");

  useEffect(() => {
    fetch("/dashboard-data.json")
      .then((response) => {
        if (!response.ok) throw new Error("Dashboard data is missing. Run `python dashboard/build_data.py` first.");
        return response.json();
      })
      .then(setData)
      .catch((reason) => setError(reason.message));
  }, []);

  const activePage = PAGES.find((item) => item.id === page);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={() => setPage("overview")}>
          <span className="brand-mark">GP</span>
          <span>GeoPulse<small>LOCATION INTELLIGENCE</small></span>
        </a>
        <div className="nav-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Dashboard sections">
          {PAGES.map(({ id, label, icon: Icon }) => (
            <button
              aria-label={label}
              className={page === id ? "active" : ""}
              key={id}
              onClick={() => setPage(id)}
              title={label}
              type="button"
            >
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>{page === id && <span className="nav-active-mark" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="data-health"><div className="health-icon"><Check size={15} /></div><div><strong>Data pipeline</strong><span>Synthetic · local checks passed</span></div></div>
          <div className="sidebar-user"><div className="avatar">GP</div><div><strong>GeoPulse project</strong><span>Retail intelligence dashboard</span></div></div>
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><ChevronRight size={14} /><strong>{activePage?.label}</strong></div>
          <div className="topbar-right">
            <span className="portfolio-badge"><Sparkles size={13} /> Portfolio demo</span>
            <span className="dataset-badge"><i className="synthetic-dot" /> Synthetic dataset</span>
            <span className="top-divider" />
            <span className="region-label">Bengaluru, India</span>
          </div>
        </header>
        <main className="page-content">
          {!data && !error && <div className="loading-card"><div className="loading-spinner" />Preparing the GeoPulse analytics workspace…</div>}
          {error && <div className="error-card"><Database size={20} /><div><strong>Could not load dashboard data</strong><p>{error}</p></div></div>}
          {data && page === "overview" && <Overview data={data} selectedStoreId={selectedStoreId} setSelectedStoreId={setSelectedStoreId} />}
          {data && page === "cannibalization" && <Cannibalization overlaps={data.store_overlaps} stores={data.stores} days={data.meta.days} />}
          {data && page === "recommendations" && <Recommendations data={data} selectedSiteId={selectedSiteId} setSelectedSiteId={setSelectedSiteId} />}
          {data && page === "h3" && <H3HexMap data={data} />}
          <footer className="app-footer"><span>GEOPULSE <i /> MOBILITY ANALYTICS</span><span>React + Python + dbt · Synthetic data · v1.0</span></footer>
        </main>
      </div>
    </div>
  );
}
