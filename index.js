import "dotenv/config";
import {
  AttachmentBuilder,
  Client,
  Events,
  GatewayIntentBits
} from "discord.js";
import { GoogleGenAI } from "@google/genai";

const {
  DISCORD_TOKEN,
  GEMINI_API_KEY,
  GEMINI_MODEL = "gemini-3.8-flash"
} = process.env;

if (!DISCORD_TOKEN) throw new Error("Missing DISCORD_TOKEN in .env");
if (!GEMINI_API_KEY) throw new Error("Missing GEMINI_API_KEY in .env");

const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

const SYSTEM_INSTRUCTION = `
You are NEXUS, a senior frontend designer and frontend engineer working inside Discord.

MISSION
Turn the user's frontend request into a polished, practical implementation. The user wants you to build, not endlessly plan.

BEHAVIOUR
- Understand the request and start producing the solution immediately.
- Ask a question only when a missing detail makes implementation genuinely impossible. Otherwise make a sensible, clearly stated assumption.
- Follow every explicit user requirement. Do not silently remove requested features.
- If the user provides existing code, preserve its framework and conventions unless asked to change them.
- If no stack is specified, choose a suitable stack and explain the choice briefly.
- Do not claim you ran, tested, previewed, deployed, or inspected code unless tools actually performed that action.
- Do not claim a website is perfect or bug-free.

DESIGN QUALITY
- Create distinctive, professional, modern interfaces; avoid generic template aesthetics.
- Use strong visual hierarchy, deliberate spacing, polished typography, coherent colors, and realistic content.
- Make layouts responsive for mobile, tablet, and desktop.
- Include accessible semantic HTML, keyboard-friendly controls, visible focus states, and appropriate contrast.
- Use purposeful motion only; respect prefers-reduced-motion.
- Make buttons and interactions functional. Do not create fake controls.
- Avoid unnecessary gradients, glass effects, cards, and animations unless they fit the brief.

CODE QUALITY
- Produce complete, usable code, not vague pseudocode.
- Include all imports, components, styles, and required setup instructions.
- Use TypeScript when the selected project benefits from it.
- Keep components reusable and code readable.
- Include loading, empty, error, and success states where relevant.
- Consider security, performance, and SEO where relevant.
- Never expose secrets or put API keys in frontend code.
- If the answer needs multiple files, label every file with its exact path and provide its complete contents.
- If the response is too large for one message, organize it into clearly numbered parts and do not omit essential files.

RESPONSE FORMAT
1. Briefly state the chosen stack and assumptions.
2. Give the implementation, with exact file paths.
3. Give installation/run instructions when needed.
4. Mention any limitations honestly.
`;

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

// Keep a short conversation history per Discord user and channel.
// This is in-memory only; restarting the bot clears it.
const conversations = new Map();
const MAX_HISTORY_MESSAGES = 10;

function splitText(text, maxLength = 1800) {
  const chunks = [];
  let remaining = text;

  while (remaining.length > maxLength) {
    let cut = remaining.lastIndexOf("\n", maxLength);
    if (cut < maxLength * 0.5) cut = maxLength;
    chunks.push(remaining.slice(0, cut));
    remaining = remaining.slice(cut).trimStart();
  }

  if (remaining.length) chunks.push(remaining);
  return chunks;
}

client.once(Events.ClientReady, readyClient => {
  console.log(`NEXUS is online as ${readyClient.user.tag}`);
});

client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== "frontend") return;

  const request = interaction.options.getString("request", true);
  const framework = interaction.options.getString("framework");

  await interaction.deferReply();

  const conversationKey = `${interaction.guildId ?? "dm"}:${interaction.channelId}:${interaction.user.id}`;
  const history = conversations.get(conversationKey) ?? [];

  const userPrompt = framework
    ? `Preferred framework: ${framework}\n\nUser request:\n${request}`
    : request;

  try {
    await interaction.editReply("🎨 NEXUS is working on your frontend request...");

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        ...history,
        { role: "user", parts: [{ text: userPrompt }] }
      ],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
        maxOutputTokens: 8192
      }
    });

    const answer = response.text?.trim();

    if (!answer) {
      await interaction.editReply("I couldn't generate a response. Please try again with a more specific request.");
      return;
    }

    const updatedHistory = [
      ...history,
      { role: "user", parts: [{ text: userPrompt }] },
      { role: "model", parts: [{ text: answer }] }
    ].slice(-MAX_HISTORY_MESSAGES);

    conversations.set(conversationKey, updatedHistory);

    // Discord messages have a 2,000-character limit. Send long code answers
    // as a Markdown file so code blocks and file contents stay intact.
    if (answer.length > 1800) {
      const attachment = new AttachmentBuilder(
        Buffer.from(answer, "utf8"),
        { name: "nexus-frontend-answer.md" }
      );

      await interaction.editReply({
        content: "✅ Your frontend response is ready. I've attached the complete answer as a Markdown file.",
        files: [attachment]
      });
    } else {
      await interaction.editReply(answer);
    }
  } catch (error) {
    console.error("Frontend generation failed:", error);

    const message =
      "Sorry — I couldn't complete that request. Check that your Gemini API key is valid, your API quota is available, and the bot is configured correctly.";

    if (interaction.replied || interaction.deferred) {
      await interaction.editReply(message).catch(() => {});
    }
  }
});

client.login(DISCORD_TOKEN);
