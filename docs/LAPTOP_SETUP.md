# Laptop setup (steps only Darren can do)

The cloud session writes code and runs the type check, lint, unit tests and
build. It cannot log in to Reddit or open a browser, so these steps run on
your laptop. Do them once; after that, step 5 is the only one you repeat.

## 1. Node 24

The Devvit template needs Node 24 (`package.json` says `>=24.0.0`, `.nvmrc`
says `24.18.0`). Check:

```bash
node -v
```

If it prints `v22` or lower, install Node 24 from https://nodejs.org (LTS) or
with nvm:

```bash
nvm install 24
```

```bash
nvm use 24
```

## 2. Get the branch and install

```bash
git clone https://github.com/dschell3/daily-sprouts.git
```

```bash
cd daily-sprouts
```

```bash
git checkout feat/devvit-setup
```

```bash
npm install
```

## 3. Register the app with Reddit (one time)

`devvit.json` and `package.json` still hold the placeholder name
`<% name %>`. The Devvit CLI treats that as "not registered yet". This
command opens developers.reddit.com in your browser, has you log in with
your Reddit account, lets you pick the app name, and then writes that name
into both files:

```bash
npx devvit init
```

In the browser wizard:

- Log in with the Reddit account you want to own the app.
- Pick the app name. Suggest `daily-sprouts` (3 to 20 chars, lowercase, digits,
  hyphens). If it is taken, try `daily-sprouts-game`.
- If the wizard asks for a template, ignore it. The CLI prints a warning that
  the template is skipped because the project already exists. That is fine.
- Copy the code it shows back into the terminal if the CLI asks for it.

Afterwards check that the name landed (PowerShell on Windows):

```powershell
Select-String '"name"' devvit.json, package.json
```

Commit that change on the branch (it is a one-line change in each file):

```bash
git commit -am "Register app name with Reddit"
```

Do not push yet. Tell the cloud session the app name instead.

## 4. Test subreddit

You do not need to create one. The first playtest creates
`r/<app-name>_dev` for you and makes a test post in it. That subreddit is
private by default and that is fine for development.

Before submitting (Tue), the subreddit must be either public, or have
https://developers.reddit.com/apps/devvit-dev-bot installed so Reddit admins
can join. The hackathon also says the demo post should be in a public
subreddit with fewer than 200 members. We will make it public on Tuesday.

## 5. Playtest (repeat whenever you want to see the latest code)

```bash
npm run playtest
```

It builds, uploads a dev version, installs it on the test subreddit and
watches for file changes. It prints a URL like
`https://www.reddit.com/r/daily-sprouts_dev/?playtest=daily-sprouts`. Open it,
find the test post, click **Play**. After each code change, refresh the page.

Stop it with Ctrl+C.

To playtest in a different subreddit you moderate:

```bash
npm run playtest -- r/YourSubreddit
```

## 6. Screenshots for the submission and CSC 193A

Take them from the playtest post on desktop and on your phone (or Chrome's
phone emulation). Save them outside the repo for now.

## Rules reminders

- `npm run playtest` and `npx devvit upload` are OK. Never run
  `devvit publish` (or `npm run publish`). The hackathon wants the app
  unpublished.
- Never push without reviewing the diff first.
