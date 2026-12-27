import { isSectionHidden } from "../config/demoMode";
import "../styles/Navigation.css";

const DesktopNav = ({ activeSection, setActiveSection, token }) => {
	const handleNavClick = (e, section) => {
		e.preventDefault();
		setActiveSection(section);
		window.scrollTo({ top: 0, behavior: "smooth" });
	};

	return (
		<nav className="desktop-nav d-none d-md-block">
			<div className="dashboard-container d-flex justify-content-between align-items-center">
				<div className="nav-brand-text">Yathra</div>
				<div className="nav d-flex gap-2">
					<a
						href="#"
						className={`nav-link ${activeSection === "home" ? "active" : ""}`}
						onClick={(e) => handleNavClick(e, "home")}
					>
						Home
					</a>
					<a
						href="#"
						className={`nav-link ${
							activeSection === "buses" || activeSection === "bus-trips"
								? "active"
								: ""
						}`}
						onClick={(e) => handleNavClick(e, "buses")}
					>
						Buses
					</a>
					{!isSectionHidden("stops") && (
						<a
							href="#"
							className={`nav-link ${
								activeSection === "stops" || activeSection === "stop-timings"
									? "active"
									: ""
							}`}
							onClick={(e) => handleNavClick(e, "stops")}
						>
							Stops
						</a>
					)}
					{!isSectionHidden("tickets") && (
						<a
							href="#"
							className={`nav-link ${activeSection === "tickets" ? "active" : ""}`}
							onClick={(e) => handleNavClick(e, "tickets")}
						>
							Tickets
						</a>
					)}
					<a
						href="#"
						className={`nav-link ${activeSection === "history" ? "active" : ""}`}
						onClick={(e) => handleNavClick(e, "history")}
					>
						History
					</a>
					<a
						href="#"
						className={`nav-link ${activeSection === "profile" ? "active" : ""}`}
						onClick={(e) => handleNavClick(e, "profile")}
					>
						{token ? "Profile" : "Sign In"}
					</a>
					<button
						className="btn btn-primary btn-nav-contribute shadow-sm"
						onClick={(e) => handleNavClick(e, "contribute")}
					>
						<i className="bi bi-plus-lg me-1"></i> CONTRIBUTE
					</button>
				</div>
			</div>
		</nav>
	);
};

export default DesktopNav;
