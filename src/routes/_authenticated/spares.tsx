import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, Plus, Printer, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { downloadInvoicePdf } from "@/lib/downloadInvoicePdf";
import { printNode } from "@/lib/printInvoice";
import { formatINR, genInvoiceNo } from "@/lib/shop";
import { Invoice, type InvoiceData } from "@/components/Invoice";
import { useShopSettings } from "@/hooks/useShopSettings";

export const Route = createFileRoute("/_authenticated/spares")({
  component: SparesPage,
  head: () => ({ meta: [
    { title: "Spares Billing | Ansh Honda" },
    { name: "description", content: "Create spare parts bills and review spare parts sales at Ansh Honda." },
    { property: "og:title", content: "Spares Billing | Ansh Honda" },
    { property: "og:description", content: "Create spare parts bills and review spare parts sales at Ansh Honda." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

type Line = { spare_id: string; name: string; qty: number; rate: number };

function SparesPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [spares, setSpares] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [printData, setPrintData] = useState<InvoiceData | null>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const { shop } = useShopSettings();
  const [form, setForm] = useState({ customer_name: "", customer_phone: "", discount: "0", gst_percent: "18", payment_mode: "cash" });
  const [lines, setLines] = useState<Line[]>([]);

  async function load() {
    const [s, st] = await Promise.all([
      supabase.from("spare_sales").select("*").order("sold_at", { ascending: false }),
      supabase.from("spares_stock").select("*").gt("quantity", 0).order("name"),
    ]);
    setRows(s.data ?? []); setSpares(st.data ?? []);
  }
  useEffect(() => { void load(); }, []);

  function addLine(spareId: string) {
    const sp = spares.find((s) => s.id === spareId); if (!sp) return;
    if (lines.find((l) => l.spare_id === spareId)) return;
    setLines([...lines, { spare_id: spareId, name: sp.name, qty: 1, rate: Number(sp.unit_price) }]);
  }
  function updateLine(i: number, k: "qty" | "rate", v: any) {
    const c = [...lines]; c[i][k] = Number(v); setLines(c);
  }
  function removeLine(i: number) { setLines(lines.filter((_, x) => x !== i)); }

  const subtotal = lines.reduce((a, l) => a + l.qty * l.rate, 0);
  const taxable = Math.max(0, subtotal - Number(form.discount || 0));
  const tax = +(taxable * Number(form.gst_percent || 0) / 100).toFixed(2);
  const total = taxable + tax;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (lines.length === 0) return toast.error("Please add at least one item");
    const invoice_no = genInvoiceNo("SP");

    const { data: sale, error } = await supabase.from("spare_sales").insert({
      invoice_no, customer_name: form.customer_name, customer_phone: form.customer_phone,
      items: lines, subtotal, discount: Number(form.discount || 0), total, payment_mode: form.payment_mode,
      created_by: (await supabase.auth.getUser()).data.user?.id,
    }).select().single();
    if (error) return toast.error(error.message);

    // decrement stock
    for (const l of lines) {
      const sp = spares.find((s) => s.id === l.spare_id);
      if (sp) await supabase.from("spares_stock").update({ quantity: sp.quantity - l.qty }).eq("id", l.spare_id);
    }

    toast.success("Bill ready");
    setPrintData({
      title: "Spares Invoice", invoiceNo: invoice_no, date: sale.sold_at,
      customer: { name: form.customer_name, phone: form.customer_phone },
      items: lines.map((l) => ({ name: l.name, qty: l.qty, rate: l.rate, amount: l.qty * l.rate, image: spares.find((s) => s.id === l.spare_id)?.photo_url })),
      subtotal: taxable, discount: Number(form.discount || 0), tax, total, paymentMode: form.payment_mode,
      notes: `GST @ ${form.gst_percent}%`,
    });

    setOpen(false);
    setForm({ customer_name: "", customer_phone: "", discount: "0", gst_percent: "18", payment_mode: "cash" });
    setLines([]);
    void load();
  }

  function reprint(r: any) {
    const items: Line[] = r.items ?? [];
    setPrintData({
      title: "Spares Invoice", invoiceNo: r.invoice_no, date: r.sold_at,
      customer: { name: r.customer_name, phone: r.customer_phone },
      items: items.map((l) => ({ name: l.name, qty: l.qty, rate: l.rate, amount: l.qty * l.rate })),
      subtotal: Number(r.subtotal), discount: Number(r.discount), total: Number(r.total), paymentMode: r.payment_mode,
    });
  }

  async function remove(r: any) {
    if (!confirm(`Delete bill ${r.invoice_no}?`)) return;
    const { error } = await supabase.from("spare_sales").delete().eq("id", r.id);
    if (error) return toast.error(error.message);
    toast.success("Bill record deleted");
    void load();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Spares Billing</h1>
          <p className="text-sm text-muted-foreground">Spare parts sales and invoices</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4" /> New Bill</Button></DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-auto">
            <DialogHeader><DialogTitle>Spare Parts Bill</DialogTitle></DialogHeader>
            <form onSubmit={submit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Customer Name *</Label><Input required value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} /></div>
                <div><Label>Phone</Label><Input value={form.customer_phone} onChange={(e) => setForm({ ...form, customer_phone: e.target.value })} /></div>
              </div>
              <div>
                <Label>Add Item</Label>
                <Select value="" onValueChange={addLine}>
                  <SelectTrigger><SelectValue placeholder="Select a spare part" /></SelectTrigger>
                  <SelectContent>{spares.map((s) => <SelectItem key={s.id} value={s.id}>{s.name} • Stock: {s.quantity} • {formatINR(s.unit_price)}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="border rounded-md">
                <Table>
                  <TableHeader><TableRow><TableHead>Item</TableHead><TableHead className="w-20">Qty</TableHead><TableHead className="w-24">Rate</TableHead><TableHead className="text-right">Amount</TableHead><TableHead className="w-12"></TableHead></TableRow></TableHeader>
                  <TableBody>
                    {lines.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground text-sm">No items added</TableCell></TableRow>}
                    {lines.map((l, i) => (
                      <TableRow key={l.spare_id}>
                        <TableCell><div className="flex items-center gap-2">{spares.find((s) => s.id === l.spare_id)?.photo_url && <img src={spares.find((s) => s.id === l.spare_id)?.photo_url} alt="" className="h-8 w-10 rounded border object-contain" />}{l.name}</div></TableCell>
                        <TableCell><Input type="number" value={l.qty} onChange={(e) => updateLine(i, "qty", e.target.value)} className="h-8" /></TableCell>
                        <TableCell><Input type="number" value={l.rate} onChange={(e) => updateLine(i, "rate", e.target.value)} className="h-8" /></TableCell>
                        <TableCell className="text-right">{formatINR(l.qty * l.rate)}</TableCell>
                        <TableCell><Button type="button" size="icon" variant="ghost" onClick={() => removeLine(i)}><X className="h-4 w-4" /></Button></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div><Label>Discount</Label><Input type="number" value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value })} /></div>
                <div><Label>GST %</Label><Input type="number" value={form.gst_percent} onChange={(e) => setForm({ ...form, gst_percent: e.target.value })} placeholder="18" /></div>
                <div>
                  <Label>Payment</Label>
                  <Select value={form.payment_mode} onValueChange={(v) => setForm({ ...form, payment_mode: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="cash">Cash</SelectItem><SelectItem value="upi">UPI</SelectItem><SelectItem value="card">Card</SelectItem></SelectContent>
                  </Select>
                </div>
              </div>
              <div className="bg-accent rounded-md p-3 space-y-1 text-sm">
                <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(subtotal)}</span></div>
                <div className="flex justify-between"><span>Discount</span><span>- {formatINR(form.discount)}</span></div>
                <div className="flex justify-between"><span>GST ({form.gst_percent}%)</span><span>+ {formatINR(tax)}</span></div>
                <div className="flex justify-between font-bold text-base border-t pt-1"><span>Total</span><span className="text-primary">{formatINR(total)}</span></div>
              </div>
              <Button type="submit" className="w-full">Generate Bill</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Recent Spare Bills</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-auto">
            <Table>
              <TableHeader><TableRow><TableHead>Invoice</TableHead><TableHead>Date</TableHead><TableHead>Customer</TableHead><TableHead>Items</TableHead><TableHead className="text-right">Total</TableHead><TableHead></TableHead></TableRow></TableHeader>
              <TableBody>
                {rows.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No bills found</TableCell></TableRow>}
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs">{r.invoice_no}</TableCell>
                    <TableCell className="text-xs">{new Date(r.sold_at).toLocaleDateString()}</TableCell>
                    <TableCell>{r.customer_name}<div className="text-xs text-muted-foreground">{r.customer_phone}</div></TableCell>
                    <TableCell className="text-xs">{(r.items ?? []).length} item(s)</TableCell>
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
