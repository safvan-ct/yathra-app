import { useState } from "react";
import AuthLayout from "../components/AuthLayout";
import { AuthError, PhoneField, PinField, SubmitButton, TextField } from "../components/AuthFields";
import { useAuth } from "../../../shared/context/useAuth";

const Register = ({ navigateTo }) => {
	const { register } = useAuth();
	const [name, setName] = useState("");
	const [phone, setPhone] = useState("");
	const [pin, setPin] = useState("");
	const [cpin, setCpin] = useState("");
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");

	const canSubmit =
		name.trim().length > 0 && phone.length === 10 && pin.length >= 4 && cpin.length >= 4;

	const handleSubmit = async (e) => {
		e.preventDefault();
		if (!canSubmit) return;
		setError("");
		setSuccess("");

		if (pin !== cpin) {
			setError("PINs do not match.");
			return;
		}

		setLoading(true);
		try {
			await register({ name: name.trim(), phone, pin, confirm_pin: cpin });
			setSuccess("Account created. Taking you to sign in…");
			setTimeout(() => {
				navigateTo("login");
			}, 2000);
		} catch (err) {
			setError(err.message || "Could not create the account.");
		} finally {
			setLoading(false);
		}
	};

	return (
		<AuthLayout
			title="Create account"
			subtitle="Create an account to save trips and contribute"
			onBack={() => navigateTo("dashboard")}
		>
			<AuthError message={error} />
			<AuthError message={success} tone="success" />
			<form onSubmit={handleSubmit} noValidate>
				<TextField
					label="Full name"
					type="text"
					placeholder="Your name"
					autoComplete="name"
					required
					value={name}
					onChange={setName}
					disabled={loading}
				/>
				<PhoneField value={phone} onChange={setPhone} disabled={loading} />
				<PinField
					label="Set PIN"
					autoComplete="new-password"
					value={pin}
					onChange={setPin}
					disabled={loading}
				/>
				<PinField
					label="Confirm PIN"
					placeholder="Enter the PIN again"
					autoComplete="new-password"
					value={cpin}
					onChange={setCpin}
					disabled={loading}
				/>
				<SubmitButton loading={loading} loadingText="Creating account…" disabled={!canSubmit}>
					Create account
				</SubmitButton>
			</form>

			<p className="auth-switch">
				Already have an account?{" "}
				<button type="button" className="auth-link" onClick={() => !loading && navigateTo("login")}>
					Sign in
				</button>
			</p>
		</AuthLayout>
	);
};

export default Register;
