// Print the .print-area node via a hidden iframe so Radix Dialog / app CSS don't interfere.
export function printNode(node: HTMLElement | null) {
  if (!node) return;
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument!;
  // Copy stylesheets and inline styles from the parent doc so Tailwind classes render.
  const heads = Array.from(document.head.querySelectorAll('link[rel="stylesheet"], style'))
    .map((el) => el.outerHTML)
    .join("\n");

  doc.open();
  doc.write(`<!doctype html><html><head><meta charset="utf-8"><title>Invoice</title>
    ${heads}
    <style>
      @page { margin: 12mm; }
      html, body { background:#fff; margin:0; padding:0; color:#000; }
      * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
      .print-area { color:#000; background:#fff; }
      .print-area thead tr { background:#000 !important; }
      .print-area thead th { color:#fff !important; }
      img { filter: grayscale(100%); }
    </style>
  </head><body>${node.outerHTML}</body></html>`);
  doc.close();

  const cleanup = () => setTimeout(() => iframe.remove(), 500);
  const run = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      cleanup();
    }
  };
  // Wait for images/fonts to load before printing
  const win = iframe.contentWindow!;
  if (doc.readyState === "complete") {
    setTimeout(run, 300);
  } else {
    win.addEventListener("load", () => setTimeout(run, 300));
  }
}
