import { jsPDF } from "jspdf";
import type { InvoiceData } from "@/components/Invoice";
import type { ShopSettings } from "@/hooks/useShopSettings";
import { DEFAULT_SHOP } from "@/hooks/useShopSettings";
import { formatINR } from "@/lib/shop";

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const MARGIN = 14;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const LINE_HEIGHT = 5.2;

function safeText(value: string | number | null | undefined) {
  return String(value ?? "").replace(/₹/g, "Rs.");
}

function currency(value: string | number | null | undefined) {
  return safeText(formatINR(value));
}

function split(doc: jsPDF, value: string | number | null | undefined, width: number) {
  return doc.splitTextToSize(safeText(value), width) as string[];
}

function addWrappedText(doc: jsPDF, value: string | number | null | undefined, x: number, y: number, width: number, lineHeight = LINE_HEIGHT) {
  const lines = split(doc, value, width);
  doc.text(lines, x, y);
  return y + Math.max(lines.length, 1) * lineHeight;
}

function ensureSpace(doc: jsPDF, y: number, needed = 20) {
  if (y + needed <= PAGE_HEIGHT - MARGIN) return y;
  doc.addPage();
  return MARGIN;
}

function formatDate(date: string) {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString("en-IN");
}

export function downloadInvoicePdf(data: InvoiceData, shop: ShopSettings = DEFAULT_SHOP) {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  doc.setProperties({ title: data.invoiceNo, subject: data.title, author: shop.name });
  doc.setTextColor(0, 0, 0);
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.35);

  let y = MARGIN;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(safeText(shop.name), MARGIN, y + 2);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  y += 8;
  y = addWrappedText(doc, shop.tagline, MARGIN, y, 92, 4.3);
  y = addWrappedText(doc, `${shop.address} ${shop.landmark}`, MARGIN, y, 92, 4.3);
  doc.text(`Contact: ${safeText(shop.phone)}`, MARGIN, y);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(safeText(data.title).toUpperCase(), PAGE_WIDTH - MARGIN, MARGIN + 2, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Invoice: ${safeText(data.invoiceNo)}`, PAGE_WIDTH - MARGIN, MARGIN + 9, { align: "right" });
  doc.text(`Date: ${safeText(formatDate(data.date))}`, PAGE_WIDTH - MARGIN, MARGIN + 15, { align: "right" });

  y = Math.max(y + 5, MARGIN + 25);
  doc.line(MARGIN, y, PAGE_WIDTH - MARGIN, y);
  y += 8;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("BILLED TO", MARGIN, y);
  if (data.bike) doc.text("VEHICLE DETAILS", PAGE_WIDTH / 2 + 4, y);
  y += 5;

  doc.setFont("helvetica", "normal");
  const customerY = y;
  let leftY = addWrappedText(doc, data.customer.name, MARGIN, customerY, 82, 4.5);
  if (data.customer.phone) leftY = addWrappedText(doc, `Ph: ${data.customer.phone}`, MARGIN, leftY, 82, 4.5);
  if (data.customer.address) leftY = addWrappedText(doc, data.customer.address, MARGIN, leftY, 82, 4.5);

  let rightY = customerY;
  if (data.bike) {
    rightY = addWrappedText(doc, `${data.bike.model} ${data.bike.variant ?? ""}`, PAGE_WIDTH / 2 + 4, rightY, 82, 4.5);
    if (data.bike.chassis) rightY = addWrappedText(doc, `Chassis: ${data.bike.chassis}`, PAGE_WIDTH / 2 + 4, rightY, 82, 4.5);
    if (data.bike.engine) rightY = addWrappedText(doc, `Engine: ${data.bike.engine}`, PAGE_WIDTH / 2 + 4, rightY, 82, 4.5);
    if (data.bike.reg) rightY = addWrappedText(doc, `Reg No: ${data.bike.reg}`, PAGE_WIDTH / 2 + 4, rightY, 82, 4.5);
  }
  y = Math.max(leftY, rightY) + 7;

  const col = {
    no: MARGIN,
    desc: MARGIN + 10,
    qty: MARGIN + 116,
    rate: MARGIN + 139,
    amount: PAGE_WIDTH - MARGIN,
  };

  y = ensureSpace(doc, y, 28);
  doc.setLineWidth(0.45);
  doc.line(MARGIN, y, PAGE_WIDTH - MARGIN, y);
  y += 5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("#", col.no, y);
  doc.text("Description", col.desc, y);
  doc.text("Qty", col.qty, y, { align: "right" });
  doc.text("Rate", col.rate, y, { align: "right" });
  doc.text("Amount", col.amount, y, { align: "right" });
  y += 3.5;
  doc.line(MARGIN, y, PAGE_WIDTH - MARGIN, y);
  y += 5;

  doc.setFont("helvetica", "normal");
  data.items.forEach((item, index) => {
    const descLines = split(doc, item.name, 92);
    const rowHeight = Math.max(7, descLines.length * 4.6 + 2);
    y = ensureSpace(doc, y, rowHeight + 8);
    doc.text(String(index + 1), col.no, y);
    doc.text(descLines, col.desc, y);
    doc.text(String(item.qty ?? 1), col.qty, y, { align: "right" });
    doc.text(currency(item.rate ?? item.amount), col.rate, y, { align: "right" });
    doc.text(currency(item.amount), col.amount, y, { align: "right" });
    y += rowHeight;
    doc.setDrawColor(180, 180, 180);
    doc.line(MARGIN, y - 2, PAGE_WIDTH - MARGIN, y - 2);
    doc.setDrawColor(0, 0, 0);
  });

  y = ensureSpace(doc, y + 4, 48);
  const totalX = PAGE_WIDTH - MARGIN;
  const labelX = PAGE_WIDTH - MARGIN - 62;
  doc.setFontSize(9);
  doc.text("Subtotal", labelX, y);
  doc.text(currency(data.subtotal), totalX, y, { align: "right" });
  y += 6;
  if (data.discount) {
    doc.text("Discount", labelX, y);
    doc.text(`- ${currency(data.discount)}`, totalX, y, { align: "right" });
    y += 6;
  }
  if (data.tax) {
    doc.text("Tax/GST", labelX, y);
    doc.text(currency(data.tax), totalX, y, { align: "right" });
    y += 6;
  }
  for (const charge of data.charges ?? []) {
    if (!(charge.amount > 0)) continue;
    doc.text(safeText(charge.label), labelX, y);
    doc.text(currency(charge.amount), totalX, y, { align: "right" });
    y += 6;
  }
  doc.line(labelX, y - 2, totalX, y - 2);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("TOTAL", labelX, y + 3);
  doc.text(currency(data.total), totalX, y + 3, { align: "right" });
  y += 12;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  if (data.paymentMode) {
    doc.text(`Payment: ${safeText(data.paymentMode).toUpperCase()}`, labelX, y);
    y += 6;
  }
  if (data.notes) {
    y = ensureSpace(doc, y + 2, 18);
    y = addWrappedText(doc, `Note: ${data.notes}`, MARGIN, y, CONTENT_WIDTH, 4.4);
  }

  y = Math.max(y + 18, PAGE_HEIGHT - 42);
  y = ensureSpace(doc, y, 30);
  doc.line(MARGIN, y, MARGIN + 70, y);
  doc.line(PAGE_WIDTH - MARGIN - 70, y, PAGE_WIDTH - MARGIN, y);
  y += 5;
  doc.text("Customer Signature", MARGIN + 35, y, { align: "center" });
  doc.text(`For ${safeText(shop.name)}`, PAGE_WIDTH - MARGIN - 35, y, { align: "center" });
  doc.text("Thank you for your business!", PAGE_WIDTH / 2, PAGE_HEIGHT - 12, { align: "center" });

  const filename = `${safeText(data.invoiceNo).replace(/[^a-z0-9-_]+/gi, "-") || "invoice"}.pdf`;
  doc.save(filename);
}