const version = new URL(self.location.href).searchParams.get("v") || "1";
const cacheName = `yathra-app-${version}`;
const appShell = [
	"/manifest.webmanifest",
	"/pwa-icon.svg",
	"/icons/yathra-192.png",
	"/icons/yathra-512.png",
	"/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
	event.waitUntil(
		(async () => {
			const response = await fetch("/", { cache: "no-cache" });
			if (!response.ok) throw new Error("Could not precache the app shell.");
			const html = await response.clone().text();
			const assetUrls = Array.from(
				html.matchAll(/(?:src|href)="([^"]+\.(?:js|css)(?:\?[^"]*)?)"/g),
				(match) => new URL(match[1], self.location.origin).href,
			);
			const cache = await caches.open(cacheName);
			await cache.put("/", response);
			await cache.addAll([...appShell, ...assetUrls]);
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
				try {
					const response = await fetch(request, { cache: "no-cache" });
					if (response.ok) {
						const cache = await caches.open(cacheName);
						await cache.put("/", response.clone());
					}
					return response;
				} catch {
					return (await caches.match("/")) || Response.error();
				}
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
			if (response.ok && response.type === "basic") {
				await cache.put(request, response.clone());
			}
			return response;
		})(),
	);
});
