const version = new URL(self.location.href).searchParams.get("v") || "1";
const cacheName = `yathra-app-${version}-shell-v3`;
const appShell = [
	"/manifest.webmanifest",
	"/favicon.svg",
	"/favicon.ico",
	"/pwa-icon.svg",
	"/icons/yathra-192.png",
	"/icons/yathra-512.png",
	"/icons/yathra-maskable-512.png",
	"/icons/apple-touch-icon.png",
];

const isAppShell = async (response) => {
	const contentType = response?.headers.get("content-type")?.toLowerCase() || "";
	if (!response?.ok || !contentType.includes("text/html")) {
		return false;
	}

	const html = await response.clone().text();
	return (
		/<div\b[^>]*\bid=["']root["']/i.test(html) &&
		!/checking\s+your\s+browser/i.test(html)
	);
};

const getCachedAppShell = async () => {
	const cacheNames = await caches.keys();
	for (const name of cacheNames) {
		if (!name.startsWith("yathra-app-")) continue;
		const cache = await caches.open(name);
		const response = await cache.match("/");
		if (await isAppShell(response)) return { cache, response };
	}
	return null;
};

self.addEventListener("install", (event) => {
	event.waitUntil(
		(async () => {
			const networkResponse = await fetch("/", { cache: "no-cache" });
			const networkShellIsValid = await isAppShell(networkResponse);
			const cachedShell = networkShellIsValid ? null : await getCachedAppShell();
			if (!networkShellIsValid && !cachedShell) {
				throw new Error("Could not find a valid Yathra app shell to cache.");
			}

			const cache = await caches.open(cacheName);
			if (networkShellIsValid) {
				const html = await networkResponse.clone().text();
				const assetUrls = Array.from(
					html.matchAll(/(?:src|href)="([^"]+\.(?:js|css)(?:\?[^"]*)?)"/g),
					(match) => new URL(match[1], self.location.origin),
				)
					.filter((url) => url.origin === self.location.origin)
					.map((url) => url.href);
				await cache.put("/", networkResponse);

				for (const assetUrl of [...appShell, ...assetUrls]) {
					const assetResponse = await fetch(assetUrl, { cache: "no-cache" });
					const contentType = assetResponse.headers.get("content-type") || "";
					if (!assetResponse.ok || contentType.includes("text/html")) {
						throw new Error(`Could not precache app asset: ${assetUrl}`);
					}
					await cache.put(assetUrl, assetResponse);
				}
			} else {
				await cache.put("/", cachedShell.response);
				for (const request of await cachedShell.cache.keys()) {
					if (new URL(request.url).pathname === "/") continue;
					const response = await cachedShell.cache.match(request);
					if (response) await cache.put(request, response);
				}
			}

			await self.skipWaiting();
		})(),
	);
});

self.addEventListener("activate", (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((cacheNames) =>
				Promise.all(
					cacheNames
						.filter(
							(name) => name.startsWith("yathra-app-") && name !== cacheName,
						)
						.map((name) => caches.delete(name)),
				),
			)
			.then(() => self.clients.claim()),
	);
});

self.addEventListener("fetch", (event) => {
	const request = event.request;
	const url = new URL(request.url);
	if (
		request.method !== "GET" ||
		url.origin !== self.location.origin ||
		url.pathname.startsWith("/api/")
	) {
		return;
	}

	if (request.mode === "navigate") {
		event.respondWith(
			(async () => {
				const cache = await caches.open(cacheName);
				try {
					const response = await fetch(request, { cache: "no-cache" });
					if (await isAppShell(response)) {
						await cache.put("/", response.clone());
						return response;
					}
				} catch {
					const cachedResponse = await cache.match("/");
					if (cachedResponse) return cachedResponse;
					return Response.error();
				}

				const cachedResponse = await cache.match("/");
				return cachedResponse || Response.error();
			})(),
		);
		return;
	}

	event.respondWith(
		(async () => {
			const cache = await caches.open(cacheName);
			const cachedResponse = await cache.match(request, { ignoreVary: true });
			if (cachedResponse) return cachedResponse;

			const response = await fetch(request);
			const contentType = response.headers.get("content-type") || "";
			if (
				response.ok &&
				response.type === "basic" &&
				!contentType.includes("text/html")
			) {
				await cache.put(request, response.clone());
			}
			return response;
		})(),
	);
});
