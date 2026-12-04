import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Plus, AlertTriangle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatINR } from "@/lib/shop";
import { bikeImageFor } from "@/lib/bikeImages";
import { AiPhotoButton } from "@/components/AiPhotoButton";
import { Bike, Package } from "lucide-react";

export const Route = createFileRoute("/_authenticated/stock")({
  component: Stock,
  head: () => ({ meta: [
    { title: "Stock | Ansh Honda" },
    { name: "description", content: "Manage bike and spare parts inventory and monitor low stock at Ansh Honda." },
    { property: "og:title", content: "Stock | Ansh Honda" },
    { property: "og:description", content: "Manage bike and spare parts inventory and monitor low stock at Ansh Honda." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

function Stock() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Stock Management</h1>
        <p className="text-sm text-muted-foreground">Bike and spare parts inventory</p>
      </div>
      <Tabs defaultValue="bikes">
        <TabsList>
          <TabsTrigger value="bikes">Bikes</TabsTrigger>
          <TabsTrigger value="spares">Spares</TabsTrigger>
        </TabsList>
        <TabsContent value="bikes"><BikeStock /></TabsContent>
        <TabsContent value="spares"><SpareStock /></TabsContent>
      </Tabs>
    </div>
  );
}

function BikeStock() {
  const [rows, setRows] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ model: "", variant: "", color: "", chassis_no: "", engine_no: "", price: "", cost_price: "", photo_url: "" });

  async function load() {
    const { data } = await supabase.from("bike_stock").select("*").order("created_at", { ascending: false });
    setRows(data ?? []);
  }
  useEffect(() => { void load(); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("bike_stock").insert({
      model: form.model, variant: form.variant, color: form.color,
      chassis_no: form.chassis_no || null, engine_no: form.engine_no || null,
      price: Number(form.price || 0), cost_price: Number(form.cost_price || 0),
      photo_url: form.photo_url || null,
    });
    if (error) return toast.error(error.message);
    toast.success("Bike added to stock");
    setOpen(false); setForm({ model: "", variant: "", color: "", chassis_no: "", engine_no: "", price: "", cost_price: "", photo_url: "" });
    void load();
  }


  async function remove(r: any) {
    if (!confirm(`Delete ${r.model} from stock?`)) return;
    const { count } = await supabase.from("bike_sales").select("id", { count: "exact", head: true }).eq("bike_id", r.id);
    if ((count ?? 0) > 0) return toast.error("This bike has a sales record — delete the invoice first");
    const { error } = await supabase.from("bike_stock").delete().eq("id", r.id);
    if (error) return toast.error(error.message);
    toast.success("Bike deleted");
    void load();
  }

  const available = rows.filter((r) => r.status === "available");
  const sold = rows.filter((r) => r.status === "sold");

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Available</p><p className="text-2xl font-bold">{available.length}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Sold</p><p className="text-2xl font-bold">{sold.length}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Stock Value</p><p className="text-2xl font-bold">{formatINR(available.reduce((a, b) => a + Number(b.price || 0), 0))}</p></CardContent></Card>
      </div>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between"><CardTitle className="text-base">Bike Inventory</CardTitle>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button size="sm"><Plus className="h-4 w-4" /> Add Bike</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add New Bike to Stock</DialogTitle></DialogHeader>
              <form onSubmit={submit} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Model *</Label><Input required value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} placeholder="Activa 6G" /></div>
                  <div><Label>Variant</Label><Input value={form.variant} onChange={(e) => setForm({ ...form, variant: e.target.value })} placeholder="Standard" /></div>
                  <div><Label>Color</Label><Input value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} /></div>
                  <div><Label>Sale Price *</Label><Input type="number" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
                  <div><Label>Chassis No</Label><Input value={form.chassis_no} onChange={(e) => setForm({ ...form, chassis_no: e.target.value })} /></div>
                  <div><Label>Engine No</Label><Input value={form.engine_no} onChange={(e) => setForm({ ...form, engine_no: e.target.value })} /></div>
                  <div className="col-span-2"><Label>Cost Price</Label><Input type="number" value={form.cost_price} onChange={(e) => setForm({ ...form, cost_price: e.target.value })} /></div>
                  <div className="col-span-2"><Label>Bike Photo URL (visible to customers)</Label><Input value={form.photo_url} onChange={(e) => setForm({ ...form, photo_url: e.target.value })} placeholder="https://..." /></div>

                </div>
                <Button type="submit" className="w-full">Save</Button>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          <div className="overflow-auto">
            <Table>
              <TableHeader><TableRow><TableHead className="w-20">Photo</TableHead><TableHead>Model</TableHead><TableHead>Color</TableHead><TableHead>Chassis</TableHead><TableHead className="text-right">Price</TableHead><TableHead>Status</TableHead><TableHead></TableHead></TableRow></TableHeader>
              <TableBody>
                {rows.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No bikes in stock</TableCell></TableRow>}
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>{(() => { const u = r.photo_url || bikeImageFor(r.model, r.variant); return u ? <img src={u} alt={r.model} loading="lazy" className="h-12 w-16 rounded border bg-card object-contain" /> : <div className="h-12 w-16 rounded border flex items-center justify-center"><Bike className="h-5 w-5 text-muted-foreground" /></div>; })()}</TableCell>
                    <TableCell className="font-medium">{r.model} <span className="text-xs text-muted-foreground">{r.variant}</span></TableCell>
                    <TableCell>{r.color || "—"}</TableCell>
                    <TableCell className="font-mono text-xs">{r.chassis_no || "—"}</TableCell>
                    <TableCell className="text-right">{formatINR(r.price)}</TableCell>
                    <TableCell><Badge variant={r.status === "available" ? "default" : "secondary"}>{r.status}</Badge></TableCell>
                    <TableCell><Button size="icon" variant="ghost" onClick={() => remove(r)}><Trash2 className="h-4 w-4 text-destructive" /></Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SpareStock() {
  const [rows, setRows] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const [form, setForm] = useState({ name: "", part_no: "", category: "", quantity: "", unit_price: "", cost_price: "", min_quantity: "5" });

  async function load() {
    const { data } = await supabase.from("spares_stock").select("*").order("name");
    setRows(data ?? []);
  }
  useEffect(() => { void load(); }, []);

  function startEdit(r: any) {
    setEdit(r);
    setForm({ name: r.name, part_no: r.part_no || "", category: r.category || "", quantity: String(r.quantity), unit_price: String(r.unit_price), cost_price: String(r.cost_price || 0), min_quantity: String(r.min_quantity || 5) });
    setOpen(true);
  }
  function startNew() {
    setEdit(null); setForm({ name: "", part_no: "", category: "", quantity: "", unit_price: "", cost_price: "", min_quantity: "5" }); setOpen(true);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      name: form.name, part_no: form.part_no || null, category: form.category || null,
      quantity: Number(form.quantity || 0), unit_price: Number(form.unit_price || 0),
      cost_price: Number(form.cost_price || 0), min_quantity: Number(form.min_quantity || 5),
    };
    const { error } = edit
      ? await supabase.from("spares_stock").update(payload).eq("id", edit.id)
      : await supabase.from("spares_stock").insert(payload);
    if (error) return toast.error(error.message);
    toast.success("Saved");
    setOpen(false); void load();
  }

  async function remove(r: any) {
    if (!confirm(`Delete ${r.name}?`)) return;
    const { error } = await supabase.from("spares_stock").delete().eq("id", r.id);
    if (error) return toast.error(error.message);
    toast.success("Spare part deleted");
    void load();
  }

  const totalValue = rows.reduce((a, r) => a + Number(r.quantity) * Number(r.unit_price), 0);
  const lowStock = rows.filter((r) => r.quantity <= r.min_quantity).length;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Total Items</p><p className="text-2xl font-bold">{rows.length}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Stock Value</p><p className="text-2xl font-bold">{formatINR(totalValue)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground flex items-center gap-1"><AlertTriangle className="h-3 w-3 text-warning" />Low Stock</p><p className="text-2xl font-bold">{lowStock}</p></CardContent></Card>
      </div>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Spare Parts</CardTitle>
          <Button size="sm" onClick={startNew}><Plus className="h-4 w-4" /> Add Spare</Button>
        </CardHeader>
        <CardContent>
          <div className="overflow-auto">
            <Table>
              <TableHeader><TableRow><TableHead className="w-20">Photo</TableHead><TableHead>Name</TableHead><TableHead>Part No</TableHead><TableHead className="text-right">Qty</TableHead><TableHead className="text-right">Price</TableHead><TableHead></TableHead></TableRow></TableHeader>
              <TableBody>
                {rows.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No spare parts found</TableCell></TableRow>}
                {rows.map((r) => (
                  <TableRow key={r.id} className={r.quantity <= r.min_quantity ? "bg-warning/10" : ""}>
                    <TableCell>{r.photo_url ? <img src={r.photo_url} alt={r.name} loading="lazy" className="h-12 w-16 rounded border bg-card object-contain" /> : <div className="h-12 w-16 rounded border flex items-center justify-center"><Package className="h-5 w-5 text-muted-foreground" /></div>}</TableCell>
                    <TableCell className="font-medium">{r.name}<div className="text-xs text-muted-foreground">{r.category}</div></TableCell>
                    <TableCell className="font-mono text-xs">{r.part_no || "—"}</TableCell>
                    <TableCell className="text-right">{r.quantity} {r.quantity <= r.min_quantity && <Badge variant="destructive" className="ml-1 text-[10px]">Low</Badge>}</TableCell>
                    <TableCell className="text-right">{formatINR(r.unit_price)}</TableCell>
                    <TableCell className="text-right whitespace-nowrap"><AiPhotoButton name={r.name} category={r.category} onSaved={async (url) => { const { error } = await supabase.from("spares_stock").update({ photo_url: url }).eq("id", r.id); if (error) throw error; void load(); }} /><Button size="sm" variant="ghost" onClick={() => startEdit(r)}>Edit</Button><Button size="icon" variant="ghost" onClick={() => remove(r)}><Trash2 className="h-4 w-4 text-destructive" /></Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{edit ? "Edit" : "New"} Spare Part</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2"><Label>Name *</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div><Label>Part No</Label><Input value={form.part_no} onChange={(e) => setForm({ ...form, part_no: e.target.value })} /></div>
              <div><Label>Category</Label><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Engine / Body / Electrical" /></div>
              <div><Label>Quantity *</Label><Input type="number" required value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></div>
              <div><Label>Min Qty (alert)</Label><Input type="number" value={form.min_quantity} onChange={(e) => setForm({ ...form, min_quantity: e.target.value })} /></div>
              <div><Label>Unit Price *</Label><Input type="number" required value={form.unit_price} onChange={(e) => setForm({ ...form, unit_price: e.target.value })} /></div>
              <div><Label>Cost Price</Label><Input type="number" value={form.cost_price} onChange={(e) => setForm({ ...form, cost_price: e.target.value })} /></div>
            </div>
            <Button type="submit" className="w-full">Save</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
