import { useState } from "react";
import AdsContext from "./AdsContext";
import { DEMO_MODE } from "../config/demoMode";

const ADS_ENABLED_KEY = "yathra_ads_enabled";
const DEFAULT_ADS_ENABLED = false;

const AdsProvider = ({ children }) => {
	const [adsEnabled, setAdsEnabledState] = useState(() => {
		try {
			const savedPreference = localStorage.getItem(ADS_ENABLED_KEY);
			return savedPreference === null
				? DEFAULT_ADS_ENABLED
				: savedPreference === "true";
		} catch (error) {
			console.error("Failed to load ad visibility preference:", error);
			return DEFAULT_ADS_ENABLED;
		}
	});

	const setAdsEnabled = (enabled) => {
		try {
			localStorage.setItem(ADS_ENABLED_KEY, String(enabled));
			setAdsEnabledState(enabled);
		} catch (error) {
			console.error("Failed to save ad visibility preference:", error);
		}
	};

	return (
		<AdsContext.Provider value={{ adsEnabled: adsEnabled && !DEMO_MODE, setAdsEnabled }}>
			{children}
		</AdsContext.Provider>
	);
};

export default AdsProvider;
