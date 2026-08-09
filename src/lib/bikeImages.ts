import sp125 from "@/assets/bikes/sp125.jpg.asset.json";
import activa125 from "@/assets/bikes/activa125.jpg.asset.json";
import activaHsmart from "@/assets/bikes/activa-hsmart.jpg.asset.json";
import shine100 from "@/assets/bikes/shine100.jpg.asset.json";
import shine125 from "@/assets/bikes/shine125.jpg.asset.json";
import unicorn from "@/assets/bikes/unicorn.jpg.asset.json";
import dio from "@/assets/bikes/dio.jpg.asset.json";
import hornet from "@/assets/bikes/hornet.jpg.asset.json";

/** Model name (lowercase keyword) -> default photo. Pehle match wala use hota hai. */
const RULES: { keys: string[]; url: string }[] = [
  { keys: ["activa h smart", "activa h-smart", "hsmart", "h smart", "activa 6g"], url: activaHsmart.url },
  { keys: ["activa 125", "activa125"], url: activa125.url },
  { keys: ["activa"], url: activaHsmart.url },
  { keys: ["sp 125", "sp125"], url: sp125.url },
  { keys: ["sp shine", "sp sine"], url: shine125.url },
  { keys: ["shine 100", "shine100"], url: shine100.url },
  { keys: ["shine"], url: shine125.url },
  { keys: ["unicorn"], url: unicorn.url },
  { keys: ["dio"], url: dio.url },
  { keys: ["hornet", "cb 200", "cb200", "sp 160", "sp160"], url: hornet.url },
];

export function bikeImageFor(model?: string | null, variant?: string | null): string | null {
  const text = `${model ?? ""} ${variant ?? ""}`.toLowerCase().replace(/\s+/g, " ").trim();
  if (!text) return null;
  for (const rule of RULES) {
    if (rule.keys.some((k) => text.includes(k))) return rule.url;
  }
  return null;
}
