import api from "../../../shared/api/api";

export const stopService = {
	// { station, trips }: the stop and every active trip passing it, by time at the stop.
	getTripsAtStop: async (stopId, signal) => {
		return await api.get(`/stations/${stopId}/trips`, signal ? { signal } : {});
	},
};
