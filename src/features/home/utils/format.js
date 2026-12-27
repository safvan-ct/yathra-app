// Text from the API (stop names etc.) is user-supplied: escape it before it goes into any HTML string.
const HTML_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);

// "FATHIMA" -> "Fathima"; mixed-case names and short acronyms ("KSRTC", "MRL") stay as they are.
export const formatBusName = (name) => {
	if (!name) return "Bus";
	if (name !== name.toUpperCase() || name.length <= 5) return name;
	return name.toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase());
};

// days_of_week arrives as an array or a JSON string ("[1, 1, 0, ...]"), Sun..Sat.
// Returns 7 booleans, or null when missing/invalid (then nothing is shown).
export const parseRunningDays = (raw) => {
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

// 46 -> "46 min", 130 -> "2h 10m"
export const formatMinutes = (total) => {
	if (total == null || isNaN(total)) return "";
	const mins = Math.round(total);
	if (mins < 60) return `${mins} min`;
	const h = Math.floor(mins / 60);
	const m = mins % 60;
	return m > 0 ? `${h}h ${m}m` : `${h}h`;
};

// "In 25 min" / "In 1h 10m"
export const formatIn = (mins) => {
	if (mins < 1) return "Departing now";
	if (mins < 60) return `In ${mins} min`;
	const h = Math.floor(mins / 60);
	const m = mins % 60;
	return `In ${h}h${m ? ` ${m}m` : ""}`;
};

export const formatDistance = (val) => {
	if (val === undefined || val === null || val === "" || isNaN(val)) return "";
	const num = parseFloat(val);
	if (isNaN(num)) return "";
	if (num % 1 === 0) return `${Math.round(num)} km`;
	return `${parseFloat(num.toFixed(2))} km`;
};

// "17:15:00" or "17:15" -> "05:15 PM"; already-formatted values pass through.
export const formatClock = (value) => {
	const m = String(value || "").trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
	if (!m) return value || "";
	const h = parseInt(m[1], 10);
	const period = h >= 12 ? "PM" : "AM";
	const h12 = h % 12 || 12;
	return `${String(h12).padStart(2, "0")}:${m[2]} ${period}`;
};
