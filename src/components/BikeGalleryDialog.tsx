import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Bike } from "lucide-react";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  photos: string[];
};

export function BikeGalleryDialog({ open, onOpenChange, title, photos }: Props) {
  const [i, setI] = useState(0);

  useEffect(() => {
    if (open) setI(0);
  }, [open, title]);

  const total = photos.length;
  const go = (d: number) => setI((p) => (total ? (p + d + total) % total : 0));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {title} {total > 1 && <span className="text-sm font-normal text-muted-foreground">({i + 1}/{total})</span>}
          </DialogTitle>
        </DialogHeader>

        <div className="relative aspect-[4/3] bg-white rounded-md border flex items-center justify-center overflow-hidden">
          {total ? (
            <img src={photos[i]} alt={`${title} photo ${i + 1}`} className="h-full w-full object-contain p-2" />
          ) : (
            <Bike className="h-12 w-12 text-muted-foreground" />
          )}
          {total > 1 && (
            <>
              <Button
                size="icon"
                variant="secondary"
                className="absolute left-2 top-1/2 -translate-y-1/2"
                onClick={() => go(-1)}
                aria-label="Previous photo"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="secondary"
                className="absolute right-2 top-1/2 -translate-y-1/2"
                onClick={() => go(1)}
                aria-label="Next photo"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>

        {total > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {photos.map((p, idx) => (
              <button
                key={p + idx}
                onClick={() => setI(idx)}
                className={`h-16 w-20 shrink-0 rounded border bg-white overflow-hidden ${
                  idx === i ? "ring-2 ring-primary" : ""
                }`}
                aria-label={`Photo ${idx + 1}`}
              >
                <img src={p} alt="" className="h-full w-full object-contain" loading="lazy" />
              </button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
