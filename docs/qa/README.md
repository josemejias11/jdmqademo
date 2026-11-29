# QA documentation (read-only exports)

PDF exports of the QA work for this app, produced with my QA Foundation (Software profile). The editable
sources (Word, Excel, CSV) live in a separate QA workspace, as they would on a client project.

| File                              | What it shows                                                                         |
| --------------------------------- | ------------------------------------------------------------------------------------- |
| FO-QA-007 Project Test Plan       | Scope, approach, browsers, environments, risks, exit criteria                         |
| FO-QA-008 Test Case Specification | 30 test cases, one per Playwright test, with steps and the spec file it runs from     |
| FO-QA-005 Traceability Matrix     | 15 requirements (REQ-001…015), their test cases, and coverage                         |
| FO-QA-003 Test Results            | Cycle 1: test runs per case across Chrome, Firefox and WebKit, and the release report |

**Cycle 1 (2026-11-29):** 30 test cases × 3 browsers = 90 runs, 90 passed. All 6 exit criteria met;
recommended decision: Go. All 15 requirements covered and passing.
