"use client";

export default function GlobalError() {
  return (
    <html lang="uz">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          display: "grid",
          placeItems: "center",
          minHeight: "100dvh",
          margin: 0,
          background: "#f2f4f7",
          color: "#111827",
        }}
      >
        <div
          style={{
            textAlign: "center",
            padding: 24,
            maxWidth: 420,
            background: "#ffffff",
            border: "1px solid #e2e6ec",
            borderRadius: 12,
          }}
        >
          <h1 style={{ fontSize: 20, margin: 0 }}>Sahifa yuklanmadi · Страница не загрузилась</h1>
          <p style={{ color: "#374151", lineHeight: 1.5, marginTop: 10 }}>Sahifani yangilang. / Обновите страницу.</p>
          <button
            onClick={() => window.location.reload()}
            style={{
              marginTop: 12,
              padding: "10px 18px",
              borderRadius: 10,
              border: 0,
              background: "#0f766e",
              color: "#fff",
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Yangilash / Обновить
          </button>
        </div>
      </body>
    </html>
  );
}
