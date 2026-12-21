# Tasks

- [x] Add a worker guard and actionable error when LinkedIn scheduling is requested without schedulable variants.
- [x] Add backend regression tests for missing, successful, and unchanged-on-failure scheduling paths.
- [x] Add typed client support for package generation and wire the article/calendar modal to generate before scheduling.
- [x] Add frontend tests for the action transition and refresh behavior.
- [x] Run focused and full test suites.
- [x] Deploy with GitHub Actions and verify the production flow end to end.
- [x] Gate immediate LinkedIn send from the article status icon on package generation and cover the transition with a frontend test.
- [x] Forward `/generate-linkedin-package` through the UI development proxy and production Nginx private hop, with a route regression test.
- [x] Expose persisted package readiness in the campaign index and use it to enable scheduling for generated-but-unscheduled packages.
- [x] Refresh package evidence when opening the scheduling modal so stale article-list state cannot hide the LinkedIn date/time control.
