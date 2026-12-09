import type { Metadata } from "next";
import Image from "next/image";
import { MapPin, Bed, Bath, Home } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Properties for Rent | RentLedger",
  description: "Find quality rental properties in Kenya. Browse available units and apply online.",
  openGraph: {
    title: "Properties for Rent | RentLedger",
    description: "Find quality rental properties in Kenya.",
    type: "website",
  },
};

// Mock data for public listings (would come from database in production)
const MOCK_LISTINGS = [
  {
    id: "1",
    title: "Modern Bedsitter",
    location: "Kitengela, Kajiado",
    price: 10000,
    bedrooms: 1,
    bathrooms: 1,
    area: "25 sqm",
    image: "/icons/icon-512.png",
    available: true,
  },
  {
    id: "2",
    title: "One Bedroom Apartment",
    location: "Kitengela, Kajiado",
    price: 12000,
    bedrooms: 1,
    bathrooms: 1,
    area: "35 sqm",
    image: "/icons/icon-512.png",
    available: true,
  },
  {
    id: "3",
    title: "Spacious Two Bedroom",
    location: "Athi River, Machakos",
    price: 18000,
    bedrooms: 2,
    bathrooms: 1,
    area: "55 sqm",
    image: "/icons/icon-512.png",
    available: false,
  },
];

export default function PublicListingsPage() {
  return (
    <div className="min-h-dvh bg-background">
      {/* Header */}
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2">
            <Image
              src="/icons/rentledger-logo.png"
              alt="RentLedger"
              width={32}
              height={32}
              className="h-8 w-8"
            />
            <span className="text-lg font-semibold text-brand-primary">RentLedger</span>
          </div>
          <a
            href="/login"
            className="rounded-md bg-brand-primary px-4 py-2 text-sm font-medium text-white hover:bg-brand-primary-dark"
          >
            Sign In
          </a>
        </div>
      </header>

      {/* Hero section */}
      <section className="bg-brand-primary py-16 text-white">
        <div className="mx-auto max-w-6xl px-4 text-center">
          <h1 className="text-3xl font-bold sm:text-4xl">Find Your Next Home</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-green-100">
            Browse quality rental properties in Kenya. Apply online and manage your rent seamlessly.
          </p>
        </div>
      </section>

      {/* Listings */}
      <main className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="mb-8 text-2xl font-bold">Available Properties</h2>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {MOCK_LISTINGS.map((listing) => (
            <Card key={listing.id} className="overflow-hidden">
              <div className="aspect-video bg-muted">
                <Image
                  src={listing.image}
                  alt={listing.title}
                  width={400}
                  height={225}
                  className="h-full w-full object-cover"
                />
              </div>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold">{listing.title}</h3>
                    <p className="flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4" />
                      {listing.location}
                    </p>
                  </div>
                  {listing.available ? (
                    <span className="rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-800">
                      Available
                    </span>
                  ) : (
                    <span className="rounded-full bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                      Occupied
                    </span>
                  )}
                </div>

                <div className="mt-4 flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Bed className="h-4 w-4" />
                    {listing.bedrooms} bed
                  </span>
                  <span className="flex items-center gap-1">
                    <Bath className="h-4 w-4" />
                    {listing.bathrooms} bath
                  </span>
                  <span className="flex items-center gap-1">
                    <Home className="h-4 w-4" />
                    {listing.area}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <div>
                    <span className="text-xl font-bold text-brand-primary">
                      KES {listing.price.toLocaleString()}
                    </span>
                    <span className="text-sm text-muted-foreground">/month</span>
                  </div>
                  {listing.available && (
                    <a
                      href="/login"
                      className="rounded-md bg-brand-primary px-4 py-2 text-sm font-medium text-white hover:bg-brand-primary-dark"
                    >
                      Apply
                    </a>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8 text-center text-sm text-muted-foreground">
          <p>© 2026 RentLedger. All rights reserved.</p>
          <p className="mt-2">
            Powered by{" "}
            <a href="https://jktechcode.com" className="text-brand-primary hover:underline">
              JK Tech Code
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
