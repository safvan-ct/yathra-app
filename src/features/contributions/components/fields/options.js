import { busService } from "../../../buses/api/busService";
import { routeService } from "../../../buses/api/routeService";
import { formatBusName } from "../../../home/utils/format";
import { locationService } from "../../api/locationService";
import { stationService } from "../../api/stationService";

// Pickers in the contribution forms show at most this many results.
export const PICKER_LIMIT = 5;

const list = (res) => (Array.isArray(res) ? res : res?.data || []);
const search = (query) => (query ? { search: query } : {});

// " (Mannarkkad, Palakkad)" -> "Mannarkkad, Palakkad"
const areaOf = (displayName) => String(displayName || "").trim().replace(/^\(|\)$/g, "");

export const stationOption = (s) => ({ id: s.id, label: s.name, sub: areaOf(s.display_name) });

// "VIA_KOOMANCHIRA" -> "Koomanchira"; "DIRECT" or empty -> ""
const viaOf = (sig) => {
	const words = String(sig || "").replace(/^VIA[_\s-]*/i, "").replace(/[_-]+/g, " ").trim();
	if (!words || /^direct$/i.test(words)) return "";
	return words.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
};

export const routeOption = (r) => {
	const via = viaOf(r.path_signature);
	return {
		id: r.id,
		label: `${r.origin?.name ?? "?"} → ${r.destination?.name ?? "?"}`,
		sub: via ? `Via ${via}` : "Direct",
	};
};

export const busOption = (b) => ({ id: b.id, label: formatBusName(b.bus_name) || "Bus", sub: b.bus_number || "" });

export const placeOption = (p) => ({ id: p.id, label: p.name, sub: "" });

export const loadStations = async (query, signal) =>
	list(await stationService.getStations({ params: { ...search(query), per_page: PICKER_LIMIT }, signal }));

export const loadRoutes = async (query, signal) =>
	list(await routeService.getRoutes({ params: { ...search(query), per_page: PICKER_LIMIT, is_active: 1 }, signal }));

export const loadBuses = async (query, signal) =>
	list(await busService.getAllBuses({ ...search(query), per_page: PICKER_LIMIT, is_active: 1 }, signal));

export const loadStates = async (query, signal) =>
	list(await locationService.getStates({ ...search(query), per_page: PICKER_LIMIT }, signal));

export const loadDistricts = (stateId) => async (query, signal) =>
	list(await locationService.getDistricts({ ...search(query), state_id: stateId, per_page: PICKER_LIMIT }, signal));

export const loadCities = (districtId) => async (query, signal) =>
	list(await locationService.getCities({ ...search(query), district_id: districtId, per_page: PICKER_LIMIT }, signal));

// A route's stops come as one list: fetch once per route, then filter here.
const nodeCache = new Map();
export const getRouteStops = async (routeId, signal) => {
	if (!nodeCache.has(routeId)) {
		const nodes = list(await routeService.getRouteNodes(routeId, { signal }));
		nodeCache.set(routeId, [...nodes].sort((a, b) => a.stop_sequence - b.stop_sequence));
	}
	return nodeCache.get(routeId);
};

export const nodeOption = (n) => ({
	id: n.id,
	label: n.station?.name || `Stop ${n.stop_sequence}`,
	sub: `${Number(n.distance_from_origin) || 0} km from start`,
	distance: Number(n.distance_from_origin) || 0,
	sequence: n.stop_sequence,
});

export const isCanceled = (err) => err?.name === "CanceledError" || err?.name === "AbortError" || err?.code === "ERR_CANCELED";
