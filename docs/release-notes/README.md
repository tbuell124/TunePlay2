# Release Notes Workflow

1. Create a markdown file per build using the naming pattern `<version>-<build>.md` (for example, `0.5.1-33.md`).
2. Include sections for **Highlights**, **Fixes**, **Known Issues**, and **QA Notes**.
3. The CI pipeline bundles the latest file when pushing to TestFlight or Internal App Sharing.
4. Marketing reviews copy before publishing. Approved changes are merged to `main`.
