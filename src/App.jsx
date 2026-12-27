import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { AuthProvider } from "./shared/context/AuthContext";
import { useAuth } from "./shared/context/useAuth";
import AdsProvider from "./shared/context/AdsProvider";
import Login from "./features/auth/pages/Login";
import Register from "./features/auth/pages/Register";
import ForgotPin from "./features/auth/pages/ForgotPin";
import ResetPin from "./features/auth/pages/ResetPin";
import Dashboard from "./pages/Dashboard";

const AUTH_PATHS = ["/login", "/register", "/forgot-pin", "/reset-pin"];
const AUTH_SCREENS = { login: "/login", register: "/register", forgotPin: "/forgot-pin", resetPin: "/reset-pin" };

// Where to go after login: an in-app path only (no "//host", no auth page), else Home.
const safeFrom = (value) => {
	if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return "/";
	const path = value.split(/[?#]/)[0];
	return AUTH_PATHS.includes(path) ? "/" : value;
};

const AppContent = () => {
	const { token, loading } = useAuth();
	const navigate = useNavigate();
	const location = useLocation();

	// navigateTo("login", "/contribute") opens Login and returns to /contribute after it.
	// Moving between auth pages keeps the page that asked for login.
	const navigateTo = (screen, from) => {
		const path = AUTH_SCREENS[screen];
		if (!path) {
			navigate("/");
			return;
		}
		const keep = from ?? (AUTH_PATHS.includes(location.pathname) ? location.state?.from : undefined);
		navigate(path, keep ? { state: { from: keep } } : undefined);
	};

	const afterLogin = safeFrom(location.state?.from);

	if (loading) {
		return (
			<div className="d-flex justify-content-center align-items-center vh-100 bg-light w-100">
				<div className="spinner-border text-primary" role="status">
					<span className="visually-hidden">Loading...</span>
				</div>
			</div>
		);
	}

	return (
		<Routes>
			{/* Dashboard sub-sections as routes */}
			<Route path="/" element={<Dashboard navigateTo={navigateTo} />} />
			<Route path="/home" element={<Dashboard navigateTo={navigateTo} />} />
			<Route path="/search" element={<Dashboard navigateTo={navigateTo} />} />
			<Route path="/find/bus" element={<Dashboard navigateTo={navigateTo} />} />
			<Route path="/find/stop" element={<Dashboard navigateTo={navigateTo} />} />
			<Route path="/buses" element={<Dashboard navigateTo={navigateTo} />} />
			<Route path="/buses/:busId/trips" element={<Dashboard navigateTo={navigateTo} />} />
			<Route path="/stops" element={<Dashboard navigateTo={navigateTo} />} />
			<Route path="/stops/:stopId/timings" element={<Dashboard navigateTo={navigateTo} />} />
			<Route path="/tickets" element={<Dashboard navigateTo={navigateTo} />} />
			<Route path="/tracking" element={<Dashboard navigateTo={navigateTo} />} />
			<Route path="/contribute" element={<Dashboard navigateTo={navigateTo} />} />
			<Route path="/history" element={<Dashboard navigateTo={navigateTo} />} />
			<Route path="/profile" element={<Dashboard navigateTo={navigateTo} />} />

			{/* Auth Screens */}
			<Route
				path="/login"
				element={
					token ? (
						<Navigate to={afterLogin} replace />
					) : (
						<div className="auth-container">
							<Login navigateTo={navigateTo} />
						</div>
					)
				}
			/>
			<Route
				path="/register"
				element={
					token ? (
						<Navigate to={afterLogin} replace />
					) : (
						<div className="auth-container">
							<Register navigateTo={navigateTo} />
						</div>
					)
				}
			/>
			<Route
				path="/forgot-pin"
				element={
					token ? (
						<Navigate to={afterLogin} replace />
					) : (
						<div className="auth-container">
							<ForgotPin navigateTo={navigateTo} />
						</div>
					)
				}
			/>
			<Route
				path="/reset-pin"
				element={
					token ? (
						<Navigate to={afterLogin} replace />
					) : (
						<div className="auth-container">
							<ResetPin navigateTo={navigateTo} />
						</div>
					)
				}
			/>

			{/* Catch-all redirect */}
			<Route path="*" element={<Navigate to="/" replace />} />
		</Routes>
	);
};

const App = () => {
	return (
		<AuthProvider>
			<Router>
				<AdsProvider>
					<AppContent />
				</AdsProvider>
			</Router>
		</AuthProvider>
	);
};

export default App;
