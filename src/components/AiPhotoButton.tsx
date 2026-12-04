import { useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { streamImage } from "@/lib/stream-image";

/** Shrinks a generated PNG to a small JPEG data URL so it can be saved with the product. */
async function compress(dataUrl: string, size = 480): Promise<string> {
  const img = new Image();
  img.src = dataUrl;
  await img.decode();
  const scale = Math.min(1, size / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * scale);
  c.height = Math.round(img.height * scale);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.82);
}

export function AiPhotoButton({
  name, category, onPreview, onSaved,
}: {
  name: string;
  category?: string | null;
  onPreview?: (url: string, final: boolean) => void;
  onSaved: (url: string) => Promise<void> | void;
}) {
  const [busy, setBusy] = useState(false);
  async function run() {
    setBusy(true);
    try {
      const { data } = await supabase.auth.getSession();
      let finalUrl = "";
      await streamImage(
        "/api/generate-image",
        { name, category: category ?? "" },
        (url, final) => { onPreview?.(url, final); if (final) finalUrl = url; },
        undefined,
        { Authorization: `Bearer ${data.session?.access_token ?? ""}` },
      );
      if (!finalUrl) throw new Error("No image returned");
      await onSaved(await compress(finalUrl));
      toast.success("AI photo saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Photo generation failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Button type="button" size="sm" variant="outline" onClick={run} disabled={busy || !name.trim()}>
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} {busy ? "Generating..." : "AI Photo"}
    </Button>
  );
}
