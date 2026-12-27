import { useState, useEffect } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../shared/context/useAuth";
import { DEMO_MODE, isSectionHidden } from "../shared/config/demoMode";
import "./Dashboard.css";

import AppHeader from "../shared/components/AppHeader";
import DesktopNav from "../shared/components/DesktopNav";
import BottomNav from "../shared/components/BottomNav";

import HomeSection from "../features/home/components/HomeSection";
import SearchResultsSection from "../features/home/components/SearchResultsSection";
import FindSection from "../features/home/components/FindSection";
import BusesSection from "../features/buses/components/BusesSection";
import ContributeSection from "../features/contributions/components/ContributeSection";
import HistorySection from "../features/profile/components/HistorySection";
import ProfileSection from "../features/profile/components/ProfileSection";
import StopsSection from "../features/stops/components/StopsSection";
import TicketsSection from "../features/tickets/components/TicketsSection";
import TrackingSection from "../features/buses/components/TrackingSection";
import BusTripsSection from "../features/buses/components/BusTripsSection";
import StopTimingsSection from "../features/stops/components/StopTimingsSection";

// Sections open without login. Everything else needs a token.
// Used by both the redirect effect and handleSectionChange.
const PUBLIC_SECTIONS = new Set([
	"home",
	"search-results",
	"find-bus",
	"find-stop",
	"stops",
	"buses",
	"tracking",
	"bus-trips",
	"stop-timings",
	"tickets",
]);

const Dashboard = ({ navigateTo }) => {
	const { token } = useAuth();
	const location = useLocation();
	const navigate = useNavigate();
	const { busId, stopId } = useParams();

	// Determine active section from location.pathname
	const getActiveSection = () => {
		const path = location.pathname;
		if (path === "/" || path === "/home") return "home";
		if (path.startsWith("/search")) return "search-results";
		if (path === "/find/bus") return "find-bus";
		if (path === "/find/stop") return "find-stop";
		if (path.startsWith("/buses/") && path.endsWith("/trips")) return "bus-trips";
		if (path.startsWith("/buses")) return "buses";
		if (path.startsWith("/stops/") && path.endsWith("/timings")) return "stop-timings";
		if (path.startsWith("/stops")) return "stops";
		if (path.startsWith("/tickets")) return "tickets";
		if (path.startsWith("/tracking")) return "tracking";
		if (path.startsWith("/contribute")) return "contribute";
		if (path.startsWith("/history")) return "history";
		if (path.startsWith("/profile")) return "profile";
		return "home";
	};

	const activeSection = getActiveSection();

	const [trackedBus, setTrackedBus] = useState(() => {
		const savedBus = localStorage.getItem("yathra_tracked_bus");
		try {
			return savedBus ? JSON.parse(savedBus) : null;
		} catch {
			return null;
		}
	});

	const [previousSection, setPreviousSection] = useState(() => {
		return localStorage.getItem("yathra_previous_section") || "home";
	});

	useEffect(() => {
		if (trackedBus) {
			localStorage.setItem("yathra_tracked_bus", JSON.stringify(trackedBus));
		} else {
			localStorage.removeItem("yathra_tracked_bus");
		}
	}, [trackedBus]);

	useEffect(() => {
		localStorage.setItem("yathra_previous_section", previousSection);
	}, [previousSection]);

	// Protected routes redirect
	useEffect(() => {
		if (!PUBLIC_SECTIONS.has(activeSection) && !token) {
			navigate("/login", { replace: true, state: { from: location.pathname + location.search } });
		}
	}, [activeSection, token, navigate, location.pathname, location.search]);

	const handleTrackBus = (bus, fromSection) => {
		setTrackedBus(bus);
		setPreviousSection(fromSection);
		navigate("/tracking");
	};

	const handleSectionChange = (section) => {
		if (!PUBLIC_SECTIONS.has(section) && !token) {
			navigateTo("login", section === "home" ? undefined : `/${section}`);
			return;
		}
		navigate(section === "home" ? "/" : `/${section}`);
	};

	// Full-screen pages have their own sticky top bar instead of AppHeader (phones).
	// DesktopNav (768px+) and BottomNav (phones) show on every page.
	const fullScreen = ["search-results", "find-bus", "find-stop", "bus-trips", "stop-timings", "tracking", "history", "contribute"].includes(activeSection);

	if (isSectionHidden(activeSection)) {
		return <Navigate to="/" replace />;
	}

	return (
		<>
			<DesktopNav
				activeSection={activeSection}
				setActiveSection={handleSectionChange}
				token={token}
				onLogin={() => navigateTo("login", location.pathname + location.search)}
			/>

			{!fullScreen && <AppHeader />}

			{activeSection === "home" && (
				<HomeSection />
			)}
			{activeSection === "search-results" && (
				<SearchResultsSection
					onBack={() => navigate("/")}
					onBusClick={(bus) => handleTrackBus(bus, `search${location.search}`)}
				/>
			)}
			{activeSection === "find-bus" && (
				<FindSection
					type="bus"
					onBack={() => navigate("/")}
					onBusClick={(bus) =>
						DEMO_MODE
							? handleTrackBus(bus, "find/bus")
							: navigate(`/buses/${bus.id}/trips`, { state: { bus, from: "/find/bus" } })
					}
				/>
			)}
			{activeSection === "find-stop" && (
				<FindSection
					type="stop"
					onBack={() => navigate("/")}
					onStopClick={(stop) => navigate(`/stops/${stop.id}/timings`, { state: { stop, from: "/find/stop" } })}
				/>
			)}
			{activeSection === "buses" && (
				<BusesSection
					onBusClick={(bus) =>
						DEMO_MODE
							? handleTrackBus(bus, "buses")
							: navigate(`/buses/${bus.id}/trips`, { state: { bus, from: "/buses" } })
					}
				/>
			)}
			{activeSection === "bus-trips" && (
				<BusTripsSection
					bus={location.state?.bus || { id: busId }}
					onBack={() => navigate(location.state?.from || "/find/bus")}
					onTrackBus={(busObj, tripObj) => {
						handleTrackBus({ ...busObj, trip_id: tripObj.id }, `buses/${busObj.id}/trips`);
					}}
				/>
			)}
			{activeSection === "stops" && (
				<StopsSection onStopClick={(stop) => {
					navigate(`/stops/${stop.id}/timings`, { state: { stop, from: "/stops" } });
				}} />
			)}
			{activeSection === "stop-timings" && (
				<StopTimingsSection
					stop={location.state?.stop || { id: stopId }}
					onBack={() => navigate(location.state?.from || "/find/stop")}
					onBusClick={(bus) => handleTrackBus(bus, `stops/${stopId}/timings`)}
				/>
			)}
			{activeSection === "tickets" && (
				<TicketsSection
					onTrackBus={(busObj) => handleTrackBus(busObj, "tickets")}
				/>
			)}
			{activeSection === "tracking" && (
				<TrackingSection
					bus={trackedBus}
					onBack={() => navigate(previousSection === "home" ? "/" : `/${previousSection}`)}
				/>
			)}
			{activeSection === "contribute" && (
				<ContributeSection onBack={() => handleSectionChange("home")} onOpenHistory={() => navigate("/history", { state: { from: "contribute" } })} />
			)}
			{activeSection === "history" && (
				<HistorySection
					setActiveSection={handleSectionChange}
					onBack={() => handleSectionChange(location.state?.from === "contribute" ? "contribute" : "profile")}
				/>
			)}
			{activeSection === "profile" && (
				<ProfileSection
					navigateTo={navigateTo}
					onOpenHistory={() => navigate("/history", { state: { from: "profile" } })}
				/>
			)}

			<BottomNav
				activeSection={activeSection}
				setActiveSection={handleSectionChange}
				token={token}
			/>
		</>
	);
};

export default Dashboard;

