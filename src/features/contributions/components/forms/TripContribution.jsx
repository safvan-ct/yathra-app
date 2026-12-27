import { useState } from "react";
import { useContributions } from "../../hooks/useContributions";
import FormShell from "../fields/FormShell";
import TextField from "../fields/TextField";
import SearchSelect from "../fields/SearchSelect";
import { busOption, loadBuses, loadRoutes, routeOption } from "../fields/options";
import "../../styles/Forms.css";

// Sun..Sat, as the API stores days_of_week
const DAYS = [
	{ short: "S", name: "Sunday" },
	{ short: "M", name: "Monday" },
	{ short: "T", name: "Tuesday" },
	{ short: "W", name: "Wednesday" },
	{ short: "T", name: "Thursday" },
	{ short: "F", name: "Friday" },
	{ short: "S", name: "Saturday" },
];
const PRESETS = [
	{ label: "Every day", days: [1, 1, 1, 1, 1, 1, 1] },
	{ label: "Mon–Fri", days: [0, 1, 1, 1, 1, 1, 0] },
	{ label: "Mon–Sat", days: [0, 1, 1, 1, 1, 1, 1] },
];

const TripContribution = ({ onSuccess }) => {
	const [bus, setBus] = useState(null);
	const [route, setRoute] = useState(null);
	const [departure, setDeparture] = useState("");
	const [arrival, setArrival] = useState("");
	const [days, setDays] = useState([1, 1, 1, 1, 1, 1, 1]);
	const { submitLoading, error, submitContribution } = useContributions();

	const timesOk = departure && arrival && arrival > departure;
	const canSubmit = bus && route && timesOk && days.some(Boolean);

	const toggleDay = (i) => setDays((d) => d.map((v, j) => (j === i ? (v ? 0 : 1) : v)));

	const submit = async () => {
		const saved = await submitContribution("trip", {
			bus_id: bus.id,
			route_id: route.id,
			departure_time: departure,
			arrival_time: arrival,
			days_of_week: days,
		});
		if (saved) onSuccess("trip");
	};

	return (
		<FormShell title="Add a trip timing" help="When a bus leaves and arrives on a route." error={error} canSubmit={canSubmit} loading={submitLoading} onSubmit={submit}>
			<SearchSelect label="Bus" value={bus} onChange={setBus} load={loadBuses} toOption={busOption} placeholder="Choose the bus" searchPlaceholder="Search by name or number" />
			<SearchSelect label="Route" value={route} onChange={setRoute} load={loadRoutes} toOption={routeOption} placeholder="Choose the route" searchPlaceholder="Search by start or end stop" />

			<div className="cf-row">
				<TextField label="Leaves at" type="time" value={departure} onChange={(e) => setDeparture(e.target.value)} />
				<TextField
					label="Arrives at"
					type="time"
					value={arrival}
					onChange={(e) => setArrival(e.target.value)}
					error={departure && arrival && !timesOk ? "Must be after it leaves" : ""}
				/>
			</div>

			<div className="cf-field">
				<span className="cf-label" id="trip-days-label">
					Runs on
				</span>
				<div className="cf-days" role="group" aria-labelledby="trip-days-label">
					{DAYS.map((day, i) => (
						<button
							key={day.name}
							type="button"
							className={`cf-day${days[i] ? " is-on" : ""}`}
							aria-pressed={Boolean(days[i])}
							aria-label={day.name}
							onClick={() => toggleDay(i)}
						>
							{day.short}
						</button>
					))}
				</div>
				<div className="cf-presets">
					{PRESETS.map((p) => (
						<button key={p.label} type="button" className={`cf-preset${p.days.join() === days.join() ? " is-on" : ""}`} onClick={() => setDays(p.days)}>
							{p.label}
						</button>
					))}
				</div>
				{!days.some(Boolean) && <span className="cf-error-text">Choose at least one day</span>}
			</div>
		</FormShell>
	);
};

export default TripContribution;
