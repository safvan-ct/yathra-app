// Keeps the browser's "install this app" prompt (beforeinstallprompt), which fires once and
// early, so a component can offer "Install" later. Imported in main.jsx before render.
// shortcut: Chrome/Edge/Android only; iOS Safari has no prompt (Share → Add to Home Screen), so the promo just never shows there.
let deferred = null;
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());

if (typeof window !== "undefined") {
	window.addEventListener("beforeinstallprompt", (event) => {
		event.preventDefault(); // keep it for our own button instead of the browser's mini-bar
		deferred = event;
		notify();
	});
	window.addEventListener("appinstalled", () => {
		deferred = null;
		notify();
	});
}

export const subscribeInstall = (fn) => {
	listeners.add(fn);
	return () => listeners.delete(fn);
};

export const canInstall = () => deferred !== null;

// Shows the browser's install dialog; the prompt can be used only once either way.
export const promptInstall = async () => {
	if (!deferred) return;
	const event = deferred;
	deferred = null;
	notify();
	await event.prompt();
};
