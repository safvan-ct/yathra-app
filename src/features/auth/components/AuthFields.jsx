import { useId, useState } from "react";

const digitsOnly = (value, max) => value.replace(/\D/g, "").slice(0, max);

const Label = ({ htmlFor, children, aside }) => (
	<div className="auth-label-row">
		<label className="auth-label" htmlFor={htmlFor}>
			{children}
		</label>
		{aside}
	</div>
);

export const TextField = ({ label, value, onChange, disabled, ...rest }) => {
	const id = useId();
	return (
		<div className="auth-field">
			<Label htmlFor={id}>{label}</Label>
			<div className="auth-input-wrap">
				<input
					id={id}
					className="auth-input"
					value={value}
					onChange={(e) => onChange(e.target.value)}
					disabled={disabled}
					{...rest}
				/>
			</div>
		</div>
	);
};

// Indian mobile number: "+91" prefix inside the field, 10 digits.
export const PhoneField = ({ value, onChange, disabled, label = "Mobile number" }) => {
	const id = useId();
	return (
		<div className="auth-field">
			<Label htmlFor={id}>{label}</Label>
			<div className="auth-input-wrap">
				<span className="auth-prefix">+91</span>
				<input
					id={id}
					type="tel"
					className="auth-input"
					inputMode="numeric"
					autoComplete="tel-national"
					placeholder="98765 43210"
					maxLength={10}
					required
					value={value}
					onChange={(e) => onChange(digitsOnly(e.target.value, 10))}
					disabled={disabled}
				/>
			</div>
		</div>
	);
};

// PIN: 4-8 digits (backend UserLoginRequest), with a show/hide toggle.
export const PinField = ({
	value,
	onChange,
	disabled,
	label = "PIN",
	placeholder = "4–8 digit PIN",
	autoComplete = "current-password",
	aside,
}) => {
	const id = useId();
	const [visible, setVisible] = useState(false);
	return (
		<div className="auth-field">
			<Label htmlFor={id} aside={aside}>
				{label}
			</Label>
			<div className="auth-input-wrap">
				<input
					id={id}
					type={visible ? "text" : "password"}
					className="auth-input"
					inputMode="numeric"
					autoComplete={autoComplete}
					placeholder={placeholder}
					maxLength={8}
					required
					value={value}
					onChange={(e) => onChange(digitsOnly(e.target.value, 8))}
					disabled={disabled}
				/>
				<button
					type="button"
					className="auth-toggle"
					onClick={() => setVisible((v) => !v)}
					aria-label={visible ? "Hide PIN" : "Show PIN"}
					aria-pressed={visible}
				>
					<i className={`bi ${visible ? "bi-eye-slash" : "bi-eye"}`}></i>
				</button>
			</div>
		</div>
	);
};

export const AuthError = ({ message, tone = "error" }) =>
	message ? (
		<div className={`auth-alert is-${tone}`} role={tone === "error" ? "alert" : "status"}>
			<i className={`bi ${tone === "error" ? "bi-exclamation-circle-fill" : "bi-check-circle-fill"}`}></i>
			<span>{message}</span>
		</div>
	) : null;

export const SubmitButton = ({ loading, loadingText, disabled, children }) => (
	<button type="submit" className="auth-submit" disabled={disabled || loading}>
		{loading ? (
			<>
				<span className="spinner-border spinner-border-sm" aria-hidden="true"></span>
				{loadingText}
			</>
		) : (
			children
		)}
	</button>
);
