// Recent route searches shown on Home ("Search history").
// Stored in localStorage as [{ from: Station, to: Station }], newest first, where
// Station = { value, label, name, area }: label is the full Choices label (name + <small>area</small>),
// kept so a restored select shows the area; same-named stops differ only by area.

const RECENT_SEARCHES_KEY = "yathra_recent_searches";
const MAX_RECENT = 8;

// Station labels from Choices.js can contain HTML ("Name <small>…</small>"); keep the name only.
export const stripHtml = (html) => {
	if (typeof html !== "string" || !html) return "";
	const tmp = document.createElement("div");
	tmp.innerHTML = html.replace(/<small\b[^>]*>[\s\S]*?<\/small>/gi, "");
	return (tmp.textContent || "").trim();
};

// "Name <small>(Area)</small>" -> { name: "Name", area: "(Area)" }
export const splitStationLabel = (label) => {
	if (typeof label !== "string" || !label) return { name: "", area: "" };
	const tmp = document.createElement("div");
	tmp.innerHTML = label;
	const area = Array.from(tmp.querySelectorAll("small"))
		.map((el) => (el.textContent || "").trim())
		.filter(Boolean)
		.join(" ");
	return { name: stripHtml(label), area };
};

const toStation = (raw) => {
	const value = String(raw.value);
	const label = typeof raw.label === "string" && raw.label ? raw.label : value;
	const { name, area } = splitStationLabel(label);
	return { value, label, name: name || value, area };
};

// Older entries saved a plain name as label (no area); they still load, without an area.
export const loadRecentSearches = () => {
	try {
		const parsed = JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY));
		if (!Array.isArray(parsed)) return [];
		return parsed
			.filter((s) => s?.from?.value && s?.to?.value)
			.map((s) => ({ from: toStation(s.from), to: toStation(s.to) }));
	} catch {
		return [];
	}
};

// Adds a search to the top; removes an older copy of the same route. Returns the new list.
export const saveRecentSearch = ({ from, to }) => {
	const entry = { from: toStation(from), to: toStation(to) };
	const list = [
		entry,
		...loadRecentSearches().filter(
			(s) => !(s.from.value === entry.from.value && s.to.value === entry.to.value),
		),
	].slice(0, MAX_RECENT);
	try {
		localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(list));
	} catch { /* best-effort: ignore failure */ }
	return list;
};

export const clearRecentSearches = () => {
	try {
		localStorage.removeItem(RECENT_SEARCHES_KEY);
	} catch { /* best-effort: ignore failure */ }
};
