"use client";

export default function GlobalError() {
  return (
    <html lang="uz">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100dvh", margin: 0, background: "#f4f6f9", color: "#142847" }}>
        <div style={{ textAlign: "center", padding: 20, maxWidth: 420 }}>
          <h1 style={{ fontSize: 22 }}>Sahifa yuklanmadi · Страница не загрузилась</h1>
          <p style={{ color: "#3d4f6b", lineHeight: 1.5 }}>Sahifani yangilang. / Обновите страницу.</p>
          <button onClick={() => window.location.reload()} style={{ marginTop: 12, padding: "12px 20px", borderRadius: 12, border: 0, background: "#1e4fd8", color: "#fff", fontSize: 15, fontWeight: 600 }}>
            Yangilash / Обновить
          </button>
        </div>
      </body>
    </html>
  );
}
