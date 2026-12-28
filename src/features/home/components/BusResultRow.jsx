import { DEMO_MODE } from "../../../shared/config/demoMode";
import BusColor from "./BusColor";
import { Time, RunningDays } from "./RowParts";
import { changeStatus, dayChange } from "../utils/dayChange";
import { formatBusName, formatDistance, formatIn } from "../utils/format";
import { planDays, planNote, runsToday, serviceType } from "../utils/tripPlan";

const formatDuration = (timeStr, durationMinutes) => {
	if (
		durationMinutes !== undefined &&
		durationMinutes !== null &&
		durationMinutes !== "" &&
		!isNaN(durationMinutes)
	) {
		const totalMins = parseInt(durationMinutes, 10);
		if (totalMins < 60) return `${totalMins} min`;
		const hours = Math.floor(totalMins / 60);
		const mins = totalMins % 60;
		return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
	}

	if (!timeStr) return "";
	const str = String(timeStr).trim().toLowerCase();

	let hours = 0;
	let mins = 0;
	let hasHours = false;
	let hasMins = false;

	const hMatch = str.match(/(\d+)\s*h/);
	const mMatch = str.match(/(\d+)\s*(?:m|min)/);
	if (hMatch) {
		hours = parseInt(hMatch[1], 10);
		hasHours = true;
	}
	if (mMatch) {
		mins = parseInt(mMatch[1], 10);
		hasMins = true;
	}

	if (!hasHours && !hasMins && str.includes(":")) {
		const parts = str.split(":");
		if (parts.length >= 2) {
			hours = parseInt(parts[0], 10) || 0;
			mins = parseInt(parts[1], 10) || 0;
			hasHours = true;
			hasMins = true;
		}
	}

	if (!hasHours && !hasMins) {
		const numMatch = str.match(/(\d+)/);
		if (numMatch) mins = parseInt(numMatch[1], 10);
	}

	const totalMinutes = hours * 60 + mins;
	if (totalMinutes < 60) return `${totalMinutes} min`;
	const h = Math.floor(totalMinutes / 60);
	const m = totalMinutes % 60;
	return m > 0 ? `${h}h ${m}m` : `${h}h`;
};

const getFareString = (val) => {
	const num = parseFloat(val);
	if (isNaN(num)) return `₹ ${val}`;
	const displayFare = num % 1 === 0 ? Math.round(num) : parseFloat(num.toFixed(2));
	return `₹ ${displayFare}`;
};

/**
 * One bus in the search results:
 *   06:30 AM ──── 46 min ──── 07:16 AM        ›
 *   Fathima · NF 50 2003
 *   ● In 25 min                  Daily · 17 km · ₹ 25
 */
const BusResultRow = ({ bus, isDeparted, isNext, minutesToDeparture, onClick }) => {
	const isRunningToday = runsToday(bus);
	const days = planDays(bus);
	const plan = [serviceType(bus), planNote(bus)].filter(Boolean);

	const durationStr = formatDuration(bus.time_taken, bus.duration_minutes);
	const distanceStr = formatDistance(bus.trip_distance_km);
	const fareValue =
		bus.fare ??
		bus.ticket_price ??
		bus.price ??
		bus.ticketPrice ??
		(DEMO_MODE ? null : 25);
	const fareStr = fareValue === null ? "" : getFareString(fareValue);
	const metaStr = [distanceStr, fareStr].filter(Boolean).join(" · ");

	const change = dayChange(bus);
	const shown = change.replacement || bus; // the bus that really comes today

	let status = isRunningToday ? changeStatus(change, isDeparted) : null;
	if (status) {
		// changed by the owner for today
	} else if (!isRunningToday) status = { text: "Not running today", tone: "muted" };
	else if (isDeparted) status = { text: "Departed", tone: "muted" };
	else if (bus.status === "Slight Delay") status = { text: "Slight delay", tone: "danger" };
	else if (minutesToDeparture != null && minutesToDeparture <= 120)
		status = { text: formatIn(minutesToDeparture), tone: "success" };
	else status = { text: DEMO_MODE ? "Scheduled" : "On time", tone: "success" };

	const inactive = !isRunningToday || isDeparted || change.cancelled;

	return (
		<button
			type="button"
			className={`bus-row${inactive ? " is-inactive" : ""}${isNext ? " is-next" : ""}`}
			data-home-bus-id={String(bus.id ?? bus.trip_id ?? bus.bus_number ?? "")}
			onClick={onClick}
		>
			<div className="bus-row-main">
				{isNext && <span className="bus-row-next">Next bus</span>}

				<div className="bus-row-journey">
					<Time value={bus.departure_time} />
					<span className="bus-row-track">
						{durationStr && <span className="bus-row-duration">{durationStr}</span>}
					</span>
					<Time value={bus.arrival_time} />
				</div>

				<div className="bus-row-title">
					<span className="bus-row-name">{formatBusName(shown.bus_name)}</span>
					<BusColor value={shown.bus_color} />
					{shown.bus_number && <span className="bus-row-reg">{shown.bus_number}</span>}
				</div>
				{change.replacement && <div className="bus-row-note">Replacement bus today</div>}
				{plan.length > 0 && <div className="bus-row-plan">{plan.join(" · ")}</div>}

				<div className="bus-row-meta">
					<span className={`bus-row-status tone-${status.tone}`}>
						<span className="bus-row-dot" aria-hidden="true"></span>
						{status.text}
					</span>
					<span className="bus-row-extra">
						<RunningDays days={days} />
						{metaStr && (
							<>
								{days && <span className="bus-row-sep" aria-hidden="true">·</span>}
								<span>{metaStr}</span>
							</>
						)}
					</span>
				</div>
			</div>

			<i className="bi bi-chevron-right bus-row-chevron" aria-hidden="true"></i>
		</button>
	);
};

export default BusResultRow;
