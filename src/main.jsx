import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import packageJson from "../package.json";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "./style.css";
import "./index.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
	<StrictMode>
		<App />
	</StrictMode>,
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
	navigator.serviceWorker
		.register(`/sw.js?v=${encodeURIComponent(packageJson.version)}`, {
			updateViaCache: "none",
		})
		.catch((error) => {
			console.error("Service worker registration failed:", error);
		});
}
