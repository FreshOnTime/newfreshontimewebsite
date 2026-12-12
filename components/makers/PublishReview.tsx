"use client";
import { useEffect, useState, type RefObject } from "react";
import { absoluteUrl } from "@/lib/config/site";
const channels = {
  phone: "WhatsApp",
  publicPhone: "Telephone",
  publicEmail: "Email",
  website: "Website",
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
};
export default function PublishReview({
  form,
  name,
  live,
  busy,
}: {
  form: RefObject<HTMLFormElement | null>;
  name: string;
  live: boolean;
  busy: boolean;
}) {
  const [preview, set] = useState<{
    path: string;
    town: string;
    bio: string;
    contacts: string[];
    publish: boolean;
  }>();
  useEffect(() => {
    const el = form.current;
    if (!el) return;
    function sync() {
      if (!el) return;
      const value = (key: string) =>
        (el.elements.namedItem(key) as HTMLInputElement | null)?.value.trim() ||
        "";
      const contacts = Object.entries(channels)
        .filter(([key]) => value(key))
        .map(([key, label]) => label + " · " + value(key));
      set({
        path: value("handle"),
        town: value("town"),
        bio: value("bio"),
        contacts,
        publish: (el.elements.namedItem("published") as HTMLInputElement)
          .checked,
      });
    }
    sync();
    el.addEventListener("input", sync);
    el.addEventListener("change", sync);
    return () => {
      el.removeEventListener("input", sync);
      el.removeEventListener("change", sync);
    };
  }, [form, live]);
  if (!preview) return null;
  return (
    <div className="md:col-span-2 rounded-xl border p-5 [overflow-wrap:anywhere]">
      <p className="fp26-label">Review before saving</p>
      <h3 className="mt-2 font-serif text-2xl">{name}</h3>
      <p>{preview.town || "Add a town"}</p>
      {preview.path && (
        <p className="text-sm">{absoluteUrl("/makers/" + preview.path)}</p>
      )}
      <p className="my-3 whitespace-pre-line">{preview.bio}</p>
      <h4 className="font-semibold">Customer contact options</h4>
      {preview.contacts.length ? (
        <ul>
          {preview.contacts.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      ) : (
        <p>
          Add at least one public contact to receive enquiries. Your
          registration number stays private.
        </p>
      )}
      <p role="status" className="my-3">
        {preview.publish
          ? live
            ? "Changes will be public."
            : "Saving will publish this page and its published offerings and stories."
          : live
            ? "Saving will hide your public page."
            : "This page will stay private."}
      </p>
      <button
        type="submit"
        className="ws-button ws-button-primary"
        disabled={busy}
      >
        {busy
          ? "Saving…"
          : preview.publish
            ? live
              ? "Update public page"
              : "Publish my page"
            : live
              ? "Make page private"
              : "Save private profile"}
      </button>
    </div>
  );
}
