"use client";
import { trackEvent } from "@/lib/analytics";
import { useMemo, useState } from "react";
import Link from "next/link";
import { menuQr } from "@/lib/menuQr";
import { shareTarget } from "@/lib/storefrontShare";
export default function BusinessMarketingKit({
  name,
  profilePath,
  hasMenu,
}: {
  name: string;
  profilePath: string;
  hasMenu: boolean;
}) {
  const [notice, setNotice] = useState(""),
    [choice, choose] = useState(hasMenu);
  const menu = hasMenu && choice;
  const target = shareTarget(name, profilePath, menu);
  const qr = useMemo(() => {
    try {
      return menuQr(target.url);
    } catch {
      return null;
    }
  }, [target.url]);
  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(label + " copied.");
      trackEvent("share_business", { method: "copy" });
    } catch {
      setNotice("Select the text above to copy it manually.");
    }
  }
  async function share() {
    if (!navigator.share) return copy(target.url, "Link");
    try {
      await navigator.share({
        title: target.title,
        text: target.text,
        url: target.url,
      });
      trackEvent("share_business", { method: "native" });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      await copy(target.url, "Link");
    }
  }
  return (
    <section
      className="fp2-marketing-kit ws-panel"
      aria-labelledby="marketing-kit-heading"
    >
      <div className="ws-dashboard-heading">
        <div>
          <p className="fp26-label">Share your business</p>
          <h2 id="marketing-kit-heading">Your free marketing kit</h2>
          <p>
            {hasMenu
              ? "Choose where customers land when they scan or tap."
              : "Share your profile now. Publish your first offering to unlock menu sharing."}
          </p>
        </div>
      </div>
      <div
        className="mb-5 flex flex-wrap gap-2"
        role="group"
        aria-label="Sharing destination"
      >
        {([false, true] as const).map((v) => (
          <button
            type="button"
            key={String(v)}
            disabled={v && !hasMenu}
            aria-pressed={v === menu}
            className={
              "ws-button " +
              (v === menu ? "ws-button-primary" : "ws-button-outline")
            }
            onClick={() => {
              choose(v);
              setNotice("");
            }}
          >
            {v ? "Digital menu" : "Business page"}
          </button>
        ))}
      </div>
      <div className="grid gap-6 md:grid-cols-[12rem_1fr]">
        <div className="grid content-start gap-3">
          {qr ? (
            <>
              <svg
                viewBox={"0 0 " + qr.dimension + " " + qr.dimension}
                role="img"
                aria-label={"QR code for " + target.title}
                className="w-full max-w-48 border border-border bg-white"
                shapeRendering="crispEdges"
              >
                <rect width="100%" height="100%" fill="white" />
                <path d={qr.path} fill="black" />
              </svg>
              <a
                className="ws-button ws-button-outline justify-center"
                download={
                  menu ? "freshpick-menu-qr.svg" : "freshpick-profile-qr.svg"
                }
                href={
                  "data:image/svg+xml;charset=utf-8," +
                  encodeURIComponent(qr.svg)
                }
              >
                Save QR code
              </a>
            </>
          ) : (
            <p>QR unavailable. Share the link instead.</p>
          )}
          <Link href={target.path} className="text-sm font-semibold underline">
            {menu ? "Open printable menu" : "View public page"}
          </Link>
        </div>
        <div className="grid min-w-0 content-start gap-3">
          <label className="grid gap-1 text-sm font-semibold">
            Public link
            <input
              readOnly
              value={target.url}
              className="min-h-11 w-full min-w-0 rounded-md border border-border bg-background px-3 text-sm font-normal"
              onFocus={(e) => e.target.select()}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="ws-button ws-button-primary"
              onClick={() => void share()}
            >
              Share or copy link
            </button>
            <button
              type="button"
              className="ws-button ws-button-outline"
              onClick={() => void copy(target.url, "Link")}
            >
              {menu ? "Copy menu link" : "Copy business link"}
            </button>
          </div>
          <label className="grid gap-1 text-sm font-semibold">
            Suggested social caption
            <textarea
              readOnly
              rows={3}
              value={target.caption}
              className="min-w-0 rounded-md border border-border bg-background p-3 text-sm font-normal"
              onFocus={(e) => e.target.select()}
            />
          </label>
          <button
            type="button"
            className="ws-button ws-button-outline justify-self-start"
            onClick={() => void copy(target.caption, "Caption")}
          >
            Copy caption
          </button>
        </div>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        Test the QR code before printing. It points to the selected public page.
        Changing this selection won’t update printed codes.
      </p>
      <p role="status">{notice}</p>
    </section>
  );
}
