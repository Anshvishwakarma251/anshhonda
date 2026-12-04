import { forwardRef, type ReactNode } from "react";
import logo from "@/assets/logo.png";
import { formatINR } from "@/lib/shop";
import { useShopSettings } from "@/hooks/useShopSettings";


type Item = { name: string; qty?: number; rate?: number; amount: number; image?: string | null };

export type InvoiceData = {
  title: string;
  invoiceNo: string;
  date: string;
  customer: { name: string; phone?: string; address?: string };
  bike?: { model: string; variant?: string; chassis?: string; engine?: string; reg?: string };
  items: Item[];
  subtotal: number;
  discount?: number;
  tax?: number;
  charges?: { label: string; amount: number }[];
  total: number;
  paymentMode?: string;
  notes?: string;
};

export const Invoice = forwardRef<HTMLDivElement, { data: InvoiceData; extra?: ReactNode }>(
  function Invoice({ data, extra }, ref) {
    const { shop: SHOP } = useShopSettings();
    return (
      <div ref={ref} className="print-area bg-white text-black p-8 max-w-3xl mx-auto" style={{ fontFamily: "system-ui, sans-serif" }}>
        <div className="flex items-start justify-between border-b-2 border-black pb-4">
          <div className="flex items-center gap-3">
            <img src={SHOP.logo_url || logo} alt="" className="h-16 w-auto print:grayscale" width={400} height={200} />
            <div>
              <h1 className="text-2xl font-bold text-black">{SHOP.name}</h1>
              <p className="text-xs text-black">{SHOP.tagline}</p>
              <p className="text-xs text-black mt-1">{SHOP.address} {SHOP.landmark}</p>
              <p className="text-xs text-black">Contact: {SHOP.phone}</p>
            </div>
          </div>

          <div className="text-right">
            <h2 className="text-xl font-bold uppercase">{data.title}</h2>
            <p className="text-xs mt-1"><span>Invoice:</span> <b>{data.invoiceNo}</b></p>
            <p className="text-xs"><span>Date:</span> {new Date(data.date).toLocaleDateString("en-IN")}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mt-4 text-sm">
          <div>
            <p className="text-black text-xs uppercase font-semibold">Billed To</p>
            <p className="font-semibold">{data.customer.name}</p>
            {data.customer.phone && <p className="text-xs">Ph: {data.customer.phone}</p>}
            {data.customer.address && <p className="text-xs">{data.customer.address}</p>}
          </div>
          {data.bike && (
            <div>
              <p className="text-black text-xs uppercase font-semibold">Vehicle Details</p>
              <p className="font-semibold">{data.bike.model} {data.bike.variant}</p>
              {data.bike.chassis && <p className="text-xs">Chassis: {data.bike.chassis}</p>}
              {data.bike.engine && <p className="text-xs">Engine: {data.bike.engine}</p>}
              {data.bike.reg && <p className="text-xs">Reg No: {data.bike.reg}</p>}
            </div>
          )}
        </div>

        <table className="w-full mt-6 text-sm border border-black">
          <thead>
            <tr className="bg-white text-black border-b-2 border-black">
              <th className="text-left px-2 py-2">#</th>
              <th className="text-left px-2 py-2">Description</th>
              <th className="text-right px-2 py-2">Qty</th>
              <th className="text-right px-2 py-2">Rate</th>
              <th className="text-right px-2 py-2">Amount</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((it, i) => (
              <tr key={i} className="border-b">
                <td className="px-2 py-2">{i + 1}</td>
                <td className="px-2 py-2"><div className="flex items-center gap-2">{it.image && <img src={it.image} alt="" className="h-10 w-14 object-contain border print:grayscale" />}<span>{it.name}</span></div></td>
                <td className="px-2 py-2 text-right">{it.qty ?? 1}</td>
                <td className="px-2 py-2 text-right">{formatINR(it.rate ?? it.amount)}</td>
                <td className="px-2 py-2 text-right">{formatINR(it.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex justify-end mt-4">
          <div className="w-72 text-sm">
            <div className="flex justify-between py-1"><span>Subtotal</span><span>{formatINR(data.subtotal)}</span></div>
            {!!data.discount && <div className="flex justify-between py-1"><span>Discount</span><span>- {formatINR(data.discount)}</span></div>}
            {!!data.tax && <div className="flex justify-between py-1"><span>Tax/GST</span><span>{formatINR(data.tax)}</span></div>}
            {(data.charges ?? []).filter((c) => c.amount > 0).map((c) => (
              <div key={c.label} className="flex justify-between py-1"><span>{c.label}</span><span>{formatINR(c.amount)}</span></div>
            ))}
            <div className="flex justify-between py-2 border-t-2 border-black mt-1 font-bold text-base">
              <span>TOTAL</span><span>{formatINR(data.total)}</span>
            </div>
            {data.paymentMode && <div className="text-xs text-black mt-1">Payment: {data.paymentMode.toUpperCase()}</div>}
          </div>
        </div>

        {data.notes && <p className="text-xs mt-4 italic text-gray-700">Note: {data.notes}</p>}
        {extra}

        <div className="grid grid-cols-2 gap-8 mt-12 pt-8 text-xs">
          <div className="border-t border-gray-400 pt-1 text-center">Customer Signature</div>
          <div className="border-t border-gray-400 pt-1 text-center">For {SHOP.name}</div>
        </div>
        <p className="text-center text-xs text-gray-500 mt-6">Thank you for your business! 🙏</p>
      </div>
    );
  }
);
