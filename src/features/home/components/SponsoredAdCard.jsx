import React, { useSyncExternalStore } from "react";
import { useNavigate } from "react-router-dom";
import useAds from "../../../shared/context/useAds";
import { canInstall, promptInstall, subscribeInstall } from "../../../shared/utils/installPrompt";

// Yathra's own promos in the ad slot (no real brands: an unsigned "ad" for a real company
// reads as an endorsement). A real ad network can replace this one component later.
const PROMOS = [
	{
		id: "contribute",
		icon: "bi-plus-circle",
		title: "Know a missing bus?",
		subtitle: "Add it",
		description: "Earn 10 points when it's approved.",
		ctaText: "Add",
		to: "/contribute",
	},
	{
		id: "find-bus",
		icon: "bi-bus-front",
		title: "Know the bus name?",
		subtitle: "Search it",
		description: "See every trip it runs today.",
		ctaText: "Search",
		to: "/find/bus",
	},
	{
		id: "find-stop",
		icon: "bi-geo-alt",
		title: "Waiting at a stop?",
		subtitle: "Check timings",
		description: "See the buses that stop there today.",
		ctaText: "Open",
		to: "/find/stop",
	},
];

// Shown in the first slot (index 0) while the browser can install the app.
const INSTALL_PROMO = {
	id: "install",
	icon: "bi-phone",
	title: "Use Yathra like an app",
	subtitle: "Install it",
	description: "Open it from your home screen.",
	ctaText: "Install",
};

const ACCENT = "#1d4ed8";

const SponsoredAdCard = ({ index = 0 }) => {
	const { adsEnabled } = useAds();
	const navigate = useNavigate();
	const installable = useSyncExternalStore(subscribeInstall, canInstall);
	const promo = index === 0 && installable ? INSTALL_PROMO : PROMOS[index % PROMOS.length] || PROMOS[0];

	if (!adsEnabled) return null;

	return (
		<aside
			className="sponsored-ad-banner"
			style={{ "--sponsored-ad-accent": ACCENT }}
			aria-label="From Yathra"
		>
			<div className="sponsored-ad-logo">
				{/* fills the 34px logo slot; transform none undoes the slot's scale for brand logos */}
				<span
					className="d-flex align-items-center justify-content-center"
					style={{ width: 34, height: 34, borderRadius: 10, background: "#eef4ff", color: ACCENT, fontSize: 18, transform: "none" }}
				>
					<i className={`bi ${promo.icon}`} aria-hidden="true"></i>
				</span>
			</div>
			<div className="sponsored-ad-copy">
				<span className="sponsored-ad-label">From Yathra</span>
				<div className="sponsored-ad-title">
					{promo.title}
					<span> · {promo.subtitle}</span>
				</div>
				<div className="sponsored-ad-description">{promo.description}</div>
			</div>
			<button
				type="button"
				className="sponsored-ad-cta"
				style={{ color: ACCENT }}
				onClick={() => (promo.to ? navigate(promo.to) : promptInstall())}
			>
				<span>{promo.ctaText}</span>
				<i className="bi bi-arrow-right" aria-hidden="true"></i>
			</button>
		</aside>
	);
};

export default SponsoredAdCard;
