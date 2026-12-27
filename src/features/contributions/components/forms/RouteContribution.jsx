import { useState } from "react";
import { useContributions } from "../../hooks/useContributions";
import FormShell from "../fields/FormShell";
import TextField from "../fields/TextField";
import SearchSelect from "../fields/SearchSelect";
import { loadStations, stationOption } from "../fields/options";
import "../../styles/Forms.css";

const RouteContribution = ({ onSuccess }) => {
	const [origin, setOrigin] = useState(null);
	const [destination, setDestination] = useState(null);
	const [via, setVia] = useState("");
	const [distance, setDistance] = useState("");
	const { submitLoading, error, submitContribution } = useContributions();

	const sameStop = origin && destination && origin.id === destination.id;
	const km = Number(distance);
	const canSubmit = origin && destination && !sameStop && via.trim().length >= 2 && km > 0 && km <= 2000;

	const submit = async () => {
		const saved = await submitContribution("route", {
			origin_id: origin.id,
			destination_id: destination.id,
			path_signature: via.trim(),
			distance: km,
		});
		if (saved) onSuccess("route");
	};

	return (
		<FormShell title="Add a route" help="The way a bus goes between two stops." error={error} canSubmit={canSubmit} loading={submitLoading} onSubmit={submit}>
			<SearchSelect label="From" value={origin} onChange={setOrigin} load={loadStations} toOption={stationOption} placeholder="Where the route starts" searchPlaceholder="Search stops" />
			<SearchSelect
				label="To"
				value={destination}
				onChange={setDestination}
				load={loadStations}
				toOption={stationOption}
				placeholder="Where the route ends"
				searchPlaceholder="Search stops"
				error={sameStop ? "Choose a different stop from the start" : ""}
			/>
			<TextField
				label="Goes via"
				value={via}
				onChange={(e) => setVia(e.target.value)}
				placeholder="Like Ottapalam or NH 966"
				maxLength={100}
				autoComplete="off"
				hint="Main town or road, so we can tell routes apart"
			/>
			<TextField
				label="Distance"
				type="number"
				inputMode="decimal"
				min="0.1"
				step="0.1"
				value={distance}
				onChange={(e) => setDistance(e.target.value)}
				placeholder="30"
				suffix="km"
			/>
		</FormShell>
	);
};

export default RouteContribution;
