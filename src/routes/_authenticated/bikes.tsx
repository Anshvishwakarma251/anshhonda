import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bike, Box, Images } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Bike3DDialog } from "@/components/Bike3DDialog";
import { BikeGalleryDialog } from "@/components/BikeGalleryDialog";
import { formatINR } from "@/lib/shop";
import { bikeImageFor } from "@/lib/bikeImages";
import type { ModelRow } from "@/components/ModelCatalogTab";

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
  const [models, setModels] = useState<ModelRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [view3d, setView3d] = useState<{ title: string; url: string | null; poster?: string | null } | null>(null);
  const [gallery, setGallery] = useState<{ title: string; photos: string[] } | null>(null);

  useEffect(() => {
    supabase.rpc("bike_catalog").then(({ data }) => {
      setRows((data as CatalogBike[]) ?? []);
      setLoading(false);
    });
    supabase
      .from("model_catalog")
      .select("*")
      .order("available", { ascending: false })
      .order("sort_order", { ascending: true })
      .then(({ data }) => {
        setModels(
          ((data ?? []) as ModelRow[]).map((m) => ({ ...m, colors: m.colors ?? [], photos: m.photos ?? [] })),
        );
      });
  }, []);

  const photosFor = (model: string, fallback: string | null | undefined) => {
    const m = models.find((x) => x.model.toLowerCase().trim() === model.toLowerCase().trim());
    const list = [...(m?.photos ?? [])];
    if (m?.photo_url) list.unshift(m.photo_url);
    if (fallback) list.unshift(fallback);
    return Array.from(new Set(list.filter(Boolean)));
  };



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
          const gPhotos = photosFor(b.model, photo);
          return (
          <Card key={b.id} className="overflow-hidden">
            <button
              type="button"
              className="aspect-[4/3] w-full bg-white flex items-center justify-center"
              onClick={() => gPhotos.length && setGallery({ title: b.model, photos: gPhotos })}
              aria-label={`${b.model} photos`}
            >
              {photo ? (
                <img src={photo} alt={`${b.model} ${b.variant ?? ""}`} loading="lazy" width={1024} height={768} className="h-full w-full object-contain p-2" />
              ) : (
                <Bike className="h-10 w-10 text-muted-foreground" />
              )}
            </button>
            <CardContent className="p-4 space-y-1">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold">{b.model}</p>
                <Badge variant="secondary">{b.color || "—"}</Badge>
              </div>
              <p className="text-xs text-muted-foreground">{b.variant || "Standard"}</p>
              <p className="text-lg font-bold text-primary">{formatINR(b.price)}</p>
              {gPhotos.length > 1 && (
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full mt-1"
                  onClick={() => setGallery({ title: b.model, photos: gPhotos })}
                >
                  <Images className="h-4 w-4 mr-1" /> Photos ({gPhotos.length})
                </Button>
              )}
              {(() => {
                const m3d = models.find(
                  (m) => m.model.toLowerCase().trim() === b.model.toLowerCase().trim(),
                )?.model_3d_url;
                return m3d ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full mt-1"
                    onClick={() => setView3d({ title: b.model, url: m3d, poster: photo })}
                  >
                    <Box className="h-4 w-4 mr-1" /> 3D View
                  </Button>
                ) : null;
              })()}
            </CardContent>
          </Card>
          );
        })}
      </div>

      <div className="pt-4 space-y-4">
        <div>
          <h2 className="text-xl font-bold">Saare Honda Models</h2>
          <p className="text-sm text-muted-foreground">
            Colour aur availability showroom se update hoti hai. Call: {SHOP.phone}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {models.map((m) => {
            const photo = m.photo_url || bikeImageFor(m.model, m.variant);
            const gPhotos = Array.from(
              new Set([photo, ...(m.photos ?? [])].filter(Boolean) as string[]),
            );
            return (
              <Card key={m.id} className={`overflow-hidden ${m.available ? "" : "opacity-70"}`}>
                <button
                  type="button"
                  className="aspect-[4/3] w-full bg-white relative block"
                  onClick={() => gPhotos.length && setGallery({ title: m.model, photos: gPhotos })}
                  aria-label={`${m.model} photos`}
                >
                  {photo ? (
                    <img
                      src={photo}
                      alt={m.model}
                      loading="lazy"
                      width={1024}
                      height={768}
                      className={`h-full w-full object-contain p-2 ${m.available ? "" : "grayscale"}`}
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center">
                      <Bike className="h-10 w-10 text-muted-foreground" />
                    </div>
                  )}
                  <Badge
                    variant={m.available ? "default" : "secondary"}
                    className="absolute top-2 right-2"
                  >
                    {m.available ? "Available" : "Unavailable"}
                  </Badge>
                </button>
                <CardContent className="p-4 space-y-2">
                  <p className="font-semibold">{m.model}</p>
                  <p className="text-xs text-muted-foreground">{m.variant || "Standard"}</p>
                  {m.colors?.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {m.colors.map((c) => (
                        <Badge key={c} variant="outline" className="text-xs font-normal">
                          {c}
                        </Badge>
                      ))}
                    </div>
                  )}
                  {gPhotos.length > 1 && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={() => setGallery({ title: m.model, photos: gPhotos })}
                    >
                      <Images className="h-4 w-4 mr-1" /> Photos ({gPhotos.length})
                    </Button>
                  )}
                  {m.model_3d_url && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={() => setView3d({ title: m.model, url: m.model_3d_url ?? null, poster: photo })}
                    >
                      <Box className="h-4 w-4 mr-1" /> 3D View
                    </Button>
                  )}
                  {m.price ? (
                    <p className="text-lg font-bold text-primary">{formatINR(m.price)}</p>
                  ) : (
                    <a href={`tel:${SHOP.phone}`} className="text-sm font-medium text-primary underline">
                      Price puchhein
                    </a>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      <Bike3DDialog
        open={!!view3d}
        onOpenChange={(v) => !v && setView3d(null)}
        title={view3d?.title ?? ""}
        url={view3d?.url ?? null}
        poster={view3d?.poster}
      />

      <BikeGalleryDialog
        open={!!gallery}
        onOpenChange={(v) => !v && setGallery(null)}
        title={gallery?.title ?? ""}
        photos={gallery?.photos ?? []}
      />
    </div>

  );
}
