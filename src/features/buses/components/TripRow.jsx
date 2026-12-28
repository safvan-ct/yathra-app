import { Time, RunningDays } from "../../home/components/RowParts";
import { changeStatus } from "../../home/utils/dayChange";
import { formatDistance, formatIn, formatMinutes } from "../../home/utils/format";

/**
 * One trip of a bus (same look as the search result rows):
 *   05:50 AM ──── 45 min ──── 06:35 AM        ›
 *   Thiruvizhamkunnu → Mannarkkad
 *   ● In 25 min                     Daily · 17 km
 *
 * trip: a view model from BusTripsSection (times already "05:50 AM").
 */
const TripRow = ({ trip, isNext, onClick }) => {
	let status = trip.runsToday ? changeStatus(trip, trip.departed) : null;
	if (status) {
		// changed by the owner for today
	} else if (!trip.runsToday) status = { text: "Not running today", tone: "muted" };
	else if (trip.departed) status = { text: "Departed", tone: "muted" };
	else if (trip.minutesTo != null && trip.minutesTo <= 120)
		status = { text: formatIn(trip.minutesTo), tone: "success" };
	else status = { text: "Scheduled", tone: "success" };

	const inactive = !trip.runsToday || trip.departed || trip.cancelled;
	const duration = formatMinutes(trip.durationMinutes);
	const distance = formatDistance(trip.distance);

	return (
		<button
			type="button"
			className={`bus-row${inactive ? " is-inactive" : ""}${isNext ? " is-next" : ""}`}
			onClick={onClick}
		>
			<div className="bus-row-main">
				{isNext && <span className="bus-row-next">Next trip</span>}

				<div className="bus-row-journey">
					<Time value={trip.departure} />
					<span className="bus-row-track">
						{duration && <span className="bus-row-duration">{duration}</span>}
					</span>
					<Time value={trip.arrival} />
				</div>

				<div className="bus-row-title trip-row-route">
					<span className="bus-row-name">{trip.from}</span>
					<i className="bi bi-arrow-right" aria-label="to"></i>
					<span className="bus-row-name">{trip.to}</span>
				</div>
				{trip.replacement && <div className="bus-row-note">Today by another bus: {trip.replacement.bus_number}</div>}
				{trip.plan.length > 0 && <div className="bus-row-plan">{trip.plan.join(" · ")}</div>}

				<div className="bus-row-meta">
					<span className={`bus-row-status tone-${status.tone}`}>
						<span className="bus-row-dot" aria-hidden="true"></span>
						{status.text}
					</span>
					<span className="bus-row-extra">
						<RunningDays days={trip.days} />
						{distance && (
							<>
								{trip.days && <span className="bus-row-sep" aria-hidden="true">·</span>}
								<span>{distance}</span>
							</>
						)}
					</span>
				</div>
			</div>

			<i className="bi bi-chevron-right bus-row-chevron" aria-hidden="true"></i>
		</button>
	);
};

export default TripRow;
