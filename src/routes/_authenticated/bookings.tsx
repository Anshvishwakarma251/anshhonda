import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Check, Trash2, X } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/bookings")({
  component: BookingsPage,
  head: () => ({
    meta: [
      { title: "Service Bookings | Ansh Honda Staff" },
      { name: "description", content: "Customers ki online service bookings dekhein aur manage karein — sirf owner aur staff ke liye." },
      { property: "og:title", content: "Service Bookings | Ansh Honda Staff" },
      { property: "og:description", content: "Online service bookings manage karein." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

const STATUSES = ["pending", "confirmed", "completed", "cancelled"];

function BookingsPage() {
  const [rows, setRows] = useState<any[]>([]);

  async function load() {
    const { data } = await supabase.from("service_bookings").select("*").order("preferred_date", { ascending: true });
    setRows(data ?? []);
  }
  useEffect(() => { void load(); }, []);

  async function setStatus(r: any, status: string) {
    const { error } = await supabase.from("service_bookings").update({ status }).eq("id", r.id);
    if (error) return toast.error(error.message);
    toast.success(`Booking ${status}`);
    void load();
  }

  async function saveNote(r: any, staff_notes: string) {
    const { error } = await supabase.from("service_bookings").update({ staff_notes }).eq("id", r.id);
    if (error) return toast.error(error.message);
    toast.success("Note save ho gaya");
    void load();
  }

  async function remove(r: any) {
    if (!confirm("Booking delete karein?")) return;
    const { error } = await supabase.from("service_bookings").delete().eq("id", r.id);
    if (error) return toast.error(error.message);
    toast.success("Delete ho gayi");
    void load();
  }

  const pending = rows.filter((r) => r.status === "pending");

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Service Bookings</h1>
        <p className="text-sm text-muted-foreground">Customers ki online booking requests ({pending.length} pending)</p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Saari Bookings</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead><TableHead>Customer</TableHead><TableHead>Bike</TableHead>
                  <TableHead>Complaint</TableHead><TableHead>Note</TableHead><TableHead>Status</TableHead><TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">Koi booking nahi</TableCell></TableRow>}
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="text-xs">{new Date(r.preferred_date).toLocaleDateString("en-IN")}</TableCell>
                    <TableCell>{r.customer_name}<div className="text-xs text-muted-foreground">{r.phone}</div></TableCell>
                    <TableCell>{r.bike_model}<div className="text-xs text-muted-foreground">{r.registration_no}</div></TableCell>
                    <TableCell className="text-xs max-w-[180px]">{r.complaints || "—"}</TableCell>
                    <TableCell>
                      <Input
                        className="h-8 text-xs w-40"
                        defaultValue={r.staff_notes ?? ""}
                        placeholder="Note..."
                        onBlur={(e) => e.target.value !== (r.staff_notes ?? "") && saveNote(r, e.target.value)}
                      />
                    </TableCell>
                    <TableCell>
                      <select
                        className="h-8 rounded-md border bg-background px-2 text-xs"
                        value={r.status}
                        onChange={(e) => setStatus(r, e.target.value)}
                      >
                        {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {r.status === "pending" && (
                        <>
                          <Button size="icon" variant="ghost" onClick={() => setStatus(r, "confirmed")}><Check className="h-4 w-4 text-primary" /></Button>
                          <Button size="icon" variant="ghost" onClick={() => setStatus(r, "cancelled")}><X className="h-4 w-4" /></Button>
                        </>
                      )}
                      <Button size="icon" variant="ghost" onClick={() => remove(r)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <div className="sr-only"><Badge>bookings</Badge></div>
    </div>
  );
}
