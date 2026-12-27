// Time helpers for bus search results. Times arrive as "06:30 AM" or "18:30".

// Minutes since midnight; 9999 when missing (sorts last).
export const parseTimeToMinutes = (timeStr) => {
	if (!timeStr) return 9999;
	const timePart = timeStr.trim().toUpperCase();
	let hours = 0;
	let minutes = 0;
	if (timePart.includes("AM") || timePart.includes("PM")) {
		const parts = timePart.split(/\s+/);
		const timeParts = (parts[0] || "").split(":");
		hours = parseInt(timeParts[0]) || 0;
		minutes = parseInt(timeParts[1]) || 0;
		const modifier = parts[1] || (timePart.includes("PM") ? "PM" : "AM");
		if (modifier === "PM" && hours < 12) hours += 12;
		if (modifier === "AM" && hours === 12) hours = 0;
	} else {
		const parts = timePart.split(":");
		hours = parseInt(parts[0]) || 0;
		minutes = parseInt(parts[1]) || 0;
	}
	return hours * 60 + minutes;
};

// True when the time is more than 15 minutes ago today.
export const isPastTime = (timeStr) => {
	if (!timeStr) return false;
	const threshold = new Date(Date.now() - 15 * 60000);
	const currentH = threshold.getHours();
	const currentM = threshold.getMinutes();

	let h, m;
	const timePart = timeStr.trim().toUpperCase();

	if (timePart.includes("AM") || timePart.includes("PM")) {
		const parts = timePart.split(/\s+/);
		const timeParts = parts[0].split(":");
		let hours = parseInt(timeParts[0]);
		const minutes = parseInt(timeParts[1]);
		const modifier = parts[1] || (timePart.includes("PM") ? "PM" : "AM");

		if (modifier === "PM" && hours < 12) hours += 12;
		if (modifier === "AM" && hours === 12) hours = 0;
		h = hours;
		m = minutes;
	} else {
		const parts = timePart.split(":");
		h = parseInt(parts[0]);
		m = parseInt(parts[1]);
	}

	if (isNaN(h) || isNaN(m)) return false;

	if (h < currentH) return true;
	if (h === currentH && m <= currentM) return true;
	return false;
};

// Returns a sorted copy. sortBy: departure_time | arrival_time | duration | fare | name
export const sortBuses = (buses, sortBy) => {
	if (!Array.isArray(buses)) return [];
	const copy = [...buses];
	copy.sort((a, b) => {
		if (sortBy === "departure_time") {
			return parseTimeToMinutes(a.departure_time) - parseTimeToMinutes(b.departure_time);
		}
		if (sortBy === "arrival_time") {
			return parseTimeToMinutes(a.arrival_time) - parseTimeToMinutes(b.arrival_time);
		}
		if (sortBy === "duration") {
			// time_taken_raw is "HH:MM:SS"; time_taken ("0h 45m") is display text
			return parseTimeToMinutes(a.time_taken_raw) - parseTimeToMinutes(b.time_taken_raw);
		}
		if (sortBy === "fare") {
			return (a.fare || 0) - (b.fare || 0);
		}
		if (sortBy === "name") {
			return (a.bus_name || "").localeCompare(b.bus_name || "");
		}
		return 0;
	});
	return copy;
};
