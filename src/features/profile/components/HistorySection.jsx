import { useEffect, useRef, useState } from "react";
import { useContributions } from "../../contributions/hooks/useContributions";
import { useProfile } from "../hooks/useProfile";
import SponsoredAdCard from "../../home/components/SponsoredAdCard";
import { formatClock, parseRunningDays } from "../../home/utils/format";
import "../../home/styles/SearchResults.css";
import "../../home/styles/ListCard.css";
import "../styles/HistorySection.css";

// proposed_for (from the API) -> how a contribution looks in the list
const TYPES = {
	bus: { label: "Bus", icon: "bi-bus-front", tone: "blue" },
	stop: { label: "Stop", icon: "bi-geo-alt", tone: "green" },
	route: { label: "Route", icon: "bi-signpost-2", tone: "purple" },
	"route stop": { label: "Stop on a route", icon: "bi-pin-map", tone: "orange" },
	trip: { label: "Trip timing", icon: "bi-clock", tone: "red" },
};
const OTHER_TYPE = { label: "Suggestion", icon: "bi-plus-circle", tone: "blue" };

// Status is always icon + word, never colour alone.
const STATUSES = {
	pending: { label: "In review", icon: "bi-hourglass-split", tone: "warn" },
	approved: { label: "Approved", icon: "bi-check-circle-fill", tone: "good" },
	rejected: { label: "Not approved", icon: "bi-x-circle-fill", tone: "bad" },
	flagged: { label: "Flagged", icon: "bi-flag-fill", tone: "bad" },
};

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const typeOf = (item) => TYPES[item.proposed_for?.toLowerCase()] || OTHER_TYPE;
const statusOf = (item) => STATUSES[item.status?.toLowerCase()] || STATUSES.pending;
const dataOf = (item) => (Array.isArray(item.proposed_data) ? item.proposed_data[0] : item.proposed_data) || {};

const daysText = (raw) => {
	const days = parseRunningDays(raw);
	if (!days) return "";
	const on = days.map((d, i) => (d ? DAY_NAMES[i] : null)).filter(Boolean);
	if (on.length === 7) return "Every day";
	if (on.join() === "Mon,Tue,Wed,Thu,Fri") return "Mon–Fri";
	if (on.join() === "Sun,Sat") return "Weekends";
	return on.join(", ") || "No days";
};

const titleOf = (item) => {
	const d = dataOf(item);
	switch (item.proposed_for?.toLowerCase()) {
		case "bus":
			return d.bus_name || d.bus_number || "Bus";
		case "stop":
			return d.name || "Stop";
		case "route":
			return `${d.origin_name || "?"} → ${d.destination_name || "?"}`;
		case "trip":
			return d.route_name || "Trip";
		case "route stop":
			return d.stop_name || "Stop on a route";
		default:
			return "Suggestion";
	}
};

// The fields a person typed, in plain words, for the detail sheet.
const detailsOf = (item) => {
	const d = dataOf(item);
	const km = (v) => (v !== undefined && v !== null && v !== "" ? `${v} km` : "");
	const rows = {
		bus: [
			["Name", d.bus_name],
			["Number", d.bus_number],
			["Colour", d.bus_color],
			["Category", d.bus_category],
			["Type", d.operator_type],
		],
		stop: [
			["Name", d.name],
			["Local name", d.local_name],
			["Kind", d.type],
		],
		route: [
			["From", d.origin_name],
			["To", d.destination_name],
			["Via", d.path_signature],
			["Distance", km(d.distance)],
		],
		trip: [
			["Bus", d.bus_name],
			["Route", d.route_name],
			["Leaves", formatClock(d.departure_time)],
			["Arrives", formatClock(d.arrival_time)],
			["Runs", daysText(d.days_of_week)],
		],
		"route stop": [
			["Stop", d.stop_name],
			["Route", d.route_name],
			["Comes after", d.route_stop_name],
			["From the start", km(d.distance_from_origin)],
		],
	}[item.proposed_for?.toLowerCase()];

	return (rows || []).filter(([, value]) => value !== undefined && value !== null && value !== "");
};

const statusNote = (item) => {
	const key = item.status?.toLowerCase();
	if (key === "approved") {
		const points = item.reward?.points || 0;
		return points > 0 ? `Added to Yathra. You earned ${points} points.` : "Added to Yathra.";
	}
	if (key === "rejected") return "Our team couldn't add this one.";
	if (key === "flagged") return "Our team flagged this one for a closer look.";
	return "Our team will check it soon. You earn points when it's approved.";
};

const StatusPill = ({ item }) => {
	const status = statusOf(item);
	return (
		<span className={`hist-status hist-tone-${status.tone}`}>
			<i className={`bi ${status.icon}`} aria-hidden="true"></i>
			{status.label}
		</span>
	);
};

const HistoryRow = ({ item, onOpen }) => {
	const type = typeOf(item);
	const points = item.status?.toLowerCase() === "approved" ? item.reward?.points || 0 : 0;

	return (
		<li>
			<button type="button" className="list-card-row hist-row" onClick={() => onOpen(item)}>
				<span className={`hist-icon hist-icon-${type.tone}`} aria-hidden="true">
					<i className={`bi ${type.icon}`}></i>
				</span>
				<span className="hist-text">
					<span className="hist-title">{titleOf(item)}</span>
					<span className="hist-meta">
						{type.label}
						{item.created_relative ? ` · ${item.created_relative}` : ""}
					</span>
				</span>
				<span className="hist-side">
					<StatusPill item={item} />
					{points > 0 && <span className="hist-points">+{points} points</span>}
				</span>
			</button>
		</li>
	);
};

const DetailSheet = ({ item, onClose }) => {
	const sheetRef = useRef(null);

	useEffect(() => {
		sheetRef.current?.focus();
		const onKey = (e) => e.key === "Escape" && onClose();
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [onClose]);

	const type = typeOf(item);
	const status = statusOf(item);
	const details = detailsOf(item);

	return (
		<div className="hist-overlay" onClick={onClose}>
			<div
				ref={sheetRef}
				tabIndex={-1}
				className="hist-sheet"
				role="dialog"
				aria-modal="true"
				aria-labelledby="hist-sheet-title"
				onClick={(e) => e.stopPropagation()}
			>
				<div className="hist-sheet-head">
					<span className={`hist-icon hist-icon-${type.tone}`} aria-hidden="true">
						<i className={`bi ${type.icon}`}></i>
					</span>
					<div className="hist-text">
						<h2 id="hist-sheet-title" className="hist-sheet-title">{titleOf(item)}</h2>
						<span className="hist-meta">
							{type.label}
							{item.created_time ? ` · sent ${item.created_time}` : ""}
						</span>
					</div>
					<button type="button" className="sr-back" onClick={onClose} aria-label="Close">
						<i className="bi bi-x-lg"></i>
					</button>
				</div>

				<div className={`hist-sheet-status hist-tone-${status.tone}`}>
					<i className={`bi ${status.icon}`} aria-hidden="true"></i>
					<div>
						<strong>{status.label}</strong>
						<p>{statusNote(item)}</p>
						{item.review_note && <p className="hist-review-note">“{item.review_note}”</p>}
					</div>
				</div>

				{details.length > 0 && (
					<dl className="hist-details">
						{details.map(([label, value]) => (
							<div key={label} className="hist-detail">
								<dt>{label}</dt>
								<dd>{value}</dd>
							</div>
						))}
					</dl>
				)}
			</div>
		</div>
	);
};

const HistorySection = ({ setActiveSection, onBack }) => {
	const { history, loading, loadingMore, hasMore, error, fetchHistory, fetchMore } = useContributions();
	const { profile, fetchProfile } = useProfile();
	const [selected, setSelected] = useState(null);
	const sentinelRef = useRef(null);

	useEffect(() => {
		fetchHistory();
		fetchProfile();
	}, [fetchHistory, fetchProfile]);

	// Load the next page when the end of the list comes into view.
	useEffect(() => {
		const node = sentinelRef.current;
		if (!node || !hasMore) return undefined;
		const observer = new IntersectionObserver(
			(entries) => entries[0].isIntersecting && fetchMore(),
			{ rootMargin: "300px" },
		);
		observer.observe(node);
		return () => observer.disconnect();
	}, [hasMore, fetchMore, history.length]);

	const summary = profile
		? `${profile.contribution_count ?? 0} sent · ${profile.total_points ?? 0} points`
		: "Your suggestions and points";

	return (
		<div className="sr-page hist-page">
			<header className="sr-topbar">
				<button type="button" className="sr-back" onClick={onBack} aria-label="Back">
					<i className="bi bi-arrow-left"></i>
				</button>
				<div className="sr-route">
					<h1 className="sr-route-names">
						<span className="sr-route-name">My contributions</span>
					</h1>
					<div className="sr-route-count">{summary}</div>
				</div>
			</header>

			<div className="sr-body">
				<section className="list-card" aria-busy={loading}>
					{loading && !history.length ? (
						<div className="list-card-state">
							<span className="spinner-border spinner-border-sm" aria-hidden="true"></span>
							Loading your contributions…
						</div>
					) : error && !history.length ? (
						<div className="list-card-state" role="alert">
							{error}
							<button type="button" onClick={fetchHistory}>
								Retry
							</button>
						</div>
					) : !history.length ? (
						<div className="hist-empty">
							<i className="bi bi-inbox" aria-hidden="true"></i>
							<p className="hist-empty-title">Nothing sent yet</p>
							<p>Add a missing bus, stop or timing. You earn points when it's approved.</p>
							<button type="button" onClick={() => setActiveSection("contribute")}>
								Contribute
							</button>
						</div>
					) : (
						<ul>
							{history.map((item) => (
								<HistoryRow key={item.id} item={item} onOpen={setSelected} />
							))}
						</ul>
					)}

					{loadingMore && (
						<div className="list-card-state">
							<span className="spinner-border spinner-border-sm" aria-hidden="true"></span>
							Loading more…
						</div>
					)}
				</section>

				<div ref={sentinelRef} aria-hidden="true"></div>

				{history.length > 0 && (
					<div className="hist-ad">
						<SponsoredAdCard index={2} />
					</div>
				)}
			</div>

			{selected && <DetailSheet item={selected} onClose={() => setSelected(null)} />}
		</div>
	);
};

export default HistorySection;
