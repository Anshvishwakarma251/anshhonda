import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, Plus, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { downloadInvoicePdf } from "@/lib/downloadInvoicePdf";
import { printNode } from "@/lib/printInvoice";
import { formatINR, genInvoiceNo } from "@/lib/shop";
import { Invoice, type InvoiceData } from "@/components/Invoice";
import { bikeImageFor } from "@/lib/bikeImages";
import { useShopSettings } from "@/hooks/useShopSettings";

export const Route = createFileRoute("/_authenticated/sales")({
  component: Sales,
  head: () => ({ meta: [
    { title: "Bike Sales | Ansh Honda" },
    { name: "description", content: "Record bike sales and generate customer invoices at Ansh Honda." },
    { property: "og:title", content: "Bike Sales | Ansh Honda" },
    { property: "og:description", content: "Record bike sales and generate customer invoices at Ansh Honda." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

function Sales() {
  const [rows, setRows] = useState<any[]>([]);
  const [bikes, setBikes] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [printData, setPrintData] = useState<InvoiceData | null>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const { shop } = useShopSettings();

  const [form, setForm] = useState({
    customer_id: "", new_name: "", new_phone: "", new_address: "",
    bike_id: "", sale_price: "", discount: "0", gst_percent: "28", ews: "0", insurance: "0", rto: "0", payment_mode: "cash", registration_no: "", notes: "",
  });

  async function load() {
    const [s, b, c] = await Promise.all([
      supabase.from("bike_sales").select("*, customers(name, phone)").order("sold_at", { ascending: false }),
      supabase.from("bike_stock").select("*").eq("status", "available").order("model"),
      supabase.from("customers").select("id, name, phone").order("name"),
    ]);
    setRows(s.data ?? []); setBikes(b.data ?? []); setCustomers(c.data ?? []);
  }
  useEffect(() => { void load(); }, []);

  const selectedBike = bikes.find((b) => b.id === form.bike_id);
  useEffect(() => {
    if (selectedBike && !form.sale_price) setForm((f) => ({ ...f, sale_price: String(selectedBike.price) }));
  }, [form.bike_id]); // eslint-disable-line

  const subtotal = Number(form.sale_price || 0);
  const taxable = Math.max(0, subtotal - Number(form.discount || 0));
  const tax = +(taxable * Number(form.gst_percent || 0) / 100).toFixed(2);
  const extraCharges = [
    { label: "EWS", amount: Number(form.ews || 0) },
    { label: "Insurance", amount: Number(form.insurance || 0) },
    { label: "RTO", amount: Number(form.rto || 0) },
  ].filter((c) => c.amount > 0);
  const chargesTotal = extraCharges.reduce((s, c) => s + c.amount, 0);
  const total = taxable + tax + chargesTotal;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBike) return toast.error("Please select a bike");

    let customerId = form.customer_id;
    let customerName = "";
    let customerPhone = "";
    let customerAddress = "";

    if (!customerId) {
      if (!form.new_name || !form.new_phone) return toast.error("Please enter customer details");
      const { data, error } = await supabase.from("customers").insert({
        name: form.new_name, phone: form.new_phone, address: form.new_address,
        created_by: (await supabase.auth.getUser()).data.user?.id,
      }).select().single();
      if (error) return toast.error(error.message);
      customerId = data.id; customerName = data.name; customerPhone = data.phone; customerAddress = data.address ?? "";
    } else {
      const c = customers.find((x) => x.id === customerId)!;
      customerName = c.name; customerPhone = c.phone;
    }

    const invoice_no = genInvoiceNo("BIKE");
    const { data: sale, error } = await supabase.from("bike_sales").insert({
      invoice_no, customer_id: customerId, bike_id: selectedBike.id,
      bike_model: selectedBike.model, bike_variant: selectedBike.variant,
      chassis_no: selectedBike.chassis_no, engine_no: selectedBike.engine_no,
      sale_price: subtotal, discount: Number(form.discount || 0), tax,
      ews: Number(form.ews || 0), insurance: Number(form.insurance || 0), rto: Number(form.rto || 0), total,
      payment_mode: form.payment_mode, registration_no: form.registration_no || null,
      notes: form.notes || null, created_by: (await supabase.auth.getUser()).data.user?.id,
    }).select().single();
    if (error) return toast.error(error.message);

    await supabase.from("bike_stock").update({ status: "sold" }).eq("id", selectedBike.id);
    toast.success("Sale completed! Invoice ready.");

    setPrintData({
      title: "Tax Invoice",
      invoiceNo: invoice_no,
      date: sale.sold_at,
      customer: { name: customerName, phone: customerPhone, address: customerAddress },
      bike: { model: selectedBike.model, variant: selectedBike.variant, chassis: selectedBike.chassis_no, engine: selectedBike.engine_no, reg: form.registration_no },
      items: [{ name: `${selectedBike.model} ${selectedBike.variant ?? ""} (${selectedBike.color ?? ""})`, qty: 1, rate: subtotal, amount: subtotal, image: selectedBike.photo_url || bikeImageFor(selectedBike.model, selectedBike.variant) }],
      subtotal: taxable, discount: Number(form.discount || 0), tax, total,
      charges: extraCharges,
      paymentMode: form.payment_mode, notes: form.notes ? `${form.notes} | GST @ ${form.gst_percent}%` : `GST @ ${form.gst_percent}%`,
    });

    setOpen(false);
    setForm({ customer_id: "", new_name: "", new_phone: "", new_address: "", bike_id: "", sale_price: "", discount: "0", gst_percent: "28", ews: "0", insurance: "0", rto: "0", payment_mode: "cash", registration_no: "", notes: "" });
    void load();
  }

  function reprint(r: any) {
    setPrintData({
      title: "Tax Invoice",
      invoiceNo: r.invoice_no,
      date: r.sold_at,
      customer: { name: r.customers?.name ?? "—", phone: r.customers?.phone },
      bike: { model: r.bike_model, variant: r.bike_variant, chassis: r.chassis_no, engine: r.engine_no, reg: r.registration_no },
      items: [{ name: `${r.bike_model} ${r.bike_variant ?? ""}`, qty: 1, rate: Number(r.sale_price), amount: Number(r.sale_price), image: bikeImageFor(r.bike_model, r.bike_variant) }],
      subtotal: Number(r.sale_price), discount: Number(r.discount), tax: Number(r.tax), total: Number(r.total),
      charges: [
        { label: "EWS", amount: Number(r.ews || 0) },
        { label: "Insurance", amount: Number(r.insurance || 0) },
        { label: "RTO", amount: Number(r.rto || 0) },
      ].filter((c) => c.amount > 0),
      paymentMode: r.payment_mode, notes: r.notes,
    });
  }

  async function remove(r: any) {
    if (!confirm(`Delete invoice ${r.invoice_no}?`)) return;
    const { error } = await supabase.from("bike_sales").delete().eq("id", r.id);
    if (error) return toast.error(error.message);
    if (r.bike_id) await supabase.from("bike_stock").update({ status: "available" }).eq("id", r.bike_id);
    toast.success("Invoice record deleted");
    void load();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Bike Sales</h1>
          <p className="text-sm text-muted-foreground">Bike sales and invoices</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4" /> New Sale</Button></DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-auto">
            <DialogHeader><DialogTitle>Complete Bike Sale — Generate Invoice</DialogTitle></DialogHeader>
            <form onSubmit={submit} className="space-y-4">
              <div>
                <Label>Customer</Label>
                <Select value={form.customer_id} onValueChange={(v) => setForm({ ...form, customer_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select an existing customer or add a new one below" /></SelectTrigger>
                  <SelectContent>{customers.map((c) => <SelectItem key={c.id} value={c.id}>{c.name} — {c.phone}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              {!form.customer_id && (
                <div className="grid grid-cols-2 gap-3 border-l-2 border-primary pl-3">
                  <div><Label>New Customer Name *</Label><Input value={form.new_name} onChange={(e) => setForm({ ...form, new_name: e.target.value })} /></div>
                  <div><Label>Phone *</Label><Input value={form.new_phone} onChange={(e) => setForm({ ...form, new_phone: e.target.value })} /></div>
                  <div className="col-span-2"><Label>Address</Label><Input value={form.new_address} onChange={(e) => setForm({ ...form, new_address: e.target.value })} /></div>
                </div>
              )}
              <div>
                <Label>Bike from Stock *</Label>
                <Select value={form.bike_id} onValueChange={(v) => setForm({ ...form, bike_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select a bike" /></SelectTrigger>
                  <SelectContent>{bikes.map((b) => <SelectItem key={b.id} value={b.id}>{b.model} {b.variant} • {b.color} • {formatINR(b.price)}</SelectItem>)}</SelectContent>
                </Select>
                {bikes.length === 0 && <p className="text-xs text-warning mt-1">Add a bike to stock first</p>}
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div><Label>Sale Price *</Label><Input type="number" required value={form.sale_price} onChange={(e) => setForm({ ...form, sale_price: e.target.value })} /></div>
                <div><Label>Discount (₹)</Label><Input type="number" value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value })} /></div>
                <div><Label>GST %</Label><Input type="number" value={form.gst_percent} onChange={(e) => setForm({ ...form, gst_percent: e.target.value })} placeholder="28" /></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div><Label>EWS (₹)</Label><Input type="number" value={form.ews} onChange={(e) => setForm({ ...form, ews: e.target.value })} /></div>
                <div><Label>Insurance (₹)</Label><Input type="number" value={form.insurance} onChange={(e) => setForm({ ...form, insurance: e.target.value })} /></div>
                <div><Label>RTO (₹)</Label><Input type="number" value={form.rto} onChange={(e) => setForm({ ...form, rto: e.target.value })} /></div>
              </div>
              <div className="bg-muted rounded-md p-2 text-xs flex justify-between"><span>GST Amount</span><span>{formatINR(tax)}</span></div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Payment Mode</Label>
                  <Select value={form.payment_mode} onValueChange={(v) => setForm({ ...form, payment_mode: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cash">Cash</SelectItem><SelectItem value="upi">UPI</SelectItem>
                      <SelectItem value="card">Card</SelectItem><SelectItem value="finance">Finance/EMI</SelectItem>
                      <SelectItem value="bank">Bank Transfer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Registration No</Label><Input value={form.registration_no} onChange={(e) => setForm({ ...form, registration_no: e.target.value })} placeholder="UP53 AB 1234" /></div>
              </div>
              <div><Label>Notes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
              <div className="bg-accent rounded-md p-3 flex justify-between items-center">
                <span className="text-sm">Total Payable</span>
                <span className="text-xl font-bold text-primary">{formatINR(total)}</span>
              </div>
              <Button type="submit" className="w-full">Complete Sale & Generate Invoice</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Recent Sales</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-auto">
            <Table>
              <TableHeader><TableRow><TableHead>Invoice</TableHead><TableHead>Date</TableHead><TableHead>Customer</TableHead><TableHead>Bike</TableHead><TableHead className="text-right">Total</TableHead><TableHead></TableHead></TableRow></TableHeader>
              <TableBody>
                {rows.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No sales found</TableCell></TableRow>}
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs">{r.invoice_no}</TableCell>
                    <TableCell className="text-xs">{new Date(r.sold_at).toLocaleDateString()}</TableCell>
                    <TableCell>{r.customers?.name ?? "—"}<div className="text-xs text-muted-foreground">{r.customers?.phone}</div></TableCell>
                    <TableCell>{r.bike_model} <span className="text-xs text-muted-foreground">{r.bike_variant}</span></TableCell>
                    <TableCell className="text-right font-semibold">{formatINR(r.total)}</TableCell>
                    <TableCell className="whitespace-nowrap"><Button size="icon" variant="ghost" onClick={() => reprint(r)}><Printer className="h-4 w-4" /></Button><Button size="icon" variant="ghost" onClick={() => remove(r)}><Trash2 className="h-4 w-4 text-destructive" /></Button></TableCell>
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
