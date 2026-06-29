export const SHOP = {
  name: "Ansh Honda",
  tagline: "Authorized Honda Two-Wheeler Dealer",
  address: "Kabadi Road, piprich Gorakhpur,",
  landmark: "Indian Oil Petrol Pump ke saamne",
  phone: "9936704197",
};

export function formatINR(n: number | string | null | undefined) {
  const v = Number(n ?? 0);
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(v);
}

export function genInvoiceNo(prefix: string) {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${stamp}-${rand}`;
}
