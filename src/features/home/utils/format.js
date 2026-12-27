// "FATHIMA" -> "Fathima"; mixed-case names and short acronyms ("KSRTC", "MRL") stay as they are.
export const formatBusName = (name) => {
	if (!name) return "Bus";
	if (name !== name.toUpperCase() || name.length <= 5) return name;
	return name.toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase());
};
