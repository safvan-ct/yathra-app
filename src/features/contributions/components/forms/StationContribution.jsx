import { useState } from "react";
import { useContributions } from "../../hooks/useContributions";
import FormShell from "../fields/FormShell";
import TextField from "../fields/TextField";
import ChipGroup from "../fields/ChipGroup";
import SearchSelect from "../fields/SearchSelect";
import { loadCities, loadDistricts, loadStates, placeOption } from "../fields/options";
import "../../styles/Forms.css";

const KINDS = [
	{ value: "Stop", label: "Bus stop" },
	{ value: "Hub", label: "Bus stand" },
	{ value: "Terminal", label: "Terminal" },
];

const StationContribution = ({ onSuccess }) => {
	const [state, setState] = useState(null);
	const [district, setDistrict] = useState(null);
	const [city, setCity] = useState(null);
	const [name, setName] = useState("");
	const [type, setType] = useState("Stop");
	const { submitLoading, error, submitContribution } = useContributions();

	const canSubmit = state && district && city && name.trim().length >= 2;

	const submit = async () => {
		const saved = await submitContribution("station", {
			state_id: state.id,
			district_id: district.id,
			city_id: city.id,
			name: name.trim(),
			type,
		});
		if (saved) onSuccess("station");
	};

	return (
		<FormShell title="Add a stop" help="A bus stop or stand that's missing." error={error} canSubmit={canSubmit} loading={submitLoading} onSubmit={submit}>
			<SearchSelect
				label="State"
				value={state}
				onChange={(v) => {
					setState(v);
					setDistrict(null);
					setCity(null);
				}}
				load={loadStates}
				toOption={placeOption}
				placeholder="Choose a state"
				searchPlaceholder="Search states"
			/>
			<SearchSelect
				key={`d-${state?.id ?? 0}`}
				label="District"
				value={district}
				onChange={(v) => {
					setDistrict(v);
					setCity(null);
				}}
				load={loadDistricts(state?.id)}
				toOption={placeOption}
				placeholder="Choose a district"
				searchPlaceholder="Search districts"
				disabled={!state}
				disabledHint="Choose a state first"
			/>
			<SearchSelect
				key={`c-${district?.id ?? 0}`}
				label="City or town"
				value={city}
				onChange={setCity}
				load={loadCities(district?.id)}
				toOption={placeOption}
				placeholder="Choose a city or town"
				searchPlaceholder="Search cities and towns"
				disabled={!district}
				disabledHint="Choose a district first"
			/>
			<TextField
				label="Stop name"
				value={name}
				onChange={(e) => setName(e.target.value)}
				placeholder="Like Kumaramputhur Junction"
				maxLength={100}
				autoComplete="off"
			/>
			<ChipGroup label="Kind of stop" options={KINDS} value={type} onChange={setType} />
		</FormShell>
	);
};

export default StationContribution;
