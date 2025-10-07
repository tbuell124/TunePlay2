# Store Submission Tracking

Log of App Store and Google Play submissions plus review outcomes.

| Date | Platform | Build | Submission ID | Status | Reviewer Notes | Follow-up |
| --- | --- | --- | --- | --- | --- | --- |
| 2024-11-05 | iOS (TestFlight) | 0.5.0 (28) | TF-10582 | Approved for external beta | None | Invite cohort 2 after analytics baseline. |
| 2024-11-07 | Android (Internal App Sharing) | 0.5.0 (31) | IAS-4412 | Published | None | Share download URL with pilot list. |
| 2024-11-12 | iOS (App Store) | 0.5.1 (32) | APP-78344 | Rejected | Missing `NSMicrophoneUsageDescription` screenshot evidence. | Added screenshot to metadata; resubmitted 2024-11-13. |
| 2024-11-13 | iOS (App Store) | 0.5.1 (33) | APP-78401 | In Review | Awaiting Apple feedback. | n/a |
| 2024-11-13 | Android (Production) | 0.5.1 (34) | PRD-22811 | Approved | Rollout staged at 10%. | Monitor crash-free gate before 100% rollout. |

## Review Response Procedure

1. Capture reviewer feedback in the table above within 2 hours of receipt.
2. Create a follow-up issue in Linear with label `app-store-review` or `play-review`.
3. Update the reviewer via App Store Connect or Play Console once fixes are deployed.
4. Record resolution outcome and close the Linear issue.

## QA Sign-off

- QA lead initials and date are appended to the table row when the submission is cleared for release.
- Crash-free gate confirmation references `docs/crash-free-stability.md`.

## Artifacts

- Exported PDF copies of submissions stored in `docs/release-artifacts/<build-number>/`.
- Reviewer conversations archived in shared inbox `review@tuneplay.app`.
