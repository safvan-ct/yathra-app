import BusColor from "../../home/components/BusColor";
import { Time, RunningDays } from "../../home/components/RowParts";
import { changeStatus } from "../../home/utils/dayChange";
import { formatBusName, formatIn } from "../../home/utils/format";

/**
 * One bus at a stop:
 *   06:35 AM  Ends here                              ›
 *   (pin) Ambalappara                       (showStop only)
 *   KSRTC ● Blue  NF 15 1001
 *   Thiruvizhamkunnu → Mannarkkad
 *   ● In 20 min                                  Daily
 *
 * item: a view model from StopTimingsSection.
 */
const StopTimeRow = ({ item, isNext, showStop, onClick }) => {
	let status = item.runsToday ? changeStatus(item, item.departed) : null;
	if (status) {
		// changed by the owner for today
	} else if (!item.runsToday) status = { text: "Not running today", tone: "muted" };
	else if (item.departed) status = { text: item.endsHere ? "Arrived" : "Departed", tone: "muted" };
	else if (item.minutesTo != null && item.minutesTo <= 120)
		status = { text: formatIn(item.minutesTo), tone: "success" };
	else status = { text: "Scheduled", tone: "success" };

	const inactive = !item.runsToday || item.departed || item.cancelled;
	const tag = item.startsHere ? "Starts here" : item.endsHere ? "Ends here" : "";

	return (
		<button
			type="button"
			className={`bus-row${inactive ? " is-inactive" : ""}${isNext ? " is-next" : ""}`}
			onClick={onClick}
		>
			<div className="bus-row-main">
				{isNext && <span className="bus-row-next">Next bus</span>}

				<div className="stop-row-time">
					<Time value={item.time} />
					{tag && <span className="stop-row-tag">{tag}</span>}
				</div>
				{showStop && item.stopName && (
					<div className="stop-row-stop">
						<i className="bi bi-geo-alt" aria-hidden="true"></i>
						<span>{item.stopName}</span>
					</div>
				)}

				<div className="bus-row-title">
					<span className="bus-row-name">{formatBusName(item.busName)}</span>
					<BusColor value={item.busColor} />
					{item.busNumber && <span className="bus-row-reg">{item.busNumber}</span>}
				</div>
				{item.replacement && <div className="bus-row-note">Replacement bus today</div>}
				{item.plan.length > 0 && <div className="bus-row-plan">{item.plan.join(" · ")}</div>}

				<div className="trip-row-route stop-row-route">
					<span>{item.from}</span>
					<i className="bi bi-arrow-right" aria-label="to"></i>
					<span>{item.to}</span>
				</div>

				<div className="bus-row-meta">
					<span className={`bus-row-status tone-${status.tone}`}>
						<span className="bus-row-dot" aria-hidden="true"></span>
						{status.text}
					</span>
					<span className="bus-row-extra">
						<RunningDays days={item.days} />
					</span>
				</div>
			</div>

			<i className="bi bi-chevron-right bus-row-chevron" aria-hidden="true"></i>
		</button>
	);
};

export default StopTimeRow;
