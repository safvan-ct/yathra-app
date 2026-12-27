import useAds from "../context/useAds";
import { DEMO_MODE } from "../config/demoMode";
import HeaderIllustration from "../../features/home/components/HeaderIllustration";
import "../styles/AppHeader.css";

const AppHeader = () => {
	const { adsEnabled, setAdsEnabled } = useAds();

	return (
		<div className="yathra-top-header position-relative overflow-hidden">
			<HeaderIllustration />

			<div className="dashboard-container position-relative z-2">
				<div className="d-flex align-items-center pt-2 pb-1 px-1">
					<div className="d-flex flex-column me-5 text-center">
						<h1 className="yathra-header-brand mb-0">YATHRA</h1>
						<span className="yathra-header-sub">Bus Finder</span>
					</div>

					<div className="text-center header-tagline-text">
						<span>Simple Routes</span>
						<span>Brighter Journeys</span>
					</div>

					{!DEMO_MODE && (
						<label className="form-check form-switch yathra-ads-toggle d-md-none">
							<span>Ad</span>
							<input
								className="form-check-input"
								type="checkbox"
								role="switch"
								aria-label="Show ads across the app"
								checked={adsEnabled}
								onChange={(event) => setAdsEnabled(event.target.checked)}
							/>
						</label>
					)}
				</div>
			</div>
		</div>
	);
};

export default AppHeader;
