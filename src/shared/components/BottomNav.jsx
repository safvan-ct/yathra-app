import { isSectionHidden } from "../config/demoMode";
import { ACCOUNT_FLOW, HOME_FLOW } from "../config/navFlows";
import "../styles/Navigation.css";

const BottomNav = ({ activeSection, setActiveSection }) => {
	const handleNavClick = (e, section) => {
		if (e) e.preventDefault();
		setActiveSection(section);
		window.scrollTo({ top: 0, behavior: "smooth" });
	};

	const navItems = [
		{
			id: "home",
			label: "Home",
			activeIcon: "bi-house-door-fill",
			inactiveIcon: "bi-house-door",
		},
		{
			id: "contribute",
			label: "Contribute",
			activeIcon: "bi-plus-circle-fill",
			inactiveIcon: "bi-plus-circle",
		},
		{
			id: "tickets",
			label: "Tickets",
			activeIcon: "bi-ticket-perforated-fill",
			inactiveIcon: "bi-ticket-perforated",
		},
		{
			id: "profile",
			label: "Account",
			activeIcon: "bi-person-fill",
			inactiveIcon: "bi-person",
		},
	];

	return (
		<nav className="bottom-nav-dashboard d-md-none">
			{navItems.filter((item) => !isSectionHidden(item.id)).map((item) => {
				const isActive =
					activeSection === item.id ||
					(item.id === "home" && HOME_FLOW.has(activeSection)) ||
					(item.id === "profile" && ACCOUNT_FLOW.has(activeSection));
				return (
					<a
						key={item.id}
						href="#"
						className={`nav-item ${isActive ? "active" : ""}`}
						onClick={(e) => handleNavClick(e, item.id)}
					>
						<i
							className={`bi ${isActive ? item.activeIcon : item.inactiveIcon}`}
						></i>
						<span className="nav-label">{item.label}</span>
					</a>
				);
			})}
		</nav>
	);
};

export default BottomNav;
