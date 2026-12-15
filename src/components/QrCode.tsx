import QRCode from "qrcode";

export async function QrCode({
  url,
  label,
  size = 128,
}: {
  url: string;
  label?: string;
  size?: number;
}) {
  const svg = await QRCode.toString(url, {
    type: "svg",
    margin: 1,
    width: size,
    color: {
      dark: "#111827",
      light: "#ffffff",
    },
  });

  return (
    <div className="inline-flex flex-col items-center gap-1.5">
      <div
        className="overflow-hidden rounded-lg border border-line bg-white p-1.5"
        style={{ width: size + 14, height: size + 14 }}
        role="img"
        aria-label={label ?? "QR code"}
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      {label && <span className="text-[11.5px] text-muted">{label}</span>}
    </div>
  );
}
