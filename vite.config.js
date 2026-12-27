import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// Only the version is exposed to the app (not the whole package.json).
const { version } = JSON.parse(
	readFileSync(new URL("./package.json", import.meta.url), "utf8"),
);

// The security headers in public/.htaccess and public/_headers allow API calls only to
// __API_ORIGIN__; fill it in after the build from this mode's VITE_API_BASE_URL.
const apiOriginHeaders = (mode) => {
	const env = loadEnv(mode, process.cwd(), "VITE_");
	const origin = new URL(env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/v1").origin;
	return {
		name: "yathra-api-origin-headers",
		apply: "build",
		writeBundle(options) {
			for (const file of [".htaccess", "_headers"]) {
				const path = join(options.dir, file);
				if (!existsSync(path)) continue;
				writeFileSync(path, readFileSync(path, "utf8").replaceAll("__API_ORIGIN__", origin));
			}
		},
	};
};

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
	plugins: [react(), apiOriginHeaders(mode)],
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
}));
