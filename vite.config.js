import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Only the version is exposed to the app (not the whole package.json).
const { version } = JSON.parse(
	readFileSync(new URL("./package.json", import.meta.url), "utf8"),
);

// https://vite.dev/config/
export default defineConfig({
	plugins: [react()],
	base: "/",
	build: {
		rolldownOptions: {
			output: {
				// Split libraries out of the app bundle. These are static imports, so
				// index.html links them (modulepreload) and sw.js precaches them.
				codeSplitting: {
					groups: [
						{
							name: "vendor-react",
							test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
						},
						{ name: "vendor", test: /node_modules[\\/]/ },
					],
				},
			},
		},
	},
	define: {
		"import.meta.env.VITE_APP_VERSION": JSON.stringify(version),
	},
});
