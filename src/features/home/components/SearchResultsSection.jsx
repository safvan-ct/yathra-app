import { useEffect, useMemo, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { useBuses } from "../../buses/hooks/useBuses";
import useAds from "../../../shared/context/useAds";
import BusResultRow from "./BusResultRow";
import SponsoredAdCard from "./SponsoredAdCard";
import { isPastTime, parseTimeToMinutes, sortBuses } from "../utils/busTime";
import { runsToday } from "../utils/tripPlan";
import { dayChange, nextComing } from "../utils/dayChange";
import { splitStationLabel } from "../utils/recentSearches";
import { stationService } from "../../contributions/api/stationService";
import "../styles/SearchResults.css";

// Written by HomeSection when the user searches; holds { from, to } with { value, label }.
const SESSION_STATIONS_KEY = "yathra_selected_stations_session";
// Which row to scroll back to after returning from tracking.
const RESULTS_RETURN_KEY = "yathra_results_return";
const AD_EVERY = 4; // with ads on, an ad after every 4 buses

// { name, area } for each end, from the stations Home saved for this route.
// The area tells same-named stops apart ("Thiruvizhamkunnu (Kottoppadam)").
const readStationNames = (from, to) => {
	const none = { name: "", area: "" };
	try {
		const saved = JSON.parse(sessionStorage.getItem(SESSION_STATIONS_KEY)) || {};
		return {
			from: String(saved.from?.value) === String(from) ? splitStationLabel(saved.from?.label) : none,
			to: String(saved.to?.value) === String(to) ? splitStationLabel(saved.to?.label) : none,
		};
	} catch {
		return { from: none, to: none };
	}
};

const StationName = ({ station, fallback }) => (
	<span className="sr-route-name">
		{station.name || fallback}
		{station.area && <small className="sr-route-area">{station.area}</small>}
	</span>
);


const busKey = (bus) => String(bus.id ?? bus.trip_id ?? bus.bus_number ?? "");

const SearchResultsSection = ({ onBack, onBusClick }) => {
	const [searchParams] = useSearchParams();
	const from = searchParams.get("from") || "";
	const to = searchParams.get("to") || "";
	const routeKey = `${from}|${to}`;

	const { adsEnabled } = useAds();
	// The route the current results belong to; until it matches, show the spinner
	// (useBuses starts with the last cached search, which may be another route).
	const [loadedKey, setLoadedKey] = useState(null);
	// Departed buses start collapsed, except when returning from tracking
	// (the bus to scroll back to may be in that section) or when none is upcoming.
	const [showDeparted, setShowDeparted] = useState(() => {
		try {
			return sessionStorage.getItem(RESULTS_RETURN_KEY) ? true : null;
		} catch {
			return null;
		}
	});
	const { buses, loading, error, searchBuses } = useBuses();

	const saved = useMemo(() => readStationNames(from, to), [from, to]);
	// Opened from a link, a refresh or a new tab: Home saved no names, so ask the API.
	const [fetched, setFetched] = useState({ key: null, from: null, to: null });
	useEffect(() => {
		if (!from || !to || (saved.from.name && saved.to.name)) return;
		const controller = new AbortController();
		const load = (id) =>
			stationService
				.getStation(id, controller.signal)
				.then((res) => ({ name: res.data?.name || "", area: (res.data?.display_name || "").trim() }))
				.catch(() => null);
		Promise.all([load(from), load(to)]).then(([f, t]) => {
			if (!controller.signal.aborted) setFetched({ key: `${from}-${to}`, from: f, to: t });
		});
		return () => controller.abort();
	}, [from, to, saved]);
	const names = useMemo(() => {
		const got = fetched.key === `${from}-${to}` ? fetched : {};
		return {
			from: saved.from.name ? saved.from : got.from || saved.from,
			to: saved.to.name ? saved.to : got.to || saved.to,
		};
	}, [saved, fetched, from, to]);

	const runSearch = () => {
		searchBuses(from, to).then(() => setLoadedKey(routeKey));
	};

	useEffect(() => {
		if (!from || !to) return;
		searchBuses(from, to).then(() => setLoadedKey(`${from}|${to}`));
	}, [from, to, searchBuses]);

	const ready = loadedKey === routeKey && !loading;
	const sortedBuses = useMemo(
		() => (ready ? sortBuses(buses, "departure_time") : []),
		[ready, buses],
	);

	// Split into upcoming / departed / not running today (each in departure order).
	// The first one that really comes is the "next bus".
	const sections = useMemo(() => {
		const now = new Date();
		const nowMin = now.getHours() * 60 + now.getMinutes();
		const info = new Map();
		const upcoming = [];
		const departed = [];
		const notRunning = [];
		for (const bus of sortedBuses) {
			const { delay } = dayChange(bus);
			if (!runsToday(bus)) {
				notRunning.push(bus);
				info.set(bus, { departed: false, minutesTo: null });
			} else if (isPastTime(bus.departure_time, delay)) {
				departed.push(bus);
				info.set(bus, { departed: true, minutesTo: null });
			} else {
				upcoming.push(bus);
				const depMin = parseTimeToMinutes(bus.departure_time);
				info.set(bus, {
					departed: false,
					minutesTo: depMin === 9999 ? null : Math.max(depMin + delay - nowMin, 0),
				});
			}
		}
		const nextBus = nextComing(upcoming, (bus) => dayChange(bus).cancelled, (bus) => info.get(bus).minutesTo);
		return { info, upcoming, departed, notRunning, nextBus };
	}, [sortedBuses]);
	// Open by default when nothing is upcoming (else the page is just the collapsed row);
	// once the user taps the toggle, their choice wins (null = not chosen yet).
	const departedOpen = showDeparted ?? sections.upcoming.length === 0;

	// Back from tracking: scroll to the bus that was opened.
	useEffect(() => {
		if (!ready) return;
		let saved = null;
		try {
			const raw = sessionStorage.getItem(RESULTS_RETURN_KEY);
			if (raw) saved = JSON.parse(raw);
		} catch { /* ignore a broken value */ }
		if (!saved) return;

		const frameId = window.requestAnimationFrame(() => {
			const row = Array.from(
				document.querySelectorAll("#section-search-results [data-home-bus-id]"),
			).find((el) => el.dataset.homeBusId === String(saved.busId));
			if (row) {
				row.scrollIntoView({ behavior: "smooth", block: "center" });
			} else if (Number.isFinite(saved.scrollY)) {
				window.scrollTo({ top: saved.scrollY, behavior: "smooth" });
			}
			try {
				sessionStorage.removeItem(RESULTS_RETURN_KEY);
			} catch { /* best-effort: ignore failure */ }
		});
		return () => window.cancelAnimationFrame(frameId);
	}, [ready, sortedBuses]);

	const handleBusClick = (bus) => {
		try {
			sessionStorage.setItem(
				RESULTS_RETURN_KEY,
				JSON.stringify({ busId: busKey(bus), scrollY: window.scrollY }),
			);
		} catch { /* best-effort: ignore failure */ }
		onBusClick?.(bus);
	};

	if (!from || !to) return <Navigate to="/" replace />;

	// Renders one section's cards. With ads on, the cards are split so an ad sits
	// after every AD_EVERY buses (counted across the whole page).
	// start = how many buses come before this section (for ad placement).
	const renderSection = (list, keyPrefix, start) => {
		if (list.length === 0) return null;
		const out = [];
		let group = [];
		const flush = () => {
			if (group.length) out.push(<div key={`${keyPrefix}-g${out.length}`} className="bus-row-group">{group}</div>);
			group = [];
		};
		list.forEach((bus, i) => {
			const position = start + i + 1; // 1-based across the page
			const t = sections.info.get(bus);
			group.push(
				<BusResultRow
					key={busKey(bus) || `${keyPrefix}-${position}`}
					bus={bus}
					isDeparted={t?.departed}
					isNext={bus === sections.nextBus}
					minutesToDeparture={t?.minutesTo}
					onClick={() => handleBusClick(bus)}
				/>,
			);
			if (adsEnabled && position % AD_EVERY === 0) {
				flush();
				out.push(<SponsoredAdCard key={`${keyPrefix}-ad${position}`} index={position / AD_EVERY - 1} />);
			}
		});
		flush();
		return out;
	};

	return (
		<div id="section-search-results" className="app-section active sr-page">
			{/* Sticky top bar: back + route + count */}
			<header className="sr-topbar">
				<button
					type="button"
					className="sr-back"
					onClick={onBack}
					aria-label="Back to search"
				>
					<i className="bi bi-arrow-left"></i>
				</button>
				<div className="sr-route">
					<h1 className="sr-route-names">
						<StationName station={names.from} fallback="From" />
						<i className="bi bi-arrow-right" aria-label="to"></i>
						<StationName station={names.to} fallback="To" />
					</h1>
					<div className="sr-route-count">
						{ready && !error
							? `${sortedBuses.length} ${sortedBuses.length === 1 ? "bus" : "buses"} · Today`
							: "Today"}
					</div>
				</div>
			</header>

			<div className="sr-body">
				{!ready && (
					<div className="sr-state">
						<div className="spinner-border text-primary" role="status">
							<span className="visually-hidden">Loading...</span>
						</div>
						<p>Searching bus schedules...</p>
					</div>
				)}

				{ready && error && (
					<div className="sr-state">
						<i className="bi bi-wifi-off sr-state-icon"></i>
						<p>{error}</p>
						<button type="button" className="btn btn-primary btn-sm" onClick={runSearch}>
							Retry
						</button>
					</div>
				)}

				{ready && !error && sortedBuses.length === 0 && (
					<>
						<div className="sr-state">
							<i className="bi bi-bus-front sr-state-icon"></i>
							<h2>No buses found</h2>
							<p>Try another stop or go back and change your search.</p>
						</div>
						<SponsoredAdCard index={0} />
					</>
				)}

				{ready && !error && sortedBuses.length > 0 && (
					<>
						{sections.upcoming.length === 0 && (
							<p className="sr-note">No more buses today on this route.</p>
						)}
						{renderSection(sections.upcoming, "up", 0)}

						{sections.departed.length > 0 && (
							<h2 className="sr-section-heading">
								<button
									type="button"
									className="sr-section-label sr-section-toggle"
									aria-expanded={departedOpen}
									aria-controls="sr-departed-list"
									onClick={() => setShowDeparted(!departedOpen)}
								>
									Departed earlier today <span>{sections.departed.length}</span>
									<i className="bi bi-chevron-down" aria-hidden="true"></i>
								</button>
							</h2>
						)}
						{departedOpen && sections.departed.length > 0 && (
							<div id="sr-departed-list">
								{renderSection(sections.departed, "dep", sections.upcoming.length)}
							</div>
						)}

						{sections.notRunning.length > 0 && (
							<h2 className="sr-section-label">
								Not running today <span>{sections.notRunning.length}</span>
							</h2>
						)}
						{renderSection(sections.notRunning, "off", sections.upcoming.length + sections.departed.length)}
					</>
				)}
			</div>
		</div>
	);
};

export default SearchResultsSection;
