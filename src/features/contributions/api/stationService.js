import api from "../../../shared/api/api";

export const stationService = {
	getStations: async (options = {}) => {
		// options can contain { params, signal }
		return await api.get("/stations", options);
	},
	// One stop (public): { name, display_name: " (Area)" }
	getStation: async (id, signal) => await api.get(`/stations/${id}`, { signal }),
};
