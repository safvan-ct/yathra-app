import { isSectionHidden } from "../config/demoMode";
import { isTabActive } from "../config/navFlows";
import "../styles/Navigation.css";

const ITEMS = [
	{ id: "home", label: "Home", icon: "bi-house-door", activeIcon: "bi-house-door-fill" },
	{ id: "contribute", label: "Contribute", icon: "bi-plus-circle", activeIcon: "bi-plus-circle-fill" },
	{ id: "tickets", label: "Tickets", icon: "bi-ticket-perforated", activeIcon: "bi-ticket-perforated-fill" },
	{ id: "profile", label: "Account", icon: "bi-person", activeIcon: "bi-person-fill" },
];

/**
 * Top bar for tablets and desktops (768px and up; phones use BottomNav).
 * Same tabs as BottomNav. Guests get a "Log in" button instead of Account.
 */
const DesktopNav = ({ activeSection, setActiveSection, token, onLogin }) => {
	const go = (e, section) => {
		e.preventDefault();
		setActiveSection(section);
		window.scrollTo({ top: 0 });
	};

	const items = ITEMS.filter((item) => !isSectionHidden(item.id) && (token || item.id !== "profile"));

	return (
		<nav className="dnav d-none d-md-block" aria-label="Main">
			<div className="dnav-inner">
				<a href="/" className="dnav-brand" onClick={(e) => go(e, "home")}>
					<img src="/favicon.svg" alt="" width="32" height="32" />
					<span>Yathra</span>
				</a>

				<ul className="dnav-items">
					{items.map((item) => {
						const active = isTabActive(item.id, activeSection);
						return (
							<li key={item.id}>
								<a
									href={item.id === "home" ? "/" : `/${item.id}`}
									className={`dnav-item${active ? " is-active" : ""}`}
									aria-current={active ? "page" : undefined}
									onClick={(e) => go(e, item.id)}
								>
									<i className={`bi ${active ? item.activeIcon : item.icon}`} aria-hidden="true"></i>
									{item.label}
								</a>
							</li>
						);
					})}
					{!token && (
						<li>
							<button type="button" className="dnav-login" onClick={onLogin}>
								Log in
							</button>
						</li>
					)}
				</ul>
			</div>
		</nav>
	);
};

export default DesktopNav;
