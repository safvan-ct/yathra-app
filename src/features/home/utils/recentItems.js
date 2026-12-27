// Recently opened buses / stops for the find pages (newest first, no duplicates).
// Keys: yathra_recent_buses (new) and yathra_recent_stops (shared with StopsSection).

export const RECENT_BUSES_KEY = "yathra_recent_buses";
export const RECENT_STOPS_KEY = "yathra_recent_stops";
const MAX_RECENT = 5;

export const loadRecent = (key) => {
	try {
		const parsed = JSON.parse(localStorage.getItem(key));
		// slice: lists saved before the limit was 5 (or by StopsSection) may be longer
		return Array.isArray(parsed)
			? parsed.filter((item) => item?.id != null).slice(0, MAX_RECENT)
			: [];
	} catch {
		return [];
	}
};

// Puts item first (replacing an older copy with the same id). Returns the new list.
export const pushRecent = (key, item) => {
	const list = [
		item,
		...loadRecent(key).filter((x) => String(x.id) !== String(item.id)),
	].slice(0, MAX_RECENT);
	try {
		localStorage.setItem(key, JSON.stringify(list));
	} catch { /* best-effort: ignore failure */ }
	return list;
};
