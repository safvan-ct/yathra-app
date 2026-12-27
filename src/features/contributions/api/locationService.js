import api from "../../../shared/api/api";

export const locationService = {
	getStates: async () => {
		return await api.get("/states");
	},
	getDistricts: async (stateId) => {
		return await api.get("/districts", { params: { state_id: stateId } });
	},
	getCities: async (districtId) => {
		return await api.get("/cities", { params: { district_id: districtId } });
	},
};
