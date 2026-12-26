import React from "react";
import AuthLayout from "../components/AuthLayout";

const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || "917560838394";
const WHATSAPP_MESSAGE =
	"Hi, I forgot my Yathra PIN. Please reset it for this mobile number.";

// PIN reset by OTP is off until SMS is available. Support resets the PIN instead.
const ForgotPin = ({ navigateTo }) => (
	<AuthLayout titleText="Forgot PIN" subText="Get a new PIN on WhatsApp.">
		<div className="login-card">
			<p className="text-muted small text-center mb-4">
				Send us a WhatsApp message from your <strong>registered mobile number</strong>.
				We will check it and send you a new PIN.
			</p>
			<a
				href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`}
				target="_blank"
				rel="noopener noreferrer"
				className="btn btn-otp d-flex align-items-center justify-content-center"
			>
				<i className="bi bi-whatsapp me-2"></i>
				Contact us on WhatsApp
			</a>

			<div className="text-center mt-3 d-flex flex-column gap-2">
				<a
					href="#"
					onClick={(e) => {
						e.preventDefault();
						navigateTo("login");
					}}
					className="text-muted text-decoration-none small fw-bold"
				>
					<i className="bi bi-arrow-left me-1"></i> Back to Login
				</a>
				<a
					href="#"
					onClick={(e) => {
						e.preventDefault();
						navigateTo("dashboard");
					}}
					className="text-muted text-decoration-none small d-inline-flex align-items-center justify-content-center gap-1"
				>
					<i className="bi bi-house-door"></i>
					Back to Search
				</a>
			</div>
		</div>
	</AuthLayout>
);

export default ForgotPin;
