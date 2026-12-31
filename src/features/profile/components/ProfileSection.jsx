import { useEffect } from "react";
import { useAuth } from "../../../shared/context/useAuth";
import useAds from "../../../shared/context/useAds";
import { DEMO_MODE } from "../../../shared/config/demoMode";
import { whatsappLink } from "../../auth/support";
import { useProfile } from "../hooks/useProfile";
import "../../home/styles/ListCard.css";
import "../styles/Profile.css";

const TRUST = {
	high: { label: "High trust", icon: "bi-shield-fill-check", tone: "good" },
	medium: { label: "Medium trust", icon: "bi-shield-check", tone: "info" },
	low: { label: "New contributor", icon: "bi-shield", tone: "neutral" },
};

const initials = (name) => {
	const parts = (name || "").trim().split(/\s+/).filter(Boolean);
	if (!parts.length) return "";
	return (parts[0][0] + (parts[1]?.[0] || "")).toUpperCase();
};

// "9876543210" -> "+91 98765 43210"
const formatPhone = (phone) => {
	const digits = String(phone || "").replace(/\D/g, "").slice(-10);
	return digits.length === 10 ? `+91 ${digits.slice(0, 5)} ${digits.slice(5)}` : phone || "";
};

const ProfileSection = ({ navigateTo, onOpenHistory }) => {
	const { logout, user } = useAuth();
	const { adsEnabled, setAdsEnabled } = useAds();
	const { profile, loading, error, fetchProfile } = useProfile();

	useEffect(() => {
		fetchProfile();
	}, [fetchProfile]);

	const handleLogout = () => {
		logout();
		navigateTo("login");
	};

	const me = profile || user || {};
	const name = me.name?.trim() || "Yathra user";
	const trust = TRUST[me.trust_level] || TRUST.low;
	const stats = [
		{ label: "Contributions", value: me.contribution_count ?? 0 },
		{ label: "Points", value: me.total_points ?? 0 },
		{ label: "Trust score", value: me.trust_score ?? 0 },
	];

	return (
		<div id="section-profile" className="app-section active">
			<div className="profile-page">
				{/* page heading like the other main tabs (Home, Contribute, Tickets); phones have none */}
				<header className="profile-head d-none d-md-block">
					<h2>Account</h2>
					<p>Your contributions, points and settings</p>
				</header>
				{/* profile-main / profile-aside: display: contents on phones; from 768px the
				    main block is one card (profile + numbers) above the settings list */}
				<div className="profile-main">
					<section className="profile-card" aria-label="Your account">
						<div className="profile-avatar" aria-hidden="true">
							{initials(me.name) || <i className="bi bi-person-fill"></i>}
						</div>
						<div className="profile-who">
							<h1 className="profile-name">{name}</h1>
							{me.phone && <p className="profile-phone">{formatPhone(me.phone)}</p>}
							<span className={`profile-trust profile-trust-${trust.tone}`}>
								<i className={`bi ${trust.icon}`} aria-hidden="true"></i>
								{trust.label}
							</span>
						</div>
					</section>

					{error && (
						<div className="profile-error" role="alert">
							<i className="bi bi-exclamation-circle" aria-hidden="true"></i>
							{error}
						</div>
					)}

					<section className="profile-stats" aria-label="Your numbers" aria-busy={loading}>
						{stats.map((stat) => (
							<div key={stat.label} className="profile-stat">
								<span className="profile-stat-value">{loading && !profile ? "–" : stat.value}</span>
								<span className="profile-stat-label">{stat.label}</span>
							</div>
						))}
					</section>
				</div>

				<div className="profile-aside">
					<section className="list-card" aria-labelledby="profile-settings-title">
						<div className="list-card-head d-none d-md-flex">
							<h2 id="profile-settings-title">Your account</h2>
						</div>
						<ul>
							<li>
								<button type="button" className="list-card-row profile-row" onClick={onOpenHistory}>
									<i className="bi bi-clock-history profile-row-icon" aria-hidden="true"></i>
									<span className="list-card-main">
										<span className="list-card-title">My contributions</span>
									</span>
									<i className="bi bi-chevron-right list-card-chevron" aria-hidden="true"></i>
								</button>
							</li>
							{!DEMO_MODE && (
								<li>
									<label className="list-card-row profile-row" htmlFor="ads-visibility-toggle">
										<i className="bi bi-megaphone profile-row-icon" aria-hidden="true"></i>
										<span className="list-card-main">
											<span className="list-card-title">Show ads</span>
										</span>
										<span className="form-check form-switch mb-0">
											<input
												className="form-check-input"
												type="checkbox"
												role="switch"
												id="ads-visibility-toggle"
												checked={adsEnabled}
												onChange={(event) => setAdsEnabled(event.target.checked)}
											/>
										</span>
									</label>
								</li>
							)}
							<li>
								<a
									className="list-card-row profile-row"
									href={whatsappLink("Hi, I need help with my Yathra account.")}
									target="_blank"
									rel="noopener noreferrer"
								>
									<i className="bi bi-whatsapp profile-row-icon" aria-hidden="true"></i>
									<span className="list-card-main">
										<span className="list-card-title">Help on WhatsApp</span>
									</span>
									<i className="bi bi-box-arrow-up-right list-card-chevron" aria-hidden="true"></i>
								</a>
							</li>
							<li>
								<button type="button" className="list-card-row profile-row profile-logout" onClick={handleLogout}>
									<i className="bi bi-box-arrow-right profile-row-icon" aria-hidden="true"></i>
									<span className="list-card-main">
										<span className="list-card-title">Log out</span>
									</span>
								</button>
							</li>
						</ul>
					</section>
				</div>
			</div>
		</div>
	);
};

export default ProfileSection;
