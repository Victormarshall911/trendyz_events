import { en } from "@/i18n/en";

export function buildRestaurantJsonLd(siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: en.brand.fullName,
    url: siteUrl,
    logo: `${siteUrl}/images/logo.jpg`,
    image: `${siteUrl}/images/savour.jpeg`,
    telephone: en.brand.phoneDisplay,
    servesCuisine: ["Nigerian", "West African"],
    priceRange: "€€",
    acceptsReservations: "False",
    hasMenu: `${siteUrl}/menu`,
    address: {
      "@type": "PostalAddress",
      streetAddress: "Passatge Pico del Veleta 8",
      addressLocality: "Palma de Mallorca",
      addressRegion: "Illes Balears",
      postalCode: "07008",
      addressCountry: "ES",
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ],
        opens: "11:00",
        closes: "00:00",
      },
    ],
  };
}

