import { useState } from "react";
import AuthLayout from "../components/AuthLayout";
import { AuthError, PhoneField, PinField, SubmitButton } from "../components/AuthFields";
import { useAuth } from "../../../shared/context/useAuth";

const Login = ({ navigateTo }) => {
	const { login } = useAuth();
	const [phone, setPhone] = useState("");
	const [pin, setPin] = useState("");
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");

	const canSubmit = phone.length === 10 && pin.length >= 4;

	const handleSubmit = async (e) => {
		e.preventDefault();
		if (!canSubmit) return;
		setLoading(true);
		setError("");
		try {
			// The /login route sends the user on once the token is set (App.jsx afterLogin).
			await login(phone, pin);
		} catch (err) {
			setError(err.message || "Could not sign in. Check your number and PIN.");
		} finally {
			setLoading(false);
		}
	};

	return (
		<AuthLayout
			title="Welcome back"
			subtitle="Sign in to save trips and contribute"
			onBack={() => navigateTo("dashboard")}
		>
			<AuthError message={error} />
			<form onSubmit={handleSubmit} noValidate>
				<PhoneField value={phone} onChange={setPhone} disabled={loading} />
				<PinField
					value={pin}
					onChange={setPin}
					disabled={loading}
					aside={
						<button
							type="button"
							className="auth-link"
							onClick={() => !loading && navigateTo("forgotPin")}
						>
							Forgot PIN?
						</button>
					}
				/>
				<SubmitButton loading={loading} loadingText="Signing in…" disabled={!canSubmit}>
					Sign in
				</SubmitButton>
			</form>

			<p className="auth-switch">
				New to Yathra?{" "}
				<button type="button" className="auth-link" onClick={() => !loading && navigateTo("register")}>
					Create account
				</button>
			</p>
		</AuthLayout>
	);
};

export default Login;
