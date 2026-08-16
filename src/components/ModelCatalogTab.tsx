import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Trash2, Loader2, Save } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { bikeImageFor } from "@/lib/bikeImages";

const PHOTO_SIDES = [
  "Front",
  "Right",
  "Left",
  "Back",
  "Top",
  "Seat",
  "Meter",
  "Engine",
  "Headlight",
  "Wheel",
] as const;

const padPhotos = (photos: string[] | null | undefined) => {
  const arr = [...(photos ?? [])];
  while (arr.length < PHOTO_SIDES.length) arr.push("");
  return arr.slice(0, PHOTO_SIDES.length);
};

const setPhotoAt = (photos: string[] | null | undefined, idx: number, value: string) => {
  const extra = (photos ?? []).slice(PHOTO_SIDES.length);
  const base = padPhotos(photos);
  base[idx] = value.trim();
  return [...base, ...extra];
};


export type ModelRow = {
  id: string;
  model: string;
  variant: string | null;
  colors: string[];
  price: number | null;
  available: boolean;
  photo_url: string | null;
  photos?: string[] | null;
  model_3d_url?: string | null;
  sort_order: number;
};

export function ModelCatalogTab() {
  const [rows, setRows] = useState<ModelRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [newModel, setNewModel] = useState({ model: "", variant: "", colors: "", price: "" });

  const load = async () => {
    const { data, error } = await supabase
      .from("model_catalog")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) toast.error(error.message);
    setRows(((data ?? []) as ModelRow[]).map((r) => ({ ...r, colors: r.colors ?? [], photos: r.photos ?? [] })));
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const patch = (id: string, changes: Partial<ModelRow>) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...changes } : r)));

  const save = async (row: ModelRow) => {
    setSavingId(row.id);
    const { error } = await supabase
      .from("model_catalog")
      .update({
        model: row.model,
        variant: row.variant,
        colors: row.colors,
        price: row.price,
        available: row.available,
        photo_url: row.photo_url,
        photos: row.photos ?? [],
        model_3d_url: row.model_3d_url ?? null,
      } as any)
      .eq("id", row.id);
    setSavingId(null);
    if (error) toast.error(error.message);
    else toast.success("Save ho gaya");
  };

  const toggle = async (row: ModelRow, available: boolean) => {
    patch(row.id, { available });
    const { error } = await supabase.from("model_catalog").update({ available }).eq("id", row.id);
    if (error) {
      toast.error(error.message);
      patch(row.id, { available: !available });
    }
  };

  const remove = async (row: ModelRow) => {
    if (!confirm(`${row.model} hata dein?`)) return;
    const { error } = await supabase.from("model_catalog").delete().eq("id", row.id);
    if (error) return toast.error(error.message);
    setRows((prev) => prev.filter((r) => r.id !== row.id));
    toast.success("Model hata diya");
  };

  const add = async () => {
    if (!newModel.model.trim()) return toast.error("Model name daalein");
    const { data, error } = await supabase
      .from("model_catalog")
      .insert({
        model: newModel.model.trim(),
        variant: newModel.variant.trim() || null,
        colors: newModel.colors
          .split(",")
          .map((c) => c.trim())
          .filter(Boolean),
        price: newModel.price ? Number(newModel.price) : null,
        sort_order: (rows.at(-1)?.sort_order ?? 0) + 1,
      })
      .select()
      .single();
    if (error) return toast.error(error.message);
    setRows((prev) => [...prev, { ...(data as ModelRow), colors: (data as ModelRow).colors ?? [] }]);
    setNewModel({ model: "", variant: "", colors: "", price: "" });
    toast.success("Model add ho gaya");
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Naya model add karein</CardTitle>
          <CardDescription>Model, variant, colours (comma se alag) aur price</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-5">
          <Input
            placeholder="Model"
            value={newModel.model}
            onChange={(e) => setNewModel({ ...newModel, model: e.target.value })}
          />
          <Input
            placeholder="Variant"
            value={newModel.variant}
            onChange={(e) => setNewModel({ ...newModel, variant: e.target.value })}
          />
          <Input
            placeholder="Colours: Black, Red"
            className="sm:col-span-2"
            value={newModel.colors}
            onChange={(e) => setNewModel({ ...newModel, colors: e.target.value })}
          />
          <div className="flex gap-2">
            <Input
              placeholder="Price"
              type="number"
              value={newModel.price}
              onChange={(e) => setNewModel({ ...newModel, price: e.target.value })}
            />
            <Button onClick={add} size="icon" aria-label="Add model">
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {loading && <p className="text-sm text-muted-foreground">Load ho raha hai...</p>}

      <div className="grid gap-3">
        {rows.map((row) => {
          const photo = row.photo_url || bikeImageFor(row.model, row.variant);
          return (
            <Card key={row.id}>
              <CardContent className="p-4 grid gap-3 sm:grid-cols-[80px_1fr] items-start">
                <div className="h-16 w-20 bg-white rounded border flex items-center justify-center overflow-hidden">
                  {photo ? (
                    <img src={photo} alt={row.model} className="h-full w-full object-contain" loading="lazy" />
                  ) : (
                    <span className="text-xs text-muted-foreground">No photo</span>
                  )}
                </div>
                <div className="grid gap-3">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Model</Label>
                      <Input value={row.model} onChange={(e) => patch(row.id, { model: e.target.value })} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Variant</Label>
                      <Input
                        value={row.variant ?? ""}
                        onChange={(e) => patch(row.id, { variant: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Price (₹)</Label>
                      <Input
                        type="number"
                        value={row.price ?? ""}
                        onChange={(e) =>
                          patch(row.id, { price: e.target.value === "" ? null : Number(e.target.value) })
                        }
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Colours (comma se alag)</Label>
                    <Input
                      value={row.colors.join(", ")}
                      onChange={(e) =>
                        patch(row.id, {
                          colors: e.target.value
                            .split(",")
                            .map((c) => c.trim())
                            .filter(Boolean),
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Photo URL (optional)</Label>
                    <Input
                      value={row.photo_url ?? ""}
                      placeholder="https://..."
                      onChange={(e) => patch(row.id, { photo_url: e.target.value || null })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs">Alag-alag side ke photos</Label>
                    <Tabs defaultValue="0">
                      <TabsList className="flex flex-wrap h-auto">
                        {PHOTO_SIDES.map((s, idx) => (
                          <TabsTrigger key={s} value={String(idx)} className="text-xs">
                            {s}
                            {(row.photos ?? [])[idx] ? " ✓" : ""}
                          </TabsTrigger>
                        ))}
                        <TabsTrigger value="extra" className="text-xs">
                          Extra
                        </TabsTrigger>
                      </TabsList>

                      {PHOTO_SIDES.map((s, idx) => (
                        <TabsContent key={s} value={String(idx)} className="space-y-2">
                          <Input
                            placeholder={`${s} photo URL`}
                            value={(row.photos ?? [])[idx] ?? ""}
                            onChange={(e) => patch(row.id, { photos: setPhotoAt(row.photos, idx, e.target.value) })}
                          />
                          <div className="h-24 w-32 rounded border bg-white overflow-hidden flex items-center justify-center">
                            {(row.photos ?? [])[idx] ? (
                              <img
                                src={(row.photos ?? [])[idx]}
                                alt={`${row.model} ${s}`}
                                className="h-full w-full object-contain"
                                loading="lazy"
                              />
                            ) : (
                              <span className="text-[10px] text-muted-foreground">No photo</span>
                            )}
                          </div>
                        </TabsContent>
                      ))}

                      <TabsContent value="extra" className="space-y-2">
                        <Textarea
                          rows={3}
                          placeholder={"https://.../extra1.jpg\nhttps://.../extra2.jpg"}
                          value={(row.photos ?? []).slice(PHOTO_SIDES.length).join("\n")}
                          onChange={(e) =>
                            patch(row.id, {
                              photos: [
                                ...padPhotos(row.photos),
                                ...e.target.value.split("\n").map((p) => p.trim()).filter(Boolean),
                              ],
                            })
                          }
                        />
                        <div className="flex gap-2 overflow-x-auto">
                          {(row.photos ?? []).slice(PHOTO_SIDES.length).map((p, i2) => (
                            <div key={p + i2} className="h-12 w-16 shrink-0 rounded border bg-white overflow-hidden">
                              <img src={p} alt="" className="h-full w-full object-contain" loading="lazy" />
                            </div>
                          ))}
                        </div>
                      </TabsContent>
                    </Tabs>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">3D Model URL (.glb / .gltf)</Label>
                    <Input
                      value={row.model_3d_url ?? ""}
                      placeholder="https://.../bike.glb"
                      onChange={(e) => patch(row.id, { model_3d_url: e.target.value || null })}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2">
                      <Switch checked={row.available} onCheckedChange={(v) => toggle(row, v)} />
                      <Badge variant={row.available ? "default" : "secondary"}>
                        {row.available ? "Available" : "Unavailable"}
                      </Badge>
                    </div>
                    <Button size="sm" onClick={() => save(row)} disabled={savingId === row.id}>
                      {savingId === row.id ? (
                        <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4 mr-1" />
                      )}
                      Save
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => remove(row)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
