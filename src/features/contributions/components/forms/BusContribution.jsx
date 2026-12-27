import { useState } from "react";
import { useContributions } from "../../hooks/useContributions";
import FormShell from "../fields/FormShell";
import TextField from "../fields/TextField";
import ChipGroup from "../fields/ChipGroup";
import "../../styles/Forms.css";

const COLOURS = [
	{ value: "White", label: "White", swatch: "#f8fafc" },
	{ value: "Blue", label: "Blue", swatch: "#2563eb" },
	{ value: "Red", label: "Red", swatch: "#dc2626" },
	{ value: "Green", label: "Green", swatch: "#16a34a" },
];
const CATEGORIES = ["Ordinary", "Seater", "AC", "Sleeper"].map((v) => ({ value: v, label: v }));
const TYPES = [
	{ value: "Private", label: "Private" },
	{ value: "Government", label: "Government (KSRTC)" },
];

// Same shape the backend accepts: KL 10 AB 1234, KL10AB1234, KL-10-A-123…
const BUS_NUMBER = /^[A-Z]{2}\s?\d{1,2}\s?[A-Z]{0,2}\s?\d{3,4}$/;
const cleanNumber = (v) => v.toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();

const BusContribution = ({ onSuccess }) => {
	const [form, setForm] = useState({ bus_name: "", bus_number: "", bus_color: "Blue", bus_category: "Ordinary", operator_type: "Private" });
	const [touched, setTouched] = useState(false);
	const { submitLoading, error, submitContribution } = useContributions();

	const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
	const numberOk = BUS_NUMBER.test(cleanNumber(form.bus_number));
	const canSubmit = form.bus_name.trim().length >= 2 && numberOk;

	const submit = async () => {
		const saved = await submitContribution("bus", { ...form, bus_name: form.bus_name.trim(), bus_number: cleanNumber(form.bus_number) });
		if (saved) onSuccess("bus");
	};

	return (
		<FormShell title="Add a bus" help="A bus that's missing from Yathra." error={error} canSubmit={canSubmit} loading={submitLoading} onSubmit={submit}>
			<TextField
				label="Bus name"
				value={form.bus_name}
				onChange={(e) => set("bus_name")(e.target.value)}
				placeholder="Like Rajahamsam or KSRTC Fast"
				maxLength={100}
				autoComplete="off"
			/>
			<TextField
				label="Registration number"
				value={form.bus_number}
				onChange={(e) => set("bus_number")(e.target.value.toUpperCase())}
				onBlur={() => setTouched(true)}
				placeholder="KL 10 AB 1234"
				maxLength={20}
				autoComplete="off"
				autoCapitalize="characters"
				hint="As written on the bus, like KL 10 AB 1234"
				error={touched && form.bus_number && !numberOk ? "Enter a number like KL 10 AB 1234" : ""}
			/>
			<ChipGroup label="Colour" options={COLOURS} value={form.bus_color} onChange={set("bus_color")} />
			<ChipGroup label="Category" options={CATEGORIES} value={form.bus_category} onChange={set("bus_category")} />
			<ChipGroup label="Run by" options={TYPES} value={form.operator_type} onChange={set("operator_type")} />
		</FormShell>
	);
};

export default BusContribution;
