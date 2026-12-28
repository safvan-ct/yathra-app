import { useEffect, useMemo, useState } from "react";
import { tripService } from "../api/tripService";
import useAds from "../../../shared/context/useAds";
import BusColor from "../../home/components/BusColor";
import SponsoredAdCard from "../../home/components/SponsoredAdCard";
import TripRow from "./TripRow";
import { isPastTime, parseTimeToMinutes } from "../../home/utils/busTime";
import { dayChange, nextComing } from "../../home/utils/dayChange";
import { formatBusName, formatClock } from "../../home/utils/format";
import { planDays, planNote, runsToday as tripRunsToday, serviceType } from "../../home/utils/tripPlan";
import "../../home/styles/SearchResults.css";

const AD_EVERY = 4; // with ads on, an ad after every 4 trips

// The API returns { data: [...] } (sometimes nested once more).
const toList = (res) => {
	if (Array.isArray(res)) return res;
	if (Array.isArray(res?.data)) return res.data;
	return res?.data?.data || [];
};

// API trip -> what TripRow shows.
const toViewModel = (trip, nowMin) => {
	const departure = formatClock(trip.departure_time);
	const arrival = formatClock(trip.arrival_time);
	const depMin = parseTimeToMinutes(departure);
	const arrMin = parseTimeToMinutes(arrival);
	const hasTimes = depMin !== 9999 && arrMin !== 9999;
	const runsToday = trip.status !== "Cancelled" && tripRunsToday(trip); // Cancelled = stopped every day
	const change = dayChange(trip);
	const departed = runsToday && isPastTime(departure, change.delay);
	return {
		...change,
		id: trip.id,
		raw: trip,
		departure,
		arrival,
		depMin,
		durationMinutes: hasTimes ? (arrMin - depMin + 1440) % 1440 : null,
		from: trip.route?.origin?.name || "Origin",
		to: trip.route?.destination?.name || "Destination",
		distance: trip.route?.distance,
		days: planDays(trip),
		plan: [serviceType(trip), planNote(trip)].filter(Boolean),
		runsToday,
		departed,
		minutesTo: runsToday && !departed && depMin !== 9999 ? Math.max(depMin + change.delay - nowMin, 0) : null,
	};
};

/**
 * All trips of one bus (/buses/:busId/trips), from GET /trips?bus_id=.
 * Order: upcoming today, departed today, not running today; each by departure.
 * Tapping a trip opens tracking for that trip.
 */
const BusTripsSection = ({ bus, onBack, onTrackBus }) => {
	const busId = bus?.id;
	const { adsEnabled } = useAds();

	const [result, setResult] = useState({ key: null, trips: [], error: "" });
	const [retry, setRetry] = useState(0);
	const requestKey = `${busId}:${retry}`;
	const loading = result.key !== requestKey;

	useEffect(() => {
		if (!busId) return;
		const controller = new AbortController();
		const key = `${busId}:${retry}`;
		tripService
			.getTripsByBus(busId, { per_page: 100 }, controller.signal)
			.then((res) => setResult({ key, trips: toList(res), error: "" }))
			.catch((err) => {
				if (controller.signal.aborted) return;
				setResult({ key, trips: [], error: err.message || "Could not load trips." });
			});
		return () => controller.abort();
	}, [busId, retry]);

	// Header details: from navigation state, else from the trips' bus (after a refresh).
	const busInfo = bus?.bus_name ? bus : result.trips[0]?.bus || bus || {};
	// Operator: navigation state rarely has it; every trip carries bus.operator.
	const operatorName = busInfo.operator?.name || result.trips[0]?.bus?.operator?.name || "";

	const sections = useMemo(() => {
		const now = new Date();
		const nowMin = now.getHours() * 60 + now.getMinutes();
		const all = result.trips
			.map((t) => toViewModel(t, nowMin))
			.sort((a, b) => a.depMin - b.depMin);
		return {
			upcoming: all.filter((t) => t.runsToday && !t.departed),
			departed: all.filter((t) => t.departed),
			notRunning: all.filter((t) => !t.runsToday),
			total: all.length,
		};
	}, [result.trips]);
	const nextTrip = nextComing(sections.upcoming, (t) => t.cancelled, (t) => t.minutesTo);

	// Rows, with an ad after every AD_EVERY trips when ads are on.
	const renderList = (list, keyPrefix, start) => {
		const out = [];
		let group = [];
		list.forEach((trip, i) => {
			group.push(
				<TripRow
					key={trip.id}
					trip={trip}
					isNext={trip === nextTrip}
					onClick={() => onTrackBus?.(busInfo, trip.raw)}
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

	return (
		<div id="section-bus-trips" className="app-section active sr-page">
			<header className="sr-topbar">
				<button type="button" className="sr-back" onClick={onBack} aria-label="Back to search">
					<i className="bi bi-arrow-left"></i>
				</button>
				<div className="sr-route">
					<h1 className="sr-route-names">
						<span className="sr-route-name">{formatBusName(busInfo.bus_name)}</span>
						{busInfo.bus_color && <BusColor value={busInfo.bus_color} />}
					</h1>
					<div className="sr-route-count">
						{[
							busInfo.bus_number,
							operatorName,
							!loading && !result.error ? `${count} ${count === 1 ? "trip" : "trips"}` : null,
						]
							.filter(Boolean)
							.join(" · ") || "Trips"}
					</div>
				</div>
			</header>

			<div className="sr-body">
				{!busId && (
					<div className="sr-state">
						<i className="bi bi-bus-front sr-state-icon"></i>
						<p>Bus not found.</p>
					</div>
				)}

				{busId && loading && (
					<div className="sr-state">
						<div className="spinner-border text-primary" role="status">
							<span className="visually-hidden">Loading...</span>
						</div>
						<p>Loading trips...</p>
					</div>
				)}

				{busId && !loading && result.error && (
					<div className="sr-state">
						<i className="bi bi-wifi-off sr-state-icon"></i>
						<p>{result.error}</p>
						<button type="button" className="btn btn-primary btn-sm" onClick={() => setRetry((n) => n + 1)}>
							Retry
						</button>
					</div>
				)}

				{busId && !loading && !result.error && count === 0 && (
					<div className="sr-state">
						<i className="bi bi-calendar-x sr-state-icon"></i>
						<h2>No trips yet</h2>
						<p>This bus has no scheduled trips.</p>
					</div>
				)}

				{busId && !loading && !result.error && count > 0 && (
					<>
						{sections.upcoming.length === 0 && (
							<p className="sr-note">No more trips today for this bus.</p>
						)}
						{renderList(sections.upcoming, "up", 0)}

						{sections.departed.length > 0 && (
							<h2 className="sr-section-label">
								Departed earlier today <span>{sections.departed.length}</span>
							</h2>
						)}
						{renderList(sections.departed, "dep", sections.upcoming.length)}

						{sections.notRunning.length > 0 && (
							<h2 className="sr-section-label">
								Not running today <span>{sections.notRunning.length}</span>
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

export default BusTripsSection;
