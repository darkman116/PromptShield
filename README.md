# PromptShield

Draft a prompt locally, mask sensitive details and review what you are about to share. Built for The Forge, Round 1. No account, paid API, server, model download or build step is needed.

![PromptShield workspace showing a synthetic support ticket with a password, PAN and two email mentions](docs/workspace.png)

## Try it in a minute

1. Open **PromptShield.html** in Chrome. It works offline. If a file preview blocks scripts, save the file and open it in the browser.
2. Inspect the synthetic support ticket. Four matches become three distinct placeholders. Both email mentions become `[EMAIL_1]`.
3. Choose **Try example → ID documents** for passport, driving licence, voter ID, birth certificate and date of birth. **Bank details** shows a bank account, IFSC, UPI ID and GSTIN. Select a target icon in Findings to locate a match.
4. Add a project name under **Private terms** and type that phrase into the draft. Check the output before selecting **Copy redacted**. If clipboard permission is denied, copy the selected preview manually.
5. Open **Session report**. It counts successful workspace copies and matched occurrences, including repeats and examples. Reload the tab to reset it.

## Reviewing identity and financial details

Keep the field name and value on the same line. For example, `Passport: aaaaa2223323` becomes `Passport: [PASSPORT_1]`. If the same code appears again without its label, the scanner can use the same placeholder for an exact repeat of at least six characters without spaces.

| Field | Synthetic input | Redacted preview |
| --- | --- | --- |
| Passport | `Passport no. P1234567` | `Passport no. [PASSPORT_1]` |
| Driving licence | `DL: MH-12-2020-0123456` | `DL: [DL_1]` |
| Voter ID | `EPIC: XYZ1234567` | `EPIC: [VOTER_ID_1]` |
| Birth certificate | `Birth certificate no.: BC/2001/004321` | `Birth certificate no.: [BIRTH_CERT_1]` |

The scanner recognizes some passport, driving licence, voter ID, GSTIN and IFSC formats even without labels. A matching pattern can also be an unrelated reference. Use a label for birth certificate or birth registration numbers, dates of birth, ration cards, ABHA, UAN, employee or student IDs, roll numbers, vehicle registrations, insurance policies, bank accounts, UPI IDs and one-time codes. These checks use English labels and look for patterns. They cannot verify documents.

If a value still appears in the preview, enter the **exact value** under **Private terms**. Adding just the word “Passport” there will mask the word itself. Review the entire preview before copying it.

## Optional Chrome extension

1. Extract the source ZIP. Open `chrome://extensions` and turn on **Developer mode**.
2. Choose **Load unpacked** and select the **extension** directory containing `manifest.json`.
3. Open PromptShield from the extensions menu for a separate local drafting tab. Refresh any already-open chat tabs to load the additional guard.

The guard is scoped to chatgpt.com, claude.ai and gemini.google.com over HTTPS. It checks recognized editors as you type and rechecks on common Enter, send-button and form-submit actions. If it pauses a send, you can edit the draft or copy the redacted version and replace the entire draft manually. **Allow once** lets the next recognized send proceed with the unmodified draft for up to 15 seconds. Changes cancel the permission. Dismissing a warning leaves send checks enabled.

**Draft in the separate workspace first.** A website can read a draft as soon as you type or paste it. The guard is a reminder, and site changes can break it. No part of this extension sends a prompt for you. Private terms and session counts belong only to the workspace tab.

## How the scanner works

- `extension/engine.js` collects text ranges using label context, regex patterns, optional literal phrases and a Luhn check for payment card candidates.
- Overlapping ranges are merged to avoid exposing the uncovered edge of a second match. The strongest severity supplies the explanation. A per-scan map gives identical values of the same type a consistent placeholder. No lookup table is persisted.
- The highest matched severity determines the overall label. Critical includes passwords, one-time codes, key-like strings and authorization values. High includes personal documents, account numbers, payment cards and private terms. Moderate covers email, Indian mobile numbers and IFSC.
- `extension/ui.js` draws highlights using text nodes. The workspace refuses to copy drafts above 50,000 UTF-16 code units. Up to 20 local phrases of 3–80 units are supported. Matching ignores case and can cover substrings.
- `extension/guard.js` adds the site warning. `extension/open.js` opens the workspace on a toolbar click. The manifest requests no history, general tabs, clipboard-read or storage permission.

## Privacy and limits

PromptShield has no prompt database, telemetry or network client. The standalone page loads no remote dependencies. The workspace holds the current draft, terms and counts in tab memory. Browser session restoration, undo history, other extensions, operating-system tools and clipboard sync are outside the app's control. Clearing a field does not securely erase memory. The chat site may see content copied or pasted there.

Patterns can miss names, street addresses, unusual spellings, custom credentials, multiline values and nonstandard number formats. Numeric references can resemble identity numbers. Aadhaar and PAN checks only recognize shapes. The output can still identify someone through context. Check all values manually. Images, attachments, other frames, unrecognized editors, programmatic sends, custom keyboard shortcuts and site-specific network traffic are outside coverage. Use synthetic data when demonstrating.

## Reproduce the checks

The runtime is dependency-free. Development commands use Node.js 22 or newer.

```sh
node tools/bundle.js
node --test tests/engine.test.js
node tests/evaluate.js
```

The bundler regenerates the self-contained HTML and its Content Security Policy hashes. Edit source files in `extension/`, then rebuild. The optional browser suite uses Playwright (tested with 1.62.1) and Chrome. Make Playwright available to Node and, if needed, set `CHROME_PATH` to the local Chrome executable.

```sh
node tests/browser.js
```

This suite loads the unpacked extension in a disposable profile and serves local fixtures for the chat pages using request interception. The workspace clipboard is simulated to avoid overwriting real clipboard contents. See [evaluation](docs/EVALUATION.md) for measured results and [submission notes](docs/SUBMISSION.md) for the pitch.
