# Notification services and prototype setup

Researched 2026-11-30 for [Research notification services and prototype setup options](https://github.com/higginsevpsp/cohort-005-project/issues/2), part of [Plan in-app notifications for Cadence](https://github.com/higginsevpsp/cohort-005-project/issues/1). Public primary sources only; no accounts created or live integrations tested. This throwaway research branch is not intended to merge.

## Recommendation for discussion

Keep Knock, Novu Cloud, and Courier on the shortlist. All have React inboxes and a path to email/SMS. Prototype Cadence's notification experience using realistic local fixtures first: an account is unnecessary to decide placement, wording, recipient scenarios, and read behavior. Then use a small authenticated service spike only if the service decision needs evidence that public documentation cannot provide. This is a research recommendation, not a provider selection or implementation commitment.

Knock is a strong candidate when documented retry behavior and a focused feed integration matter most; its first paid tier is a material cost jump. Novu is attractive for its lower paid entry price and explicit React 19 support, but future email/SMS recovery needs attention. Courier merits comparison for its usage-based paid model and customizable inbox; confirm billing semantics and integration behavior before treating its headline price as directly comparable. Evidence follows.

## Integration and inbox comparison

| Area | Knock | Novu Cloud | Courier |
| --- | --- | --- | --- |
| Client integration | `@knocklabs/react`: provider, feed/popover, bell, click hooks and status filtering. [Feed docs](https://docs.knock.app/in-app-ui/react/feed) | `@novu/react`: bell/inbox/preferences; React 18 and 19 supported. [Setup](https://docs.novu.co/platform/inbox/setup-inbox) | `@trycourier/courier-react`: inbox and `useCourier`; custom components, themes and inline/pop-up views. [Official release](https://www.courier.com/changelog/new-courier-inbox) |
| Customization and state | Seen and read are distinct; opening the popover marks seen by default, with read behavior customizable. [Feed docs](https://docs.knock.app/in-app-ui/react/feed) | Appearance, tabs, read/seen/archive state, actions and headless JS are documented. Avoid legacy `@novu/notification-center`. [Migration guide](https://docs.novu.co/platform/inbox/migration-guide) | Official documentation index describes unread counts, read/archive sync, custom renderers, click handlers and state filters. [Documentation index](https://www.courier.com/docs/llms.txt) |
| Recipient authentication | Enable enhanced security; backend signs user JWTs. Public key plus user ID alone is insufficient protection. [Security](https://docs.knock.app/in-app-ui/security-and-authentication) | Enable HMAC; backend signs subscriber ID and, if used, context. An unsigned guessable ID otherwise exposes another user's feed. [Production setup](https://docs.novu.co/platform/inbox/prepare-for-production) | Backend mints user-scoped expiring JWT; client signs in with it. [Official integration guide](https://www.courier.com/guides/how-to-build-a-notification-center/chapter-2-how-to-build-a-notification-center) |
| Server triggering | Node SDK `workflows.trigger` supplies recipients and payload. [API overview](https://docs.knock.app/api-reference/overview/api-keys) | `@novu/api` or REST triggers a workflow with subscriber IDs and payload; production workflows must be published. [Trigger workflow](https://docs.novu.co/platform/workflow/trigger-workflow) | Server SDK/Send API sends template and recipient data; SDK retries transient API failures. [Integration guide](https://www.courier.com/blog/design-studio-journeys-engineering-integration-guide) |

Cadence currently uses React 19 and React Router 8 ([package.json](../../package.json)). The application-level integration pattern is an inference: mount the inbox in the authenticated layout, issue client credentials from a server loader/endpoint using the session user, and trigger notifications from server-side business events. React Router-specific compatibility, hydration, focus/keyboard behavior and bundle impact were not exercised. A service React component is not evidence that it works correctly in this exact app.

Recipient authorization remains Cadence's responsibility: derive recipient IDs from the committed business action, never from a browser-selected target. Reauthorize deep-link destinations; possession of a notification must not grant course/admin access. On DevUI user switching, dispose the old feed/client and acquire new credentials before rendering. These are proposed integration boundaries, not verified provider features.

## Reliability: three separate layers

1. **Cadence to notification API:** persist a stable event identifier and retry failed API handoff without inventing a new identifier. An API acceptance response is not proof of delivery.
2. **Notification service to channel:** provider retries vary below; do not assume an SDK retry also retries email delivery.
3. **Business transaction to event:** none of these services makes a local SQLite commit and a remote trigger atomic. Decide a durable outbox/recovery policy in integration planning, so an API outage does not erase a notification or repeat a Refund Request decision.

| Provider | Documented deduplication | Documented delivery recovery |
| --- | --- | --- |
| Knock | `Idempotency-Key` on workflow trigger, 24-hour default window; identical requests replay successful results. Other endpoints do not inherit this guarantee. [API](https://docs.knock.app/api-reference/overview/api-keys) | Retries transient provider sends up to eight times over 30 minutes with exponential backoff/jitter; terminal failures can be manually retried. [Delivery](https://docs.knock.app/send-notifications/delivering-notifications) |
| Novu | Official SDK docs say a repeated `transactionId` is ignored; retention depends on billing tier. Confirm exact window for the chosen plan; do not promise permanent deduplication. [Official SDK](https://github.com/novuhq/php-novu/blob/main/docs/sdks/novu/README.md) | Email/SMS/provider sends are attempted once, including provider 429/503 failures; `messages.failed` exposes failures. No automatic provider failover. In-app stores messages directly and pushes over WebSocket. [Retry policy](https://docs.novu.co/platform/developer/delivery-retries) |
| Courier | Supports Send API idempotency header; exact retention window was not established in this bounded review. [Integration guide](https://www.courier.com/blog/design-studio-journeys-engineering-integration-guide) | Server SDK retries connection/408/409/429/5xx failures twice. Provider failover is offered through routing, a separate mechanism; confirm retry schedule and plan entitlement. [Integration guide](https://www.courier.com/blog/design-studio-journeys-engineering-integration-guide), [Integrations](https://www.courier.com/integrations) |

## Pricing snapshot and limits

USD public list pricing retrieved 2026-11-30; recheck before selection. Different metering units mean these are not interchangeable quotas.

| Provider | Free | First paid tier | Material limits/questions |
| --- | --- | --- | --- |
| Knock | 10,000 messages/month | Starter $250/month, 50,000 messages; $0.005 additional message | Message means one recipient on one channel: inbox plus email is two. Unlimited workflows; removing branding requires paid plan. Downstream email/SMS providers billed separately. [Pricing](https://knock.app/pricing) |
| Novu | 10,000 workflow runs/month | Pro from $30/month, 30,000 runs; listed additional rate $1.20/1,000 | Free: 20 workflows, two environments, three team members, 24-hour activity logs; listed inbox retention 30 days. Pro: seven-day activity logs, 90-day inbox retention, branding removal. A workflow run is per subscriber, not a channel message. [Pricing](https://www.novu.co/pricing/), [Glossary](https://docs.novu.co/platform/additional-resources/glossary) |
| Courier | 10,000 sends/month | Business $0.005/send | Public page contains older duplicated Pro/table content; confirm free allowance treatment, channel fan-out billing, test usage, branding and retention in the actual plan. Do not quote a total invoice from the headline alone. [Pricing](https://www.courier.com/pricing) |

For scale discussions, 1,000 events each targeting five people creates 5,000 recipient events. With one inbox message each that is 5,000 Knock messages and, assuming one workflow run per recipient, 5,000 Novu runs. Adding email would double Knock messages, while Novu's unit remains runs if email is a step in the same workflow. Courier's exact fan-out billing requires confirmation. These are illustrative calculations, not Cadence volume estimates or vendor quotes. Budget separately for channel delivery, configuration and operational recovery.

## Existing Postmark mail can coexist

At base commit `979e285`, [mailer.server.ts](../../app/lib/mailer.server.ts) sends directly to Postmark's email API using the `outbound` stream when `POSTMARK_SERVER_TOKEN` is present; otherwise it writes JSON to `.outbox`. The refund submission and admin review routes call `sendEmail` after business logic ([submission](../../app/routes/courses.$slug.refund.ts), [review](../../app/routes/admin.refunds.tsx)). This research did not inspect or change the user's untracked refund work.

Proposed boundary: initial notification workflows contain only in-app steps. Existing refund emails keep their existing sender. If email is later moved into orchestration, migrate one event/channel at a time and remove the old send for that event to avoid duplicates. Postmark itself does not support idempotency keys. [Postmark support](https://postmarkapp.com/support/article/what-is-an-idempotency-key)

All three support Postmark as an email provider: [Knock](https://docs.knock.app/integrations/email/postmark), [Novu](https://docs.novu.co/platform/integrations/email/postmark), [Courier](https://www.courier.com/integrations). Keeping Postmark does not prevent future SMS: Knock documents [email/SMS/channel support](https://docs.knock.app/integrations/overview); Novu's [plans include SMS and email](https://www.novu.co/pricing/); Courier lists [SMS providers alongside email](https://www.courier.com/integrations). Future channels still require provider credentials, recipient contact data, templates, preferences and delivery-cost decisions. None is implemented here.

Notification wording must distinguish **Refund Request approved/declined** from **Refund issued**. Do not infer money movement from a review decision.

## Prototype choices and what they prove

| Approach | Setup | Evidence obtainable | Evidence not obtainable |
| --- | --- | --- | --- |
| Recommended first: realistic local mock | No account, keys, or provider SDK; isolated throwaway prototype with fixtures and per-user state | Bell placement, all/unread filters, mark read, empty/loading/error states, sample deep links, Student/Instructor/Platform Admin scenarios | Vendor delivery, authentication isolation, durable read state, cross-device sync, retries and billing |
| Knock live spike | Free account/environment, in-app channel ID, workflow, test recipients, public/server keys, signing key and enhanced security; React feed | Real authenticated delivery/read mutations | Scale and failure guarantees still need targeted tests. [Feed setup](https://docs.knock.app/in-app-ui/react/feed), [Security](https://docs.knock.app/in-app-ui/security-and-authentication) |
| Novu live spike | Cloud account, environment/application ID and secret, in-app workflow and subscribers, HMAC configuration, React Inbox | Same narrow integration proof; no separate email provider needed for inbox | A demo integration is not account-free, and provider-send recovery is separate. [Setup](https://docs.novu.co/platform/inbox/setup-inbox), [Trigger](https://docs.novu.co/platform/workflow/trigger-workflow) |
| Courier live spike | Account/workspace, test API key, server JWT endpoint, test user and inbox component; no external delivery provider for inbox | Authenticated inbox proof | Live billing/retention assumptions require confirmation. [Official docs index](https://www.courier.com/docs/llms.txt), [Integration guide](https://www.courier.com/guides/how-to-build-a-notification-center/chapter-2-how-to-build-a-notification-center) |

Label the mock visibly as simulated. Include separate recipient fixtures for a lesson question/reply, Refund Request submission and review decision; event recipients remain subject to the event-catalog decision. Simulate duplicate event IDs and notification failures for discussion, but do not describe those as tested vendor reliability. No account creation is required to unblock visual exploration.

## Open inputs for the existing decision tickets

- Service selection: expected recipient fan-out/month, budget above free limits, desired retention, branding requirements, data region and operational recovery burden.
- Event catalog: exact recipients and actor suppression for each event; purchased-course versus enrolled-user audiences; which course updates warrant notification.
- Integration plan: event persistence/replay, provider token lifecycle on user switch, authorization tests, failure visibility and ownership, unread versus unseen semantics.
- Prototype review: accessibility, mobile behavior, expired/deleted destination behavior and which information is safe to show in a notification preview.

These questions belong to the existing map decisions; this research neither chooses the provider nor resolves those human decisions. No additional ticket was necessary. Documentation only: no `app/` changes and no application tests run.
