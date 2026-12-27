import { useId, useRef } from "react";

/**
 * One-of-many choice shown as tap chips (a radio group).
 * options: [{ value, label, swatch? }]. Arrow keys move and pick, like radios.
 */
const ChipGroup = ({ label, options, value, onChange, disabled = false }) => {
	const labelId = useId();
	const refs = useRef([]);

	const onKeyDown = (e, index) => {
		const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
		if (!step) return;
		e.preventDefault();
		const next = (index + step + options.length) % options.length;
		onChange(options[next].value);
		refs.current[next]?.focus();
	};

	const selectedIndex = Math.max(
		options.findIndex((o) => o.value === value),
		0,
	);

	return (
		<div className="cf-field">
			<span className="cf-label" id={labelId}>
				{label}
			</span>
			<div className="cf-chips" role="radiogroup" aria-labelledby={labelId}>
				{options.map((option, i) => {
					const checked = option.value === value;
					return (
						<button
							key={option.value}
							ref={(el) => {
								refs.current[i] = el;
							}}
							type="button"
							role="radio"
							aria-checked={checked}
							tabIndex={i === selectedIndex ? 0 : -1}
							className={`cf-chip${checked ? " is-on" : ""}`}
							onClick={() => onChange(option.value)}
							onKeyDown={(e) => onKeyDown(e, i)}
							disabled={disabled}
						>
							{option.swatch && <span className="cf-swatch" style={{ background: option.swatch }} aria-hidden="true"></span>}
							{option.label}
							{checked && <i className="bi bi-check-lg" aria-hidden="true"></i>}
						</button>
					);
				})}
			</div>
		</div>
	);
};

export default ChipGroup;
