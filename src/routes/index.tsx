import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Ansh Honda | Showroom Manager" },
    { name: "description", content: "Ansh Honda showroom management, bike prices, and service bookings in Gorakhpur." },
    { property: "og:title", content: "Ansh Honda | Showroom Manager" },
    { property: "og:description", content: "Ansh Honda showroom management, bike prices, and service bookings in Gorakhpur." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
});
