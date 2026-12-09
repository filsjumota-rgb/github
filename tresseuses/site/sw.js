// Tresseuses du Cameroun — service worker (installation comme une application)
// Stratégie « réseau d'abord » : la version en ligne est toujours prioritaire,
// pour que les mises à jour du site apparaissent tout de suite. La copie gardée
// sur le téléphone ne sert que si la connexion est coupée.
// Seules les pages et fichiers du site sont gardés : jamais les données (Supabase).
// Il affiche aussi les notifications envoyées aux tresseuses (vues, WhatsApp, appels, bilan).
const CACHE = "tresseuses-v10";
const ESSENTIELS = ["./", "index.html", "style.css", "app.js", "i18n.js", "faq.js", "config.js", "logo.svg", "icon-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ESSENTIELS)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return; // Supabase, polices, CDN : pas touché
  e.respondWith(
    fetch(req)
      .then((rep) => {
        if (rep.ok) { const copie = rep.clone(); caches.open(CACHE).then((c) => c.put(req, copie)).catch(() => {}); }
        return rep;
      })
      .catch(() => caches.match(req, { ignoreSearch: req.mode === "navigate" })
        .then((r) => r || (req.mode === "navigate" ? caches.match("index.html") : undefined))
        .then((r) => r || Response.error())),
  );
});

// Notification reçue (envoyée par la fonction serveur « push ») : on l'affiche.
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "Tresseuses du Cameroun", {
    body: d.body || "",
    tag: d.tag || undefined,
    renotify: !!d.tag,
    icon: "icon-192.png",
    badge: "icon-192.png",
    data: { url: d.url || "/#espace" },
  }));
});

// Touche sur la notification : on ouvre l'espace tresseuse (ou on revient sur le site déjà ouvert).
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const cible = new URL((e.notification.data && e.notification.data.url) || "/#espace", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((fen) => {
    const deja = fen.find((c) => new URL(c.url).origin === self.location.origin);
    if (deja) return deja.navigate(cible).then((c) => (c || deja).focus()).catch(() => deja.focus());
    return self.clients.openWindow(cible);
  }));
});
