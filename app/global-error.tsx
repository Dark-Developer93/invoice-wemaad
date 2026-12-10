"use client";

import { useEffect, useMemo, useState } from "react";

import en from "@/messages/en.json";
import ar from "@/messages/ar.json";

function readLocale(): "en" | "ar" {
  if (typeof document === "undefined") return "en";
  const match = document.cookie.match(/(?:^|; )NEXT_LOCALE=(en|ar)/);
  return match?.[1] === "ar" ? "ar" : "en";
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [locale, setLocale] = useState<"en" | "ar">("en");

  useEffect(() => {
    setLocale(readLocale());
    console.error(error);
  }, [error]);

  const copy = useMemo(() => {
    const messages = locale === "ar" ? ar : en;
    return {
      title: messages.Errors.somethingWrong,
      body: messages.Errors.unexpected,
      retry: messages.Errors.tryAgain,
      home: messages.NotFound.cta,
      dir: locale === "ar" ? "rtl" : "ltr",
      lang: locale,
    };
  }, [locale]);

  return (
    <html lang={copy.lang} dir={copy.dir}>
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#F2EDE3",
          color: "#0C0F16",
          fontFamily: "Barlow, IBM Plex Sans Arabic, sans-serif",
          padding: "1.5rem",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "24rem",
            border: "1px solid #d6d0c4",
            background: "#faf7f1",
            padding: "1.5rem",
          }}
        >
          <div
            style={{
              border: "1px solid #0C0F16",
              display: "inline-block",
              padding: "0.35rem 0.5rem",
              marginBottom: "1rem",
            }}
          >
            <div
              style={{
                fontFamily: "Playfair Display, serif",
                fontSize: "0.75rem",
                letterSpacing: "0.16em",
                textTransform: "uppercase",
              }}
            >
              WeMaAd
            </div>
            <div
              style={{
                fontFamily: "Playfair Display, serif",
                fontSize: "0.625rem",
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                opacity: 0.7,
              }}
            >
              Invoice
            </div>
          </div>
          <div
            style={{
              width: "3.5rem",
              height: "2px",
              background: "#1BD8EB",
              marginBottom: "1rem",
            }}
          />
          <h1
            style={{
              fontFamily: "Playfair Display, serif",
              fontSize: "1.5rem",
              margin: "0 0 0.5rem",
            }}
          >
            {copy.title}
          </h1>
          <p
            style={{
              margin: "0 0 1.25rem",
              color: "#5c6270",
              fontSize: "0.875rem",
              lineHeight: 1.5,
            }}
          >
            {copy.body}
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <button
              type="button"
              onClick={reset}
              style={{
                width: "100%",
                border: "none",
                background: "#0C0F16",
                color: "#F2EDE3",
                padding: "0.65rem 1rem",
                textTransform: "uppercase",
                letterSpacing: "0.12em",
                fontSize: "0.75rem",
                cursor: "pointer",
              }}
            >
              {copy.retry}
            </button>
            <button
              type="button"
              onClick={() => {
                window.location.href = "/";
              }}
              style={{
                display: "block",
                width: "100%",
                boxSizing: "border-box",
                border: "1px solid #d6d0c4",
                background: "transparent",
                color: "#0C0F16",
                padding: "0.65rem 1rem",
                textAlign: "center",
                textTransform: "uppercase",
                letterSpacing: "0.12em",
                fontSize: "0.75rem",
                cursor: "pointer",
              }}
            >
              {copy.home}
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
