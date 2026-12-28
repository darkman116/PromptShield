# Evaluation

## Detection

One local run using Node.js v24.24.0 on Windows passed all 56 engine tests, including document labels, repeated identifiers, placeholder collisions and ordinary prose. The separate evaluation script contains 40 hand-written prompts with 28 expected sensitive spans. It checks the exact start and end positions of each span. It does not grade category accuracy. The examples are visible to the developer and informed rule changes. The figures below cover the original examples only. They do not measure accuracy for the new document and banking fields.

| Metric | Result |
| --- | ---: |
| Exact matches | 26 |
| Extra detections | 2 |
| Missed spans | 2 |
| Precision | 26 / 28 = 92.9% |
| Recall | 26 / 28 = 92.9% |

A numeric order ID looked like a phone number and a numeric reference looked like Aadhaar. The scanner missed an unlabelled personal name and street address. A known name can be added to the private terms list. Unknown names still need human review.

These numbers describe the included examples only. They cannot predict production performance or the chance of a privacy incident. Further evaluation would need independently labelled, unseen data across more languages, documents and realistic tasks.

## Latency

The evaluation repeats a synthetic email and PAN prompt to 4,130 UTF-16 code units. After 50 warm-up scans, a 500-run measurement recorded a median of 0.270 ms and a 95th percentile of 0.717 ms for the scanner alone. Browser rendering, typing delay, clipboard access and extension startup are excluded. Timing varies by device.

## Browser checks

The unpacked Manifest V3 extension loaded in a temporary Chrome profile. The standalone file and extension page both rendered. Tests covered custom terms, preview escaping, copy counters using a mock clipboard, locating a match, cancellation, oversized input and horizontal fit at 375 pixels. No HTTP or HTTPS requests were observed from either workspace during these checks.

Adding a nonstandard labelled passport number to the support ticket increased the count from four to five in both workspaces. The preview and mock clipboard contained the passport placeholder. The locate button selected the value in the original draft. Both the ID documents and Bank details examples produced the expected placeholders.

The test intercepted HTTP and HTTPS requests and supplied mock textarea and contenteditable pages on the three configured origins. Each mock editor paused sends for separate passport, driving licence, voter ID and birth certificate inputs. Risky Enter, button and form submissions paused. Shift+Enter and a clean submission passed. A one-time override allowed one action and then expired on use. A matching editor on an unlisted origin was left alone.

**No live chat service was tested.** Local fixtures do not reproduce every editor, framework or event handler. Confirm compatibility with synthetic text before relying on a site warning. Use the separate workspace for the demo.
