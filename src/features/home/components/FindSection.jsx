import { useEffect, useState } from "react";
import { busService } from "../../buses/api/busService";
import { useStationSearch } from "../../buses/hooks/useStationSearch";
import BusColor from "./BusColor";
import { formatBusName } from "../utils/format";
import { RECENT_BUSES_KEY, RECENT_STOPS_KEY, loadRecent, pushRecent } from "../utils/recentItems";
import "../styles/SearchResults.css";
import "../styles/ListCard.css";
import "../styles/FindSection.css";

// rows shown by default (empty box) and per search
const PAGE_SIZE = 12;

const TEXT = {
	bus: {
		placeholder: "Bus name or number",
		recent: "Recent buses",
		all: "All buses",
		noun: "buses",
		icon: "bi-bus-front",
	},
	stop: {
		placeholder: "Stop name",
		recent: "Recent stops",
		all: "Stops",
		noun: "stops",
		icon: "bi-geo-alt",
	},
};

// The API returns { data: [...] } (sometimes nested once more).
const toList = (res) => {
	if (Array.isArray(res)) return res;
	if (Array.isArray(res?.data)) return res.data;
	return res?.data?.data || [];
};

const BusRow = ({ bus, onClick }) => (
	<button type="button" className="list-card-row" onClick={onClick}>
		<span className="list-card-main">
			<span className="list-card-title">{formatBusName(bus.bus_name)}</span>
			<BusColor value={bus.bus_color} />
		</span>
		{bus.bus_number && <span className="list-card-aside">{bus.bus_number}</span>}
		<i className="bi bi-chevron-right list-card-chevron" aria-hidden="true"></i>
	</button>
);

const StopRow = ({ stop, onClick }) => (
	<button type="button" className="list-card-row" onClick={onClick}>
		<span className="list-card-main">
			<span className="list-card-title">{stop.name}</span>
		</span>
		{stop.display_name && <span className="list-card-aside">{stop.display_name}</span>}
		<i className="bi bi-chevron-right list-card-chevron" aria-hidden="true"></i>
	</button>
);

/**
 * Full-screen search for a bus (/find/bus) or a stop (/find/stop).
 * Empty box: recent items + the first results. Typing: live results.
 */
const FindSection = ({ type, onBack, onBusClick, onStopClick }) => {
	const isBus = type === "bus";
	const text = TEXT[isBus ? "bus" : "stop"];
	const recentKey = isBus ? RECENT_BUSES_KEY : RECENT_STOPS_KEY;

	const [query, setQuery] = useState("");
	const [recent, setRecent] = useState(() => loadRecent(recentKey));
	const trimmed = query.trim();

	// Bus search: results are tagged with the query they belong to, so a stale
	// response never shows under a newer query.
	const [busResult, setBusResult] = useState({ q: null, items: [], error: "" });
	const [retry, setRetry] = useState(0);

	useEffect(() => {
		if (!isBus) return;
		const controller = new AbortController();
		const timer = setTimeout(() => {
			busService
				.getAllBuses({ search: trimmed, per_page: PAGE_SIZE }, controller.signal)
				.then((res) => setBusResult({ q: trimmed, items: toList(res), error: "" }))
				.catch((err) => {
					if (controller.signal.aborted) return;
					setBusResult({ q: trimmed, items: [], error: err.message || "Could not load buses." });
				});
		}, trimmed ? 300 : 0);
		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	}, [isBus, trimmed, retry]);

	// Stop search: useStationSearch already debounces and cancels.
	const { searchStations, stationResults, isSearching, error: stationError } = useStationSearch({ perPage: PAGE_SIZE });
	useEffect(() => {
		if (!isBus) searchStations(trimmed);
	}, [isBus, trimmed, searchStations]);

	// the stop search ignores 1-letter queries
	const tooShort = !isBus && trimmed.length === 1;
	const items = isBus ? busResult.items : stationResults || [];
	const loading = isBus ? busResult.q !== trimmed : isSearching;
	const error = isBus ? busResult.error : stationError;

	const handleSelect = (item) => {
		if (isBus) {
			const { id, bus_name, bus_number, bus_color } = item;
			setRecent(pushRecent(recentKey, { id, bus_name, bus_number, bus_color }));
			onBusClick?.(item);
		} else {
			setRecent(pushRecent(recentKey, item));
			onStopClick?.(item);
		}
	};

	const renderRow = (item) => (
		<li key={item.id}>
			{isBus ? (
				<BusRow bus={item} onClick={() => handleSelect(item)} />
			) : (
				<StopRow stop={item} onClick={() => handleSelect(item)} />
			)}
		</li>
	);

	return (
		<div id={`section-find-${type}`} className="app-section active find-page">
			<header className="find-topbar">
				<button type="button" className="find-back" onClick={onBack} aria-label="Back">
					<i className="bi bi-arrow-left"></i>
				</button>
				<div className="find-input-wrap">
					<i className={`bi ${text.icon} find-input-icon`} aria-hidden="true"></i>
					<input
						type="search"
						className="find-input"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						placeholder={text.placeholder}
						aria-label={text.placeholder}
						enterKeyHint="search"
						autoComplete="off"
						autoFocus
					/>
					{query && (
						<button
							type="button"
							className="find-clear"
							onClick={() => setQuery("")}
							aria-label="Clear search"
						>
							<i className="bi bi-x-lg"></i>
						</button>
					)}
				</div>
			</header>

			<div className="find-body">
				{!trimmed && recent.length > 0 && (
					<section className="list-card" aria-labelledby="find-recent-title">
						<div className="list-card-head">
							<h2 id="find-recent-title">{text.recent}</h2>
						</div>
						<ul>{recent.map(renderRow)}</ul>
					</section>
				)}

				<section className="list-card" aria-labelledby="find-list-title" aria-busy={loading}>
					<div className="list-card-head">
						<h2 id="find-list-title">{trimmed ? "Results" : text.all}</h2>
					</div>

					{tooShort && <div className="list-card-state">Type at least 2 letters</div>}

					{!tooShort && loading && items.length === 0 && (
						<div className="list-card-state">
							<span className="spinner-border spinner-border-sm text-primary" role="status"></span>
							Searching {text.noun}...
						</div>
					)}

					{!tooShort && !loading && error && (
						<div className="list-card-state">
							<span>{error}</span>
							{/* stops: useStationSearch skips repeat queries, so editing the text retries */}
							{isBus && (
								<button type="button" onClick={() => setRetry((n) => n + 1)}>Retry</button>
							)}
						</div>
					)}

					{!tooShort && !loading && !error && items.length === 0 && (
						<div className="list-card-state">
							{trimmed ? `No ${text.noun} match "${trimmed}"` : `No ${text.noun} yet`}
						</div>
					)}

					{!tooShort && items.length > 0 && <ul className={loading ? "is-stale" : ""}>{items.map(renderRow)}</ul>}
				</section>
			</div>
		</div>
	);
};

export default FindSection;
