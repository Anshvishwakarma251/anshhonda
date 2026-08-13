import sp125 from "@/assets/bikes/sp125.jpg";
import sp160 from "@/assets/bikes/sp160.jpg";
import activa125 from "@/assets/bikes/activa125.jpg";
import activaHsmart from "@/assets/bikes/activa-hsmart.jpg";
import shine100 from "@/assets/bikes/shine100.jpg";
import shine125 from "@/assets/bikes/shine125.jpg";
import unicorn from "@/assets/bikes/unicorn.jpg";
import dio from "@/assets/bikes/dio.jpg";
import hornet from "@/assets/bikes/hornet.jpg";

/** Model name (lowercase keyword) -> default photo. Pehle match wala use hota hai. */
const RULES: { keys: string[]; url: string }[] = [
  { keys: ["activa h smart", "activa h-smart", "hsmart", "h smart", "activa 6g", "activa 110"], url: activaHsmart },
  { keys: ["activa 125", "activa125"], url: activa125 },
  { keys: ["activa"], url: activaHsmart },
  { keys: ["sp 125", "sp125"], url: sp125 },
  { keys: ["sp 160", "sp160"], url: sp160 },
  { keys: ["sp shine", "sp sine"], url: shine125 },
  { keys: ["shine 100", "shine100"], url: shine100 },
  { keys: ["shine"], url: shine125 },
  { keys: ["unicorn"], url: unicorn },
  { keys: ["dio"], url: dio },
  { keys: ["hornet", "cb 200", "cb200"], url: hornet },
];

/** Showroom ke saare Honda models (stock me na ho tab bhi dikhane ke liye). */
export const HONDA_MODELS: { model: string; variant: string; url: string }[] = [
  { model: "Honda SP 125", variant: "125cc Bike", url: sp125 },
  { model: "Honda Shine 100", variant: "100cc Bike", url: shine100 },
  { model: "Honda Shine 125", variant: "125cc Bike", url: shine125 },
  { model: "Honda Unicorn", variant: "160cc Bike", url: unicorn },
  { model: "Honda SP 160", variant: "160cc Bike", url: sp160 },
  { model: "Honda Hornet 2.0", variant: "184cc Bike", url: hornet },
  { model: "Honda Activa H-Smart", variant: "110cc Scooter", url: activaHsmart },
  { model: "Honda Activa 125", variant: "125cc Scooter", url: activa125 },
  { model: "Honda Dio 125", variant: "125cc Scooter", url: dio },
];

export function bikeImageFor(model?: string | null, variant?: string | null): string | null {
  const text = `${model ?? ""} ${variant ?? ""}`.toLowerCase().replace(/\s+/g, " ").trim();
  if (!text) return null;
  for (const rule of RULES) {
    if (rule.keys.some((k) => text.includes(k))) return rule.url;
  }
  return null;
}
