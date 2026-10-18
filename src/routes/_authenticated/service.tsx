import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, Plus, Printer, X, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { downloadInvoicePdf } from "@/lib/downloadInvoicePdf";
import { printNode } from "@/lib/printInvoice";
import { formatINR, genInvoiceNo } from "@/lib/shop";
import { Invoice, type InvoiceData } from "@/components/Invoice";
import { useShopSettings } from "@/hooks/useShopSettings";

export const Route = createFileRoute("/_authenticated/service")({
  component: ServicePage,
  head: () => ({ meta: [
    { title: "Service Billing | Ansh Honda" },
    { name: "description", content: "Create service invoices and review bike service history at Ansh Honda." },
    { property: "og:title", content: "Service Billing | Ansh Honda" },
    { property: "og:description", content: "Create service invoices and review bike service history at Ansh Honda." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

type PartLine = { name: string; qty: number; rate: number };

function ServicePage() {
  const [rows, setRows] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [printData, setPrintData] = useState<InvoiceData | null>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const { shop } = useShopSettings();
  const [form, setForm] = useState({
    customer_name: "", customer_phone: "", bike_model: "", registration_no: "", km_reading: "",
    service_type: "General Service", complaints: "", work_done: "", labor_cost: "0", gst_percent: "18",
  });
  const [parts, setParts] = useState<PartLine[]>([]);

  async function load() {
    const { data } = await supabase.from("services").select("*").order("service_date", { ascending: false });
    setRows(data ?? []);
  }
  useEffect(() => { void load(); }, []);

  function addPart() { setParts([...parts, { name: "", qty: 1, rate: 0 }]); }
  function updatePart(i: number, k: keyof PartLine, v: any) {
    const c = [...parts]; (c[i] as any)[k] = k === "name" ? v : Number(v); setParts(c);
  }
  function removePart(i: number) { setParts(parts.filter((_, x) => x !== i)); }

  const partsCost = parts.reduce((a, p) => a + p.qty * p.rate, 0);
  const subtotal = partsCost + Number(form.labor_cost || 0);
  const tax = +(subtotal * Number(form.gst_percent || 0) / 100).toFixed(2);
  const total = subtotal + tax;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const invoice_no = genInvoiceNo("SRV");

    // Find or create customer
    let customer_id: string | null = null;
    if (form.customer_phone) {
      const { data: existing } = await supabase.from("customers").select("id").eq("phone", form.customer_phone).maybeSingle();
      if (existing) customer_id = existing.id;
      else {
        const { data } = await supabase.from("customers").insert({
          name: form.customer_name, phone: form.customer_phone,
          created_by: (await supabase.auth.getUser()).data.user?.id,
        }).select().single();
        customer_id = data?.id ?? null;
      }
    }

    const { data: srv, error } = await supabase.from("services").insert({
      invoice_no, customer_id, customer_name: form.customer_name, customer_phone: form.customer_phone,
      bike_model: form.bike_model, registration_no: form.registration_no,
      km_reading: form.km_reading ? Number(form.km_reading) : null,
      service_type: form.service_type, complaints: form.complaints, work_done: form.work_done,
      parts_used: parts, labor_cost: Number(form.labor_cost || 0), parts_cost: partsCost, total,
      created_by: (await supabase.auth.getUser()).data.user?.id,
    }).select().single();
    if (error) return toast.error(error.message);
    toast.success("Service bill ready");

    setPrintData({
      title: "Service Invoice",
      invoiceNo: invoice_no, date: srv.service_date,
      customer: { name: form.customer_name, phone: form.customer_phone },
      bike: { model: form.bike_model, reg: form.registration_no },
      items: [
        ...parts.map((p) => ({ name: p.name, qty: p.qty, rate: p.rate, amount: p.qty * p.rate })),
        ...(Number(form.labor_cost) > 0 ? [{ name: `Labor — ${form.service_type}${form.work_done ? ": " + form.work_done : ""}`, qty: 1, rate: Number(form.labor_cost), amount: Number(form.labor_cost) }] : []),
      ],
      subtotal, tax, total,
      notes: `GST @ ${form.gst_percent}%${form.complaints ? " | Complaints: " + form.complaints : ""}`,
    });

    setOpen(false);
    setForm({ customer_name: "", customer_phone: "", bike_model: "", registration_no: "", km_reading: "", service_type: "General Service", complaints: "", work_done: "", labor_cost: "0", gst_percent: "18" });
    setParts([]);
    void load();
  }

  function reprint(r: any) {
    const partsArr = (r.parts_used as PartLine[]) ?? [];
    setPrintData({
      title: "Service Invoice", invoiceNo: r.invoice_no, date: r.service_date,
      customer: { name: r.customer_name, phone: r.customer_phone },
      bike: { model: r.bike_model, reg: r.registration_no },
      items: [
        ...partsArr.map((p) => ({ name: p.name, qty: p.qty, rate: p.rate, amount: p.qty * p.rate })),
        ...(Number(r.labor_cost) > 0 ? [{ name: `Labor — ${r.service_type}`, qty: 1, rate: Number(r.labor_cost), amount: Number(r.labor_cost) }] : []),
      ],
      subtotal: Number(r.total), total: Number(r.total), notes: r.complaints ? `Complaints: ${r.complaints}` : undefined,
    });
  }

  async function remove(r: any) {
    if (!confirm(`Delete service bill ${r.invoice_no}?`)) return;
    const { error } = await supabase.from("services").delete().eq("id", r.id);
    if (error) return toast.error(error.message);
    toast.success("Service record deleted");
    void load();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Service Billing</h1>
          <p className="text-sm text-muted-foreground">Service invoices and history</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4" /> New Service Bill</Button></DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-auto">
            <DialogHeader><DialogTitle>Create Service Bill</DialogTitle></DialogHeader>
            <form onSubmit={submit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Customer Name *</Label><Input required value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} /></div>
                <div><Label>Phone *</Label><Input required value={form.customer_phone} onChange={(e) => setForm({ ...form, customer_phone: e.target.value })} /></div>
                <div><Label>Bike Model *</Label><Input required value={form.bike_model} onChange={(e) => setForm({ ...form, bike_model: e.target.value })} placeholder="Activa 6G" /></div>
                <div><Label>Registration No</Label><Input value={form.registration_no} onChange={(e) => setForm({ ...form, registration_no: e.target.value })} /></div>
                <div><Label>KM Reading</Label><Input type="number" value={form.km_reading} onChange={(e) => setForm({ ...form, km_reading: e.target.value })} /></div>
                <div><Label>Service Type</Label><Input value={form.service_type} onChange={(e) => setForm({ ...form, service_type: e.target.value })} /></div>
              </div>
              <div><Label>Customer Complaints</Label><Textarea value={form.complaints} onChange={(e) => setForm({ ...form, complaints: e.target.value })} /></div>
              <div><Label>Work Done</Label><Textarea value={form.work_done} onChange={(e) => setForm({ ...form, work_done: e.target.value })} placeholder="Engine oil change, brake adjustment..." /></div>

              <div className="border rounded-md p-3">
                <div className="flex items-center justify-between mb-2">
                  <Label>Parts Used</Label>
                  <Button type="button" size="sm" variant="outline" onClick={addPart}><Plus className="h-3 w-3" /> Add Part</Button>
                </div>
                {parts.length === 0 && <p className="text-xs text-muted-foreground">No parts added.</p>}
                {parts.map((p, i) => (
                  <div key={i} className="grid grid-cols-12 gap-2 mb-2">
                    <Input className="col-span-6" placeholder="Part name" value={p.name} onChange={(e) => updatePart(i, "name", e.target.value)} />
                    <Input className="col-span-2" type="number" placeholder="Qty" value={p.qty} onChange={(e) => updatePart(i, "qty", e.target.value)} />
                    <Input className="col-span-3" type="number" placeholder="Rate" value={p.rate} onChange={(e) => updatePart(i, "rate", e.target.value)} />
                    <Button type="button" size="icon" variant="ghost" className="col-span-1" onClick={() => removePart(i)}><X className="h-4 w-4" /></Button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div><Label>Labor Charges (₹)</Label><Input type="number" value={form.labor_cost} onChange={(e) => setForm({ ...form, labor_cost: e.target.value })} /></div>
                <div><Label>GST %</Label><Input type="number" value={form.gst_percent} onChange={(e) => setForm({ ...form, gst_percent: e.target.value })} placeholder="18" /></div>
              </div>

              <div className="bg-accent rounded-md p-3 space-y-1 text-sm">
                <div className="flex justify-between"><span>Parts Cost</span><span>{formatINR(partsCost)}</span></div>
                <div className="flex justify-between"><span>Labor</span><span>{formatINR(form.labor_cost)}</span></div>
                <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(subtotal)}</span></div>
                <div className="flex justify-between"><span>GST ({form.gst_percent}%)</span><span>+ {formatINR(tax)}</span></div>
                <div className="flex justify-between font-bold text-base border-t pt-1"><span>Total</span><span className="text-primary">{formatINR(total)}</span></div>
              </div>
              <Button type="submit" className="w-full">Generate Bill</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Service History</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-auto">
            <Table>
              <TableHeader><TableRow><TableHead>Invoice</TableHead><TableHead>Date</TableHead><TableHead>Customer</TableHead><TableHead>Bike</TableHead><TableHead>Type</TableHead><TableHead className="text-right">Total</TableHead><TableHead></TableHead></TableRow></TableHeader>
              <TableBody>
                {rows.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No service records found</TableCell></TableRow>}
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs">{r.invoice_no}</TableCell>
                    <TableCell className="text-xs">{new Date(r.service_date).toLocaleDateString()}</TableCell>
                    <TableCell>{r.customer_name}<div className="text-xs text-muted-foreground">{r.customer_phone}</div></TableCell>
                    <TableCell>{r.bike_model}<div className="text-xs text-muted-foreground">{r.registration_no}</div></TableCell>
                    <TableCell className="text-xs">{r.service_type}</TableCell>
                    <TableCell className="text-right font-semibold">{formatINR(r.total)}</TableCell>
                    <TableCell className="text-right"><Button size="sm" variant="ghost" onClick={() => reprint(r)}><Printer className="h-4 w-4" /></Button><Button size="sm" variant="ghost" onClick={() => remove(r)}><Trash2 className="h-4 w-4 text-destructive" /></Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!printData} onOpenChange={(o) => !o && setPrintData(null)}>
        <DialogContent className="max-w-4xl max-h-[95vh] overflow-auto">
          <DialogHeader className="no-print"><DialogTitle>Invoice Preview</DialogTitle></DialogHeader>
          {printData && <Invoice ref={printRef} data={printData} />}
          <div className="flex gap-2 justify-end no-print">
            <Button variant="outline" onClick={() => setPrintData(null)}>Close</Button>
            {printData && <Button variant="outline" onClick={() => downloadInvoicePdf(printData, shop)}><Download className="h-4 w-4" /> Download PDF</Button>}
            <Button onClick={() => printNode(printRef.current)}><Printer className="h-4 w-4" /> Print</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
