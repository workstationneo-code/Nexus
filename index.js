import "dotenv/config";
import { AttachmentBuilder, Client, Events, GatewayIntentBits } from "discord.js";

const { DISCORD_TOKEN, OPENROUTER_API_KEY, OPENROUTER_MODEL = "particle-ai/particle-1:free" } = process.env;
if (!DISCORD_TOKEN) throw new Error("Missing DISCORD_TOKEN in .env");
if (!OPENROUTER_API_KEY) throw new Error("Missing OPENROUTER_API_KEY in .env");

const SYSTEM_INSTRUCTION = [
  "You are NEXUS, a senior frontend designer and engineer.",
  "Build polished, distinctive, responsive, accessible websites from user requests.",
  "Avoid generic AI-template aesthetics. Use strong hierarchy, deliberate spacing, polished typography, and realistic content.",
  "Produce complete usable code with exact file paths, imports, styles, and setup instructions.",
  "Make interactions functional and include loading, empty, error, and success states where relevant.",
  "Never expose secrets or put API keys in frontend code. Do not claim to test, preview, or deploy code unless you actually did.",
  "Ask questions only when implementation is genuinely impossible without clarification. Otherwise make sensible assumptions."
].join("\\n");

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
const conversations = new Map();
const MAX_HISTORY_MESSAGES = 10;
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

client.once(Events.ClientReady, readyClient => {
  console.log("NEXUS is online as " + readyClient.user.tag);
});

client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand() || interaction.commandName !== "frontend") return;

  const request = interaction.options.getString("request", true);
  const framework = interaction.options.getString("framework");
  await interaction.deferReply();

  const key = (interaction.guildId ?? "dm") + ":" + interaction.channelId + ":" + interaction.user.id;
  const history = conversations.get(key) ?? [];
  const prompt = framework ? "Preferred framework: " + framework + "\\n\\nUser request:\\n" + request : request;

  try {
    await interaction.editReply("🎨 NEXUS is working on your frontend request...");
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + OPENROUTER_API_KEY,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://github.com/workstationneo-code/Nexus",
        "X-Title": "NEXUS Frontend AI"
      },
      body: JSON.stringify({
        model: OPENROUTER_MODEL,
        messages: [{ role: "system", content: SYSTEM_INSTRUCTION }, ...history, { role: "user", content: prompt }],
        temperature: 0.7,
        max_tokens: 8192
      }),
      signal: AbortSignal.timeout(120000)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error("OpenRouter HTTP " + response.status + ": " + (data?.error?.message || "Request failed"));
    }

    const answer = data?.choices?.[0]?.message?.content?.trim();
    if (!answer) throw new Error("OpenRouter returned an empty response.");

    conversations.set(key, [
      ...history,
      { role: "user", content: prompt },
      { role: "assistant", content: answer }
    ].slice(-MAX_HISTORY_MESSAGES));

    if (answer.length > 1800) {
      const attachment = new AttachmentBuilder(Buffer.from(answer, "utf8"), { name: "nexus-frontend-answer.md" });
      await interaction.editReply({
        content: "✅ Your frontend response is ready. The complete answer is attached as a Markdown file.",
        files: [attachment]
      });
    } else {
      await interaction.editReply(answer);
    }
  } catch (error) {
    console.error("Frontend generation failed:", error);
    let message = "NEXUS could not complete that request. Please try again.";
    const detail = String(error.message || error);

    if (error.name === "TimeoutError" || error.name === "AbortError") {
      message = "The AI request timed out. Please try again.";
    } else if (detail.includes("401")) {
      message = "OpenRouter rejected the API key. Check OPENROUTER_API_KEY in your local .env file.";
    } else if (detail.includes("429")) {
      message = "The free model is busy or its usage limit was reached. Wait and try again.";
    } else if (detail.includes("402")) {
      message = "OpenRouter says this request requires credits. Check that the selected model is a free model.";
    } else if (detail.includes("404")) {
      message = "The selected OpenRouter model was not found. Check OPENROUTER_MODEL in your local .env file.";
    }

    await interaction.editReply(message).catch(() => {});
  }
});

client.login(DISCORD_TOKEN);
