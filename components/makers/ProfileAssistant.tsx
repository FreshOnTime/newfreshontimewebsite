"use client";
import { useState, type RefObject } from "react";
import { authenticatedApiFetch } from "@/lib/api/authenticated-fetch";
import { profileFacts, localIntroduction } from "@/lib/profileAssistant";

export default function ProfileAssistant({
  form,
  aiEnabled,
}: {
  aiEnabled: boolean;
  form: RefObject<HTMLFormElement | null>;
}) {
  const [consent, allow] = useState(false);
  const [busy, lock] = useState(false);
  const [notice, say] = useState("");
  const [draft, show] = useState<{
    text: string;
    original: string;
    facts: string;
    ai: boolean;
  } | null>(null);
  const [undo, remember] = useState<{ before: string; after: string } | null>(
    null,
  );
  function current() {
    const el = form.current;
    if (!el) return;
    const f = new FormData(el);
    const facts = profileFacts.safeParse({
      type: f.get("businessType"),
      specialties: f.getAll("businessSpecialties"),
      fulfilment: f.get("fulfilment"),
    });
    const bio = el.elements.namedItem("bio") as HTMLTextAreaElement;
    return { bio, facts: facts.success ? facts.data : null };
  }
  async function prepare(ai: boolean) {
    const fields = current();
    if (!fields || busy) return;
    show(null);
    say("");
    const { facts, bio } = fields;
    if (!facts) {
      say("Choose at least one business speciality above first.");
      return;
    }
    const original = bio.value;
    lock(true);
    try {
      let text = localIntroduction(facts);
      if (ai) {
        if (!consent) return;
        const response = await authenticatedApiFetch(
          "/api/suppliers/profile-assist",
          { method: "POST", body: JSON.stringify({ facts, consent }) },
        );
        const body = await response.json();
        if (!response.ok || !body.bio) {
          say(body.error || "Try the local draft.");
          return;
        }
        text = body.bio;
      }
      show({ text, original, facts: JSON.stringify(facts), ai });
    } catch {
      say("Could not reach the assistant. Try the local draft.");
    } finally {
      lock(false);
      allow(false);
    }
  }
  function change(revert = false) {
    const fields = current();
    if (!fields) return;
    const { bio, facts } = fields;
    if (revert && undo) {
      if (bio.value !== undo.after) {
        say("Your description changed. Your edits have been kept.");
        remember(null);
        return;
      }
      bio.value = undo.before;
      remember(null);
    } else if (draft) {
      if (
        bio.value !== draft.original ||
        JSON.stringify(facts) !== draft.facts
      ) {
        say("Your profile changed. Create a new draft to keep your edits.");
        show(null);
        return;
      }
      remember({ before: bio.value, after: draft.text });
      bio.value = draft.text;
    } else return;
    bio.dispatchEvent(new Event("input", { bubbles: true }));
    show(null);
    say(
      revert
        ? "Previous text restored."
        : "Added to the form. Review and save when ready.",
    );
    bio.focus();
  }
  return (
    <details className="md:col-span-2 border rounded-xl p-4 text-sm">
      <summary className="font-semibold cursor-pointer">
        Help me write my business introduction
      </summary>
      <div className="mt-3 space-y-3">
        <p>
          Use your selected specialities and service options. You can edit every
          word before saving.
        </p>
        <button
          type="button"
          disabled={busy}
          className="ws-button ws-button-outline"
          onClick={() => prepare(false)}
        >
          Draft on this device
        </button>
        {aiEnabled && (
          <>
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                className="mt-1"
                checked={consent}
                disabled={busy}
                onChange={(e) => allow(e.target.checked)}
              />
              I agree to send only my business type, selected specialities and
              service option to the configured AI provider for this draft.
            </label>
            <button
              type="button"
              className="ws-button ws-button-outline disabled:opacity-50"
              disabled={!consent || busy}
              onClick={() => prepare(true)}
            >
              Suggest with AI
            </button>
          </>
        )}
        {draft && (
          <div className="bg-[#eff7e6] text-[#19271f] rounded-lg p-4 space-y-2">
            <strong>{draft.ai ? "AI suggestion" : "Local draft"}</strong>
            <p>{draft.text}</p>
            <p>Check each detail before using this text.</p>
            <button
              type="button"
              className="ws-button ws-button-primary"
              onClick={() => change()}
            >
              {draft.original ? "Replace description" : "Use this introduction"}
            </button>
          </div>
        )}
        {undo && (
          <button
            type="button"
            className="underline"
            onClick={() => change(true)}
          >
            Undo replacement
          </button>
        )}
        <p role="status">{busy ? "Preparing draft…" : notice}</p>
      </div>
    </details>
  );
}
