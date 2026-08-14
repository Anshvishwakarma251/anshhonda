import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";

const SRC = "https://unpkg.com/@google/model-viewer@3.5.0/dist/model-viewer.min.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      "model-viewer": any;
    }
  }
}

function useModelViewerScript(enabled: boolean) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    if (typeof window === "undefined") return;
    if (customElements.get("model-viewer")) return setReady(true);
    let el = document.querySelector<HTMLScriptElement>(`script[data-model-viewer]`);
    if (!el) {
      el = document.createElement("script");
      el.type = "module";
      el.src = SRC;
      el.dataset.modelViewer = "true";
      document.head.appendChild(el);
    }
    const t = window.setInterval(() => {
      if (customElements.get("model-viewer")) {
        window.clearInterval(t);
        setReady(true);
      }
    }, 200);
    return () => window.clearInterval(t);
  }, [enabled]);
  return ready;
}

export function Bike3DDialog({
  open,
  onOpenChange,
  title,
  url,
  poster,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  url: string | null;
  poster?: string | null;
}) {
  const ready = useModelViewerScript(open && !!url);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{title} — 3D View</DialogTitle>
          <DialogDescription>Ghumane ke liye drag karein, zoom ke liye pinch/scroll karein.</DialogDescription>
        </DialogHeader>
        <div className="aspect-[4/3] w-full rounded-lg border bg-white overflow-hidden flex items-center justify-center">
          {!url ? (
            <p className="text-sm text-muted-foreground p-6 text-center">Is model ka 3D view abhi upload nahi hua.</p>
          ) : !ready ? (
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          ) : (
            // @ts-expect-error custom element
            <model-viewer
              src={url}
              poster={poster ?? undefined}
              alt={`${title} 3D model`}
              camera-controls
              auto-rotate
              touch-action="pan-y"
              shadow-intensity="1"
              style={{ width: "100%", height: "100%", backgroundColor: "#fff" }}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
