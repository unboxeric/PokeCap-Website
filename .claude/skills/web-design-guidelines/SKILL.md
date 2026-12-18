---
name: web-design-guidelines
description: Review UI code for Web Interface Guidelines compliance. Use when asked to "review my UI", "check accessibility", "audit design", "review UX", or "check my site against best practices".
metadata:
  author: vercel
  version: "1.1.0"
  argument-hint: <file-or-pattern>
---

# Web Interface Guidelines

Review files for compliance with Web Interface Guidelines.

## Project overrides (PokeCap)

The project's `CLAUDE.md` wins wherever the bundled guidelines disagree with it. Do not report these as findings:

- **Sentence case, not Title Case.** The guidelines ask for Title Case headings and buttons; this project writes headings and buttons in sentence case.
- **Quote style.** The guidelines ask for curly quotes; do not flag straight quotes in this project's copy.
- **Touch targets** are at least 44 by 44 CSS pixels here, and there is no dark mode, so skip dark-mode rules.

## How It Works

1. Read the bundled guidelines at [references/command.md](references/command.md)
2. Read the specified files (or prompt user for files/pattern)
3. Check against all rules in the guidelines
4. Output findings in the terse `file:line` format

## Guidelines Source

The rules are bundled with this skill in the [references/command.md](references/command.md) file. Read that file before each review. Do not fetch rules from the network.

The snapshot is pinned to a specific upstream commit:

Source: https://github.com/vercel-labs/web-interface-guidelines/blob/434b7f91364665f2f733b310ec54809bf8f37937/command.md

SHA-256: `d246b026f4f29b5823a9cc857f9edf3d2507002e055e32040cadeaf3b38e0234`

The file contains all the rules and output format instructions.
Where the file shows an arguments placeholder (a dollar sign followed by the word ARGUMENTS), use the files or pattern the user asked to review.

## Updating the Guidelines

Updating the snapshot is a deliberate maintenance step for a person, never part of a review. Do not download a newer version on your own initiative. If the owner asks for an update: fetch the file at a specific upstream commit (not `main`), read the changes before replacing `references/command.md`, then update the Source URL and SHA-256 above and the entry in `.claude/THIRD_PARTY.md`.

## Usage

When a user provides a file or pattern argument:
1. Read [references/command.md](references/command.md)
2. Read the specified files
3. Apply all rules from the guidelines
4. Output findings using the format specified in the guidelines

If no files specified, ask the user which files to review.
