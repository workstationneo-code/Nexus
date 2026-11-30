import "dotenv/config";
import { REST, Routes, SlashCommandBuilder } from "discord.js";

const { DISCORD_TOKEN, DISCORD_CLIENT_ID } = process.env;

if (!DISCORD_TOKEN || !DISCORD_CLIENT_ID) {
  throw new Error("Missing DISCORD_TOKEN or DISCORD_CLIENT_ID in .env");
}

const commands = [
  new SlashCommandBuilder()
    .setName("frontend")
    .setDescription("Ask NEXUS to design, build, explain, or fix frontend code.")
    .addStringOption(option =>
      option
        .setName("request")
        .setDescription("Describe exactly what you want the frontend to do or look like.")
        .setRequired(true)
        .setMaxLength(4000)
    )
    .addStringOption(option =>
      option
        .setName("framework")
        .setDescription("Preferred framework (optional).")
        .setRequired(false)
        .addChoices(
          { name: "Choose for me", value: "Choose the best fit" },
          { name: "HTML / CSS / JavaScript", value: "HTML, CSS and JavaScript" },
          { name: "React", value: "React" },
          { name: "Next.js", value: "Next.js" },
          { name: "Vue", value: "Vue" },
          { name: "Angular", value: "Angular" },
          { name: "Svelte", value: "Svelte" },
          { name: "Astro", value: "Astro" }
        )
    )
    .toJSON()
];

const rest = new REST({ version: "10" }).setToken(DISCORD_TOKEN);

await rest.put(
  Routes.applicationCommands(DISCORD_CLIENT_ID),
  { body: commands }
);

console.log("Successfully registered the /frontend command.");
