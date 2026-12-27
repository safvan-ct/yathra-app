import api from "../../../shared/api/api";

export const tripService = {
	getTrip: async (tripId) => {
		return await api.get(`/trips/${tripId}`);
	},
	getTripsByBus: async (busId, params = {}, signal) => {
		return await api.get("/trips", {
			params: { bus_id: busId, ...params },
			...(signal ? { signal } : {}),
		});
	},
};
