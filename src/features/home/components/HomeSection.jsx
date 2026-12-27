import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Choices from "choices.js";
import "choices.js/public/assets/styles/choices.min.css";
import { useStationSearch } from "../../buses/hooks/useStationSearch";
import { stationService } from "../../contributions/api/stationService";
import SponsoredAdCard from "./SponsoredAdCard";
import { DEMO_MODE } from "../../../shared/config/demoMode";
import "../styles/HomeSection.css";

const SESSION_STATIONS_KEY = "yathra_selected_stations_session";

const HomeSection = () => {
	const navigate = useNavigate();
	const desktopFromRef = useRef(null);
	const desktopToRef = useRef(null);
	const mobileFromRef = useRef(null);
	const mobileToRef = useRef(null);
	const datePickerRef = useRef(null);
	const datePickerOpenRef = useRef(false);

	const choicesInstances = useRef({});
	const [validationError, setValidationError] = useState("");
	const [selectedDate, setSelectedDate] = useState(() => {
		const today = new Date();
		return today.toISOString().split("T")[0];
	});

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

		return () => {
			Object.values(choicesInstances.current).forEach((inst) => {
				try {
					inst?.destroy();
				} catch { /* best-effort: ignore failure */ }
			});
			choicesInstances.current = {};
		};
	}, [searchStations]);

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

	const handleBusSearch = () => {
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
			setValidationError("Please select both From and To stations.");
			return;
		}
		if (!from) {
			setValidationError("Please select a From station.");
			return;
		}
		if (!to) {
			setValidationError("Please select a To station.");
			return;
		}
		if (from === to) {
			setValidationError("From and To stations cannot be the same.");
			return;
		}

		setValidationError("");

		try {
			sessionStorage.setItem(
				SESSION_STATIONS_KEY,
				JSON.stringify({
					from: fromChoice ? { value: from, label: fromChoice.label } : null,
					to: toChoice ? { value: to, label: toChoice.label } : null,
				}),
			);
		} catch { /* best-effort: ignore failure */ }

		navigate(`/search?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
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
	};

	const handleSwap = () => {
		const fInstDesktop = choicesInstances.current["from-desktop"];
		const tInstDesktop = choicesInstances.current["to-desktop"];
		const fInstMobile = choicesInstances.current["from-mobile"];
		const tInstMobile = choicesInstances.current["to-mobile"];

		const fChoice = fInstMobile?.getValue() || fInstDesktop?.getValue();
		const tChoice = tInstMobile?.getValue() || tInstDesktop?.getValue();

		if (!fChoice && !tChoice) return;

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
	};

	return (
		<div id="section-home" className="app-section active home-page">
			{/* Main Content Area */}
			<div className="dashboard-container home-content">
				{/* Search & Filter Card */}
				<div className="search-card-wrapper home-search-wrapper">
					<div className="card border-0 rounded-3 shadow-sm yathra-search-card bg-white">
						{/* Validation error if any */}
						{(stationsError || validationError) && (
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
								{validationError || stationsError}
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
									disabled={stationsLoading}
								>
									<i className="bi bi-search" style={{ fontSize: "13px" }}></i>
									<span>Find buses</span>
								</button>
							</div>
						</div>
					</div>
				</div>

				{/* Below the form: prompt + ad. Results open on their own page (/search). */}
				<div className="results-list-container home-results pb-0 mb-0">
					<div className="home-empty-prompt">
						<i className="bi bi-bus-front" aria-hidden="true"></i>
						<span>Choose stops to find buses</span>
					</div>

					<SponsoredAdCard index={0} />
				</div>
			</div>
		</div>
	);
};

export default HomeSection;
