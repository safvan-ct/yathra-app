import { useEffect, useState } from "react";
import { tripService } from "../api/tripService";
import { routeService } from "../api/routeService";
import SponsoredAdCard from "../../home/components/SponsoredAdCard";
import BusColor from "../../home/components/BusColor";
import { dayChange } from "../../home/utils/dayChange";
import { formatBusName } from "../../home/utils/format";
import { planNote, runsToday as tripRunsToday, serviceType } from "../../home/utils/tripPlan";
import "../../home/styles/SearchResults.css";
import "../styles/Tracking.css";

// The API returns { data: ... } (lists sometimes nested once more).
const unwrap = (res) => (res && typeof res === "object" && "data" in res ? res.data : res);
const toList = (res) => {
	const data = unwrap(res);
	if (Array.isArray(data)) return data;
	return Array.isArray(data?.data) ? data.data : [];
};

// "05:50:00", "05:50" or "05:50 AM" -> minutes from midnight
const parseTimeToMinutes = (timeStr) => {
	if (!timeStr) return 0;
	const str = String(timeStr).trim().toUpperCase();
	const m = str.match(/^(\d{1,2}):(\d{2})/);
	if (!m) return 0;
	let hours = parseInt(m[1], 10);
	const minutes = parseInt(m[2], 10);
	if (str.includes("PM") && hours < 12) hours += 12;
	if (str.includes("AM") && hours === 12) hours = 0;
	return hours * 60 + minutes;
};

// minutes from midnight -> "5:50 AM"
const formatMinutesToTime = (minutes) => {
	const hours = Math.floor(minutes / 60) % 24;
	const mins = Math.floor(minutes % 60);
	const ampm = hours >= 12 ? "PM" : "AM";
	const displayHours = hours % 12 === 0 ? 12 : hours % 12;
	return `${displayHours}:${mins.toString().padStart(2, "0")} ${ampm}`;
};

// Without a trip id: the bus's trip running now, else its next one today, else its first.
const pickTrip = (trips) => {
	if (trips.length === 0) return null;
	const now = new Date();
	const nowMin = now.getHours() * 60 + now.getMinutes();
	const runsToday = (t) => t.status !== "Cancelled" && !dayChange(t).cancelled && tripRunsToday(t);
	const sorted = [...trips].sort(
		(a, b) => parseTimeToMinutes(a.departure_time) - parseTimeToMinutes(b.departure_time),
	);
	return (
		sorted.find((t) => runsToday(t) && parseTimeToMinutes(t.arrival_time) + dayChange(t).delay >= nowMin) ||
		sorted[0]
	);
};

/**
 * Trip progress along its route, estimated from the schedule (no live GPS):
 * the real trip (GET /trips/{id}) and its route stops (GET /routes/{id}/nodes).
 * Time at each stop = departure + (distance / route length) x trip duration.
 * Without a trip_id, the bus's current or next trip today is used.
 */
const TrackingSection = ({ bus, onBack }) => {
	const [activeTrip, setActiveTrip] = useState(null);
	const [nodes, setNodes] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);
	const [refreshTrigger, setRefreshTrigger] = useState(0);
	const [currentTime, setCurrentTime] = useState(() => new Date());

	useEffect(() => {
		const intervalId = window.setInterval(() => setCurrentTime(new Date()), 1000);
		return () => window.clearInterval(intervalId);
	}, []);

	// Fetch the trip and its route stops
	useEffect(() => {
		let cancelled = false;
		const fetchTrackingData = async () => {
			setLoading(true);
			setError(null);
			try {
				let trip = null;
				if (bus?.trip_id) {
					trip = unwrap(await tripService.getTrip(bus.trip_id));
				} else if (bus?.id) {
					trip = pickTrip(toList(await tripService.getTripsByBus(bus.id, { per_page: 100 })));
				}
				if (!trip?.route_id) {
					throw new Error("Trip details are not available for this bus.");
				}

				const rawNodes = toList(await routeService.getRouteNodes(trip.route_id));
				if (rawNodes.length === 0) {
					throw new Error("This trip's route has no stops yet.");
				}
				if (cancelled) return;
				setActiveTrip(trip);
				setNodes([...rawNodes].sort((a, b) => a.stop_sequence - b.stop_sequence));
			} catch (err) {
				if (cancelled) return;
				setError(err.message || "Could not load this trip.");
			} finally {
				if (!cancelled) setLoading(false);
			}
		};

		fetchTrackingData();
		return () => {
			cancelled = true;
		};
	}, [bus, refreshTrigger]);

	// Perform Time Calculations & Position Bus
	let processedNodes = [];
	let busPositionPercent = 0;
	let activeNodeIndex = 0;
	const lastUpdatedTime = currentTime.toLocaleTimeString([], {
		hour: "2-digit",
		minute: "2-digit",
	});
	let bottomStatusMessage = "Bus is at origin station";
	let isMoving = false;
	let distanceCovered = 0;
	let totalDistance = 0;
	let currentSegmentProgress = 0;
	let currentSegmentMessage = "";

	const { cancelled, delay, replacement } = dayChange(activeTrip);
	const runsToday =
		!cancelled &&
		activeTrip?.status !== "Cancelled" &&
		tripRunsToday(activeTrip);

	if (activeTrip && nodes.length > 0) {
		// A late trip moves as a whole by its delay.
		const depMin = parseTimeToMinutes(activeTrip.departure_time) + delay;
		const arrMin = parseTimeToMinutes(activeTrip.arrival_time) + delay;
		totalDistance = nodes[nodes.length - 1].distance_from_origin || 1;
		let totalDuration = arrMin - depMin;
		if (totalDuration <= 0) {
			totalDuration += 1440;
		}

		const currentMinutes =
			currentTime.getHours() * 60 +
			currentTime.getMinutes() +
			currentTime.getSeconds() / 60;

		processedNodes = nodes.map((node, i) => {
			const ratio = (node.distance_from_origin || 0) / totalDistance;
			const arrivalMin = depMin + totalDuration * ratio;
			const departureMin =
				arrivalMin + (i === 0 || i === nodes.length - 1 ? 0 : 2);

			// No live data: the schedule is the best estimate.
			const actualArrivalMin = arrivalMin;
			const actualDepartureMin = departureMin;

			return {
				...node,
				station: node.station || { name: "Stop" },
				planArrivalStr: formatMinutesToTime(arrivalMin),
				planDepartureStr: formatMinutesToTime(departureMin),
				actualArrivalStr: formatMinutesToTime(actualArrivalMin),
				actualDepartureStr: formatMinutesToTime(actualDepartureMin),
				arrivalMinutes: arrivalMin,
				departureMinutes: departureMin,
				actualArrivalMinutes: actualArrivalMin,
				actualDepartureMinutes: actualDepartureMin,
			};
		});

		const tripStart = depMin;
		const tripEnd =
			processedNodes[processedNodes.length - 1].actualArrivalMinutes;

		if (!runsToday) {
			busPositionPercent = 0;
			activeNodeIndex = 0;
			bottomStatusMessage = cancelled ? "This trip is cancelled today" : "This trip does not run today";
			currentSegmentMessage = cancelled ? "Cancelled today" : "Not running today";
		} else if (currentMinutes <= tripStart) {
			busPositionPercent = 0;
			activeNodeIndex = 0;
			distanceCovered = 0;
			bottomStatusMessage = `Departing from ${processedNodes[0].station.name} at ${processedNodes[0].planDepartureStr}`;
			currentSegmentMessage = `At Origin: ${processedNodes[0].station.name}`;
			currentSegmentProgress = 0;
		} else if (currentMinutes >= tripEnd) {
			busPositionPercent = 100;
			activeNodeIndex = processedNodes.length - 1;
			distanceCovered = totalDistance;
			bottomStatusMessage = `Arrived at ${processedNodes[processedNodes.length - 1].station.name}`;
			currentSegmentMessage = `Trip completed at ${processedNodes[processedNodes.length - 1].station.name}`;
			currentSegmentProgress = 100;
		} else {
			isMoving = true;
			// Find active index
			activeNodeIndex = 0;
			for (let i = 0; i < processedNodes.length; i++) {
				if (
					currentMinutes >= processedNodes[i].arrivalMinutes &&
					currentMinutes <= processedNodes[i].actualDepartureMinutes
				) {
					activeNodeIndex = i;
					break;
				}
				if (
					i < processedNodes.length - 1 &&
					currentMinutes > processedNodes[i].actualDepartureMinutes &&
					currentMinutes < processedNodes[i + 1].actualArrivalMinutes
				) {
					activeNodeIndex = i;
					break;
				}
			}

			const ratio = (currentMinutes - tripStart) / (tripEnd - tripStart);
			busPositionPercent = Math.min(Math.max(ratio * 100, 0), 100);
			distanceCovered = totalDistance * (busPositionPercent / 100);

			const nextStop =
				processedNodes[activeNodeIndex + 1] || processedNodes[activeNodeIndex];
			bottomStatusMessage = `Approaching ${nextStop.station.name} • Est. ${nextStop.actualArrivalStr}`;

			const currentStop = processedNodes[activeNodeIndex];
			if (currentStop === nextStop) {
				currentSegmentMessage = `Stopped at ${currentStop.station.name}`;
				currentSegmentProgress = 100;
			} else {
				currentSegmentMessage = `Between ${currentStop.station.name} and ${nextStop.station.name}`;
				const segmentDist =
					nextStop.distance_from_origin - currentStop.distance_from_origin;
				const currentSegmentCovered =
					distanceCovered - currentStop.distance_from_origin;
				currentSegmentProgress =
					segmentDist > 0
						? Math.min(
								Math.max((currentSegmentCovered / segmentDist) * 100, 0),
								100,
							)
						: 0;
			}
		}
	}

	const handleRefresh = () => {
		setRefreshTrigger((prev) => prev + 1);
	};

	if (loading) {
		return (
			<div className="tracking-container d-flex justify-content-center align-items-center">
				<div className="text-center">
					<div className="spinner-border text-primary mb-3" role="status" />
					<div className="small text-muted fw-semibold">
						Loading trip details...
					</div>
				</div>
			</div>
		);
	}

	if (error) {
		return (
			<div className="tracking-container d-flex justify-content-center align-items-center p-4">
				<div className="text-center card border-0 p-4 rounded-4 shadow-sm w-100 max-width-400 bg-white premium-shadow">
					<i className="bi bi-exclamation-triangle-fill text-warning fs-1 mb-2"></i>
					<h5 className="fw-bold text-dark mb-2">
						Trip Not Available
					</h5>
					<p className="text-muted small mb-4">{error}</p>
					<button
						className="btn btn-primary rounded-pill w-100 py-2 fw-semibold shadow-sm"
						onClick={onBack}
					>
						Go Back
					</button>
				</div>
			</div>
		);
	}

	const isTripCompleted =
		runsToday &&
		processedNodes.length > 0 &&
		activeNodeIndex === processedNodes.length - 1 &&
		busPositionPercent >= 100;
	const busName = replacement?.bus_name || activeTrip?.bus?.bus_name || bus?.bus_name || "Bus";
	const busNumber = replacement?.bus_number || activeTrip?.bus?.bus_number || bus?.bus_number || "";
	const busColor = replacement?.bus_color || activeTrip?.bus?.bus_color || bus?.bus_color || "";
	const operatorName = activeTrip?.bus?.operator?.name || bus?.operator?.name || "";
	const subtitle = [busNumber, operatorName, serviceType(activeTrip), planNote(activeTrip)].filter(Boolean).join(" · ");
	const originName = activeTrip?.route?.origin?.name || "Origin";
	const destName = activeTrip?.route?.destination?.name || "Destination";

	return (
		<div className="tracking-container section-fade">
			<header className="sr-topbar trk-topbar">
				<button type="button" className="sr-back" onClick={onBack} aria-label="Back">
					<i className="bi bi-arrow-left"></i>
				</button>
				<div className="sr-route">
					<h1 className="sr-route-names">
						<span className="sr-route-name">{formatBusName(busName)}</span>
						{busColor && <BusColor value={busColor} />}
					</h1>
					<div className="trk-sub">
						<span>{originName}</span>
						<i className="bi bi-arrow-right" aria-label="to"></i>
						<span>{destName}</span>
					</div>
					{subtitle && <div className="sr-route-count">{subtitle}</div>}
				</div>
			</header>

			<div className="dashboard-container tracking-content px-1 px-sm-1">
				{/* 1. Active Segment Info Banner */}
				<div className="card segment-progress-banner border-0 p-3 mb-1">
					<div className="d-flex justify-content-between align-items-center mb-1">
						<span className="segment-title">
							Estimated Location
							</span>
							{isTripCompleted && <span className="tracking-complete-badge">Completed</span>}
					</div>
					<div className="segment-stations mb-1">
						{isTripCompleted
							? processedNodes[activeNodeIndex].station.name
							: currentSegmentMessage}
					</div>
					{runsToday && delay > 0 && (
						<div className="bus-row-note">Late by {delay} min. Times below include it.</div>
					)}
					{runsToday && replacement && (
						<div className="bus-row-note">Replacement bus today</div>
					)}
					{isMoving && (
						<div className="segment-progress-bar-container">
							<div
								className="segment-progress-bar-fill"
								style={{ width: `${currentSegmentProgress}%` }}
							></div>
						</div>
					)}
				</div>

				{/* 3. Creative Simple Timeline Card */}
				<div className="card tracking-timeline-card p-3 rounded-3 shadow-sm border-0 bg-white mb-1">
					<div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom">
						<div className="d-flex align-items-center gap-2">
							<span
								className="fw-bold text-dark"
								style={{ fontSize: "0.88rem" }}
							>
								{isTripCompleted || !runsToday ? "Trip Timeline" : "Estimated Timeline"}
							</span>
							<span
								className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 rounded-pill px-2 py-0.5"
								style={{ fontSize: "0.62rem" }}
							>
								{processedNodes.length} Stops
							</span>
						</div>
						<span
							className="text-muted fw-semibold"
							style={{ fontSize: "0.68rem" }}
						>
							{isTripCompleted
								? `${totalDistance} km`
								: `Est. ${totalDistance} km`}
						</span>
					</div>

					<div className="tracking-timeline-list">
						{processedNodes.map((node, index) => {
							const isFirst = index === 0;
							const isLast = index === processedNodes.length - 1;
							const isPassed =
								index < activeNodeIndex ||
								(index === activeNodeIndex && busPositionPercent >= 100);
							const isActiveStop =
								index === activeNodeIndex &&
								busPositionPercent > 0 &&
								busPositionPercent < 100;

							return (
								<div
									key={node.id || index}
									className={`timeline-row d-flex align-items-stretch position-relative ${
										isPassed ? "row-passed" : ""
									} ${isActiveStop ? "row-active" : ""}`}
								>
									{/* 1. Left Time Column */}
									<div className="timeline-time-col flex-shrink-0 text-end pe-2">
										<span className="fw-bold d-block text-dark time-text">
											{node.planArrivalStr}
										</span>
										{isPassed ? (
											<span className="badge bg-secondary bg-opacity-10 text-secondary border px-1.5 py-0.5 rounded-pill on-time-badge">
												<i className="bi bi-check2 me-1" aria-hidden="true"></i>Passed
											</span>
										) : (
											<span className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 px-1.5 py-0.5 rounded-pill on-time-badge">
												{delay > 0 ? "Expected" : "Scheduled"}
											</span>
										)}
									</div>

									{/* 2. Center Creative Timeline Track & Node */}
									<div className="timeline-node-track d-flex flex-column align-items-center position-relative flex-shrink-0">
										{/* Upper connecting line */}
										{!isFirst && (
											<div
												className={`track-segment track-upper ${
													isPassed || isActiveStop
														? "track-passed"
														: "track-pending"
												}`}
											></div>
										)}

										{/* Node Icon Indicator */}
										<div className="node-icon-bubble d-flex align-items-center justify-content-center">
											{isActiveStop ? (
												<div className="active-bus-bubble shadow-sm">
													<i className="bi bi-bus-front-fill text-white"></i>
												</div>
											) : isPassed ? (
												<div className="passed-dot-bubble">
													<i className="bi bi-check-lg text-white"></i>
												</div>
											) : isFirst ? (
												<div className="origin-dot-bubble"></div>
											) : isLast ? (
												<div className="dest-dot-bubble">
													<i className="bi bi-geo-alt-fill text-danger"></i>
												</div>
											) : (
												<div className="pending-dot-bubble"></div>
											)}
										</div>

										{/* Lower connecting line */}
										{!isLast && (
											<div
												className={`track-segment track-lower ${
													isPassed ? "track-passed" : "track-pending"
												}`}
											></div>
										)}
									</div>

									{/* 3. Right Station Details Card */}
									<div className="timeline-details-col flex-grow-1 ps-2 pb-2">
										<div
											className={`station-detail-card p-2 rounded-3 ${
												isActiveStop ? "active-card" : ""
											}`}
										>
											<div className="d-flex align-items-center justify-content-between mb-1">
												<span
													className={`station-title-text fw-bold text-truncate ${
														isActiveStop ? "text-primary" : "text-dark"
													}`}
												>
													{node.station.name}
												</span>
												{isActiveStop && (
													<span className="badge bg-primary text-white rounded-pill px-2 py-0.5 pulse-badge">
														ESTIMATED
													</span>
												)}
												{isFirst && !isActiveStop && (
													<span
														className="badge bg-secondary bg-opacity-10 text-secondary border rounded-pill px-1.5 py-0.5"
														style={{ fontSize: "0.6rem" }}
													>
														Origin
													</span>
												)}
												{isLast && !isActiveStop && (
													<span
														className="badge bg-secondary bg-opacity-10 text-secondary border rounded-pill px-1.5 py-0.5"
														style={{ fontSize: "0.6rem" }}
													>
														Destination
													</span>
												)}
											</div>

											<div
												className="d-flex align-items-center gap-2 text-muted"
												style={{ fontSize: "0.68rem" }}
											>
												<span>
													<i className="bi bi-signpost-split me-1 opacity-75"></i>
													{node.distance_from_origin} km
												</span>
												<span className="opacity-50">|</span>
												<span>
													<i className="bi bi-clock me-1 opacity-75"></i>
													{isLast ? `Arr: ${node.planArrivalStr}` : `Dep: ${node.planDepartureStr}`}
												</span>
											</div>
										</div>
									</div>
								</div>
							);
						})}
					</div>
				</div>

				<div className="tracking-ad-slot">
					<SponsoredAdCard index={0} />
				</div>
			</div>

			{/* Footer bar */}
			<div className="tracking-footer-bar">
				<div>
					<div className="footer-status-text">
						{isTripCompleted
							? "Scheduled trip time is over"
							: bottomStatusMessage}
					</div>
					<div className="footer-update-text">
						Estimated from schedule, not live GPS · {lastUpdatedTime}
					</div>
				</div>
				<button
					className="btn-refresh-circle shadow-sm"
					onClick={handleRefresh}
					title="Refresh"
				>
					<i className="bi bi-arrow-clockwise"></i>
				</button>
			</div>
		</div>
	);
};

export default TrackingSection;
