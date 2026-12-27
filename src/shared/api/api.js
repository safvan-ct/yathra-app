import axios from "axios";

// Optional client key; the backend checks it only when API_APP_KEY_REQUIRED=true.
// It ships inside the bundle, so it is not a secret - it only filters casual bots.
const APP_KEY = import.meta.env.VITE_API_APP_KEY;

const api = axios.create({
	baseURL: import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/v1",
	headers: {
		"Content-Type": "application/json",
		Accept: "application/json",
		...(APP_KEY ? { "X-App-Key": APP_KEY } : {}),
	},
});

api.interceptors.request.use(
	(config) => {
		const token = localStorage.getItem("token");

		if (token) {
			config.headers = {
				...config.headers,
				Authorization: `Bearer ${token}`,
			};
		}

		return config;
	},
	(error) => Promise.reject(error),
);

api.interceptors.response.use(
	(response) => {
		const res = response.data;

		if (res.status === false) {
			return Promise.reject({ message: res.message || "Request failed" });
		}

		return res;
	},
	(error) => {
		const status = error?.response?.status;
		const sentToken = Boolean(error?.config?.headers?.Authorization);

		// Login expired (tokens now last 30 days) or was revoked: sign out locally.
		// Only when a token was sent, so a wrong PIN on the login form is not affected.
		if (status === 401 && sentToken) {
			localStorage.removeItem("token");
			window.dispatchEvent(new CustomEvent("auth:expired"));
			return Promise.reject(new Error("Your session has expired. Please log in again."));
		}

		if (status === 429) {
			const wait = Number(error.response.headers?.["retry-after"]);
			const hint = wait > 0 ? ` Please try again in ${wait} seconds.` : " Please try again shortly.";
			return Promise.reject(new Error(`Too many requests.${hint}`));
		}

		const message =
			error?.response?.data?.message ||
			(error?.response ? null : "Cannot reach the server. Check your internet connection.") ||
			error?.message ||
			"Something went wrong";

		return Promise.reject(new Error(message));
	},
);

export default api;
