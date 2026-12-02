import { useContext } from "react";
import AdsContext from "./AdsContext";

const useAds = () => {
	const context = useContext(AdsContext);
	if (!context) {
		throw new Error("useAds must be used within an AdsProvider");
	}
	return context;
};

export default useAds;
