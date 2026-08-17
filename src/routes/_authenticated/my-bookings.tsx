import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/my-bookings")({
  component: MyBookings,
  head: () => ({
    meta: [
      { title: "My Service Bookings | Ansh Honda" },
      { name: "description", content: "Apni bike ki service booking Ansh Honda Gorakhpur me online karein aur status dekhein." },
      { property: "og:title", content: "My Service Bookings | Ansh Honda" },
      { property: "og:description", content: "Bike service booking karein aur uska status track karein." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

const EMPTY = { customer_name: "", phone: "", bike_model: "", registration_no: "", preferred_date: "", complaints: "" };

type DayStatus = { day: string; booked: number; capacity: number; is_full: boolean };

const todayStr = () => new Date().toLocaleDateString("en-CA");

function MyBookings() {
  const [rows, setRows] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [today, setToday] = useState<DayStatus | null>(null);
  const [picked, setPicked] = useState<DayStatus | null>(null);

  async function dayStatus(d: string): Promise<DayStatus | null> {
    const { data } = await supabase.rpc("booking_day_status", { _date: d });
    const row = (data as DayStatus[] | null)?.[0];
    return row ?? null;
  }

  async function load() {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const { data } = await supabase
      .from("service_bookings")
      .select("*")
      .eq("user_id", u.user.id)
      .order("created_at", { ascending: false });
    setRows(data ?? []);
    setToday(await dayStatus(todayStr()));
  }
  useEffect(() => { void load(); }, []);

  useEffect(() => {
    if (!form.preferred_date) { setPicked(null); return; }
    void dayStatus(form.preferred_date).then(setPicked);
  }, [form.preferred_date]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return toast.error("Pehle login karein");
    const st = await dayStatus(form.preferred_date);
    if (st?.is_full) {
      setPicked(st);
      return toast.error("Us din ki booking full hai — koi aur date chunein");
    }
    const { error } = await supabase.from("service_bookings").insert({
      user_id: u.user.id,
      customer_name: form.customer_name,
      phone: form.phone,
      bike_model: form.bike_model,
      registration_no: form.registration_no || null,
      preferred_date: form.preferred_date,
      complaints: form.complaints || null,
    });
    if (error) return toast.error(error.message);
    toast.success("Booking ho gayi — showroom aapse contact karega");
    setOpen(false); setForm(EMPTY); void load();
  }

  async function cancel(r: any) {
    if (!confirm("Booking cancel karein?")) return;
    const { error } = await supabase.from("service_bookings").delete().eq("id", r.id);
    if (error) return toast.error(error.message);
    toast.success("Booking cancel ho gayi");
    void load();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Service Booking</h1>
          <p className="text-sm text-muted-foreground">Apni bike ki service yahan se book karein</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4" /> Nayi Booking</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Service Book Karein</DialogTitle></DialogHeader>
            <form onSubmit={submit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Aapka Naam *</Label><Input required value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} /></div>
                <div><Label>Phone *</Label><Input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                <div><Label>Bike Model *</Label><Input required value={form.bike_model} onChange={(e) => setForm({ ...form, bike_model: e.target.value })} placeholder="Activa 6G" /></div>
                <div><Label>Registration No</Label><Input value={form.registration_no} onChange={(e) => setForm({ ...form, registration_no: e.target.value })} /></div>
                <div className="col-span-2"><Label>Pasandida Date *</Label><Input type="date" required value={form.preferred_date} onChange={(e) => setForm({ ...form, preferred_date: e.target.value })} /></div>
              </div>
              {picked && (
                <p className={`text-xs ${picked.is_full ? "text-destructive" : "text-muted-foreground"}`}>
                  Us din {picked.booked}/{picked.capacity} booking ho chuki hai —{" "}
                  {picked.is_full ? "FULL hai, dusri date chunein" : `${picked.capacity - picked.booked} slot bache hain`}
                </p>
              )}
              <div><Label>Problem / Complaint</Label><Textarea value={form.complaints} onChange={(e) => setForm({ ...form, complaints: e.target.value })} /></div>
              <Button type="submit" className="w-full" disabled={picked?.is_full}>Booking Confirm Karein</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {today && (
        <Card>
          <CardContent className="flex items-center justify-between gap-3 flex-wrap py-4">
            <div>
              <p className="text-sm font-medium">Aaj ki bookings</p>
              <p className="text-xs text-muted-foreground">
                {today.booked} / {today.capacity} slot bhar chuke hain
              </p>
            </div>
            <Badge variant={today.is_full ? "destructive" : "secondary"}>
              {today.is_full ? "Aaj FULL hai" : `${today.capacity - today.booked} slot khaali`}
            </Badge>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base">Meri Bookings</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {rows.length === 0 && <p className="text-sm text-muted-foreground py-6 text-center">Abhi koi booking nahi hai</p>}
          {rows.map((r) => (
            <div key={r.id} className="flex items-start justify-between gap-3 border rounded-md p-3">
              <div className="min-w-0">
                <p className="font-medium">{r.bike_model} <span className="text-xs text-muted-foreground">{r.registration_no}</span></p>
                <p className="text-xs text-muted-foreground">Date: {new Date(r.preferred_date).toLocaleDateString("en-IN")}</p>
                {r.complaints && <p className="text-xs mt-1">{r.complaints}</p>}
                {r.staff_notes && <p className="text-xs mt-1 text-muted-foreground">Showroom: {r.staff_notes}</p>}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge variant={r.status === "pending" ? "secondary" : "default"}>{r.status}</Badge>
                {r.status === "pending" && (
                  <Button size="icon" variant="ghost" onClick={() => cancel(r)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
