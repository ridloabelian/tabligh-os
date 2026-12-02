---
name: tabligh-repurpose
description: >-
  Use this skill when transforming 1 long-form essay, Zettelkasten note, or
  9:16 video manifest into a native 9-channel `publish.json` release bundle,
  validating constraints/MP4 faststart, and orchestrating tabligh-os publishing
  with Physical Approval Gate governance and per-channel specialist playbooks.
---

# Tabligh Repurpose & Omnichannel Release Workflow

`tabligh-os` operationalizes **Pilar 4 Tabligh (*Bi qadri 'uqulihim*)**: deliver the exact same core truth adapted natively to each platform's cognition, format, and constraints—never lazy cross-posted spam.

## 1. Core Invariants (Must Never Be Violated)

1. **Native Per-Channel Hook**: Never reuse the exact same opening sentence across X, LinkedIn, TikTok, Instagram, Threads, Facebook, YouTube, WhatsApp Channel, and EmDash. Tailor hook density, tone, and call-to-action to each audience.
2. **Physical Approval Gate**: High-risk anti-bot channels (`tiktok` and `instagram` when `useTrendingAudio: true`) MUST use `transport: "cdp_draft"` and halt at `PENDING_HUMAN_CLICK`. Never attempt browser auto-click Publish.
3. **`edge-funnel` Attribution**: Every outbound link in `ctaUrl`, `body`, and `threadItems` MUST carry `?utm_source=<platform>&utm_medium=social&utm_campaign=<episode_id>&ef_ep=<episode_id>`.
4. **Deterministic Pre-Flight Validation**: Never run `plan` or `run` before `tabligh validate` exits `0` (character limits, aspect ratios, MP4 `moov` atom faststart, unfilled placeholders, forbidden words, and SHA-256 anti-double-upload guard).
5. **Positive Constructive Framing (`RIBH` & `La Yuqallad`)**: Highlight positive principles, quantitative proof, and clear product fit without attacking or disparaging third-party products or creators. Never reference discontinued/private legacy projects.

## 2. Session-Specific Specialist Playbooks (Progressive Disclosure)

Load **ONLY** the playbook and persistent hook log matching the current Antigravity session's active channel (`channels/SESSION-MAP.md`):

- **Hulu Dispatcher (`[00-Hulu]`)**: [00-hulu-dispatcher.md](../../.agents/skills/tabligh-repurpose/references/00-hulu-dispatcher.md) · [Hulu Log](../../channels/hulu/README.md)
- **LinkedIn (`[LinkedIn]`)**: [linkedin.md](../../.agents/skills/tabligh-repurpose/references/linkedin.md) · [LinkedIn Log](../../channels/linkedin/README.md)
- **X / Twitter (`[X]`)**: [x.md](../../.agents/skills/tabligh-repurpose/references/x.md) · [X Log](../../channels/x/README.md)
- **YouTube (`[YouTube]`)**: [youtube.md](../../.agents/skills/tabligh-repurpose/references/youtube.md) · [YouTube Log](../../channels/youtube/README.md)
- **Instagram (`[Instagram]`)**: [instagram.md](../../.agents/skills/tabligh-repurpose/references/instagram.md) · [Instagram Log](../../channels/instagram/README.md)
- **TikTok (`[TikTok]`)**: [tiktok.md](../../.agents/skills/tabligh-repurpose/references/tiktok.md) · [TikTok Log](../../channels/tiktok/README.md)
- **Threads (`[Threads]`)**: [threads.md](../../.agents/skills/tabligh-repurpose/references/threads.md) · [Threads Log](../../channels/threads/README.md)
- **Facebook (`[Facebook]`)**: [facebook.md](../../.agents/skills/tabligh-repurpose/references/facebook.md) · [Facebook Log](../../channels/facebook/README.md)

## 3. Channel Playbook (9 Supported Channels)

| Channel | Format(s) | Hard Limit | Media & Aspect | Transport |
| :--- | :--- | :--- | :--- | :--- |
| `emdash` | `posts`, `notes` | Title `<= 160`, kebab-case `slug`, Body `>= 50` | Optional cover | `official_api` |
| `x` | `tweet`, `thread`, `article` | Tweet/Item `<= 280` (`thread >= 2` items), Article `<= 25,000` | Optional | `official_api` |
| `linkedin` | `post`, `article` | Body `<= 3000` | Optional | `official_api` |
| `youtube` | `long`, `shorts` | Title `<= 100`, Desc `<= 5000` | `long`: `16:9`; `shorts`: `9:16` `<= 180s` (faststart MP4) | `official_api` |
| `instagram` | `reels`, `carousel` | Caption `<= 2200`, Hashtags `<= 30` | `reels`: `9:16` MP4; `carousel`: 2–10 images (`1:1` or `4:5`) | `official_api` (or `cdp_draft` w/ trending audio) |
| `tiktok` | `video`, `photo_carousel` | Caption `<= 2200` | `video`: `9:16` faststart MP4 | **`cdp_draft` (Human Gate)** |
| `threads` | `post`, `thread` | Post/Item `<= 500` | Optional | `official_api` |
| `facebook` | `post`, `reels` | Body `<= 63,206` | `reels`: `9:16` faststart MP4 | `official_api` |
| `whatsapp_channel` | `broadcast` | Body `<= 4096` | Optional | `official_api` (`waflare`) |

## 4. Step-by-Step Agent Workflow

### Step 1: Ingest Source Content into `publish.json`
From a Markdown essay (`ridlo.id` frontmatter) or `agentic-content-studio` video folder:
```bash
npx tabligh ingest examples/wakaf-produktif.md --out publish.json
# or from a 9:16 video manifest folder:
npx tabligh ingest examples/agentic-short-pack --out publish.json
```

### Step 2: Refine Native Channel Copy
Open `publish.json` and rewrite each target's hook and structure thoughtfully:
- **X (`thread` / `article`)**: Contrarian or empirical opening thesis in item 1 (`<= 280` chars), crisp numbered insights, link + `ef_ep` on the final tweet.
- **LinkedIn (`post`)**: Executive framing + scannable 3-point breakdown + analytical closing question (`<= 3000` chars).
- **YouTube (`long` / `shorts`)**: Searchable title `<= 100` chars, structured timestamps/context in description, faststart `.mp4`.
- **TikTok (`video`) & IG (`reels` / `carousel`)**: Pattern-interrupt first line, concise punchy caption, `useTrendingAudio: true` so `tabligh-os` routes to `PENDING_HUMAN_CLICK`.
- **Threads (`post` / `thread`)**: Sharp First-Principles thesis `<= 500` chars sparking discussion among Indonesian founders/builders.
- **Facebook (`post` / `reels`)**: Warm narrative framing for senior business owners, foundation/masjid boards, and senior wakifs (`<= 63,206` chars) or `9:16` Reels crosspost.
- **WhatsApp Channel (`broadcast`)**: Scannable bold header (`*Title*`), 2–3 takeaway bullets, direct tracked link.
- **EmDash (`posts` / `notes`)**: Full canonical Markdown essay with `excerpt`, `tldr`, and kebab-case `slug`.

Ensure NO `TODO`, `TBD`, `FIXME`, `{{var}}`, `[INSERT ...]`, or scam/clickbait claims remain.

### Step 3: Validate Deterministically
```bash
npx tabligh validate publish.json
```
If validation reports `MP4_NOT_FASTSTART`, re-mux the video cleanly before proceeding:
```bash
ffmpeg -i input.mp4 -c copy -movflags +faststart output-faststart.mp4
```

### Step 4: Plan, Dry-Run, and Dispatch
```bash
npx tabligh plan publish.json
npx tabligh run publish.json --dry-run
# When ready for live release:
npx tabligh run publish.json
```

### Step 5: Complete Human Approval Gate
Check `http://localhost:8791` (or WhatsApp/Telegram status notifications) for any `PENDING_HUMAN_CLICK` channels (`tiktok`, trending-audio `instagram`). Note that when `CHROME_CDP_URL` is active, `tabligh-os` opens the studio tab, uploads local media via `DOM.setFileInputFiles`, types caption lines, verifies read-back, and halts strictly before clicking Publish. Confirm manually inside your browser session, then mark published:
```bash
npx tabligh mark <episode_id> tiktok PUBLISHED --url "https://www.tiktok.com/@handle/video/123456"
```

### Step 6: Optional Obsidian Markdown → X Long Article Draft
To convert an Obsidian Markdown note (with `[[wikilinks]]`, `![[images]]`, and auto-injected `edge-funnel` UTMs) into a staged X Long Article draft + Draft.js React Fiber injector (and optionally fill `x.com/compose/articles` via Chrome CDP without clicking Publish):
```bash
npx tabligh x-article /path/to/note.md --vault /path/to/obsidian --episode-id <episode_id> --dry-run
# Live CDP draft fill (halts at PENDING_HUMAN_CLICK):
npx tabligh x-article /path/to/note.md --vault /path/to/obsidian --episode-id <episode_id> --cdp
```
