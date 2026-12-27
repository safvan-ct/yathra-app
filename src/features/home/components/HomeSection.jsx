import React, { useEffect, useRef, useState, useMemo } from "react";
import Choices from "choices.js";
import "choices.js/public/assets/styles/choices.min.css";
import { useBuses } from "../../buses/hooks/useBuses";
import { useStationSearch } from "../../buses/hooks/useStationSearch";
import { stationService } from "../../contributions/api/stationService";
import SponsoredAdCard from "./SponsoredAdCard";
import { DEMO_MODE } from "../../../shared/config/demoMode";
import "../styles/HomeSection.css";

const SESSION_STATIONS_KEY = "yathra_selected_stations_session";
const HOME_RETURN_KEY = "yathra_home_return";

const HomeSection = ({ onBusClick }) => {
	const desktopFromRef = useRef(null);
	const desktopToRef = useRef(null);
	const mobileFromRef = useRef(null);
	const mobileToRef = useRef(null);
	const datePickerRef = useRef(null);
	const datePickerOpenRef = useRef(false);

	const choicesInstances = useRef({});
	const [validationError, setValidationError] = useState("");
	const [sortBy, setSortBy] = useState("departure_time");
	const [hasSelectedRoute, setHasSelectedRoute] = useState(() => {
		try {
			const saved =
				JSON.parse(sessionStorage.getItem(SESSION_STATIONS_KEY)) || {};
			return Boolean(saved.from?.value && saved.to?.value);
		} catch {
			return false;
		}
	});
	const [selectedDate, setSelectedDate] = useState(() => {
		const today = new Date();
		return today.toISOString().split("T")[0];
	});

	const {
		buses,
		loading: busesLoading,
		error: busesError,
		searchBuses,
		clearBuses,
	} = useBuses();

	const {
		searchStations,
		stationResults,
		isSearching: stationsLoading,
		error: stationsError,
	} = useStationSearch();

	useEffect(() => {
		searchStations("");
	}, [searchStations]);

	useEffect(() => {
		const resetDatePickerState = (event) => {
			if (!event.target?.closest?.(".home-date-field")) {
				datePickerOpenRef.current = false;
			}
		};
		const handleDatePickerEscape = (event) => {
			if (event.key === "Escape") datePickerOpenRef.current = false;
		};

		document.addEventListener("pointerdown", resetDatePickerState);
		document.addEventListener("keydown", handleDatePickerEscape);
		return () => {
			document.removeEventListener("pointerdown", resetDatePickerState);
			document.removeEventListener("keydown", handleDatePickerEscape);
		};
	}, []);

	useEffect(() => {
		if (sessionStorage.getItem(SESSION_STATIONS_KEY) !== null) return;

		let isActive = true;
		const loadDefaultStations = async () => {
			try {
				const [fromResponse, toResponse] = await Promise.all([
					stationService.getStations({
						params: { search: "Mannarkkad", per_page: 5 },
					}),
					stationService.getStations({
						params: { search: "Thiruvizham", per_page: 5 },
					}),
				]);
				if (!isActive || sessionStorage.getItem(SESSION_STATIONS_KEY) !== null)
					return;

				const getStations = (response) =>
					Array.isArray(response) ? response : response?.data || [];
				const findStation = (stations, name) =>
					stations.find(
						(station) =>
							station.name?.trim().toLowerCase() === name.toLowerCase(),
					);
				const fromStation = findStation(
					getStations(fromResponse),
					"Mannarkkad",
				);
				const toStation = findStation(
					getStations(toResponse),
					"Thiruvizhamkunnu",
				);

				[
					["from-desktop", fromStation],
					["from-mobile", fromStation],
					["to-desktop", toStation],
					["to-mobile", toStation],
				].forEach(([id, station]) => {
					const instance = choicesInstances.current[id];
					if (!instance || !station || instance.getValue()?.value) return;
					instance.setChoices(
						[
							{
								value: String(station.id),
								label: `${station.name}${station.display_name ? ` <small class="choice-secondary-label">${station.display_name}</small>` : ""}`,
								selected: true,
							},
						],
						"value",
						"label",
						true,
					);
				});
			} catch (error) {
				console.error("Could not load default stations:", error);
			}
		};

		loadDefaultStations();
		return () => {
			isActive = false;
		};
	}, []);

	// Initialize choices.js instances (hydrate from current session if available)
	useEffect(() => {
		const saved = (() => {
			try {
				return JSON.parse(sessionStorage.getItem(SESSION_STATIONS_KEY)) || {};
			} catch {
				return {};
			}
		})();

		const attachInstance = (ref, id) => {
			if (!ref.current || choicesInstances.current[id]) return;

			const instance = new Choices(ref.current, {
				searchEnabled: true,
				shouldSort: false,
				removeItemButton: false,
				placeholderValue: "Select a stop",
				allowHTML: true,
				itemSelectText: "",
			});

			const role = id.startsWith("from") ? "from" : "to";
			if (saved[role] && saved[role].value) {
				instance.setChoices(
					[
						{
							value: String(saved[role].value),
							label: saved[role].label,
							selected: true,
						},
					],
					"value",
					"label",
					true,
				);
			}

			instance.passedElement.element.addEventListener("search", (e) => {
				searchStations(e.detail?.value || "");
			});

			choicesInstances.current[id] = instance;
		};

		attachInstance(desktopFromRef, "from-desktop");
		attachInstance(desktopToRef, "to-desktop");
		attachInstance(mobileFromRef, "from-mobile");
		attachInstance(mobileToRef, "to-mobile");

		if (!saved.from?.value || !saved.to?.value) {
			clearBuses();
		}

		return () => {
			Object.values(choicesInstances.current).forEach((inst) => {
				try {
					inst?.destroy();
				} catch { /* best-effort: ignore failure */ }
			});
			choicesInstances.current = {};
		};
	}, [searchStations, clearBuses]);

	// Populate station choices when stationResults update from API
	useEffect(() => {
		if (!stationResults || stationResults.length === 0) return;

		const formattedOptions = stationResults.map((r) => ({
			value: String(r.id),
			label: `${r.name}${r.display_name ? ` <small class="choice-secondary-label">${r.display_name}</small>` : ""}`,
		}));

		Object.values(choicesInstances.current).forEach((instance) => {
			if (!instance || !instance.passedElement || !instance.containerOuter)
				return;

			try {
				const currentVal = instance.getValue();
				instance.clearChoices();
				if (currentVal && currentVal.value) {
					instance.setChoices(
						[
							currentVal,
							...formattedOptions.filter(
								(o) => o.value !== String(currentVal.value),
							),
						],
						"value",
						"label",
						true,
					);
				} else {
					instance.setChoices(formattedOptions, "value", "label", true);
				}
			} catch (err) {
				console.warn("Skipped choices injection due to invalid state.", err);
			}
		});
	}, [stationResults]);

	// Keep the journey date compact in the search control.
	const formattedDateDisplay = useMemo(() => {
		if (!selectedDate) return "Today";
		const dateObj = new Date(selectedDate);
		const todayObj = new Date();
		const isToday =
			dateObj.getDate() === todayObj.getDate() &&
			dateObj.getMonth() === todayObj.getMonth() &&
			dateObj.getFullYear() === todayObj.getFullYear();

		const day = dateObj.getDate();
		const month = dateObj.toLocaleString("default", { month: "short" });

		return isToday ? "Today" : `${day} ${month}`;
	}, [selectedDate]);

	const openDatePicker = () => {
		const input = datePickerRef.current;
		if (!input) return;

		if (datePickerOpenRef.current) {
			datePickerOpenRef.current = false;
			input.blur();
			return;
		}

		if (typeof input.showPicker === "function") {
			input.showPicker();
			datePickerOpenRef.current = true;
			return;
		}

		input.click();
		datePickerOpenRef.current = true;
	};

	// Station names are kept with the selected route so card labels survive remounts.
	const getStationNames = () => {
		const stripHtml = (html) => {
			if (typeof html !== "string" || !html) return "";
			const tmp = document.createElement("DIV");
			tmp.innerHTML = html.replace(/<small\b[^>]*>[\s\S]*?<\/small>/gi, "");
			return (tmp.textContent || tmp.innerText || "").trim();
		};

		try {
			const saved =
				JSON.parse(sessionStorage.getItem(SESSION_STATIONS_KEY)) || {};
			return {
				from: stripHtml(saved.from?.label),
				to: stripHtml(saved.to?.label),
			};
		} catch (error) {
			console.error("Could not read the selected route names:", error);
			return { from: "", to: "" };
		}
	};

	const handleBusSearch = async () => {
		const fromChoice =
			choicesInstances.current["from-mobile"]?.getValue() ||
			choicesInstances.current["from-desktop"]?.getValue();
		const toChoice =
			choicesInstances.current["to-mobile"]?.getValue() ||
			choicesInstances.current["to-desktop"]?.getValue();

		let from = fromChoice?.value || "";
		let to = toChoice?.value || "";

		// If value is non-numeric string, try resolving ID from stationResults
		if (from && isNaN(from) && stationResults?.length > 0) {
			const found = stationResults.find((s) =>
				s.name?.toLowerCase().includes(from.toLowerCase()),
			);
			if (found) from = String(found.id);
		}
		if (to && isNaN(to) && stationResults?.length > 0) {
			const found = stationResults.find((s) =>
				s.name?.toLowerCase().includes(to.toLowerCase()),
			);
			if (found) to = String(found.id);
		}

		if (!from && !to) {
			setHasSelectedRoute(false);
			clearBuses();
			setValidationError("Please select both From and To stations.");
			return;
		}
		if (!from) {
			setHasSelectedRoute(false);
			clearBuses();
			setValidationError("Please select a From station.");
			return;
		}
		if (!to) {
			setHasSelectedRoute(false);
			clearBuses();
			setValidationError("Please select a To station.");
			return;
		}
		if (from === to) {
			setHasSelectedRoute(false);
			clearBuses();
			setValidationError("From and To stations cannot be the same.");
			return;
		}

		setValidationError("");
		setHasSelectedRoute(true);

		try {
			sessionStorage.setItem(
				SESSION_STATIONS_KEY,
				JSON.stringify({
					from: fromChoice ? { value: from, label: fromChoice.label } : null,
					to: toChoice ? { value: to, label: toChoice.label } : null,
				}),
			);
		} catch { /* best-effort: ignore failure */ }

		await searchBuses(from, to);
	};

	const handleClear = (role) => {
		if (role === "from") {
			["from-desktop", "from-mobile"].forEach((id) => {
				try {
					choicesInstances.current[id]?.removeActiveItems();
				} catch { /* best-effort: ignore failure */ }
			});
			try {
				const saved =
					JSON.parse(sessionStorage.getItem(SESSION_STATIONS_KEY)) || {};
				saved.from = null;
				sessionStorage.setItem(SESSION_STATIONS_KEY, JSON.stringify(saved));
			} catch { /* best-effort: ignore failure */ }
		} else if (role === "to") {
			["to-desktop", "to-mobile"].forEach((id) => {
				try {
					choicesInstances.current[id]?.removeActiveItems();
				} catch { /* best-effort: ignore failure */ }
			});
			try {
				const saved =
					JSON.parse(sessionStorage.getItem(SESSION_STATIONS_KEY)) || {};
				saved.to = null;
				sessionStorage.setItem(SESSION_STATIONS_KEY, JSON.stringify(saved));
			} catch { /* best-effort: ignore failure */ }
		} else {
			["from-desktop", "to-desktop", "from-mobile", "to-mobile"].forEach(
				(id) => {
					try {
						choicesInstances.current[id]?.removeActiveItems();
					} catch { /* best-effort: ignore failure */ }
				},
			);
			try {
				sessionStorage.removeItem(SESSION_STATIONS_KEY);
			} catch { /* best-effort: ignore failure */ }
		}

		setHasSelectedRoute(false);
		clearBuses();
	};

	const handleSwap = () => {
		const fInstDesktop = choicesInstances.current["from-desktop"];
		const tInstDesktop = choicesInstances.current["to-desktop"];
		const fInstMobile = choicesInstances.current["from-mobile"];
		const tInstMobile = choicesInstances.current["to-mobile"];

		const fChoice = fInstMobile?.getValue() || fInstDesktop?.getValue();
		const tChoice = tInstMobile?.getValue() || tInstDesktop?.getValue();

		if (!fChoice && !tChoice) {
			setHasSelectedRoute(false);
			clearBuses();
			return;
		}

		// Clear active items
		[fInstDesktop, tInstDesktop, fInstMobile, tInstMobile].forEach((inst) => {
			try {
				inst?.removeActiveItems();
			} catch { /* best-effort: ignore failure */ }
		});

		// Swap To into From
		if (tChoice && tChoice.value) {
			[fInstDesktop, fInstMobile].forEach((inst) => {
				if (inst) {
					try {
						inst.setChoices(
							[
								{
									value: String(tChoice.value),
									label: tChoice.label,
									selected: true,
								},
							],
							"value",
							"label",
							true,
						);
					} catch { /* best-effort: ignore failure */ }
				}
			});
		}

		// Swap From into To
		if (fChoice && fChoice.value) {
			[tInstDesktop, tInstMobile].forEach((inst) => {
				if (inst) {
					try {
						inst.setChoices(
							[
								{
									value: String(fChoice.value),
									label: fChoice.label,
									selected: true,
								},
							],
							"value",
							"label",
							true,
						);
					} catch { /* best-effort: ignore failure */ }
				}
			});
		}

		const newFrom = tChoice?.value ? String(tChoice.value) : "";
		const newTo = fChoice?.value ? String(fChoice.value) : "";

		try {
			sessionStorage.setItem(
				SESSION_STATIONS_KEY,
				JSON.stringify({
					from: tChoice ? { value: newFrom, label: tChoice.label } : null,
					to: fChoice ? { value: newTo, label: fChoice.label } : null,
				}),
			);
		} catch { /* best-effort: ignore failure */ }

		if (newFrom && newTo) {
			setHasSelectedRoute(true);
			searchBuses(newFrom, newTo);
		} else {
			setHasSelectedRoute(false);
			clearBuses();
		}
	};

	const isPastTime = (timeStr) => {
		if (!timeStr) return false;
		const now = new Date();
		const threshold = new Date(now.getTime() - 15 * 60000);
		const currentH = threshold.getHours();
		const currentM = threshold.getMinutes();

		let h, m;
		const timePart = timeStr.trim().toUpperCase();

		if (timePart.includes("AM") || timePart.includes("PM")) {
			const parts = timePart.split(/\s+/);
			const timeParts = parts[0].split(":");
			let hours = parseInt(timeParts[0]);
			const minutes = parseInt(timeParts[1]);
			const modifier = parts[1] || (timePart.includes("PM") ? "PM" : "AM");

			if (modifier === "PM" && hours < 12) hours += 12;
			if (modifier === "AM" && hours === 12) hours = 0;
			h = hours;
			m = minutes;
		} else {
			const parts = timePart.split(":");
			h = parseInt(parts[0]);
			m = parseInt(parts[1]);
		}

		if (isNaN(h) || isNaN(m)) return false;

		if (h < currentH) return true;
		if (h === currentH && m <= currentM) return true;
		return false;
	};

	// Parse minutes from time string for sorting
	const parseTimeToMinutes = (timeStr) => {
		if (!timeStr) return 9999;
		const timePart = timeStr.trim().toUpperCase();
		let hours = 0,
			minutes = 0;
		if (timePart.includes("AM") || timePart.includes("PM")) {
			const parts = timePart.split(/\s+/);
			const timeParts = (parts[0] || "").split(":");
			hours = parseInt(timeParts[0]) || 0;
			minutes = parseInt(timeParts[1]) || 0;
			const modifier = parts[1] || (timePart.includes("PM") ? "PM" : "AM");
			if (modifier === "PM" && hours < 12) hours += 12;
			if (modifier === "AM" && hours === 12) hours = 0;
		} else {
			const parts = timePart.split(":");
			hours = parseInt(parts[0]) || 0;
			minutes = parseInt(parts[1]) || 0;
		}
		return hours * 60 + minutes;
	};

	// Sort buses from API response
	const sortedBuses = useMemo(() => {
		if (!buses || !Array.isArray(buses)) return buses;
		const copy = [...buses];

		copy.sort((a, b) => {
			if (sortBy === "departure_time") {
				return (
					parseTimeToMinutes(a.departure_time) -
					parseTimeToMinutes(b.departure_time)
				);
			}
			if (sortBy === "arrival_time") {
				return (
					parseTimeToMinutes(a.arrival_time) -
					parseTimeToMinutes(b.arrival_time)
				);
			}
			if (sortBy === "duration") {
				const parseDur = (d) => parseInt(d) || 0;
				return parseDur(a.time_taken) - parseDur(b.time_taken);
			}
			if (sortBy === "fare") {
				const fareA = a.fare || 0;
				const fareB = b.fare || 0;
				return fareA - fareB;
			}
			if (sortBy === "name") {
				return (a.bus_name || "").localeCompare(b.bus_name || "");
			}
			return 0;
		});

		return copy;
	}, [buses, sortBy]);

	useEffect(() => {
		if (busesLoading) return;

		let savedReturn;
		try {
			const raw = sessionStorage.getItem(HOME_RETURN_KEY);
			if (!raw) return;
			savedReturn = JSON.parse(raw);
		} catch (error) {
			console.error("Could not restore the selected home bus:", error);
			return;
		}

		const frameId = window.requestAnimationFrame(() => {
			const targetBusCard = Array.from(
				document.querySelectorAll("#section-home [data-home-bus-id]"),
			).find((card) => card.dataset.homeBusId === String(savedReturn.busId));

			if (targetBusCard) {
				targetBusCard.scrollIntoView({ behavior: "smooth", block: "center" });
			} else if (Number.isFinite(savedReturn.scrollY)) {
				window.scrollTo({ top: savedReturn.scrollY, behavior: "smooth" });
			}

			sessionStorage.removeItem(HOME_RETURN_KEY);
		});

		return () => window.cancelAnimationFrame(frameId);
	}, [busesLoading, sortedBuses]);

	const handleHomeBusClick = (bus) => {
		try {
			sessionStorage.setItem(
				HOME_RETURN_KEY,
				JSON.stringify({
					busId: String(bus.id ?? bus.trip_id ?? bus.bus_number ?? ""),
					scrollY: window.scrollY,
				}),
			);
		} catch (error) {
			console.error("Could not save the selected home bus:", error);
		}

		onBusClick?.(bus);
	};

	// Color themes for card accents
	const getCardColorTheme = (bus, index) => {
		const themes = [
			{ primary: "#1d72fe", lightBg: "#eef4ff", border: "#3b82f6" },
			{ primary: "#16a34a", lightBg: "#ecfdf5", border: "#22c55e" },
			{ primary: "#7c3aed", lightBg: "#f5f3ff", border: "#8b5cf6" },
			{ primary: "#ea580c", lightBg: "#fff7ed", border: "#f97316" },
		];

		if (bus.bus_color && bus.bus_color.toLowerCase() !== "white") {
			return {
				primary: bus.bus_color,
				lightBg: `${bus.bus_color}15`,
				border: bus.bus_color,
			};
		}

		return themes[index % themes.length];
	};

	const stations = getStationNames();

	return (
		<div id="section-home" className="app-section active home-page">
			{/* Main Content Area */}
			<div className="dashboard-container home-content">
				{/* Search & Filter Card */}
				<div className="search-card-wrapper home-search-wrapper">
					<div className="card border-0 rounded-3 shadow-sm yathra-search-card bg-white">
						{/* Validation error if any */}
						{(busesError || stationsError || validationError) && (
							<div
								className={`alert home-search-alert small mb-0 rounded-3 d-flex align-items-center gap-2 ${
									validationError ? "alert-warning" : "alert-danger"
								}`}
							>
								<i
									className={`bi ${
										validationError
											? "bi-exclamation-triangle-fill"
											: "bi-x-circle-fill"
									}`}
								/>
								{validationError || busesError || stationsError}
							</div>
						)}

						{/* Origin & Destination Inputs Full Width with Overlaid Floating Swap Button */}
						<div className="search-inputs-container home-search-inputs position-relative w-100">
							{/* Origin Input (Full Width) */}
							<div className="home-route-field home-origin-field">
								<div className="station-input-box from-station-box d-flex align-items-center rounded-3 px-1 py-0 bg-light w-100 mb-1">
									<div className="station-icon-dot blue-pin flex-shrink-0 me-1 d-flex align-items-center justify-content-center">
										<i
											className="bi bi-geo-alt-fill text-primary"
											style={{ fontSize: "15px" }}
										></i>
									</div>
									<div className="flex-grow-1 choices-wrapper">
										<div className="d-none d-md-block">
											<select
												id="from-desktop"
												className="choice-select"
												ref={desktopFromRef}
												aria-label="Starting stop"
											></select>
										</div>
										<div className="d-block d-md-none">
											<select
												id="from-mobile"
												className="choice-select"
												ref={mobileFromRef}
												aria-label="Starting stop"
											></select>
										</div>
									</div>
									<button
										type="button"
										className="btn btn-link text-muted p-0 ms-1 border-0 shadow-none clear-input-btn"
										onClick={() => handleClear("from")}
										title="Clear origin"
									>
										<i className="bi bi-x" style={{ fontSize: "15px" }}></i>
									</button>
								</div>
							</div>

							<div className="home-route-direction" aria-hidden="true">
								<i className="bi bi-arrow-down"></i>
							</div>

							{/* Destination Input (Full Width) */}
							<div className="home-route-field home-destination-field">
								<div className="station-input-box to-station-box d-flex align-items-center rounded-3 px-1 py-0 bg-light w-100">
									<div className="station-icon-dot green-pin flex-shrink-0 me-1 d-flex align-items-center justify-content-center">
										<i
											className="bi bi-geo-alt-fill text-success"
											style={{ fontSize: "15px" }}
										></i>
									</div>
									<div className="flex-grow-1 choices-wrapper">
										<div className="d-none d-md-block">
											<select
												id="to-desktop"
												className="choice-select"
												ref={desktopToRef}
												aria-label="Destination stop"
											></select>
										</div>
										<div className="d-block d-md-none">
											<select
												id="to-mobile"
												className="choice-select"
												ref={mobileToRef}
												aria-label="Destination stop"
											></select>
										</div>
									</div>
									<button
										type="button"
										className="btn btn-link text-muted p-0 ms-1 border-0 shadow-none clear-input-btn"
										onClick={() => handleClear("to")}
										title="Clear destination"
									>
										<i className="bi bi-x" style={{ fontSize: "15px" }}></i>
									</button>
								</div>
							</div>

							{/* Vertical Swap Button Overlaid over the search boxes on the right */}
							<button
								type="button"
								className="btn yathra-swap-btn home-swap-button shadow-sm"
								onClick={handleSwap}
								title="Swap Origin and Destination"
								aria-label="Swap origin and destination"
							>
								<i
									className="bi bi-arrow-down-up text-primary"
									style={{ fontSize: "14px" }}
								></i>
							</button>
						</div>

						{/* Single Row: Date Picker Pill + Find Buses Button */}
						<div className="d-flex align-items-center home-search-actions">
							{/* Date Selector Pill */}
							<div className="position-relative flex-grow-1 home-date-field">
								<button
									type="button"
									className="btn btn-light rounded-3 px-2 py-2 border date-selector-btn d-flex align-items-center justify-content-between w-100"
									onClick={openDatePicker}
								>
									<span
										className="d-flex align-items-center gap-2 text-dark fw-semibold home-date-label"
									>
										<i
											className="bi bi-calendar-event text-dark opacity-75"
										></i>
										<span className="text-truncate">
											{formattedDateDisplay}
										</span>
									</span>
									<i
										className="bi bi-chevron-down text-muted"
									></i>
								</button>
								<input
									ref={datePickerRef}
									type="date"
									className="home-date-picker-input"
									aria-label="Choose journey date"
									tabIndex={-1}
									value={selectedDate}
									onChange={(event) => {
										datePickerOpenRef.current = false;
										setSelectedDate(event.target.value);
									}}
								/>
							</div>

							{/* Find Buses Button */}
							<div className="flex-grow-1 home-submit-field">
								<button
									type="button"
									className="btn btn-primary rounded-3 px-3 py-2 fw-bold shadow-sm d-flex align-items-center justify-content-center gap-2 w-100 btn-find-buses"
									onClick={handleBusSearch}
									disabled={busesLoading || stationsLoading}
								>
									{busesLoading ? (
										<>
											<span className="spinner-border spinner-border-sm" />
											<span>Finding buses...</span>
										</>
									) : (
										<>
											<i
												className="bi bi-search"
												style={{ fontSize: "13px" }}
											></i>
											<span>Find buses</span>
										</>
									)}
								</button>
							</div>
						</div>
					</div>
				</div>

				{/* Results Section */}
				<div className="results-list-container home-results pb-0 mb-0">
					{/* Results Header (Count + Sort) when API returns buses */}
					{hasSelectedRoute &&
						sortedBuses &&
						sortedBuses.length > 0 &&
						!busesLoading && (
						<div className="d-flex align-items-center justify-content-between home-results-header">
							<h6 className="fw-bold mb-0 text-dark results-count-title">
								{sortedBuses.length}{" "}
								{sortedBuses.length === 1 ? "Bus" : "Buses"} Found
							</h6>

							{/* Sort By Dropdown */}
							<div className="d-flex align-items-center gap-1">
								<span className="text-secondary fw-medium home-sort-label">
									Sort by
								</span>
								<div className="position-relative">
									<select
										className="form-select form-select-sm rounded-pill sort-dropdown py-1 ps-2 pe-4 fw-semibold text-dark border"
										value={sortBy}
										onChange={(e) => setSortBy(e.target.value)}
									>
										<option value="departure_time">Departure Time</option>
										<option value="arrival_time">Arrival Time</option>
										<option value="duration">Fastest Duration</option>
										{!DEMO_MODE && <option value="fare">Lowest Fare</option>}
										<option value="name">Bus Name</option>
									</select>
								</div>
							</div>
						</div>
					)}

					{/* Loading State */}
					{hasSelectedRoute && busesLoading && (
						<div className="text-center home-loading-state">
							<div className="spinner-border text-primary" role="status">
								<span className="visually-hidden">Loading...</span>
							</div>
							<p className="text-muted small mt-2 fw-semibold">
								Searching live bus schedules...
							</p>
						</div>
					)}

					{/* Empty State (API returned 0 buses) */}
					{hasSelectedRoute &&
						!busesLoading &&
						buses !== null &&
						buses.length === 0 && (
						<>
							<div className="card home-empty-state home-empty-no-results text-center bg-white">
								<div
									className="home-empty-icon rounded-circle d-inline-flex align-items-center justify-content-center mx-auto"
								>
									<i className="bi bi-bus-front"></i>
								</div>
								<h6 className="fw-bold text-dark mb-0">No buses found</h6>
								<p className="text-muted mb-0">
									Try another stop or choose a different travel date.
								</p>
							</div>

							<SponsoredAdCard index={0} />
						</>
					)}

					{/* Initial Prompt (Before Searching) */}
					{!busesLoading && !hasSelectedRoute && (
						<>
							<div className="home-empty-prompt">
								<i className="bi bi-bus-front" aria-hidden="true"></i>
								<span>Choose stops to find buses</span>
							</div>

							<SponsoredAdCard index={0} />
						</>
					)}

					{/* Real Bus Listing Cards from API */}
					{hasSelectedRoute &&
						!busesLoading &&
						sortedBuses?.map((bus, idx) => {
							const colorTheme = getCardColorTheme(bus, idx);
							const isRunningToday =
								bus.is_running_today == 1 || bus.is_running_today === undefined;
							const isDeparted =
								isRunningToday && isPastTime(bus.departure_time);

							const formatDuration = (timeStr, durationMinutes) => {
								if (
									durationMinutes !== undefined &&
									durationMinutes !== null &&
									!isNaN(durationMinutes) &&
									durationMinutes !== ""
								) {
									const totalMins = parseInt(durationMinutes, 10);
									if (totalMins < 60) return `${totalMins} min`;
									const hours = Math.floor(totalMins / 60);
									const mins = totalMins % 60;
									return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
								}

								if (!timeStr) return "";
								const str = String(timeStr).trim().toLowerCase();

								let hours = 0;
								let mins = 0;
								let hasHours = false;
								let hasMins = false;

								const hMatch = str.match(/(\d+)\s*h/);
								const mMatch = str.match(/(\d+)\s*(?:m|min)/);

								if (hMatch) {
									hours = parseInt(hMatch[1], 10);
									hasHours = true;
								}
								if (mMatch) {
									mins = parseInt(mMatch[1], 10);
									hasMins = true;
								}

								if (!hasHours && !hasMins && str.includes(":")) {
									const parts = str.split(":");
									if (parts.length >= 2) {
										hours = parseInt(parts[0], 10) || 0;
										mins = parseInt(parts[1], 10) || 0;
										hasHours = true;
										hasMins = true;
									}
								}

								if (!hasHours && !hasMins) {
									const numMatch = str.match(/(\d+)/);
									if (numMatch) {
										mins = parseInt(numMatch[1], 10);
										hasMins = true;
									}
								}

								const totalMinutes = hours * 60 + mins;
								if (totalMinutes < 60) {
									return `${totalMinutes} min`;
								} else {
									const h = Math.floor(totalMinutes / 60);
									const m = totalMinutes % 60;
									return m > 0 ? `${h}h ${m}m` : `${h}h`;
								}
							};

							const formatDistance = (val) => {
								if (
									val === undefined ||
									val === null ||
									val === "" ||
									isNaN(val)
								)
									return "";
								const num = parseFloat(val);
								if (isNaN(num)) return "";
								if (Number.isInteger(num) || num % 1 === 0) {
									return `${Math.round(num)} km`;
								}
								const formatted = parseFloat(num.toFixed(2));
								return `${formatted} km`;
							};

							const getFareString = (val) => {
								const raw = val ?? 25;
								const num = parseFloat(raw);
								if (!isNaN(num)) {
									const displayFare =
										Number.isInteger(num) || num % 1 === 0
											? Math.round(num)
											: parseFloat(num.toFixed(2));
									return `₹ ${displayFare}`;
								}
								return `₹ ${raw}`;
							};

							const durationStr = formatDuration(
								bus.time_taken,
								bus.duration_minutes,
							);
							const distanceStr = formatDistance(bus.trip_distance_km);
							const fareValue =
								bus.fare ??
								bus.ticket_price ??
								bus.price ??
								bus.ticketPrice ??
								(DEMO_MODE ? null : 25);
							const fareStr =
								fareValue === null ? "" : getFareString(fareValue);

							const cleanStationName = (name) => {
								if (!name) return "";
								return name.replace(/\s*\([^)]*\)/g, "").trim();
							};

							const originName = cleanStationName(
								stations.from ||
									bus.from_station?.name ||
									bus.origin_station?.name ||
									bus.route?.origin?.name ||
									bus.from_station ||
									"Origin",
							);
							const destName = cleanStationName(
								stations.to ||
									bus.to_station?.name ||
									bus.destination_station?.name ||
									bus.route?.destination?.name ||
									bus.to_station ||
									"Destination",
							);

							const elements = [];

							elements.push(
								<div
									key={bus.id || idx}
									className={`card border-0 shadow-sm rounded-3 yathra-bus-card home-bus-card mb-1 bg-white position-relative overflow-hidden ${
										isDeparted ? "yathra-card-departed" : ""
									}`}
									data-home-bus-id={String(
										bus.id ?? bus.trip_id ?? bus.bus_number ?? "",
									)}
									onClick={() => handleHomeBusClick(bus)}
								>
									{/* Bottom horizontal color stripe accent */}
									{/* <div
										className="card-bottom-accent"
										style={{ backgroundColor: colorTheme.primary }}
									></div> */}

									<div className="card-body p-2">
										{/* Top Header Row of Card */}
										<div className="bus-card-header d-flex align-items-center justify-content-between mb-1">
											<div className="d-flex align-items-center gap-2">
												{/* Bus icon badge */}
												<div
													className="bus-brand-icon-box rounded-5 d-flex align-items-center justify-content-center flex-shrink-0"
													style={{
														backgroundColor: "#cbdbec96",
														color: colorTheme.primary,
													}}
												>
													<i className="bi bi-bus-front"></i>
												</div>

												<div>
													<h6 className="fw-bold mb-0 text-dark bus-title-text">
														{bus.bus_name || "Bus"}
													</h6>
													<div className="bus-reg-text text-muted">
														{bus.bus_number || ""}
													</div>
												</div>
											</div>

											{/* Status Badge + Chevron */}
											<div className="d-flex align-items-center gap-1">
												{!isRunningToday ? (
													<span className="status-badge badge rounded-pill px-2 py-1 bg-secondary bg-opacity-10 text-secondary border">
														Not Running
													</span>
												) : isDeparted ? (
													<span className="status-badge badge rounded-pill px-2 py-1 bg-secondary bg-opacity-10 text-secondary border">
														Departed
													</span>
												) : bus.status === "Slight Delay" ? (
													<span className="status-badge badge rounded-pill px-2 py-1 bg-danger bg-opacity-10 text-danger border border-danger border-opacity-25">
														Slight Delay
													</span>
												) : (
													<span className="status-badge badge rounded-pill px-2 py-1 bg-success bg-opacity-10 text-success border border-success border-opacity-25">
														{DEMO_MODE ? "Scheduled" : "On Time"}
													</span>
												)}
												{/* <i
													className="bi bi-chevron-right text-muted"
													style={{ fontSize: "12px" }}
												></i> */}
											</div>
										</div>

										{/* Middle Timings & Journey Route Line */}
										<div className="journey-timings-row d-flex align-items-center justify-content-between my-1">
											{/* Departure */}
											<div className="timing-col start-col">
												<span className="d-block fw-bold departure-time-text">
													{bus.departure_time || "--:--"}
												</span>
												<span className="station-sub-text d-block text-truncate">
													{originName}
												</span>
											</div>

											{/* Connecting Journey Line with Center Bus Marker */}
											<div className="journey-track-col flex-grow-1 px-2 d-flex align-items-center justify-content-center">
												<div className="journey-dot origin-dot"></div>
												<div className="journey-track-line"></div>
												<div
													className="journey-bus-marker mx-1"
													style={{ color: colorTheme.primary }}
												>
													<i className="bi bi-bus-front"></i>
												</div>
												<div className="journey-track-line"></div>
												<i className="bi bi-chevron-right journey-track-arrow"></i>
												<div className="journey-dot dest-dot ms-1"></div>
											</div>

											{/* Arrival */}
											<div className="timing-col end-col text-end">
												<span className="d-block fw-bold arrival-time-text">
													{bus.arrival_time || "--:--"}
												</span>
												<span className="station-sub-text d-block text-truncate">
													{destName}
												</span>
											</div>
										</div>

										{/* Bottom Metadata & View Stops Action */}
										<div className="card-footer-meta d-flex align-items-center justify-content-between pt-1 border-top border-light-subtle">
											<div
												className="d-flex align-items-center gap-2 text-secondary flex-wrap"
												style={{ fontSize: "11px" }}
											>
												{durationStr && (
													<span className="d-flex align-items-center gap-1">
														<i className="bi bi-clock"></i>
														{durationStr}
													</span>
												)}
												{durationStr && distanceStr && (
													<span className="meta-divider text-muted opacity-50">
														|
													</span>
												)}
												{distanceStr && (
													<span className="d-flex align-items-center gap-1">
														<i className="bi bi-signpost-2"></i>
														{distanceStr}
													</span>
												)}
												{(distanceStr || durationStr) && fareStr && (
													<span className="meta-divider text-muted opacity-50">
														|
													</span>
												)}
												{fareStr && (
													<span
														className="d-flex align-items-center gap-1 fw-bold"
														style={{ color: "#0d6efd" }}
													>
														{/* <i className="bi bi-ticket-perforated"></i> */}
														{fareStr}
													</span>
												)}
											</div>

											{/* View Stops Button */}
											<button
												type="button"
												className="btn text-primary text-decoration-none fw-bold d-flex align-items-center gap-1 view-stops-btn"
												onClick={(e) => {
													e.stopPropagation();
													handleHomeBusClick(bus);
												}}
											>
												Stops <i className="bi bi-chevron-right"></i>
											</button>
										</div>
									</div>
								</div>,
							);

							// Insert Sponsored Ad Banner after every 4 bus cards
							if ((idx + 1) % 4 === 0) {
								const adIndex = Math.floor(idx / 4);
								elements.push(
									<SponsoredAdCard
										key={`sponsored-ad-${idx}`}
										index={adIndex}
									/>,
								);
							}

							return elements;
						})}
				</div>
			</div>

		</div>
	);
};

export default HomeSection;
