# The Forge · Round 1

## Project title

PromptShield — Review sensitive data before sharing a prompt with AI

## Problem statement

A student or support engineer asking an AI assistant for help may paste a ticket containing a customer email, PAN or password. Removing every detail manually takes time. Replacing every name or address with the same generic label can also make the question hard to follow. Once the original reaches a chat editor, the website can already read it.

## Solution description

PromptShield is a free, offline drafting workspace and optional Chrome extension. It scans text on the device, highlights sensitive spans, explains each match and builds a second version with consistent placeholders. The user can add private project names, check the result and copy it into an AI tool. A separate warning can pause common send actions on recognized chat editors. It never sends a prompt automatically.

## What makes the approach useful

The same email becomes the same placeholder throughout a prompt, so a model can follow repeated references. The scanner checks for PAN, Aadhaar-like numbers, passports, driving licences, voter IDs, payment details and developer credentials. Labels help it recognize birth certificate numbers and unusual document formats. Users can review a draft locally without uploading it to another analysis service. The session report counts redacted occurrences without keeping a prompt history.

## Implementation and evidence

The project uses JavaScript, HTML, CSS and Manifest V3. The standalone HTML and extension share one scanning engine. In 40 hand-written examples, the engine matched 26 of 28 labelled spans and produced two false alarms. It missed a name and a street address. These results are limited to the included examples. The editor integration was exercised against local mock pages.

## Demo and repository checklist

- Use the captioned MP4 for the demo. If a URL is required, upload it to a location accessible to judges and test the link while signed out.
- Publish only the PromptShield project directory to the chosen GitHub repository. Keep the surrounding CTF workspace private. Include the extension, tests, docs, tools, README and standalone HTML.
- Paste the repository link and the video or demo link into the event form. Confirm the organizer's current requirements and deadline before submitting.
- The supplied screenshot lists 12 January 2027 at 12:59 PM IST as the Round 1 deadline.
