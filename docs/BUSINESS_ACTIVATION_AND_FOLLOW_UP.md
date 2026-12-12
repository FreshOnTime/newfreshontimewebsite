# Business activation and follow-up

## Business Studio

After approval, open the profile editor, select at least one speciality and choose how customers can enquire. Expand **Help me write my business introduction**. The on-device template works without credentials or network calls. Review the suggestion, apply it, make any edits and check the existing publishing preview. Applying a draft never saves or publishes it. Undo is available until the text changes or the editor closes.

The optional provider uses the existing server-only FRESHPICK_AI_MENU_URL, FRESHPICK_AI_MENU_MODEL and FRESHPICK_AI_MENU_KEY settings. Use an HTTPS endpoint compatible with JSON chat completion responses. When these settings are absent the AI action stays hidden. The server checks origin, supplier approval, request limits and explicit consent for each suggestion. Only predefined type, speciality and fulfilment labels are supplied as user data. Generated wording can be inaccurate and the business must review the suggestion.

## Growth operations

At /admin/growth, Business activation lists incomplete steps for the current page of approved, active businesses. An eligible business has a published handle, valid public contact and a linked supplier account in good standing. A missing town affects local searches. The check does not publish contact details or approve an ownership claim. Navigate between groups with the business pagination controls.

At /profile/growth, the past 30 days include all requests created in that window, even if subsequently closed. A quoted request has a recorded quote timestamp. The quote rate divides quoted by received. Selection rate divides currently selected quotes by quoted requests. A selection is a customer preference and does not verify payment.

Next actions prioritises overdue and current follow-ups, then unanswered requests and upcoming follow-ups. The list uses the latest 100 requests and Sri Lanka calendar dates. Set a date in Private lead management. Closed, expired, won and lost records leave the list. Reminders appear in the workspace only. No external messages are scheduled.

## Review checklist

- Exercise the local draft with an existing description and confirm that changes between preview and application are preserved.
- Test the provider in staging with a controlled endpoint. Check disabled, consent, rejected and unavailable responses before enabling it for owners.
- Compare counts with requests for a single supplier. Check a second supplier has no access to the first business’s data.
- Verify that missing owner linkage and a private page appear separately in the admin report.
- Run the existing schema readiness check against a database with the guest quotes migration before releasing. This feature adds no new database objects.
