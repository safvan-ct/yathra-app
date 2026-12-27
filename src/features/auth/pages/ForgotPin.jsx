import AuthLayout from "../components/AuthLayout";
import { whatsappLink } from "../support";

const WHATSAPP_MESSAGE =
	"Hi, I forgot my Yathra PIN. Please reset it for this mobile number.";

// PIN reset by OTP is off until SMS is available. Support resets the PIN instead.
const ForgotPin = ({ navigateTo }) => (
	<AuthLayout
		title="Forgot PIN"
		subtitle="We'll send you a new PIN on WhatsApp"
		onBack={() => navigateTo("login")}
	>
		<div className="auth-info">
			<i className="bi bi-info-circle" aria-hidden="true"></i>
			<p>
				Message us from your <strong>registered mobile number</strong>. We'll check it and send
				you a new PIN.
			</p>
		</div>

		<a
			href={whatsappLink(WHATSAPP_MESSAGE)}
			target="_blank"
			rel="noopener noreferrer"
			className="auth-submit is-whatsapp"
		>
			<i className="bi bi-whatsapp" aria-hidden="true"></i>
			Chat on WhatsApp
		</a>

		<p className="auth-switch">
			Remembered it?{" "}
			<button type="button" className="auth-link" onClick={() => navigateTo("login")}>
				Sign in
			</button>
		</p>
	</AuthLayout>
);

export default ForgotPin;
