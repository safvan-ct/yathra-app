import { useId } from "react";

/** Label above, optional unit after the input ("km"), hint or error below. */
const TextField = ({ label, hint, error, suffix, className = "", ...inputProps }) => {
	const id = useId();
	const helpId = `${id}-help`;
	const help = error || hint;

	return (
		<div className={`cf-field${error ? " has-error" : ""} ${className}`}>
			<label className="cf-label" htmlFor={id}>
				{label}
			</label>
			<div className="cf-input-wrap">
				<input
					id={id}
					className="cf-input"
					aria-invalid={error ? true : undefined}
					aria-describedby={help ? helpId : undefined}
					{...inputProps}
				/>
				{suffix && <span className="cf-suffix">{suffix}</span>}
			</div>
			{help && (
				<span id={helpId} className={error ? "cf-error-text" : "cf-hint"}>
					{help}
				</span>
			)}
		</div>
	);
};

export default TextField;
