// Recent route searches shown on Home ("Search history").
// Stored in localStorage as [{ from: { value, label }, to: { value, label } }], newest first.

const RECENT_SEARCHES_KEY = "yathra_recent_searches";
const MAX_RECENT = 8;

// Station labels from Choices.js can contain HTML ("Name <small>…</small>"); keep the name only.
export const stripHtml = (html) => {
	if (typeof html !== "string" || !html) return "";
	const tmp = document.createElement("div");
	tmp.innerHTML = html.replace(/<small\b[^>]*>[\s\S]*?<\/small>/gi, "");
	return (tmp.textContent || "").trim();
};

export const loadRecentSearches = () => {
	try {
		const parsed = JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY));
		if (!Array.isArray(parsed)) return [];
		return parsed.filter((s) => s?.from?.value && s?.to?.value);
	} catch {
		return [];
	}
};

// Adds a search to the top; removes an older copy of the same route. Returns the new list.
export const saveRecentSearch = ({ from, to }) => {
	const entry = {
		from: { value: String(from.value), label: stripHtml(from.label) || String(from.value) },
		to: { value: String(to.value), label: stripHtml(to.label) || String(to.value) },
	};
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
