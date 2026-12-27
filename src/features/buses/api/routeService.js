import api from "../../../shared/api/api";

export const routeService = {
	// options can contain { params, signal }
	getRoutes: async (options = {}) => {
		return await api.get("/routes", options);
	},
	// options can contain { params, signal }
	getRouteNodes: async (routeId, options = {}) => {
		return await api.get(`/routes/${routeId}/nodes`, options);
	},
};
