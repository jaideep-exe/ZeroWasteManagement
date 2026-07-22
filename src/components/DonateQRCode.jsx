import { useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Download, Printer, QrCode } from "lucide-react";

// A printable QR code pointing straight at the Donate form. Meant for hotels,
// grocers, and bakeries to stick up at their counter so anyone can scan and
// post a listing without typing a URL or installing anything.

export default function DonateQRCode() {
  const [open, setOpen] = useState(false);
  const svgWrapperRef = useRef(null);
  const donateUrl = `${window.location.origin}/donate`;

  const handleDownload = () => {
    const svgEl = svgWrapperRef.current?.querySelector("svg");
    if (!svgEl) return;

    const svgData = new XMLSerializer().serializeToString(svgEl);
    const canvas = document.createElement("canvas");
    const size = 512;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");

    const img = new Image();
    const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      URL.revokeObjectURL(url);

      const link = document.createElement("a");
      link.download = "zerowaste-donate-qr.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
    };
    img.src = url;
  };

  const handlePrint = () => {
    const printWindow = window.open("", "_blank", "width=420,height=560");
    if (!printWindow) return;
    const svgEl = svgWrapperRef.current?.querySelector("svg");
    const svgMarkup = svgEl ? svgEl.outerHTML : "";
    printWindow.document.write(`
      <html>
        <head><title>ZeroWaste — scan to donate</title></head>
        <body style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;margin:0;font-family:sans-serif;">
          <h2 style="margin-bottom:8px;">Scan to donate surplus food</h2>
          <div style="padding:20px;background:#fff;">${svgMarkup}</div>
          <p style="color:#666;font-size:13px;margin-top:12px;">ZeroWaste Network — ${donateUrl}</p>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  return (
    <div className="bg-char-800/60 border border-char-700 rounded-xl p-4">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 text-sm text-moss-400 hover:text-moss-300 w-full"
      >
        <QrCode size={15} />
        {open ? "Hide printable QR code" : "Get a printable QR code for your counter"}
      </button>

      {open && (
        <div className="mt-4 flex flex-col items-center gap-4">
          <p className="text-xs text-paper/50 text-center">
            Print this and stick it up at your hotel, shop, or kitchen — anyone can scan it to open this
            donation form directly, no app or typing required.
          </p>
          <div ref={svgWrapperRef} className="bg-paper p-4 rounded-lg">
            <QRCodeSVG value={donateUrl} size={180} bgColor="#F6F0E4" fgColor="#14201C" level="M" />
          </div>
          <div className="flex gap-2 w-full">
            <button
              type="button"
              onClick={handleDownload}
              className="flex-1 flex items-center justify-center gap-2 bg-char-700 hover:bg-char-600 text-paper text-sm font-medium py-2 rounded-lg transition-colors"
            >
              <Download size={14} /> Download PNG
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="flex-1 flex items-center justify-center gap-2 bg-char-700 hover:bg-char-600 text-paper text-sm font-medium py-2 rounded-lg transition-colors"
            >
              <Printer size={14} /> Print
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
