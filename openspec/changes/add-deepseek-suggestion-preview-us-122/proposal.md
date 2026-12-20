# Change: Bounded DeepSeek suggestion preview for Action Inbox

## Why

The control center can explain alarms and build evidence-safe prompts, but it has no non-mutating DeepSeek workflow. The existing `POST /generate-linkedin-draft` endpoint persists a draft and therefore cannot be used as an operator preview.

## What Changes

- Add an authenticated, non-mutating DeepSeek suggestion-preview contract.
- Send only the alarm evidence and bounded metric/source state required for the suggestion.
- Return a clearly labeled suggestion, provider/source metadata, and an explicit confirmation token or action payload.
- Require an existing safe operator action after confirmation before any content, schedule, provider, or publication state changes.
- Fail closed when DeepSeek is unavailable, misconfigured, or asked to infer unevidenced performance.

## Out of Scope

- Changing `POST /generate-linkedin-draft` persistence semantics.
- Automatic application of suggestions.
- Fabricating metrics, trends, reach, engagement, or follower growth.

## Related Work

- Completes the deferred US-122 task in `modernize-authority-manager-tailwind-control-center-us-118-126`.
- Reuses `buildMetricSuggestionPrompt` safeguards and existing DeepSeek configuration/client seams.
