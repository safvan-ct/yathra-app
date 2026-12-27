import React, { useState, useEffect } from "react";
import { useStations } from "../hooks/useStations";
import { useBuses } from "../../buses/hooks/useBuses";

import BusContribution from "./forms/BusContribution";
import StationContribution from "./forms/StationContribution";
import RouteContribution from "./forms/RouteContribution";
import StopContribution from "./forms/StopContribution";
import TripContribution from "./forms/TripContribution";
import SuccessPopup from "./forms/SuccessPopup";
import SponsoredAdCard from "../../home/components/SponsoredAdCard";
import { whatsappLink } from "../../auth/support";
import "../../home/styles/ListCard.css";
import "../styles/ContributeSection.css";

const CONTRIBUTION_TYPES = [
	{ type: "bus", icon: "bi-bus-front", tone: "blue", title: "Bus", desc: "A bus name, number or type" },
	{ type: "station", icon: "bi-geo-alt", tone: "green", title: "Stop", desc: "A bus stand or stop that's missing" },
	{ type: "route", icon: "bi-signpost-2", tone: "purple", title: "Route", desc: "The way between two places" },
	{ type: "stop", icon: "bi-pin-map", tone: "orange", title: "Stop on a route", desc: "Add a stop along a route" },
	{ type: "trip", icon: "bi-clock", tone: "red", title: "Trip timing", desc: "When a bus leaves and arrives" },
];

const ContributeSection = () => {
	const [type, setType] = useState(null);
	const [popup, setPopup] = useState(null);

	useStations();
	const { getAllBuses } = useBuses();

	useEffect(() => {
		if (type === "stop" || type === "trip") {
			getAllBuses();
		}
	}, [type, getAllBuses]);

	const switchContribution = (selectedType) => {
		setType(selectedType);
		window.scrollTo({ top: 0, behavior: "smooth" });
	};

	const goBackToMenu = () => {
		setType(null);
	};

	const onSuccess = (contributionType) => {
		setPopup(contributionType);
	};

	const renderMenu = () => (
		<div className="contrib-menu section-fade active">
			<section className="list-card" aria-labelledby="contrib-add-title">
				<div className="list-card-head">
					<h2 id="contrib-add-title">What do you want to add?</h2>
				</div>
				<ul>
					{CONTRIBUTION_TYPES.map((item) => (
						<li key={item.type}>
							<button
								type="button"
								className="list-card-row contrib-row"
								onClick={() => switchContribution(item.type)}
							>
								<span className={`contrib-icon contrib-icon-${item.tone}`} aria-hidden="true">
									<i className={`bi ${item.icon}`}></i>
								</span>
								<span className="contrib-text">
									<span className="contrib-title">{item.title}</span>
									<span className="contrib-desc">{item.desc}</span>
								</span>
								<i className="bi bi-chevron-right list-card-chevron" aria-hidden="true"></i>
							</button>
						</li>
					))}
				</ul>
			</section>

			<a
				href={whatsappLink("Hi, I have a suggestion for Yathra: ")}
				target="_blank"
				rel="noopener noreferrer"
				className="contrib-whatsapp"
			>
				<span className="contrib-icon contrib-icon-whatsapp" aria-hidden="true">
					<i className="bi bi-whatsapp"></i>
				</span>
				<span className="contrib-text">
					<span className="contrib-title">Something else?</span>
					<span className="contrib-desc">Chat with us on WhatsApp</span>
				</span>
				<i className="bi bi-box-arrow-up-right" aria-hidden="true"></i>
			</a>

			<SponsoredAdCard index={1} />

			<section className="contrib-steps" aria-labelledby="contrib-steps-title">
				<h2 id="contrib-steps-title">How it works</h2>
				<ol>
					<li>
						<span className="contrib-step-num">1</span>
						<span>You send a suggestion</span>
					</li>
					<li>
						<span className="contrib-step-num">2</span>
						<span>Our team checks it</span>
					</li>
					<li>
						<span className="contrib-step-num">3</span>
						<span>It goes live and you earn points</span>
					</li>
				</ol>
			</section>
		</div>
	);

	const renderForm = () => {
		switch (type) {
			case "bus":
				return <BusContribution onSuccess={onSuccess} />;
			case "station":
				return (
					<StationContribution onSuccess={onSuccess} />
				);
			case "route":
				return (
					<RouteContribution onSuccess={onSuccess} />
				);
			case "stop":
				return <StopContribution onSuccess={onSuccess} />;
			case "trip":
				return <TripContribution onSuccess={onSuccess} />;
			default:
				return null;
		}
	};

	return (
		<div id="section-contribute" className="app-section active">
			{popup && (
				<SuccessPopup
					type={popup}
					onClose={() => {
						setPopup(null);
						goBackToMenu();
					}}
				/>
			)}

			<div className="contrib-page">
				{!type && (
					<header className="contrib-header">
						<h1>Contribute</h1>
						<p>Help other travellers find the right bus.</p>
					</header>
				)}

				{!type ? (
					renderMenu()
				) : (
					<div id="form-container" className="section-fade active">
						<button type="button" className="contrib-back" onClick={goBackToMenu}>
							<i className="bi bi-arrow-left" aria-hidden="true"></i>
							All suggestions
						</button>

						{renderForm()}
					</div>
				)}
			</div>
		</div>
	);
};

export default ContributeSection;
