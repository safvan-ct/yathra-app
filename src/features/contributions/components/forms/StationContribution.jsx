import { useState, useEffect, useRef } from "react";
import { useContributions } from "../../hooks/useContributions";
import { locationService } from "../../api/locationService";
import Choices from "choices.js";
import "choices.js/public/assets/styles/choices.min.css";
import "../../styles/Forms.css";

const ChoicesField = ({
	id,
	name,
	label,
	value,
	onChange,
	options,
	loading,
	disabled,
	placeholder,
	required,
}) => {
	const selectRef = useRef(null);
	const instanceRef = useRef(null);
	const isUpdatingRef = useRef(false);
	// Choices is created once on mount; its listener reads the latest props here.
	const latestRef = useRef({ name, onChange, placeholder });
	useEffect(() => {
		latestRef.current = { name, onChange, placeholder };
	});

	useEffect(() => {
		if (!selectRef.current || instanceRef.current) return;
		const { placeholder } = latestRef.current;

		const instance = new Choices(selectRef.current, {
			searchEnabled: true,
			removeItemButton: true,
			shouldSort: false,
			placeholderValue: placeholder,
			searchPlaceholderValue: "Type to search...",
		});

		instance.passedElement.element.addEventListener("change", (e) => {
			if (isUpdatingRef.current) return;
			const { name, onChange } = latestRef.current;
			onChange({ target: { name, value: e.target.value } });
		});

		instanceRef.current = instance;

		return () => {
			try {
				instanceRef.current?.destroy();
			} catch { /* best-effort: ignore failure */ }
			instanceRef.current = null;
		};
	}, []);

	useEffect(() => {
		if (!instanceRef.current) return;
		const instance = instanceRef.current;

		isUpdatingRef.current = true;
		instance.clearChoices();
		const choicesOptions = options.map((opt) => ({
			value: String(opt.id ?? opt),
			label: String(opt.name ?? opt),
		}));
		instance.setChoices(choicesOptions, "value", "label", true);
		isUpdatingRef.current = false;
	}, [options]);

	useEffect(() => {
		if (!instanceRef.current) return;
		const instance = instanceRef.current;
		const currentVal = instance.getValue(true);

		if (String(currentVal ?? "") !== String(value ?? "")) {
			isUpdatingRef.current = true;
			if (value) {
				instance.setChoiceByValue(String(value));
			} else {
				instance.removeActiveItems();
			}
			isUpdatingRef.current = false;
		}
	}, [value]);

	useEffect(() => {
		if (!instanceRef.current) return;
		if (disabled || loading) {
			instanceRef.current.disable();
		} else {
			instanceRef.current.enable();
		}
	}, [disabled, loading]);

	return (
		<div>
			<label className="small fw-bold text-muted mb-1">
				{label}
				{loading && <span className="spinner-border spinner-xs ms-2" />}
			</label>
			<select
				id={id}
				name={name}
				ref={selectRef}
				className="choice-select"
				required={required}
			/>
		</div>
	);
};

const StationContribution = ({ onSuccess }) => {
	const [form, setForm] = useState({
		state_id: "",
		district_id: "",
		city_id: "",
		type: "Stop",
		name: "",
	});

	// Dropdown data
	const [states, setStates] = useState([]);
	const [districts, setDistricts] = useState([]);
	const [cities, setCities] = useState([]);

	// Per-field loading flags (states load on mount, so that one starts true)
	const [statesLoading, setStatesLoading] = useState(true);
	const [districtsLoading, setDistrictsLoading] = useState(false);
	const [citiesLoading, setCitiesLoading] = useState(false);

	const {
		submitLoading: loading,
		error,
		success,
		submitContribution,
	} = useContributions();

	/* ── Load states on mount ── */
	useEffect(() => {
		let ignore = false;
		locationService
			.getStates()
			.then((res) => !ignore && setStates(res.data ?? res))
			.catch(() => !ignore && setStates([]))
			.finally(() => !ignore && setStatesLoading(false));
		return () => {
			ignore = true;
		};
	}, []);

	/* ── Load districts when state changes ──
	   Clearing the lists and setting the loading flag happens in handleChange
	   (the event that changes state_id), so this effect only fetches. */
	useEffect(() => {
		if (!form.state_id) return;
		let ignore = false;
		locationService
			.getDistricts(form.state_id)
			.then((res) => !ignore && setDistricts(res.data ?? res))
			.catch(() => !ignore && setDistricts([]))
			.finally(() => !ignore && setDistrictsLoading(false));
		return () => {
			ignore = true;
		};
	}, [form.state_id]);

	/* ── Load cities when district changes ── */
	useEffect(() => {
		if (!form.district_id) return;
		let ignore = false;
		locationService
			.getCities(form.district_id)
			.then((res) => !ignore && setCities(res.data ?? res))
			.catch(() => !ignore && setCities([]))
			.finally(() => !ignore && setCitiesLoading(false));
		return () => {
			ignore = true;
		};
	}, [form.district_id]);

	/* ── Generic change handler ── */
	const handleChange = (e) => {
		const { name, value } = e.target;

		// Picking a different state/district invalidates the lists below it.
		if (name === "state_id" && value !== form.state_id) {
			setDistricts([]);
			setCities([]);
			setDistrictsLoading(Boolean(value));
			setCitiesLoading(false);
		}
		if (name === "district_id" && value !== form.district_id) {
			setCities([]);
			setCitiesLoading(Boolean(value));
		}

		setForm((prev) => {
			const next = { ...prev, [name]: value };
			// Reset dependents
			if (name === "state_id") {
				next.district_id = "";
				next.city_id = "";
			}
			if (name === "district_id") {
				next.city_id = "";
			}
			return next;
		});
	};

	/* ── Submit ── */
	const handleSubmit = async (e) => {
		e.preventDefault();
		const saved = await submitContribution("station", form);
		if (saved) {
			setDistricts([]);
			setCities([]);
			setForm({
				state_id: "",
				district_id: "",
				city_id: "",
				name: "",
				type: "Stop",
			});
			onSuccess("station");
		}
	};

	const isDisabled = loading || success;

	return (
		<div id="form-station" className="contribution-form">
			<div className="card contribution-card border-0 shadow-sm rounded-2">
				<h4 className="fw-bold mb-4">
					<i className="bi bi-geo-alt me-2 text-primary" />
					Suggest Station
				</h4>

				{error && (
					<div className="alert alert-danger py-3 rounded-3 shadow-sm mb-4">
						<i className="bi bi-exclamation-triangle-fill me-2" />
						{error}
					</div>
				)}

				<form onSubmit={handleSubmit}>
					{/* State */}
					<div className="mb-2">
						<ChoicesField
							id="stateSelect"
							name="state_id"
							label="State"
							value={form.state_id}
							onChange={handleChange}
							options={states}
							loading={statesLoading}
							disabled={isDisabled}
							placeholder="Select State"
							required
						/>
					</div>

					{/* District */}
					<div className="mb-2">
						<ChoicesField
							id="districtSelect"
							name="district_id"
							label="District"
							value={form.district_id}
							onChange={handleChange}
							options={districts}
							loading={districtsLoading}
							disabled={isDisabled || !form.state_id}
							placeholder={
								form.state_id ? "Select District" : "Select a state first"
							}
							required
						/>
					</div>

					{/* City */}
					<div className="mb-3">
						<ChoicesField
							id="citySelect"
							name="city_id"
							label="City"
							value={form.city_id}
							onChange={handleChange}
							options={cities}
							loading={citiesLoading}
							disabled={isDisabled || !form.district_id}
							placeholder={
								form.district_id ? "Select City" : "Select a district first"
							}
							required
						/>
					</div>

					<div className="mb-3">
						<div className="form-floating">
							<select
								className="form-select"
								id="stationType"
								name="type"
								value={form.type || "Stop"}
								onChange={handleChange}
								disabled={loading || success}
							>
								<option value="Hub">Hub</option>
								<option value="Terminal">Terminal</option>
								<option value="Stop">Stop</option>
							</select>
							<label htmlFor="stationType" className="text-muted">
								Station Type
							</label>
						</div>
					</div>

					{/* Station Name */}
					<div className="mb-4 form-floating">
						<input
							type="text"
							className="form-control"
							id="stationName"
							name="name"
							value={form.name}
							onChange={handleChange}
							placeholder="e.g. KSRTC Bus Terminal"
							required
							disabled={isDisabled}
						/>
						<label htmlFor="stationName" className="text-muted">
							Station Name
						</label>
					</div>

					<button
						type="submit"
						className="btn btn-primary w-100 py-3 fw-bold rounded-3 shadow-sm d-flex align-items-center justify-content-center"
						disabled={isDisabled}
					>
						{loading ? (
							<>
								<span className="spinner-border spinner-border-sm me-2" />
								Submitting…
							</>
						) : (
							"SUBMIT STATION"
						)}
					</button>
				</form>
			</div>
		</div>
	);
};

export default StationContribution;
