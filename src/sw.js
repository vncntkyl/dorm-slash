import { precacheAndRoute } from "workbox-precaching"

precacheAndRoute(self.__WB_MANIFEST)

console.log("DORM SPLIT v1")
// self.addEventListener("push", (event) => {
//   console.log("🔥 RAW PUSH EVENT RECEIVED", event)

//   if (event.data) {
//     console.log("🔥 RAW PUSH DATA:", event.data.text())
//   }
// })
self.addEventListener("notificationclick", (event) => {
  event.notification.close()

  if (event.action === "dismiss") return

  event.waitUntil(
    (async () => {
      const target = new URL(
        event.notification.data?.url ?? "/",
        self.location.origin
      )

      if (target.origin !== self.location.origin) return

      const clients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      })

      // First, focus a tab already at the destination.
      const existingTarget = clients.find(
        (client) => client.url === target.href
      )

      if (existingTarget) {
        return existingTarget.focus()
      }

      // Otherwise, navigate an existing tab belonging to this app.
      const appClient = clients.find((client) => {
        return new URL(client.url).origin === self.location.origin
      })

      if (appClient && "navigate" in appClient) {
        await appClient.navigate(target.href)
        return appClient.focus()
      }

      return self.clients.openWindow(target.href)
    })()
  )
})

// Use the Firebase SDK version matching your installed Firebase major version.
importScripts(
  "https://www.gstatic.com/firebasejs/13.0.0/firebase-app-compat.js"
)
importScripts(
  "https://www.gstatic.com/firebasejs/13.0.0/firebase-messaging-compat.js"
)

try {
  firebase.initializeApp({
    apiKey: "AIzaSyCOtRE-jcezwQmVoelQ1fySrmRA-c2EVKY",
    authDomain: "dorm-split-5ec26.firebaseapp.com",
    projectId: "dorm-split-5ec26",
    storageBucket: "dorm-split-5ec26.firebasestorage.app",
    messagingSenderId: "250150105448",
    appId: "1:250150105448:web:3c402be154860938a9e6dd",
  })

  const messaging = firebase.messaging()

  messaging.onBackgroundMessage((payload) => {
    console.log("[firebase-messaging-sw] Background message:", payload)
    console.log("[FCM] Notification:", payload.notification)
    console.log("[FCM] Data:", payload.data)

    if (payload.notification) return

    const data = payload.data || {}

    return self.registration.showNotification(data.title || "Dorm Split", {
      body: data.body || "You have a new notification.",
      icon: "/favicon.ico",
      badge: "/pwa-192.png",
      data: { url: data.url || "/" },
    })
  })
} catch (error) {
  console.error("[firebase-messaging-sw] Initialization failed:", error)
}

self.addEventListener("install", () => {
  self.skipWaiting()
})

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim())
})
