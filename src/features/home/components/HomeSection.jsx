import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Choices from "choices.js";
import "choices.js/public/assets/styles/choices.min.css";
import { useStationSearch } from "../../buses/hooks/useStationSearch";
import { stationService } from "../../contributions/api/stationService";
import SponsoredAdCard from "./SponsoredAdCard";
import { isSectionHidden } from "../../../shared/config/demoMode";
import {
	clearRecentSearches,
	loadRecentSearches,
	safeStationLabel,
	saveRecentSearch,
	stationLabel,
} from "../utils/recentSearches";
import "../styles/HomeSection.css";
import "../styles/ListCard.css";

const SESSION_STATIONS_KEY = "yathra_selected_stations_session";

const HomeSection = () => {
	const navigate = useNavigate();
	const desktopFromRef = useRef(null);
	const desktopToRef = useRef(null);
	const mobileFromRef = useRef(null);
	const mobileToRef = useRef(null);

	const choicesInstances = useRef({});
	const [validationError, setValidationError] = useState("");
	const [recentSearches, setRecentSearches] = useState(loadRecentSearches);
	const showStopSearch = !isSectionHidden("find-stop");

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
								label: stationLabel(station.name, station.display_name),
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
							label: safeStationLabel(saved[role].label),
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
			label: stationLabel(r.name, r.display_name),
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

		if (fromChoice && toChoice) {
			setRecentSearches(
				saveRecentSearch({
					from: { value: from, label: fromChoice.label },
					to: { value: to, label: toChoice.label },
				}),
			);
		}

		openResults(from, to);
	};

	const openResults = (from, to) => {
		navigate(`/search?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
	};

	// History row: remember it as the current route (Home + results page names), then open it.
	const handleRecentClick = (entry) => {
		try {
			// full labels, so the selects show the area again (same-named stops differ only by area)
			sessionStorage.setItem(
				SESSION_STATIONS_KEY,
				JSON.stringify({
					from: { value: entry.from.value, label: entry.from.label },
					to: { value: entry.to.value, label: entry.to.label },
				}),
			);
		} catch { /* best-effort: ignore failure */ }
		setRecentSearches(saveRecentSearch(entry));
		openResults(entry.from.value, entry.to.value);
	};

	const handleClearHistory = () => {
		clearRecentSearches();
		setRecentSearches([]);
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
			<div className="dashboard-container home-content">
				{/* home-main / home-aside are layout-neutral on phones (display: contents)
				    and become two columns from 1024px. */}
				<header className="home-hero d-none d-md-block">
					<h1>Find your bus</h1>
					<p>Bus timings between any two stops in Kerala</p>
				</header>

				<div className="home-main">

					{/* Route card: From / swap / To / Find buses */}
					<section className="home-card route-card" aria-label="Find buses between two stops">
						{(stationsError || validationError) && (
							<div
								className={`alert home-search-alert small mb-0 rounded-3 d-flex align-items-center gap-2 ${
									validationError ? "alert-warning" : "alert-danger"
								}`}
							>
								<i className={`bi ${validationError ? "bi-exclamation-triangle-fill" : "bi-x-circle-fill"}`} />
								{validationError || stationsError}
							</div>
						)}

						<div className="route-fields">
							{/* dotted line joining the two dots */}
							<span className="route-connector" aria-hidden="true">
								<i className="bi bi-chevron-down"></i>
							</span>

							<div className="route-row">
								<span className="route-dot is-from" aria-hidden="true"></span>
									<div className="station-input-box route-select choices-wrapper">
										<div className="d-none d-md-block">
											<select id="from-desktop" className="choice-select" ref={desktopFromRef} aria-label="Starting stop"></select>
										</div>
										<div className="d-block d-md-none">
											<select id="from-mobile" className="choice-select" ref={mobileFromRef} aria-label="Starting stop"></select>
										</div>
									</div>
								<button type="button" className="route-clear" onClick={() => handleClear("from")} aria-label="Clear starting stop">
									<i className="bi bi-x-lg"></i>
								</button>
							</div>

							<div className="route-divider">
								<button type="button" className="route-swap" onClick={handleSwap} aria-label="Swap starting stop and destination">
									<i className="bi bi-arrow-down-up"></i>
								</button>
							</div>

							<div className="route-row">
								<span className="route-dot is-to" aria-hidden="true"></span>
									<div className="station-input-box route-select choices-wrapper">
										<div className="d-none d-md-block">
											<select id="to-desktop" className="choice-select" ref={desktopToRef} aria-label="Destination stop"></select>
										</div>
										<div className="d-block d-md-none">
											<select id="to-mobile" className="choice-select" ref={mobileToRef} aria-label="Destination stop"></select>
										</div>
									</div>
								<button type="button" className="route-clear" onClick={() => handleClear("to")} aria-label="Clear destination">
									<i className="bi bi-x-lg"></i>
								</button>
							</div>
						</div>

						<button
							type="button"
							className="btn btn-primary route-find"
							onClick={handleBusSearch}
							disabled={stationsLoading}
						>
							Find buses
						</button>
					</section>

					{/* Bus / stop search: tap opens a full-screen search page */}
					<button type="button" className="home-card home-quick-search" onClick={() => navigate("/find/bus")}>
						<i className="bi bi-bus-front home-quick-icon" aria-hidden="true"></i>
						<span className="home-quick-placeholder">
							<span className="d-md-none">Bus name or number</span>
							<span className="d-none d-md-inline">Search by bus name or number</span>
						</span>
						<span className="home-quick-btn" aria-hidden="true">
							<i className="bi bi-search"></i>
						</span>
					</button>

					{showStopSearch && (
						<button type="button" className="home-card home-quick-search" onClick={() => navigate("/find/stop")}>
							<i className="bi bi-geo-alt home-quick-icon" aria-hidden="true"></i>
							<span className="home-quick-placeholder">
								<span className="d-md-none">Stop name</span>
								<span className="d-none d-md-inline">Search by stop name</span>
							</span>
							<span className="home-quick-btn" aria-hidden="true">
								<i className="bi bi-search"></i>
							</span>
						</button>
					)}
				</div>

				<div className="home-aside">
					<SponsoredAdCard index={0} />

					{/* Search history */}
					{recentSearches.length > 0 ? (
						<section className="list-card" aria-labelledby="home-history-title">
							<div className="list-card-head">
								<h2 id="home-history-title">Search history</h2>
								<button type="button" onClick={handleClearHistory}>Clear</button>
							</div>
							<ul>
								{recentSearches.map((entry) => (
									<li key={`${entry.from.value}-${entry.to.value}`}>
										<button
											type="button"
											className="list-card-row"
											title={`${entry.from.name} → ${entry.to.name}`}
											onClick={() => handleRecentClick(entry)}
										>
											<span className="home-history-route">
												<span>
													{entry.from.name}
													{entry.from.area && <small className="home-history-area">{entry.from.area}</small>}
												</span>
												<i className="bi bi-arrow-right" aria-label="to"></i>
												<span>
													{entry.to.name}
													{entry.to.area && <small className="home-history-area">{entry.to.area}</small>}
												</span>
											</span>
											<i className="bi bi-chevron-right list-card-chevron" aria-hidden="true"></i>
										</button>
									</li>
								))}
							</ul>
							{/* under the list; on desktop it sits at the bottom of the card */}
							<p className="home-history-hint">
								<i className="bi bi-clock-history" aria-hidden="true"></i>
								Your last 5 routes stay here
							</p>
						</section>
					) : (
						<div className="home-empty-prompt">
							<i className="bi bi-bus-front" aria-hidden="true"></i>
							<span>Your recent searches will show here</span>
						</div>
					)}
				</div>

			</div>
		</div>
	);
};

export default HomeSection;
