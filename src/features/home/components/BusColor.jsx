import "../styles/BusColor.css";

// Dot colours for bus_color. Contributions allow White/Blue/Red/Green; admins can
// type anything, so unknown names still show their text with a neutral dot.
const BUS_COLORS = {
	white: "#ffffff",
	blue: "#1d72fe",
	red: "#dc2626",
	green: "#16a34a",
};

const BusColor = ({ value }) => {
	const name = String(value || "").trim();
	if (!name) return null;
	const label = name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
	const dot = BUS_COLORS[name.toLowerCase()] || "#94a3b8";
	return (
		<span className="bus-row-color" aria-label={`Bus colour: ${label}`}>
			<span className="bus-row-color-dot" style={{ "--bus-color": dot }} aria-hidden="true"></span>
			<span aria-hidden="true">{label}</span>
		</span>
	);
};

export default BusColor;
