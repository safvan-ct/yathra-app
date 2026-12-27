// Which main tab is highlighted for each section. Used by BottomNav (phones)
// and DesktopNav (768px and up) so both menus always agree.

// Pages reached from Home's search (route, bus, stop) count as Home.
export const HOME_FLOW = new Set([
	"search-results",
	"find-bus",
	"find-stop",
	"bus-trips",
	"stop-timings",
	"tracking",
]);

// The user's own pages count as Account.
export const ACCOUNT_FLOW = new Set(["profile", "history"]);

export const isTabActive = (tab, section) =>
	tab === section ||
	(tab === "home" && HOME_FLOW.has(section)) ||
	(tab === "profile" && ACCOUNT_FLOW.has(section));
