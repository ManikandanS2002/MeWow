// Supabase Edge Function (Deno / TypeScript)
// Deploy with: supabase functions deploy ai-assist
// Requires server-side secrets: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, OPENAI_API_KEY

// @ts-expect-error Deno global in Supabase Edge Runtime
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface AIRequestBody {
  action: "categorize_expense" | "summarize_notes";
  input: string;
}

// @ts-expect-error Deno.serve in Supabase Edge Runtime
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing Authorization" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // @ts-expect-error Deno.env
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    // @ts-expect-error Deno.env
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    // @ts-expect-error Deno.env
    const openAiKey = Deno.env.get("OPENAI_API_KEY") ?? "";

    const adminClient = createClient(supabaseUrl, serviceKey);
    const jwt = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: authError,
    } = await adminClient.auth.getUser(jwt);

    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: profile, error: profileErr } = await adminClient
      .from("profiles")
      .select("subscription_tier, ai_credits_balance")
      .eq("id", user.id)
      .single();

    if (profileErr || !profile) {
      return new Response(JSON.stringify({ error: "Profile not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const isUnlimited =
      profile.subscription_tier === "pro" ||
      profile.subscription_tier === "duo";

    let nextBalance = profile.ai_credits_balance as number;
    if (!isUnlimited) {
      if (nextBalance <= 0) {
        return new Response(
          JSON.stringify({
            error: "INSUFFICIENT_CREDITS",
            message: "Upgrade to Pro or Duo for unlimited AI credits.",
          }),
          {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const { data: updated, error: updateErr } = await adminClient
        .from("profiles")
        .update({ ai_credits_balance: nextBalance - 1 })
        .eq("id", user.id)
        .gt("ai_credits_balance", 0)
        .select("ai_credits_balance")
        .single();

      if (updateErr || !updated) {
        return new Response(
          JSON.stringify({ error: "INSUFFICIENT_CREDITS" }),
          {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      nextBalance = updated.ai_credits_balance as number;
    }

    const body = (await req.json()) as AIRequestBody;
    const systemPrompt =
      body.action === "categorize_expense"
        ? "Return a single concise expense category (Food, Housing, Transport, Utilities, Health, or Other)."
        : "Summarize the provided personal notes in 2 concise bullet points.";

    if (!openAiKey) {
      return new Response(
        JSON.stringify({ error: "AI provider key not configured on server" }),
        {
          status: 503,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const aiRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openAiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: String(body.input ?? "").slice(0, 2000) },
        ],
        max_tokens: 150,
      }),
    });

    const aiJson = await aiRes.json();
    const result =
      aiJson?.choices?.[0]?.message?.content?.trim() ?? "No response";

    return new Response(
      JSON.stringify({
        result,
        creditsRemaining: isUnlimited ? null : nextBalance,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch {
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
