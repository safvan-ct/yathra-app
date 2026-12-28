import { parseRunningDays } from "./format";

// When a trip runs. Besides weekdays, the API sends for each trip:
// is_running_today (season, picked dates and days off counted in), season, starts_on, ends_on
// and only_on: null | the coming dates of a trip that runs on picked dates only.

const shortDate = (iso) =>
	new Date(`${String(iso).slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

const localToday = () => {
	const d = new Date();
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// Weekdays for RunningDays; null for a trip on picked dates (it has no weekdays).
export const planDays = (trip) => {
	const days = parseRunningDays(trip?.days_of_week);
	return days?.some(Boolean) ? days : null;
};

export const runsToday = (trip) => {
	if (trip?.is_running_today !== undefined && trip.is_running_today !== null) return trip.is_running_today == 1;
	const days = parseRunningDays(trip?.days_of_week);
	return days ? days[new Date().getDay()] : true;
};

// "Sabarimala special, until 20 Jan" / "Only on 14 Jan, 15 Jan"; "" for a trip that runs all year.
export const planNote = (trip) => {
	const season = trip?.season ? `${trip.season} special` : "";
	if (Array.isArray(trip?.only_on)) {
		const dates = trip.only_on.map(shortDate).join(", ");
		if (!dates) return season;
		return season ? `${season}, only on ${dates}` : `Only on ${dates}`;
	}
	if (!trip?.ends_on) return season;
	const later = trip.starts_on && String(trip.starts_on).slice(0, 10) > localToday();
	const when = later ? `${shortDate(trip.starts_on)} to ${shortDate(trip.ends_on)}` : `until ${shortDate(trip.ends_on)}`;
	return `${season || "Special"}, ${when}`;
};

// "Fast Passenger" for a trip whose name is a bus; trips without a fixed bus have it in the name.
export const serviceType = (trip) => (trip?.bus_id && trip.service_type) || "";
