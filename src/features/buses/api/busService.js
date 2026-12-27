import api from "../../../shared/api/api";

export const busService = {
	searchBuses: async (from, to) => {
		return await api.get("/trips/buses", { params: { from, to } });
	},
	// signal is optional (used by searchable selects)
	getAllBuses: async (params = {}, signal) => {
		return await api.get("/buses", { params, ...(signal ? { signal } : {}) });
	},
};
