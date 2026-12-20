# Design: DeepSeek suggestion preview

1. Add a dedicated worker preview route or an explicit non-persisting mode with a response contract that is distinct from `/generate-linkedin-draft`.
2. Reuse the existing DeepSeek configuration/client and `buildMetricSuggestionPrompt` guardrails; never expose API keys or raw provider secrets.
3. Represent the result as `{ suggestion, evidence, provider, model, expires_at, safe_action }` and require a one-time operator confirmation before calling the existing mutation action.
4. Add API, prompt, and console tests for success, unavailable provider, unsafe evidence, confirmation, and no-mutation behavior.
5. Keep the implementation HTTP-only and compatible with the authenticated front-only topology.
