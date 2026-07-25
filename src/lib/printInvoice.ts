// Print only the invoice node in a separate iframe. The invoice is cloned with
// computed styles inline, so it still prints even if app/Dialog/Tailwind styles
// do not load inside the print document.
const PRINT_STYLE_PROPS = [
  "align-items",
  "background",
  "background-color",
  "border",
  "border-bottom",
  "border-collapse",
  "border-color",
  "border-left",
  "border-radius",
  "border-right",
  "border-spacing",
  "border-style",
  "border-top",
  "border-width",
  "box-sizing",
  "color",
  "display",
  "flex-direction",
  "font-family",
  "font-size",
  "font-style",
  "font-weight",
  "gap",
  "grid-template-columns",
  "height",
  "justify-content",
  "line-height",
  "margin",
  "margin-bottom",
  "margin-left",
  "margin-right",
  "margin-top",
  "max-width",
  "min-width",
  "object-fit",
  "padding",
  "padding-bottom",
  "padding-left",
  "padding-right",
  "padding-top",
  "text-align",
  "text-transform",
  "vertical-align",
  "white-space",
  "width",
];

function cloneWithInlineStyles(source: HTMLElement) {
  const clone = source.cloneNode(true) as HTMLElement;
  const sourceElements = [source, ...Array.from(source.querySelectorAll<HTMLElement>("*"))];
  const cloneElements = [clone, ...Array.from(clone.querySelectorAll<HTMLElement>("*"))];

  sourceElements.forEach((sourceElement, index) => {
    const cloneElement = cloneElements[index];
    if (!cloneElement) return;

    const computed = window.getComputedStyle(sourceElement);
    PRINT_STYLE_PROPS.forEach((property) => {
      const value = computed.getPropertyValue(property);
      if (value) cloneElement.style.setProperty(property, value);
    });

    cloneElement.style.setProperty("box-sizing", "border-box");
    cloneElement.style.setProperty("box-shadow", "none", "important");
    cloneElement.style.setProperty("transform", "none", "important");
    cloneElement.style.setProperty("visibility", "visible", "important");
    cloneElement.style.setProperty("color", "#000", "important");

    if (sourceElement.tagName === "THEAD" || sourceElement.tagName === "TR" && sourceElement.closest("thead")) {
      cloneElement.style.setProperty("background", "#fff", "important");
      cloneElement.style.setProperty("background-color", "#fff", "important");
      cloneElement.style.setProperty("border-bottom", "2px solid #000", "important");
    }
    if (sourceElement.tagName === "TH") {
      cloneElement.style.setProperty("color", "#000", "important");
      cloneElement.style.setProperty("font-weight", "700", "important");
    }
    if (sourceElement.tagName === "IMG") {
      const image = sourceElement as HTMLImageElement;
      (cloneElement as HTMLImageElement).src = image.src;
      cloneElement.style.setProperty("filter", "grayscale(100%)", "important");
      cloneElement.style.setProperty("max-width", "100%", "important");
    }
  });

  clone.style.setProperty("background", "#fff", "important");
  clone.style.setProperty("color", "#000", "important");
  clone.style.setProperty("position", "static", "important");
  clone.style.setProperty("width", "100%", "important");
  clone.style.setProperty("max-width", "760px", "important");
  clone.style.setProperty("margin", "0 auto", "important");

  return clone;
}

function writePrintDocument(doc: Document) {
  doc.open();
  doc.write(`<!doctype html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Invoice</title>
        <style>
          @page { size: A4; margin: 12mm; }
          html, body { background: #fff !important; color: #000 !important; margin: 0; padding: 0; }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; box-sizing: border-box; }
          body { font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
          .print-toolbar { position: sticky; top: 0; z-index: 10; display: flex; justify-content: flex-end; gap: 8px; padding: 10px; background: #fff; border-bottom: 1px solid #000; }
          .print-toolbar button { appearance: none; border: 1px solid #000; background: #fff; color: #000; border-radius: 4px; padding: 8px 12px; font: inherit; font-weight: 700; cursor: pointer; }
          .print-toolbar button:first-child { background: #000; color: #fff; }
          #invoice-root { padding: 12px; }
          table { border-collapse: collapse !important; width: 100% !important; }
          thead, thead tr { background: #fff !important; color: #000 !important; border-bottom: 2px solid #000 !important; }
          th { color: #000 !important; font-weight: 700 !important; }
          img { filter: grayscale(100%) !important; }
          @media print {
            .print-toolbar { display: none !important; }
            #invoice-root { padding: 0 !important; }
          }
        </style>
      </head>
      <body>
        <div class="print-toolbar">
          <button type="button" onclick="window.print()">Print / PDF</button>
          <button type="button" onclick="window.close()">Close</button>
        </div>
        <main id="invoice-root"></main>
      </body>
    </html>`);
  doc.close();
}

async function waitForPrintAssets(doc: Document) {
  const imagePromises = Array.from(doc.images).map((image) => {
    if (image.complete) return Promise.resolve();
    return new Promise<void>((resolve) => {
      image.onload = () => resolve();
      image.onerror = () => resolve();
    });
  });

  await Promise.race([
    Promise.all(imagePromises),
    new Promise<void>((resolve) => window.setTimeout(resolve, 900)),
  ]);
}

export function printNode(node: HTMLElement | null) {
  if (!node) return;

  const printable = cloneWithInlineStyles(node);
  const popup = window.open("", "_blank", "width=900,height=1200");

  if (popup?.document) {
    writePrintDocument(popup.document);
    popup.document.getElementById("invoice-root")?.appendChild(popup.document.importNode(printable, true));

    void waitForPrintAssets(popup.document).then(() => {
      window.setTimeout(() => {
        popup.focus();
        popup.print();
      }, 250);
    });
    return;
  }

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.left = "-10000px";
  iframe.style.top = "0";
  iframe.style.width = "794px";
  iframe.style.height = "1123px";
  iframe.style.border = "0";
  iframe.style.opacity = "0";
  iframe.style.pointerEvents = "none";
  document.body.appendChild(iframe);

  const printWindow = iframe.contentWindow;
  const doc = iframe.contentDocument;
  if (!printWindow || !doc) {
    iframe.remove();
    window.print();
    return;
  }

  writePrintDocument(doc);
  doc.getElementById("invoice-root")?.appendChild(doc.importNode(printable, true));

  let cleanupTimer = 0;
  const cleanup = () => {
    window.clearTimeout(cleanupTimer);
    window.setTimeout(() => iframe.remove(), 1500);
  };
  printWindow.addEventListener("afterprint", cleanup, { once: true });
  cleanupTimer = window.setTimeout(cleanup, 60_000);

  void waitForPrintAssets(doc).then(() => {
    printWindow.focus();
    printWindow.print();
  });
}
