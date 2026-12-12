import { requireAuth } from "@/lib/auth";
import { checkRateLimit, validateOrigin } from "@/lib/middleware/adminAuth";
import {
  approvedGrowthSupplier,
  growthReply as reply,
} from "@/lib/growthAccess";
import { menuAiConfig } from "@/lib/menuAiIntake";
import {
  profilePrompt,
  publicFacts,
  readIntroduction,
} from "@/lib/profileAssistant";

export const POST = requireAuth(async (req) => {
  if (!validateOrigin(req)) return reply({ error: "Invalid origin." }, 403);
  const user = req.user!;
  if (user.role !== "supplier")
    return reply({ error: "Supplier access required." }, 403);
  if (!checkRateLimit("profile-assist:" + user.userId, 3, 60000))
    return reply({ error: "Please wait a minute or use a local draft." }, 429);
  const input = profilePrompt.safeParse(await req.json().catch(() => null));
  if (!input.success)
    return reply(
      { error: "Choose your specialities and confirm AI processing." },
      400,
    );
  const config = menuAiConfig(process.env);
  if (!config)
    return reply(
      {
        error: "AI assistance is not configured. Use the local draft instead.",
      },
      503,
    );
  try {
    if (!(await approvedGrowthSupplier(user.userId, user.role)))
      return reply({ error: "Approved business access required." }, 403);
    const response = await fetch(config.url, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(12000),
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + config.key,
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0,
        max_tokens: 220,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "Draft a short first-person plural introduction for a Sri Lankan food business. Use only the supplied offerings and fulfilment option. Invite a relevant enquiry. No invented details, contact information, prices, locations, ingredients, dietary or quality claims, guarantees, hashtags or links. Use plain English in two sentences under 420 characters. Return a JSON object containing only the string field bio.",
          },
          {
            role: "user",
            content: JSON.stringify(publicFacts(input.data.facts)),
          },
        ],
      }),
    });
    const bio = response.ok
      ? readIntroduction(
          (await response.json())?.choices?.[0]?.message?.content,
        )
      : null;
    if (bio) return reply({ bio });
  } catch {
    /* Provider or database errors must not expose credentials or content. */
  }
  return reply(
    {
      error: "No usable AI suggestion. Try the local draft or write your own.",
    },
    502,
  );
});
