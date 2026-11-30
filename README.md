# NEXUS Frontend AI — Discord bot starter

This starter bot adds a `/frontend` command powered by Google's Gemini API.
It can generate, explain, redesign, and fix frontend code, and keeps a short
conversation history per user and channel while the process is running.

## Requirements

- Node.js 22 or newer
- A Discord application and bot token
- A Gemini API key from Google AI Studio

## 1. Install

Open this folder in VS Code. Open Terminal → New Terminal, then run:

```bash
npm install
```

## 2. Configure secrets

1. Rename `.env.example` to `.env`.
2. Put your Discord bot token in `DISCORD_TOKEN`.
3. Put your Discord Application ID in `DISCORD_CLIENT_ID`.
4. Put your Gemini API key in `GEMINI_API_KEY`.
5. Save the file.

Never share `.env`, bot tokens, or API keys. Never upload `.env` to GitHub.

## 3. Register the slash command

Run:

```bash
npm run register
```

## 4. Start the bot

Run:

```bash
npm start
```

You should see `NEXUS is online` in the terminal. In your Discord server,
type `/frontend` and enter a request.

Example:
"Build a premium responsive landing page for a futuristic cybersecurity
company using React and Tailwind CSS. Include a navbar, hero, feature
sections, pricing, testimonials, FAQ and footer."

## Discord setup

The bot needs the `bot` and `applications.commands` OAuth2 scopes.
For this slash-command version, the bot needs:
- View Channels
- Send Messages
- Attach Files

The code uses only the `Guilds` Gateway intent. It does not need the
Message Content privileged intent.

## What this version does not do yet

This is the first AI response/code-generation version. It does not yet:
- create project files on disk,
- install packages for generated projects,
- run a development server,
- use a browser to inspect the rendered site,
- automatically fix issues by running tests,
- create GitHub repositories or deploy websites.

Those capabilities require a separate, sandboxed coding workspace and will
be added as the next stage. Do not let an AI-generated project run arbitrary
commands on your main computer or server.
