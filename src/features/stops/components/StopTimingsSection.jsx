import { useEffect, useMemo, useState } from "react";
import { stopService } from "../api/stopService";
import useAds from "../../../shared/context/useAds";
import SponsoredAdCard from "../../home/components/SponsoredAdCard";
import StopTimeRow from "./StopTimeRow";
import { isPastTime, parseTimeToMinutes } from "../../home/utils/busTime";
import { dayChange, nextComing } from "../../home/utils/dayChange";
import { planDays, planNote, runsToday as tripRunsToday, serviceType } from "../../home/utils/tripPlan";
import "../../home/styles/SearchResults.css";

const AD_EVERY = 4; // with ads on, an ad after every 4 buses

// Buses in a list of rows: a trip has one row per stop it passes here.
const countTrips = (list) => new Set(list.map((t) => t.raw.trip_id)).size;

// API trip -> what StopTimeRow shows.
const toViewModel = (t, nowMin) => {
	const runsToday = tripRunsToday(t);
	const timeMin = parseTimeToMinutes(t.time_at_stop);
	const change = dayChange(t);
	const bus = change.replacement || t; // the bus that really comes today
	const departed = runsToday && isPastTime(t.time_at_stop, change.delay);
	return {
		...change,
		id: `${t.trip_id}-${t.stop_id}`, // a trip has one row per stop it passes here
		raw: t,
		stopId: t.stop_id,
		stopName: t.stop_name,
		time: t.time_at_stop,
		timeMin,
		busName: bus.bus_name,
		busNumber: bus.bus_number,
		busColor: bus.bus_color,
		from: t.origin_name,
		to: t.destination_name,
		startsHere: t.starts_here == 1,
		endsHere: t.ends_here == 1,
		days: planDays(t),
		plan: [serviceType(t), planNote(t)].filter(Boolean),
		runsToday,
		departed,
		minutesTo: runsToday && !departed && timeMin !== 9999 ? Math.max(timeMin + change.delay - nowMin, 0) : null,
	};
};

/**
 * Every bus passing a stop (/stops/:stopId/timings), from GET /stations/{id}/trips.
 * Times are estimated at the stop. Order: upcoming today, departed today
 * (collapsed), not running today. Tapping a row tracks that trip.
 */
const StopTimingsSection = ({ stop, onBack, onBusClick }) => {
	const stopId = stop?.id;
	const { adsEnabled } = useAds();

	const [result, setResult] = useState({ key: null, station: null, trips: [], error: "" });
	const [retry, setRetry] = useState(0);
	const [showDeparted, setShowDeparted] = useState(null);
	const requestKey = `${stopId}:${retry}`;
	const loading = result.key !== requestKey;

	useEffect(() => {
		if (!stopId) return;
		const controller = new AbortController();
		const key = `${stopId}:${retry}`;
		stopService
			.getTripsAtStop(stopId, controller.signal)
			.then((res) => {
				const data = res?.data || {};
				setResult({
					key,
					station: data.station || null,
					trips: Array.isArray(data.trips) ? data.trips : [],
					error: "",
				});
			})
			.catch((err) => {
				if (controller.signal.aborted) return;
				setResult({ key, station: null, trips: [], error: err.message || "Could not load timings." });
			});
		return () => controller.abort();
	}, [stopId, retry]);

	// Header: from navigation state, else from the API (after a refresh).
	const stopName = stop?.name || result.station?.name || "";
	const displayName = (stop?.display_name || result.station?.display_name || "").trim();

	const sections = useMemo(() => {
		const now = new Date();
		const nowMin = now.getHours() * 60 + now.getMinutes();
		const all = result.trips
			.map((t) => toViewModel(t, nowMin))
			.sort((a, b) => a.timeMin - b.timeMin);
		return {
			upcoming: all.filter((t) => t.runsToday && !t.departed),
			departed: all.filter((t) => t.departed),
			notRunning: all.filter((t) => !t.runsToday),
			total: countTrips(all),
			// a parent stop also lists its child stops: then each row says which stop its time is for
			manyStops: new Set(all.map((t) => t.stopId)).size > 1,
		};
	}, [result.trips]);
	// Open by default when nothing is upcoming (else the page is just the collapsed row);
	// once the user taps the toggle, their choice wins (null = not chosen yet).
	const departedOpen = showDeparted ?? sections.upcoming.length === 0;
	const nextItem = nextComing(sections.upcoming, (t) => t.cancelled, (t) => t.minutesTo);

	const handleClick = (item) => {
		const t = item.raw;
		onBusClick?.({
			id: t.bus_id,
			bus_name: t.bus_name,
			bus_number: t.bus_number,
			bus_color: t.bus_color,
			trip_id: t.trip_id,
		});
	};

	// Rows, with an ad after every AD_EVERY buses when ads are on.
	const renderList = (list, keyPrefix, start) => {
		const out = [];
		let group = [];
		list.forEach((item, i) => {
			group.push(
				<StopTimeRow
					key={item.id}
					item={item}
					isNext={item === nextItem}
					showStop={sections.manyStops}
					onClick={() => handleClick(item)}
				/>,
			);
			const position = start + i + 1;
			if (adsEnabled && position % AD_EVERY === 0) {
				out.push(<div key={`${keyPrefix}-g${position}`} className="bus-row-group">{group}</div>);
				out.push(<SponsoredAdCard key={`${keyPrefix}-ad${position}`} index={position / AD_EVERY - 1} />);
				group = [];
			}
		});
		if (group.length) out.push(<div key={`${keyPrefix}-end`} className="bus-row-group">{group}</div>);
		return out;
	};

	const count = sections.total;
	const ready = stopId && !loading;

	return (
		<div id="section-stop-timings" className="app-section active sr-page">
			<header className="sr-topbar">
				<button type="button" className="sr-back" onClick={onBack} aria-label="Back to search">
					<i className="bi bi-arrow-left"></i>
				</button>
				<div className="sr-route">
					<h1 className="sr-route-names">
						<span className="sr-route-name">{stopName || "Stop"}</span>
					</h1>
					<div className="sr-route-count">
						{[
							displayName.replace(/^\((.*)\)$/, "$1"),
							ready && !result.error ? `${count} ${count === 1 ? "bus" : "buses"}` : null,
						]
							.filter(Boolean)
							.join(" · ") || "Bus timings"}
					</div>
				</div>
			</header>

			<div className="sr-body">
				{!stopId && (
					<div className="sr-state">
						<i className="bi bi-geo-alt sr-state-icon"></i>
						<p>Stop not found.</p>
					</div>
				)}

				{stopId && loading && (
					<div className="sr-state">
						<div className="spinner-border text-primary" role="status">
							<span className="visually-hidden">Loading...</span>
						</div>
						<p>Loading bus timings...</p>
					</div>
				)}

				{ready && result.error && (
					<div className="sr-state">
						<i className="bi bi-wifi-off sr-state-icon"></i>
						<p>{result.error}</p>
						<button type="button" className="btn btn-primary btn-sm" onClick={() => setRetry((n) => n + 1)}>
							Retry
						</button>
					</div>
				)}

				{ready && !result.error && count === 0 && (
					<div className="sr-state">
						<i className="bi bi-bus-front sr-state-icon"></i>
						<h2>No buses yet</h2>
						<p>No scheduled bus passes this stop.</p>
					</div>
				)}

				{ready && !result.error && count > 0 && (
					<>
						{sections.upcoming.length === 0 && (
							<p className="sr-note">No more buses today at this stop.</p>
						)}
						{renderList(sections.upcoming, "up", 0)}

						{sections.departed.length > 0 && (
							<h2 className="sr-section-heading">
								<button
									type="button"
									className="sr-section-label sr-section-toggle"
									aria-expanded={departedOpen}
									aria-controls="stop-departed-list"
									onClick={() => setShowDeparted(!departedOpen)}
								>
									Departed earlier today <span>{countTrips(sections.departed)}</span>
									<i className="bi bi-chevron-down" aria-hidden="true"></i>
								</button>
							</h2>
						)}
						{departedOpen && sections.departed.length > 0 && (
							<div id="stop-departed-list">
								{renderList(sections.departed, "dep", sections.upcoming.length)}
							</div>
						)}

						{sections.notRunning.length > 0 && (
							<h2 className="sr-section-label">
								Not running today <span>{countTrips(sections.notRunning)}</span>
							</h2>
						)}
						{renderList(
							sections.notRunning,
							"off",
							sections.upcoming.length + sections.departed.length,
						)}
					</>
				)}
			</div>
		</div>
	);
};

export default StopTimingsSection;
