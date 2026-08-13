import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bike } from "lucide-react";
import { formatINR } from "@/lib/shop";
import { bikeImageFor, HONDA_MODELS } from "@/lib/bikeImages";
import { SHOP } from "@/lib/shop";


export const Route = createFileRoute("/_authenticated/bikes")({
  component: BikesPage,
  head: () => ({
    meta: [
      { title: "Available Bikes & Prices | Ansh Honda" },
      { name: "description", content: "Ansh Honda Gorakhpur me available Honda bikes ki photo aur latest price dekhein." },
      { property: "og:title", content: "Available Bikes & Prices | Ansh Honda" },
      { property: "og:description", content: "Ansh Honda showroom me available bikes, photos aur prices." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

type CatalogBike = {
  id: string;
  model: string;
  variant: string | null;
  color: string | null;
  price: number;
  status: string;
  photo_url: string | null;
};

function BikesPage() {
  const [rows, setRows] = useState<CatalogBike[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.rpc("bike_catalog").then(({ data }) => {
      setRows((data as CatalogBike[]) ?? []);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Available Bikes</h1>
        <p className="text-sm text-muted-foreground">Showroom me abhi available bikes aur unka price</p>
      </div>

      {loading && <p className="text-sm text-muted-foreground">Load ho raha hai...</p>}
      {!loading && rows.length === 0 && (
        <Card><CardContent className="p-8 text-center text-muted-foreground">Abhi koi bike available nahi hai</CardContent></Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((b) => {
          const photo = b.photo_url || bikeImageFor(b.model, b.variant);
          return (
          <Card key={b.id} className="overflow-hidden">
            <div className="aspect-[4/3] bg-white flex items-center justify-center">
              {photo ? (
                <img src={photo} alt={`${b.model} ${b.variant ?? ""}`} loading="lazy" width={1024} height={768} className="h-full w-full object-contain p-2" />
              ) : (
                <Bike className="h-10 w-10 text-muted-foreground" />
              )}
            </div>
            <CardContent className="p-4 space-y-1">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold">{b.model}</p>
                <Badge variant="secondary">{b.color || "—"}</Badge>
              </div>
              <p className="text-xs text-muted-foreground">{b.variant || "Standard"}</p>
              <p className="text-lg font-bold text-primary">{formatINR(b.price)}</p>
            </CardContent>
          </Card>
          );
        })}
      </div>

      <div className="pt-4 space-y-4">
        <div>
          <h2 className="text-xl font-bold">Saare Honda Models</h2>
          <p className="text-sm text-muted-foreground">
            Ye sabhi models hum deal karte hain. Price aur availability ke liye call karein: {SHOP.phone}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {HONDA_MODELS.map((m) => (
            <Card key={m.model} className="overflow-hidden">
              <div className="aspect-[4/3] bg-white">
                <img src={m.url} alt={m.model} loading="lazy" width={1024} height={768} className="h-full w-full object-contain p-2" />
              </div>
              <CardContent className="p-4 space-y-1">
                <p className="font-semibold">{m.model}</p>
                <p className="text-xs text-muted-foreground">{m.variant}</p>
                <a href={`tel:${SHOP.phone}`} className="text-sm font-medium text-primary underline">
                  Price puchhein
                </a>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>

  );
}
