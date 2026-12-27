import api from "../../../shared/api/api";

const opts = (params, signal) => ({ params, ...(signal ? { signal } : {}) });

// All lists accept { search, per_page } (per_page is capped at 100 by the API).
export const locationService = {
	getStates: async (params = {}, signal) => await api.get("/states", opts(params, signal)),
	getDistricts: async (params = {}, signal) => await api.get("/districts", opts(params, signal)),
	getCities: async (params = {}, signal) => await api.get("/cities", opts(params, signal)),
};
