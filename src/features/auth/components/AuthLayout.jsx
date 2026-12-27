import { whatsappLink } from "../support";
import "../styles/Auth.css";

/**
 * Shared shell for the auth pages: back arrow, brand, title, then the page's form.
 * Full screen on phones, a centred card from 576px.
 * (titleText/subText are the old prop names, still used by the unused ResetPin page.)
 */
const AuthLayout = ({ title, subtitle, titleText, subText, onBack, children }) => (
	<div className="auth-page">
		<div className="auth-card">
			{onBack && (
				<button type="button" className="auth-back" onClick={onBack} aria-label="Back">
					<i className="bi bi-arrow-left"></i>
				</button>
			)}

			<div className="auth-brand">
				<span className="auth-brand-icon" aria-hidden="true">
					<i className="bi bi-bus-front-fill"></i>
				</span>
				<span className="auth-brand-name">YATHRA</span>
			</div>

			<h1 className="auth-title">{title || titleText}</h1>
			{(subtitle || subText) && <p className="auth-subtitle">{subtitle || subText}</p>}

			<div className="auth-body">{children}</div>

			<footer className="auth-footer">
				<p>
					Need help?{" "}
					<a href={whatsappLink("Hi, I need help with my Yathra account.")} target="_blank" rel="noopener noreferrer">
						Chat on WhatsApp
					</a>
				</p>
				<small>&copy; {new Date().getFullYear()} Yathra</small>
			</footer>
		</div>
	</div>
);

export default AuthLayout;
