import { isSectionHidden } from "../config/demoMode";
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
			id: "tickets",
			label: "Tickets",
			activeIcon: "bi-ticket-perforated-fill",
			inactiveIcon: "bi-ticket-perforated",
		},
		{
			id: "contribute",
			label: "Contribute",
			activeIcon: "bi-plus-circle-fill",
			inactiveIcon: "bi-plus-circle",
		},
	];

	return (
		<nav className="bottom-nav-dashboard d-md-none">
			{navItems.filter((item) => !isSectionHidden(item.id)).map((item) => {
				const isActive = activeSection === item.id;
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
