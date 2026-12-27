// Small pieces shared by the bus result rows and the trip rows.

const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"]; // Sun..Sat
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// "06:30 AM" -> { clock: "06:30", period: "AM" } so AM/PM can be set smaller.
const splitTime = (timeStr) => {
	const m = String(timeStr || "").trim().match(/^(\d{1,2}:\d{2})\s*([AaPp][Mm])?$/);
	if (!m) return { clock: timeStr || "--:--", period: "" };
	return { clock: m[1], period: (m[2] || "").toUpperCase() };
};

export const Time = ({ value }) => {
	const { clock, period } = splitTime(value);
	return (
		<span className="bus-row-time">
			{clock}
			{period && <small>{period}</small>}
		</span>
	);
};

// "Daily", or S M T W T F S with running days bold and today underlined.
// days: 7 booleans (parseRunningDays) or null (renders nothing).
export const RunningDays = ({ days }) => {
	if (!days) return null;
	if (days.every(Boolean)) return <span className="bus-row-daily">Daily</span>;
	const today = new Date().getDay();
	return (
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
	);
};
