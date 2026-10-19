import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Search, Phone, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/customers")({
  component: Customers,
  head: () => ({ meta: [
    { title: "Customers | Ansh Honda" },
    { name: "description", content: "Manage customer contact details and bike purchase records at Ansh Honda." },
    { property: "og:title", content: "Customers | Ansh Honda" },
    { property: "og:description", content: "Manage customer contact details and bike purchase records at Ansh Honda." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

function Customers() {
  const [rows, setRows] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "", notes: "" });
  const [loading, setLoading] = useState(false);

  async function load() {
    const { data, error } = await supabase.from("customers").select("*, bike_sales(invoice_no, bike_model, total, sold_at)").order("created_at", { ascending: false });
    if (error) return toast.error(error.message);
    setRows(data ?? []);
  }
  useEffect(() => { void load(); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.from("customers").insert({ ...form, created_by: (await supabase.auth.getUser()).data.user?.id });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Customer added");
    setOpen(false); setForm({ name: "", phone: "", email: "", address: "", notes: "" });
    void load();
  }

  async function remove(r: any) {
    if (r.bike_sales?.length) return toast.error("This customer has bike sales — delete those sales first");
    if (!confirm(`Delete customer "${r.name}"?`)) return;
    const { error } = await supabase.from("customers").delete().eq("id", r.id);
    if (error) return toast.error(error.message);
    toast.success("Customer deleted");
    void load();
  }

  const filtered = rows.filter((r) => !q || r.name?.toLowerCase().includes(q.toLowerCase()) || r.phone?.includes(q));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">Customers</h1>
          <p className="text-sm text-muted-foreground">All customer records</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4" /> New Customer</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add New Customer</DialogTitle></DialogHeader>
            <form onSubmit={submit} className="space-y-3">
              <div><Label>Name *</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div><Label>Phone *</Label><Input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div><Label>Address</Label><Textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
              <div><Label>Notes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
              <Button type="submit" disabled={loading} className="w-full">{loading ? "Saving..." : "Save"}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search by name or phone..." value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-auto">
            <Table>
              <TableHeader>
                <TableRow><TableHead>Name</TableHead><TableHead>Phone</TableHead><TableHead>Bike Purchased</TableHead><TableHead>Service details / notes</TableHead><TableHead>Address</TableHead><TableHead>Joined</TableHead><TableHead></TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No customers found</TableCell></TableRow>}
                {filtered.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.name}</TableCell>
                    <TableCell><a href={`tel:${r.phone}`} className="flex items-center gap-1 hover:text-primary"><Phone className="h-3 w-3" />{r.phone}</a></TableCell>
                    <TableCell className="text-sm">{r.bike_sales?.length ? r.bike_sales.map((b: any) => b.bike_model).join(", ") : <span className="text-muted-foreground">—</span>}</TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-xs"><span className="block max-w-xs whitespace-pre-wrap">{r.notes || "—"}</span></TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-xs truncate">{r.address || "—"}</TableCell>
                    <TableCell className="text-xs">{new Date(r.created_at).toLocaleDateString()}</TableCell>
                    <TableCell><Button size="sm" variant="ghost" onClick={() => remove(r)}><Trash2 className="h-4 w-4 text-destructive" /></Button></TableCell>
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
