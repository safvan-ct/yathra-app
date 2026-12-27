import { DEMO_MODE } from "../../../shared/config/demoMode";

const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"]; // Sun..Sat
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// days_of_week arrives as an array or a JSON string ("[1, 1, 0, ...]"), Sun..Sat.
// Returns 7 booleans, or null when missing/invalid (then nothing is shown).
const parseRunningDays = (raw) => {
	let days = raw;
	if (typeof days === "string") {
		try {
			days = JSON.parse(days);
		} catch {
			return null;
		}
	}
	if (!Array.isArray(days) || days.length !== 7) return null;
	return days.map((d) => d === true || d === 1 || d === "1" || d === "true");
};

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

const formatDistance = (val) => {
	if (val === undefined || val === null || val === "" || isNaN(val)) return "";
	const num = parseFloat(val);
	if (isNaN(num)) return "";
	if (num % 1 === 0) return `${Math.round(num)} km`;
	return `${parseFloat(num.toFixed(2))} km`;
};

const getFareString = (val) => {
	const num = parseFloat(val);
	if (isNaN(num)) return `₹ ${val}`;
	const displayFare = num % 1 === 0 ? Math.round(num) : parseFloat(num.toFixed(2));
	return `₹ ${displayFare}`;
};

// Dot colours for bus_color. Contributions allow White/Blue/Red/Green; admins can
// type anything, so unknown names still show their text with a neutral dot.
const BUS_COLORS = {
	white: "#ffffff",
	blue: "#1d72fe",
	red: "#dc2626",
	green: "#16a34a",
};

const BusColor = ({ value }) => {
	const name = String(value || "").trim();
	if (!name) return null;
	const label = name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
	const dot = BUS_COLORS[name.toLowerCase()] || "#94a3b8";
	return (
		<span className="bus-row-color" aria-label={`Bus colour: ${label}`}>
			<span className="bus-row-color-dot" style={{ "--bus-color": dot }} aria-hidden="true"></span>
			<span aria-hidden="true">{label}</span>
		</span>
	);
};

// "FATHIMA" -> "Fathima"; mixed-case names (e.g. "KSRTC Fast") are left alone.
const displayName = (name) => {
	if (!name) return "Bus";
	if (name !== name.toUpperCase() || name.length <= 5) return name;
	return name.toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase());
};

// "06:30 AM" -> { clock: "06:30", period: "AM" } so AM/PM can be set smaller.
const splitTime = (timeStr) => {
	const m = String(timeStr || "").trim().match(/^(\d{1,2}:\d{2})\s*([AaPp][Mm])?$/);
	if (!m) return { clock: timeStr || "--:--", period: "" };
	return { clock: m[1], period: (m[2] || "").toUpperCase() };
};

const Time = ({ value }) => {
	const { clock, period } = splitTime(value);
	return (
		<span className="bus-row-time">
			{clock}
			{period && <small>{period}</small>}
		</span>
	);
};

// "In 25 min" / "In 1h 10m"
const formatIn = (mins) => {
	if (mins < 1) return "Departing now";
	if (mins < 60) return `In ${mins} min`;
	const h = Math.floor(mins / 60);
	const m = mins % 60;
	return `In ${h}h${m ? ` ${m}m` : ""}`;
};

/**
 * One bus in the search results:
 *   06:30 AM ──── 46 min ──── 07:16 AM        ›
 *   Fathima · NF 50 2003
 *   ● In 25 min                  Daily · 17 km · ₹ 25
 */
const BusResultRow = ({ bus, isDeparted, isNext, minutesToDeparture, onClick }) => {
	const isRunningToday =
		bus.is_running_today == 1 || bus.is_running_today === undefined;
	const days = parseRunningDays(bus.days_of_week);
	const runsDaily = days?.every(Boolean);
	const today = new Date().getDay();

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

	let status;
	if (!isRunningToday) status = { text: "Not running today", tone: "muted" };
	else if (isDeparted) status = { text: "Departed", tone: "muted" };
	else if (bus.status === "Slight Delay") status = { text: "Slight delay", tone: "danger" };
	else if (minutesToDeparture != null && minutesToDeparture <= 120)
		status = { text: formatIn(minutesToDeparture), tone: "success" };
	else status = { text: DEMO_MODE ? "Scheduled" : "On time", tone: "success" };

	const inactive = !isRunningToday || isDeparted;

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
					<span className="bus-row-name">{displayName(bus.bus_name)}</span>
					<BusColor value={bus.bus_color} />
					{bus.bus_number && <span className="bus-row-reg">{bus.bus_number}</span>}
				</div>

				<div className="bus-row-meta">
					<span className={`bus-row-status tone-${status.tone}`}>
						<span className="bus-row-dot" aria-hidden="true"></span>
						{status.text}
					</span>
					<span className="bus-row-extra">
						{runsDaily ? (
							<span className="bus-row-daily">Daily</span>
						) : (
							days && (
								<span
									className="bus-row-days"
									aria-label={`Runs on ${DAY_NAMES.filter((_, i) => days[i]).join(", ")}`}
								>
									{DAY_LETTERS.map((letter, i) => (
										<span
											key={i}
											className={`${days[i] ? "is-on" : ""} ${i === today ? "is-today" : ""}`}
										>
											{letter}
										</span>
									))}
								</span>
							)
						)}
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
