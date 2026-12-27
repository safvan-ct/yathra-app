// Demo build (`npm run build:demo`): hides sample screens and unverified claims.
// The sample data stays in the code and the normal build is unchanged.
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === "true";

const DEMO_HIDDEN_SECTIONS = ["tickets", "stops", "stop-timings", "bus-trips", "find-stop"];

export const isSectionHidden = (section) =>
	DEMO_MODE && DEMO_HIDDEN_SECTIONS.includes(section);
