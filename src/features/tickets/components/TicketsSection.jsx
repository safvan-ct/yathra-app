import { useCallback, useEffect, useRef, useState } from "react";
import SponsoredAdCard from "../../home/components/SponsoredAdCard";
import { Time } from "../../home/components/RowParts";
import "../../home/styles/SearchResults.css";
import "../styles/TicketsSection.css";

// Sample tickets: booking is not live yet (the page says so, and it is hidden in the demo build).
const initialTickets = [
	{
		id: "YTR-890214",
		pnr: "YTR-890214-KL",
		from: "Ernakulam (Vytila Hub)",
		fromCode: "ERS",
		to: "Trivandrum Central",
		toCode: "TVC",
		busName: "KSRTC Swift Premium AC",
		busNumber: "KL-15-A-4830",
		category: "AC Multi-Axle",
		operator: { name: "KSRTC Swift", type: "State" },
		busColor: "#0d6efd",
		date: "Today, 19 Sep 2026",
		departureTime: "06:30 PM",
		arrivalTime: "11:45 PM",
		duration: "5h 15m",
		platform: "Platform 4 • Bay B",
		seat: "14, 15 (Window)",
		passenger: "Safvan & Companion",
		fare: "₹480.00",
		status: "active",
		statusText: "Boarding in 45m",
		amenities: ["AC", "Charging Point", "Water Bottle", "Live GPS"],
	},
	{
		id: "YTR-772190",
		pnr: "YTR-772190-KL",
		from: "Kozhikode (Mofussil)",
		fromCode: "CLT",
		to: "Thrissur Round",
		toCode: "TCR",
		busName: "Yathra Air Deluxe Express",
		busNumber: "KL-11-Q-9921",
		category: "Super Fast Deluxe",
		operator: { name: "Yathra Express", type: "State" },
		busColor: "#10b981",
		date: "Tomorrow, 20 Sep 2026",
		departureTime: "08:15 PM",
		arrivalTime: "11:30 PM",
		duration: "3h 15m",
		platform: "Platform 2 • Bay A",
		seat: "08 (Aisle)",
		passenger: "Safvan",
		fare: "₹260.00",
		status: "active",
		statusText: "Confirmed",
		amenities: ["Pushback Seats", "Live GPS", "Reading Light"],
	},
	{
		id: "YTR-562104",
		pnr: "YTR-562104-KL",
		from: "Kannur Old Bus Stand",
		fromCode: "CAN",
		to: "Kozhikode (New Stand)",
		toCode: "CLT",
		busName: "Minnal Super Express",
		busNumber: "KL-13-Y-3312",
		category: "Non-Stop Minnal",
		operator: { name: "KSRTC Minnal", type: "Express" },
		busColor: "#f59e0b",
		date: "12 Sep 2026",
		departureTime: "09:15 AM",
		arrivalTime: "11:40 AM",
		duration: "2h 25m",
		platform: "Platform 1",
		seat: "22 (Window)",
		passenger: "Safvan",
		fare: "₹180.00",
		status: "completed",
		statusText: "Trip Completed",
		amenities: ["Fast Express", "Live GPS"],
	},
	{
		id: "YTR-441092",
		pnr: "YTR-441092-KL",
		from: "Palakkad KSRTC Stand",
		fromCode: "PGT",
		to: "Coimbatore Gandhipuram",
		toCode: "CBE",
		busName: "Interstate AC Low Floor",
		busNumber: "KL-09-V-8841",
		category: "AC Low Floor",
		operator: { name: "KSRTC Swift", type: "Interstate" },
		busColor: "#0d6efd",
		date: "05 Sep 2026",
		departureTime: "02:00 PM",
		arrivalTime: "03:30 PM",
		duration: "1h 30m",
		platform: "Platform 3",
		seat: "04, 05",
		passenger: "Safvan",
		fare: "₹140.00",
		status: "completed",
		statusText: "Trip Completed",
		amenities: ["AC Low Floor", "Wide Legroom"],
	},
];

const TABS = [
	{ id: "active", label: "Upcoming" },
	{ id: "completed", label: "Past" },
];

// statusText -> pill tone + icon (always icon + word)
const statusOf = (t) => {
	if (t.status === "completed") return { tone: "neutral", icon: "bi-check2-all" };
	if (/boarding/i.test(t.statusText)) return { tone: "good", icon: "bi-clock" };
	return { tone: "info", icon: "bi-check-circle" };
};

// "Ernakulam (Vytila Hub)" -> { name: "Ernakulam", sub: "Vytila Hub" }
const splitStation = (value) => {
	const m = String(value).match(/^(.*?)\s*\((.+)\)$/);
	return m ? { name: m[1], sub: m[2] } : { name: value, sub: "" };
};

const shortDate = (date) => date.replace(/\s\d{4}$/, ""); // "Today, 19 Sep 2026" -> "Today, 19 Sep"
const shortFare = (fare) => fare.replace(/\.00$/, ""); // "₹480.00" -> "₹480"

const matches = (t, query) => {
	const q = query.trim().toLowerCase();
	if (!q) return true;
	return [t.id, t.pnr, t.from, t.to, t.busName, t.busNumber].some((v) => v.toLowerCase().includes(q));
};

const Station = ({ value, end = false }) => {
	const { name, sub } = splitStation(value);
	return (
		<span className={`tk-stn${end ? " is-end" : ""}`}>
			{name}
			{sub && <small>{sub}</small>}
		</span>
	);
};

const TicketCard = ({ ticket, onOpen }) => {
	const past = ticket.status === "completed";
	const status = statusOf(ticket);
	return (
		<button type="button" className={`tk-card${past ? " is-past" : ""}`} onClick={() => onOpen(ticket)}>
			<span className="tk-card-top">
				<span className="tk-date">{shortDate(ticket.date)}</span>
				<span className={`tk-status tk-status-${status.tone}`}>
					<i className={`bi ${status.icon}`} aria-hidden="true"></i>
					{ticket.statusText}
				</span>
			</span>

			<span className="tk-times">
				<Time value={ticket.departureTime} />
				<span className="tk-dur">{ticket.duration}</span>
				<Time value={ticket.arrivalTime} />
			</span>

			<span className="tk-stations">
				<Station value={ticket.from} />
				<Station value={ticket.to} end />
			</span>

			<span className="tk-perf" aria-hidden="true"></span>

			<span className="tk-foot">
				<span className="tk-bus">
					<span className="tk-dot" style={{ background: ticket.busColor }} aria-hidden="true"></span>
					{ticket.busName}
				</span>
				<span className="tk-foot-row">
					<span className="tk-meta">
						Seat {ticket.seat.replace(/\s*\(.*\)$/, "")} · {shortFare(ticket.fare)}
					</span>
					{!past && (
						<span className="tk-show">
							Show pass <i className="bi bi-chevron-right" aria-hidden="true"></i>
						</span>
					)}
				</span>
			</span>
		</button>
	);
};

// A QR-style picture for the sample pass: 21×21 modules with the three corner
// squares, the rest drawn from the PNR so each ticket looks different.
// Not a real, scannable code.
const QR_SIZE = 21;
const inFinder = (x, y) => {
	const corner = (cx, cy) => x >= cx && x < cx + 7 && y >= cy && y < cy + 7;
	return corner(0, 0) || corner(QR_SIZE - 7, 0) || corner(0, QR_SIZE - 7);
};
const finderOn = (x, y) => {
	const lx = x % (QR_SIZE - 7) === x ? x : x - (QR_SIZE - 7);
	const ly = y % (QR_SIZE - 7) === y ? y : y - (QR_SIZE - 7);
	const ring = lx === 0 || lx === 6 || ly === 0 || ly === 6;
	const core = lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4;
	return ring || core;
};
const qrPath = (seed) => {
	let h = 2166136261;
	for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
	const next = () => {
		h ^= h << 13;
		h ^= h >>> 17;
		h ^= h << 5;
		return (h >>> 0) / 4294967296;
	};
	let d = "";
	for (let y = 0; y < QR_SIZE; y++) {
		for (let x = 0; x < QR_SIZE; x++) {
			const nearFinder =
				(x < 8 && y < 8) || (x > QR_SIZE - 9 && y < 8) || (x < 8 && y > QR_SIZE - 9);
			const on = inFinder(x, y) ? finderOn(x, y) : !nearFinder && next() < 0.48;
			if (on) d += `M${x} ${y}h1v1h-1z`;
		}
	}
	return d;
};

const QrMark = ({ seed }) => (
	<svg width="148" height="148" viewBox={`-1 -1 ${QR_SIZE + 2} ${QR_SIZE + 2}`} shapeRendering="crispEdges" aria-hidden="true">
		<path d={qrPath(seed)} fill="currentColor" />
	</svg>
);

const TicketSheet = ({ ticket, onClose, onCopy, onDownload }) => {
	const sheetRef = useRef(null);
	const past = ticket.status === "completed";

	useEffect(() => {
		sheetRef.current?.focus();
		const onKey = (e) => e.key === "Escape" && onClose();
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [onClose]);

	const rows = [
		["Date", ticket.date],
		["From", `${ticket.departureTime} · ${ticket.from}`],
		["To", `${ticket.arrivalTime} · ${ticket.to}`],
		["Platform", ticket.platform],
		["Seat", ticket.seat],
		["Passenger", ticket.passenger],
		["Fare", shortFare(ticket.fare)],
		["On board", ticket.amenities.join(", ")],
	];

	return (
		<div className="tk-overlay" onClick={onClose}>
			<div
				ref={sheetRef}
				tabIndex={-1}
				className="tk-sheet"
				role="dialog"
				aria-modal="true"
				aria-labelledby="tk-sheet-title"
				onClick={(e) => e.stopPropagation()}
			>
				<div className="tk-sheet-head">
					<span className="tk-sheet-icon" aria-hidden="true">
						<i className="bi bi-bus-front"></i>
					</span>
					<div className="tk-sheet-who">
						<h2 id="tk-sheet-title">{ticket.busName}</h2>
						<span>
							{ticket.busNumber} · {ticket.operator.name}
						</span>
					</div>
					<button type="button" className="sr-back" onClick={onClose} aria-label="Close">
						<i className="bi bi-x-lg"></i>
					</button>
				</div>

				{!past && (
					<div className="tk-pass-box">
						<QrMark seed={ticket.pnr} />
						<strong>Show this to the conductor</strong>
						<span>Sample pass, not valid for travel</span>
					</div>
				)}

				<div className="tk-pnr">
					<span className="tk-pnr-label">PNR</span>
					<strong>{ticket.pnr}</strong>
					<button type="button" onClick={() => onCopy(ticket.pnr)}>
						<i className="bi bi-copy" aria-hidden="true"></i> Copy
					</button>
				</div>

				<dl className="tk-rows">
					{rows.map(([label, value]) => (
						<div key={label} className="tk-row">
							<dt>{label}</dt>
							<dd>{value}</dd>
						</div>
					))}
				</dl>

				<button type="button" className="tk-action" onClick={() => onDownload(ticket)}>
					<i className="bi bi-download" aria-hidden="true"></i>
					Download PDF
				</button>
			</div>
		</div>
	);
};

const TicketsSection = () => {
	const [tab, setTab] = useState("active");
	const [searchOpen, setSearchOpen] = useState(false);
	const [query, setQuery] = useState("");
	const [selected, setSelected] = useState(null);
	const [toast, setToast] = useState("");
	const toastTimer = useRef(null);
	const tabRefs = useRef([]);

	useEffect(() => () => clearTimeout(toastTimer.current), []);

	const showToast = (message) => {
		setToast(message);
		clearTimeout(toastTimer.current);
		toastTimer.current = setTimeout(() => setToast(""), 2600);
	};

	const closeSheet = useCallback(() => setSelected(null), []);

	const counts = {
		active: initialTickets.filter((t) => t.status === "active").length,
		completed: initialTickets.filter((t) => t.status === "completed").length,
	};
	const tickets = initialTickets.filter((t) => t.status === tab && matches(t, query));

	const copyPnr = (pnr) => {
		navigator.clipboard?.writeText(pnr).catch(() => {});
		showToast(`PNR ${pnr} copied`);
	};
	const download = (ticket) => showToast(`Downloading ticket ${ticket.pnr}…`);

	const toggleSearch = () => {
		if (searchOpen) setQuery("");
		setSearchOpen(!searchOpen);
	};

	// ← / → move between the two tabs
	const onTabKey = (e, index) => {
		if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
		e.preventDefault();
		const next = (index + (e.key === "ArrowRight" ? 1 : -1) + TABS.length) % TABS.length;
		setTab(TABS[next].id);
		tabRefs.current[next]?.focus();
	};

	return (
		<div id="section-tickets" className="sr-page tk-page">
			<header className="sr-topbar tk-topbar">
				<div className="sr-route">
					<h1 className="sr-route-names">
						<span className="sr-route-name">My tickets</span>
					</h1>
					<div className="sr-route-count">{counts.active} upcoming</div>
				</div>
				<button
					type="button"
					className="sr-back tk-search-toggle"
					onClick={toggleSearch}
					aria-expanded={searchOpen}
					aria-controls="tk-search"
					aria-label={searchOpen ? "Close search" : "Search tickets"}
				>
					<i className={`bi ${searchOpen ? "bi-x-lg" : "bi-search"}`}></i>
				</button>
			</header>

			<div className="sr-body tk-body">
				{searchOpen && (
					<div className="tk-search" id="tk-search">
						<i className="bi bi-search" aria-hidden="true"></i>
						<input
							type="search"
							value={query}
							onChange={(e) => setQuery(e.target.value)}
							placeholder="PNR, stop or bus"
							aria-label="Search tickets by PNR, stop or bus"
							autoFocus
						/>
						{query && (
							<button type="button" onClick={() => setQuery("")} aria-label="Clear search">
								<i className="bi bi-x-circle-fill"></i>
							</button>
						)}
					</div>
				)}

				<div className="tk-tabs" role="tablist" aria-label="Tickets">
					{TABS.map((t, i) => (
						<button
							key={t.id}
							ref={(el) => (tabRefs.current[i] = el)}
							type="button"
							role="tab"
							id={`tk-tab-${t.id}`}
							aria-selected={tab === t.id}
							aria-controls="tk-panel"
							tabIndex={tab === t.id ? 0 : -1}
							className={`tk-tab${tab === t.id ? " is-on" : ""}`}
							onClick={() => setTab(t.id)}
							onKeyDown={(e) => onTabKey(e, i)}
						>
							{t.label}
							<span className="tk-tab-count">{counts[t.id]}</span>
						</button>
					))}
				</div>

				<p className="tk-note">
					<i className="bi bi-info-circle" aria-hidden="true"></i>
					Sample tickets. Booking is coming soon.
				</p>

				<div id="tk-panel" role="tabpanel" aria-labelledby={`tk-tab-${tab}`}>
					{tickets.length > 0 ? (
						<div className="tk-list">
							{tickets.map((t, i) => (
								<TicketCardSlot key={t.id} ticket={t} withAd={i === 0} onOpen={setSelected} />
							))}
						</div>
					) : (
						<div className="tk-empty">
							<i className="bi bi-ticket-perforated" aria-hidden="true"></i>
							<strong>{query.trim() ? `No tickets match “${query.trim()}”` : tab === "active" ? "No upcoming tickets" : "No past tickets"}</strong>
							<span>{query.trim() ? "Try a PNR, a stop or a bus name." : "Your tickets will show up here."}</span>
						</div>
					)}
				</div>
			</div>

			{selected && <TicketSheet ticket={selected} onClose={closeSheet} onCopy={copyPnr} onDownload={download} />}

			<div className="tk-toast-wrap" role="status" aria-live="polite">
				{toast && (
					<div className="tk-toast">
						<i className="bi bi-check-circle-fill" aria-hidden="true"></i>
						{toast}
					</div>
				)}
			</div>
		</div>
	);
};

// A ticket, plus the one sponsored card after the first ticket.
const TicketCardSlot = ({ ticket, withAd, onOpen }) => (
	<>
		<TicketCard ticket={ticket} onOpen={onOpen} />
		{withAd && (
			<div className="tk-ad">
				<SponsoredAdCard index={0} />
			</div>
		)}
	</>
);

export default TicketsSection;
