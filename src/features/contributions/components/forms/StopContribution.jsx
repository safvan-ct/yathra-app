import { useState } from "react";
import { useContributions } from "../../hooks/useContributions";
import FormShell from "../fields/FormShell";
import TextField from "../fields/TextField";
import SearchSelect from "../fields/SearchSelect";
import { getRouteStops, loadRoutes, loadStations, nodeOption, routeOption, stationOption } from "../fields/options";
import "../../styles/Forms.css";

const StopContribution = ({ onSuccess }) => {
	const [route, setRoute] = useState(null);
	const [after, setAfter] = useState(null);
	const [range, setRange] = useState(null); // { min, max } km: between the chosen stop and the next
	const [station, setStation] = useState(null);
	const [distance, setDistance] = useState("");
	const { submitLoading, error, submitContribution } = useContributions();

	// The route's stops except the last (nothing can come after the end).
	const loadAfter = async (query, signal) => {
		if (!route) return [];
		const stops = (await getRouteStops(route.id, signal)).slice(0, -1);
		const q = query.toLowerCase();
		return q ? stops.filter((n) => (n.station?.name || "").toLowerCase().includes(q)) : stops;
	};

	const pickAfter = async (option) => {
		setAfter(option);
		setRange(null);
		if (!option) return;
		const stops = await getRouteStops(route.id);
		const next = stops.find((n) => n.stop_sequence === option.sequence + 1);
		setRange({ min: option.distance, max: next ? Number(next.distance_from_origin) : null });
	};

	const km = Number(distance);
	const inRange = !range || (km > range.min && (range.max === null || km < range.max));
	const canSubmit = route && after && station && km > 0 && inRange;

	const rangeHint = range
		? range.max !== null
			? `Between ${range.min} km and ${range.max} km from the start of the route`
			: `More than ${range.min} km from the start of the route`
		: "How far it is from the start of the route";

	const submit = async () => {
		const saved = await submitContribution("stop", {
			route_id: route.id,
			before_node_id: after.id,
			station_id: station.id,
			distance_from_origin: km,
		});
		if (saved) onSuccess("stop");
	};

	return (
		<FormShell title="Add a stop on a route" help="A stop the bus makes that isn't listed yet." error={error} canSubmit={canSubmit} loading={submitLoading} onSubmit={submit}>
			<SearchSelect
				label="Route"
				value={route}
				onChange={(v) => {
					setRoute(v);
					setAfter(null);
					setRange(null);
				}}
				load={loadRoutes}
				toOption={routeOption}
				placeholder="Choose a route"
				searchPlaceholder="Search by start or end stop"
			/>
			<SearchSelect
				key={`after-${route?.id ?? 0}`}
				label="Comes after"
				value={after}
				onChange={pickAfter}
				load={loadAfter}
				toOption={nodeOption}
				placeholder="Choose the stop before it"
				searchPlaceholder="Search this route's stops"
				disabled={!route}
				disabledHint="Choose a route first"
			/>
			<SearchSelect label="Stop to add" value={station} onChange={setStation} load={loadStations} toOption={stationOption} placeholder="Choose the stop" searchPlaceholder="Search stops" />
			<TextField
				label="Distance from the start"
				type="number"
				inputMode="decimal"
				min="0.1"
				step="0.1"
				value={distance}
				onChange={(e) => setDistance(e.target.value)}
				placeholder="12"
				suffix="km"
				hint={rangeHint}
				error={distance && !inRange ? rangeHint : ""}
			/>
		</FormShell>
	);
};

export default StopContribution;
