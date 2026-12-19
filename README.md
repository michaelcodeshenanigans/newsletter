# AI & Ops Weekly

## Web edition (V2)

`main` holds the editorial record, including n8n’s fallback homepage. GitHub Pages serves the root of `gh-pages`, not that fallback. No second scheduler: after a matched n8n `published` or `idempotent_noop` response, the submission CLI fetches `origin/main`, builds the manifest-selected revisions with the committed renderer and pushes a static tree only if changed. A dry-run never deploys. The submitting host needs Git push permission and an up-to-date checkout. Do not edit the generated branch by hand.

- Test: `npm test`. Preview: `node scripts/pages-release.mjs` prints a temporary web root.
- Rebuild after a template change or repair a failed Pages push: `node scripts/pages-release.mjs --publish`. Verify the live HTML and feed after Pages completes. This does not resubmit an issue or send Telegram.
- Revert the Pages source to `main` / root to serve the original Markdown archive. Prior revision artifacts remain in `main`.
- Search and theme work without external services. Bookmarks live in this browser only. Covers and publisher marks are generated SVG illustrations, not official endorsements.


A weekly, source-grounded briefing for AI innovation and engineering leads working with AWS Bedrock and adjacent agentic infrastructure.

## Publication

- Website: `https://michaelcodeshenanigans.github.io/newsletter/`
- Repository: `michaelcodeshenanigans/newsletter`
- Cadence: Saturdays at 12:00, Asia/Jerusalem
- Editorial scheduler: existing Hermes cron job `weekly-ai-devops-digest`
- Telegram delivery: retained
- Web publisher: authenticated event-driven n8n webhook

There is one weekly schedule: Hermes. n8n will validate, render, and publish the completed artifact; it will not independently research or schedule another digest.

## Design documents

- [Architecture](docs/architecture.md)
- [Editorial contract and QA checklist](docs/editorial-contract.md)
- [Source registry](config/sources.yml)
- [Newsletter artifact schema](schemas/newsletter.v1.schema.json)

## Editorial promise

Each issue answers:

1. What materially changed during the preceding seven days?
2. Was it announced, previewed, or actually shipped?
3. What changes for an AWS Bedrock-centered agentic stack?
4. What should a technical team test, review, defer, or monitor?

Primary sources are required for material claims. Other newsletters and secondary reporting may guide discovery or provide attributed commentary, but they are not copied or treated as release authority.

## Publication flow

```text
Hermes weekly cron
  -> enumerate and resolve mandatory priority-feed coverage
  -> research, deduplicate, score, and edit
  -> produce newsletter.v1 JSON
  -> send JSON to authenticated n8n webhook
  -> n8n validates and commits static files atomically
  -> GitHub Pages publishes the web edition
  -> Hermes delivers the concise edition to Telegram
```

No scheduled GitHub Actions workflow is needed.

## Implementation

- `config/cron-prompt.md` — durable prompt for the existing Hermes job.
- `publisher/newsletter.mjs` — validation and deterministic static-file renderer.
- `publisher/n8n-render.js` — renderer embedded into the n8n Code node.
- `publisher/build-workflow.mjs` — generates the importable n8n workflow.
- `n8n/weekly-ai-newsletter-publisher.json` — versioned workflow export.
- `scripts/submit-to-n8n.mjs` — authenticated submission client; defaults to dry-run.
- `scripts/source-coverage.mjs` — enumerates mandatory RSS entries and blocks drafting while any entry remains unreviewed.
- `test/` — Node test suite covering validation, idempotency, rendering, and workflow structure.

Run the checks with:

```bash
npm test
```

Collect and resolve the priority-source coverage ledger before drafting:

```bash
node scripts/source-coverage.mjs collect --start YYYY-MM-DD --end YYYY-MM-DD --out /path/to/coverage.json
# Mark every entry included or excluded, with a reason for exclusions.
node scripts/source-coverage.mjs verify /path/to/coverage.json
```

Preview an issue without writing to GitHub:

```bash
node scripts/submit-to-n8n.mjs /path/to/issue.json
```

The weekly Hermes cron performs this dry-run first and then publishes the same validated artifact automatically. `--publish` remains explicit for manual recovery or replay.
