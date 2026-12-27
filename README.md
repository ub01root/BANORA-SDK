# 🛡️ banora-sdk

**Official JavaScript / TypeScript SDK for the [BANORA](https://github.com/ub01root/BANORA-Server) Global Moderation Network.**

Check whether a Minecraft or Discord identity is banned/blacklisted across the
network, and submit hidden moderation reports from your server, bot or app —
one API, API-key scoped permissions, zero friction.

[![npm version](https://img.shields.io/npm/v/banora-sdk)](https://www.npmjs.com/package/banora-sdk)
[![npm downloads](https://img.shields.io/npm/dm/banora-sdk)](https://www.npmjs.com/package/banora-sdk)
[![license](https://img.shields.io/npm/l/banora-sdk)](https://github.com/ub01root/BANORA-Server/blob/main/LICENSE)
[![types](https://img.shields.io/npm/types/banora-sdk)](https://www.npmjs.com/package/banora-sdk)

---

## ✨ Features

- 🔍 **Global lookup** — bans & blacklists across all connected communities
- 🚨 **Hidden reports** — submitted privately, reviewed locally + by BANORA staff before anything becomes public
- 🔑 **Scoped API keys** — `lookup:read`, `reports:create`
- 💪 **Typed errors** — every failure is a `BanoraApiError` with `status` + `code`
- 🪶 **Zero dependencies** — just `fetch`

## 📦 Install

```bash
npm install banora-sdk
```

## 🚀 Quick start

```ts
import { BanoraClient } from "banora-sdk";

const banora = new BanoraClient({
  apiKey: process.env.BANORA_API_KEY!,          // bna_... from your BANORA org admin
  baseUrl: "https://api-bonora.securityx.sbs",  // optional, this is the default in our infra
});

// Is this Minecraft player sanctioned anywhere on the network?
const result = await banora.lookup("minecraft", playerUuid);
if (result?.banned) {
  // kick the player ❌
}

// …or the one-liner:
if (await banora.isSanctioned("discord", userId)) {
  // kick / timeout / deny the action
}

// Report a cheater (stays hidden until reviewed)
await banora.submitReport({
  source: "minecraft",            // "minecraft" | "discord" | "api"
  platform: "minecraft",
  platformUserId: playerUuid,
  username: playerName,
  category: "cheating",
  summary: "Fly hacks observed at spawn",
  externalRef: "local-ticket-42", // optional, your internal ref
});
```

## 📚 API

### `new BanoraClient({ apiKey, baseUrl?, fetchImpl? })`

| Option | Description |
|---|---|
| `apiKey` | Organization API key (`bna_…`). Create it from the BANORA dashboard/API as an org admin. |
| `baseUrl` | API base URL. Default `https://api.banora.gg`. |
| `fetchImpl` | Custom `fetch` (tests, agents). Defaults to global `fetch`. |

### `lookup(platform, identifier) → LookupResult | null`

Global moderation lookup for a Minecraft UUID/username or Discord ID.
Returns `null` when the identity has no record.

```ts
type LookupResult = {
  identity: { platform; platformUserId; username };
  bans: Sanction[];        // active only
  blacklists: Sanction[];  // active only
  banned: boolean;
  blacklisted: boolean;
};
```

### `isSanctioned(platform, identifier) → boolean`

`true` if the identity has any active ban or blacklist.

### `submitReport(report) → { report }`

Creates a **hidden** report (`pending_local_review`). Nothing becomes public
until local staff approve it **and** BANORA staff give final approval.

### Errors

```ts
import { BanoraApiError } from "banora-sdk";

try {
  await banora.lookup("minecraft", uuid);
} catch (e) {
  if (e instanceof BanoraApiError) {
    console.log(e.status, e.code, e.message); // e.g. 403 FORBIDDEN "lacks scope"
  }
}
```

## 🔐 Scopes

| Scope | Allows |
|---|---|
| `lookup:read` | `lookup()` / `isSanctioned()` |
| `reports:create` | `submitReport()` |

## 🧩 Ecosystem

| Piece | Repo |
|---|---|
| 🌐 Website (users check status & appeal) | [BANORA-Web](https://github.com/ub01root/BANORA-Web) |
| 🖥️ API server | [BANORA-Server](https://github.com/ub01root/BANORA-Server) |
| ⛏️ Minecraft plugin (Paper/Folia, via JitPack) | [BANORA-Plugin](https://github.com/ub01root/BANORA-Plugin) |
| 🤖 Discord bot | inside BANORA-Server (`apps/discord-bot`) |

> The website is **end-user only** (view your status, link identities, appeal).
> All moderation **management** goes through this SDK / API with API keys.

## 📄 License

MIT © SecurityX Technologies
