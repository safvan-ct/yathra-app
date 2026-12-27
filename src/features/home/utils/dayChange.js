// What the bus owner changed for today only. The API adds to each trip:
// today: null | { status: null | "Cancelled" | "Late", delay_minutes, replacement_bus: null | { bus_name, bus_number, bus_color } }
export const dayChange = (trip) => {
	const today = trip?.today;
	return {
		cancelled: today?.status === "Cancelled",
		delay: today?.status === "Late" ? Number(today.delay_minutes) || 0 : 0,
		replacement: today?.replacement_bus || null,
	};
};

// The status line for a changed trip, or null when it runs as usual (or has left).
export const changeStatus = ({ cancelled, delay }, departed) => {
	if (cancelled) return { text: "Cancelled today", tone: "danger" };
	if (delay && !departed) return { text: `Late by ${delay} min`, tone: "danger" };
	return null;
};

// The bus that really comes first: cancelled ones never do, late ones by their expected time.
export const nextComing = (list, isCancelled, minutesTo) =>
	list
		.filter((item) => !isCancelled(item))
		.sort((a, b) => (minutesTo(a) ?? 9999) - (minutesTo(b) ?? 9999))[0] ?? null;
