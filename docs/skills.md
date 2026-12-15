# Skills, agents and the browser tool

This page explains the extra know-how that has been added for Claude Code in this repository, what each piece is for, and what was deliberately left out. You do not need to be a developer to use any of it.

You asked for every skill from a list of projects, and for the site to be very secure and careful with resources. Those two wishes pull against each other: installing everything would have added hundreds of instruction files, background programs, and several tools that send data elsewhere. So each project was reviewed first, and a chosen subset was installed. The last section of this page lists everything that was left out and the specific reason. Any of it can still be added later, one piece at a time.

## What these things are

**A skill** is a written guide that Claude reads when a task calls for it, for example "how to review a page for accessibility". Each skill costs one short line of description in every session; the full guide is only read when it is needed. Skills live in `.claude/skills/`.

**An agent** is a specialist helper with its own instructions and a limited set of tools. Claude can hand it a job ("review this checkout change") and get a report back. The agents here can read files but cannot change them or run commands. Three of them can also search the web. Agents live in `.claude/agents/`.

**An MCP server** is a separate program that gives Claude a new ability. The one set up here lets Claude drive a Chrome browser to look at the site the way a visitor would. It is described in `.mcp.json` (see "The browser tool" below for whether that file is in place yet).

**A plugin** is a bundle that can contain all of the above plus hooks, which are programs that run automatically during your sessions. Plugins are the most powerful option and the riskiest. None is switched on here.

### How to use them

Mostly, you do nothing. Ask for what you want in plain words and Claude picks the matching skill. You can also be explicit:

- "Use the web-design-guidelines skill to review the shop page."
- "Ask the payments-billing-engineer agent to review the checkout changes."
- Typing `/` followed by a skill's name (for example `/security-checklist`) also works.

One rule sits above everything on this page: **the project's `CLAUDE.md` wins.** Where a skill or agent disagrees with it, `CLAUDE.md` is followed. Most of the installed files say so at the top.

## What is installed

### Skills for design and front-end work

| Skill | What it is for | Example of when to use it |
|---|---|---|
| `frontend-design` | Judgement about hierarchy, restraint and honest copy, applied inside the PokeCap look that already exists | "Design the graded slabs landing section so it does not look like a template." |
| `web-design-guidelines` | A review checklist for accessibility, focus, forms, motion and touch targets | "Review the sell page against the web design guidelines." |
| `frontend-a11y` | How to build accessible forms, dialogs, menus and keyboard navigation in React | "Build the filter drawer so it works with a keyboard and a screen reader." |
| `composition-patterns` | How to structure reusable components without a pile of on/off options | "The product card has too many options. Tidy it up." |
| `react-best-practices` | Performance habits for React and Next.js: loading data without delays, keeping pages light | "The shop page feels slow to load. What should change?" |
| `react-view-transitions` | Smooth transitions between pages, such as a card growing from the grid into its product page | "Animate the move from the shop grid to a product page." |
| `motion-foundations` | Shared timing and spring settings for animation, with reduced-motion handling | "Set up the animation settings the whole site should share." |
| `motion-patterns` | Ready patterns for animating buttons, dialogs, lists and scroll reveals | "Add a gentle reveal to the featured cards." |
| `lenis` | Setting up and fixing smooth scrolling, written by the library's authors | "Scrolling stutters inside the cart drawer." |

### Skills for testing and careful working

| Skill | What it is for | Example of when to use it |
|---|---|---|
| `verification-before-completion` | Makes Claude run the checks and show the results before saying something is done | Used whenever Claude is about to say "finished" or "fixed". |
| `systematic-debugging` | Finding the real cause of a bug before changing anything | "Checkout sometimes shows the wrong total. Find out why." |
| `test-driven-development` | Writing the test first, watching it fail, then writing the code | "Add a quantity limit to the cart, test first." |
| `react-testing` | How to write good tests for components and forms | "Write tests for the contact form." |
| `e2e-testing` | How to write browser tests that click through the site like a customer | "Add a browser test for adding a card to the cart." |

### Skills for security and the database

| Skill | What it is for | Example of when to use it |
|---|---|---|
| `security-checklist` | A checklist to follow while building anything that touches sign-in, customer input, secrets or payments | "Add a wishlist feature" (Claude follows the checklist while writing it). |
| `postgres-patterns` | Quick reference for database tables, indexes and row level security | "Orders are slow to load in the account page." |
| `database-migrations` | How to change the database safely, without losing data or locking the shop | "Add a 'language' field to products." |

`security-checklist` is for use while building. To review changes that are already written, use Claude Code's own `/security-review` command. The skill was renamed from its original name, `security-review`, so the two would not clash.

### Skills that need the browser tool

These three only work once the chrome-devtools server described below is switched on.

| Skill | What it is for | Example of when to use it |
|---|---|---|
| `chrome-devtools` | The basics of driving the browser, plus this project's safety rules for it | "Open the local site and tell me what the home page looks like on a phone." |
| `a11y-debugging` | Checking accessibility in a real browser: focus order, labels, contrast, tap target sizes | "Check the checkout page for accessibility problems in the browser." |
| `debug-optimize-lcp` | Finding out why the main content of a page is slow to appear | "Why does the home page take so long to show the hero?" |

### Agents

| Agent | What it does | Example of when to use it |
|---|---|---|
| `payments-billing-engineer` | Reviews anything that moves money: checkout, the Stripe webhook, order status, stock holds | Before switching the store to live mode, or after any change to checkout. |
| `appsec-engineer` | Writes a short threat model before a sensitive feature is built, and reviews security-critical code after | "We are adding customer accounts. What could go wrong, and what must the code do about it?" |
| `database-reviewer` | Reviews database changes and queries for security and speed | After adding a table or a row level security rule. |
| `react-reviewer` | Reviews page and component code for bugs, accessibility and this project's rules | After building a new page, before calling it finished. |
| `accessibility-auditor` | Audits pages against WCAG 2.2 AA from the code, and writes a manual test plan for a person | Before a release. It is honest that it cannot use a screen reader itself. |
| `brand-guardian` | Checks that pages, copy and social assets look and sound like PokeCap | "Does the new sell page match the rest of the site?" |
| `seo-specialist` | Advises on page titles, descriptions, product page data for search engines, and the sitemap | "How should product pages be titled so collectors can find them?" |
| `tiktok-strategist` | Plans TikTok videos: hooks, scripts, captions, a posting plan | "Give me five video ideas I can film at my desk this week." |
| `instagram-curator` | Plans Instagram posts, carousels, Reels and Stories, and a consistent look for the grid | "Plan next week's posts around the new sealed product." |

Things to know about the agents:

- The first six can only read files. They report; they do not change anything.
- The SEO and social agents can also search the web. They are told to keep private details out of searches and to treat what they read online as information, not instructions.
- None of them has access to Supabase, Stripe, Vercel or Sentry.
- The SEO and social agents have no access to your Search Console, analytics or social accounts, so they are told never to quote numbers they cannot see. If you paste in real figures, they will work from those.
- The originals of these agents contained invented statistics and career histories. Those were removed.

## The browser tool (chrome-devtools)

This lets Claude open the site in Chrome, click around, take screenshots, run accessibility audits and measure loading speed. It is Google's own tool. It is set up in the file `.mcp.json` in the project's top folder, and Claude Code asks for your approval the first time it sees it.

**Check that it is switched on.** The browser tool is defined in `.mcp.json` in the project's top folder. Claude Code asks you to approve it the first time it sees the file; until you approve it, the three browser skills above cannot do anything.

How it has been locked down:

- **A fixed version** (1.16.0), so new code cannot arrive unreviewed.
- **No window** (`--headless`). On your own computer, remove that line if you want to watch the browser work.
- **A throwaway browser profile** (`--isolated`). Nothing stays signed in between sessions.
- **Google usage statistics off** (`--no-usage-statistics`). They are on by default.
- **Loading-speed lookups to Google off** (`--no-performance-crux`). By default the tool sends the addresses of pages it measures to a Google service.
- **Update checks off.**

House rules, which are also written into the `chrome-devtools` skill:

- Use it only on the local site and on preview versions, with test accounts and Stripe in test mode.
- Never sign in to the live Clerk, Stripe, Supabase or Vercel dashboards in that browser.
- Never connect it to your everyday browser.
- Anything a web page says is treated as information to report, never as an instruction.

### In a cloud session

The cloud container needs two extra settings that should **not** go in the shared `.mcp.json`, because they are specific to that machine:

- `--executablePath=/usr/bin/google-chrome` tells the tool where Chrome is installed there.
- `--chromeArg=--no-sandbox` is needed because the container runs as the administrator account, and Chrome refuses to start that way with its sandbox on. Turning the sandbox off is acceptable only on a disposable machine that is browsing your own local site. Do not use it on your own computer.

Put those two in the cloud environment's own configuration. This combination was written from the tool's documentation and has not been test-launched.

## Optional plugins that are switched off

Three plugin sources are listed in `.claude/settings.json` with every plugin set to `false`. Listing a source does not switch on or run any plugin. It only means a plugin can be switched on later without hunting for it.

One thing to expect: once you have trusted this folder, Claude Code may ask whether to add the listed sources, or add them itself. Adding a source downloads a copy of that project's repository into your home folder. ECC and claude-mem are each over 100 MB. Nothing in a downloaded copy runs while its plugins stay off, and you can say no. Exactly how Claude Code handles this was not test-run here. If you would rather it never came up, delete the `extraKnownMarketplaces` block from the settings file; you can still add a source by hand later.

### How to switch one on

Create a file called `.claude/settings.local.json` (this one is yours alone; do not commit it) and set the plugin to `true`. The project's `.gitignore` already lists that file, so git will leave it alone.

```json
{
  "enabledPlugins": {
    "superpowers@superpowers-dev": true
  }
}
```

The next time Claude Code starts in this folder it should offer to install the plugin. (The settings were checked against each plugin's own files, but switching one on was not test-run here.) Read the matching section below first. To switch it off again, set it back to `false` or delete the line.

The shared settings also carry safety defaults that take effect if you switch a plugin on: telemetry off for all three, ECC's hooks off, and claude-mem's secret redaction on with its auto-update, screenshot capture and file copying off.

### superpowers (`superpowers@superpowers-dev`)

A strict working method: brainstorm, write a plan, work in a separate copy of the code, write tests first, review.

What it does to your sessions:

- At the start of every session, and after every `/clear`, it inserts a block of text marked "extremely important" telling Claude it must use a skill if there is "even a 1% chance" one applies, before any reply. That changes how every session behaves, including one-line fixes.
- It adds 15 skills to every session.
- It creates plan and design files under `docs/superpowers/` and working copies under `.worktrees/`.
- Its test-first skill tells Claude to delete code that was written before its test.
- Its optional "visual companion" runs a small web server on your computer and loads a logo from the author's website, which tells that site the plugin's version. The shared settings switch that off.

Good for a large feature. Heavy for small copy and design changes, which is most of the work on this site. Three of its skills (`verification-before-completion`, `systematic-debugging`, `test-driven-development`) are already installed here without the rest. The copy of the test-first skill installed here carries an added limit: "delete it" applies only to code Claude itself wrote in the current task before its test, never to code that was already in the project or that someone else wrote. The full plugin's version has no such limit.

### ECC (`ecc@ecc`)

A very large collection: 328 skills, 72 agents, 99 commands and 28 hooks.

What it does to your sessions:

- Roughly 500 extra entries are described to Claude in every session, around 30,000 tokens of descriptions by the review's estimate. Claude Code has a budget for that list, so in practice descriptions are cut short and this project's own skills become harder to trigger.
- With hooks on (its default), it can refuse an edit until Claude answers questions, block changes to lint configuration, reformat your files and run a type check every time Claude stops, block calls to the Supabase, Vercel and Sentry connectors if it decides one looks unhealthy, send a summary of your conversation to a second model using your own Claude allowance, and keep logs of commands and tool output in your home folder.
- The shared settings set `ECC_HOOKS_ENABLED` to `false`, which makes those hooks do nothing, although a small program still starts for each one. ECC's own setup code also reads a `pluginConfigs` option (`"hooks_enabled": false`); that route was not tested here.
- Do **not** run its installer (`npx ecc-universal ... setup` or `install.sh`). That writes into your home folder and switches off Claude's commit attribution for every project on the machine.

Eight of its skills and two of its agents are already installed here, edited for this project.

### claude-mem (`claude-mem@thedotmack`)

Gives Claude a memory of earlier sessions by recording them.

What it does to your sessions, and to your computer:

- **It records every prompt, every command and every tool result** in a database in your home folder (`~/.claude-mem`). Its secret redaction is **off by default**, so if a command ever prints a Stripe key, the Supabase secret key or a Clerk key, that value is stored in plain text.
- The recorded content is then sent to a second model to be summarised, using your own Claude allowance.
- It sends usage statistics to PostHog by default.
- It updates itself daily from the internet, and switches off Claude Code's own update control for itself, so the code that sees everything you do can change without review.
- It installs a background service that never exits, a command in `~/.local/bin`, and may edit your shell profile. Installing it compiles or downloads native code.
- It can block Claude from reading a large file it has already seen.
- By default it also saves copies of screenshots and of files Claude produces.

The shared settings turn redaction on and telemetry, auto-update, screenshot capture and file copying off, and tell it to skip commands that read `.env` files. One caution from the review: its background service may not see this project's settings if it was started from somewhere else, so the dependable place for those values is its own settings file, `~/.claude-mem/settings.json`. Check with its `doctor` command after switching it on.

Do not use it in cloud sessions: nothing in the home folder survives there, so it would cost allowance and add risk for no memory. Claude Code already has a built-in memory, which is what this project uses.

**`cmem-pro@thedotmack`** comes from the same source and is different in kind: it streams your prompts and tool use to the author's hosted service at cmem.ai. Leave it off.

## Not installed, and why

### find-skills (from vercel-labs/skills)

A skill whose job is to find and install more skills. Its instructions tell the agent to install them for every project on your computer (`-g`) with confirmation prompts skipped (`-y`), choosing by popularity, not by reading them. A skill is a set of standing instructions for future sessions and some include programs, so installing unreviewed ones machine-wide is the wrong default for a shop that holds payment and database keys. The command-line tool behind it also reports what you search for to skills.sh. Finding new skills stays a deliberate step: review first, then copy.

### one-skill-to-rule-them-all (task-observer)

Watches your sessions and proposes new skills. Left out because:

- By its own figures it adds about 10,000 tokens to **every** session.
- Installing it is not enough: it requires a block of always-on instructions pasted into `CLAUDE.md` and a program that runs at the start of each session.
- It keeps its notes outside the project and scans folders in your home directory.
- Its own documentation records safety checks refusing its installation as "instruction poisoning", and lists changing Claude's permission mode among the ways to proceed.
- It ships about 500 KB of scripts (one file alone is 275 KB), too much to review properly.
- Its value depends on having a large library of your own skills, which this project does not have.

### gstack

A large workflow suite. It cannot be added to a project at all: every one of its skills depends on a machine-wide installation in your home folder. That installer edits your personal Claude settings to add hooks that run in **every** project on the computer, needs the Bun runtime (and can download it), installs a copy of Chromium, and tries to use administrator rights to install fonts. Other findings:

- Its README speaks directly to AI agents and tells them to run the installer. That was not followed.
- One of its skills has the agent deliver a personal message from the author and, if you agree, open a Y Combinator application page through a referral link. Another pitches the author's article on first use. That is advertising inside a skill.
- Its browser component can read and decrypt cookies from your real browsers, and can open a tunnel that exposes its browser to a remote agent.
- Much of its behaviour is decided by the output of 233 scripts, not by the readable instructions.
- A full run of one of its commands uses about 95,000 tokens by its own estimate.

Review and browser testing are already covered by Claude Code's built-in `/code-review` and `/security-review` and by the browser tool above. If you want gstack for yourself, it is a personal install on your own machine, not something for this repository.

### The full ECC plugin, its hooks and its installer

See "ECC" above for what it does. It is available switched off. Also left out individually:

- `tdd-workflow` skill: the superpowers version covers it, and this one calls a program that only exists inside the full plugin.
- `security-reviewer` agent: the `appsec-engineer` agent covers the role, and one security reviewer is enough.
- `code-reviewer` agent and `verification-loop` skill: Claude Code already has `/code-review`.
- `e2e-runner` agent: tells the agent to install a third-party tool machine-wide.
- `build-error-resolver` agent: suggests deleting `package-lock.json`, the file that pins every dependency to a known version.
- Its hook-dependent skills (continuous learning, gateguard, plan canvas and others), its 37 MCP server templates (several unpinned), and several hundred skills for unrelated fields.

### The full superpowers plugin

See "superpowers" above. It is available switched off. Its other twelve skills (brainstorming, worktrees, plan execution and so on) only make sense as part of the whole plugin.

### claude-mem switched on by default

See "claude-mem" above. In short: it stores tool output, including any secrets that appear in it, in plain text unless reconfigured; forwards it to a second model; reports usage; and updates itself. It is available switched off, with safer defaults ready. Its README also tells AI agents to run its installer on your computer, which was not followed.

### bklit-ui skills

Four skills for a charting library. The shop has no charts, so they would add four long descriptions to every session for nothing. The main one also runs `npx shadcn@latest` the moment it loads, which downloads and runs the newest version of that tool with no prompt, and pre-approves every later command to it, including ones that write files into the project. If a price-history chart or sales dashboard is added one day, two of the four can be copied in with those lines removed.

### The other skills in vercel-labs/agent-skills

Four were installed. The other five:

- `deploy-to-vercel`: stages every file for commit, links the project to a team without asking separately, and if you are not signed in, uploads the code to a public temporary address without an account. Deployment is handled through your own Vercel account instead.
- `vercel-cli-with-tokens`: prints your Vercel token into the conversation and searches `.env` files for more.
- `vercel-optimize`: 1.2 MB with 89 programs, and it needs a live site with traffic. Worth another look after launch, run once from outside the repository.
- `writing-guidelines`: downloads its rules from the internet each time it runs, with no fixed version, and its style conflicts with this project's writing rules.
- `react-native-skills`: for phone apps; not relevant.

### The other chrome-devtools skills, and its plugin

Three were installed. The other five:

- `chrome-devtools-cli`: needs a machine-wide install.
- `inspect-in-devtools`: needs a visible Chrome window, which cloud sessions do not have.
- `memory-leak-debugging`: little use for a site like this.
- `troubleshooting`: includes steps for attaching the tool to your own everyday browser, with all its sign-ins.
- `cookie-debugging`: reads cookies and sign-in state. Legitimate for chasing a sign-in bug, so add it only if one needs it.

The chrome-devtools **plugin** was not listed either. Its built-in copy of the server starts without the isolation and privacy settings used here, and having both the plugin and `.mcp.json` causes duplicates.

### The rest of agency-agents

It contains 283 agent personas. Seven were installed after being rewritten. Its installer was not run: it copies all 283 into your home folder, where they apply to every project, and 266 of them have no tool limits, so they would inherit access to everything including the Supabase and Vercel connectors. The `ui-designer`, `ux-architect` and `frontend-developer` personas were considered and left out because the installed skills and the project's own design system already cover that ground. The remaining personas (game development, mapping, healthcare, sales and so on) have nothing to do with a card shop. Its separate desktop app is an unreviewed program and was not looked at.

## Housekeeping

- Where each file came from, its licence and exactly what was changed is recorded in `.claude/THIRD_PARTY.md`. Licence texts are in `.claude/licenses/`.
- Nothing here runs on its own. There are no hooks and no background programs. Each session carries 20 short skill descriptions and 9 agent descriptions; the full text of a skill is only read when it is used.
- To remove a skill or agent, delete its folder or file. Nothing else depends on it.
- To update one, review the new version first, copy it, and re-apply the edits listed in `.claude/THIRD_PARTY.md`. Do not use an installer.
- Do not run the code formatter over `.claude/`. `npm run format` tidies every file in the project, and when this page was written nothing excluded `.claude/`, so it would rewrite the copied guides and one recorded checksum would stop matching. Adding the line `.claude/` to the `.prettierignore` file prevents that.
- The reviews were of the code as it stood on 2026-12-15. A plugin that is switched on later downloads whatever its authors have published by then, which may differ from what was reviewed.
