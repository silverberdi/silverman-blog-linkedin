# DeepSeek suggestion preview QA

The preview route is authenticated and explicitly non-mutating. Local evidence covers:

- missing API key fails closed with `deepseek_api_key_missing`;
- measured evidence is forwarded while scheduled/pending evidence is excluded;
- the API response is marked `preview_only` and writes no files;
- Action Inbox renders `Pedir sugerencia`, `Confirmar y abrir acción segura`, and `Cancelar`;
- cancel closes the preview and confirm routes through the existing safe Action Inbox workflow.

Validated with `tests/test_deepseek_suggestion_preview.py` (3 tests) and `src/test/us107.action-inbox.test.tsx` (15 tests). DeepSeek network calls are mocked; no production/UAT claim is made.
