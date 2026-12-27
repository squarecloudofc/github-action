<p align="center">
  <a href="https://github.com/marketplace/actions/square-cloud-action"><img alt="Deploy to Square Cloud with GitHub Actions" src="https://cdn.squarecloud.app/png/github/cover/github-action.png" width="100%"></a>
</p>

<h1 align="center">Deploy to Square Cloud with GitHub Actions</h1>

<p align="center">The official GitHub Action to deploy Discord bots, websites and APIs to <a href="https://squarecloud.app/en">Square Cloud</a>, the all-in-one cloud hosting platform, on every push, release or manual run. It installs the <a href="https://github.com/squarecloudofc/cli">Square Cloud CLI</a> on the runner and runs any of its commands.</p>

<p align="center">
  <a href="https://github.com/marketplace/actions/square-cloud-action">GitHub Marketplace</a> ·
  <a href="https://docs.squarecloud.app/en/cli-reference/ci-cd">CI/CD guide</a> ·
  <a href="https://github.com/squarecloudofc/github-action/releases">Releases</a>
</p>

<table>
<tr>
<td width="33%" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="https://cdn.squarecloud.app/png/github/tile/commits-dark.png"><img alt="Commits on two branches" src="https://cdn.squarecloud.app/png/github/tile/commits-light.png" width="100%"></picture><br><b>On every push</b><br>Merge, and the new version goes online.</td>
<td width="33%" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="https://cdn.squarecloud.app/png/github/tile/lock-dark.png"><img alt="A padlock" src="https://cdn.squarecloud.app/png/github/tile/lock-light.png" width="100%"></picture><br><b>Key protected</b><br>Masked in the logs, with no login file on the runner.</td>
<td width="33%" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="https://cdn.squarecloud.app/png/github/tile/rack-dark.png"><img alt="A rack of servers" src="https://cdn.squarecloud.app/png/github/tile/rack-light.png" width="100%"></picture><br><b>Any runner</b><br>Linux, Windows and macOS, x64 and arm64.</td>
</tr>
</table>

**On this page:** [Quick start](#quick-start) · [Inputs](#inputs) · [Examples](#examples) · [Choosing what gets uploaded](#choosing-what-gets-uploaded) · [Running the CLI in a workflow](#running-the-cli-in-a-workflow) · [Supported runners](#supported-runners) · [Security](#security) · [Upgrading from 2.1](#upgrading-from-21)

## Quick start

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="https://cdn.squarecloud.app/png/github/band/actionquick-dark.png"><img alt="The key, the workflow and the application online" src="https://cdn.squarecloud.app/png/github/band/actionquick-light.png" width="100%"></picture></p>

1. Create an API key at [squarecloud.app/account/security](https://squarecloud.app/en/account/security), with the permissions `apps:deploy` and `apps:control`, and save it as a repository secret named `SQUARECLOUD_API_KEY` (Settings > Secrets and variables > Actions > Secrets).
2. Copy your application ID from its dashboard page, or from `squarecloud app list`, and save it as a repository variable named `SQUARECLOUD_APP_ID` (same page, Variables tab).
3. Add this workflow as `.github/workflows/deploy.yml`:

```yaml
name: Deploy

on:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7

      - uses: squarecloudofc/github-action@v2
        with:
          token: ${{ secrets.SQUARECLOUD_API_KEY }}
          command: commit ${{ vars.SQUARECLOUD_APP_ID }} --restart
```

Every push to `main` now sends the repository to your application and restarts it. Keep the `actions/checkout` step: without it, the runner has no files to send.

To build or test first, see [Test and build before the deploy](#test-and-build-before-the-deploy). With neither, you can also [link the repository to your application](https://docs.squarecloud.app/en/cli-reference/github-deploys) and skip the workflow.

## Inputs

| Input | Required | Default | Description |
| ----- | -------- | ------- | ----------- |
| `token` | yes | | Square Cloud API key. Keep it in a secret. |
| `command` | no | | CLI command to run, without the `squarecloud` prefix, for example `commit <app id> --restart`. |
| `version` | no | `latest` | CLI version to install: `latest`, or a full version from 3.1.0 on, such as `3.5.0`. Pin one for reproducible runs. |
| `workdir` | no | `.` | Folder the command runs in, relative to the repository root. |
| `install-only` | no | `false` | Only install the CLI, to run it in later steps. |

## What the action does

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="https://cdn.squarecloud.app/png/github/band/actionsteps-dark.png"><img alt="Downloads the CLI, checks it and runs your command" src="https://cdn.squarecloud.app/png/github/band/actionsteps-light.png" width="100%"></picture></p>

1. Downloads the CLI build for the runner's system from the [CLI releases](https://github.com/squarecloudofc/cli/releases), checks it against the release's `checksums.txt` and adds it to the `PATH`. Self-hosted runners keep it in their tool cache.
2. Masks the key in the logs and sets `SQUARECLOUD_API_KEY` for the rest of the job. The CLI reads the key from this variable, so it saves no login file. The runner passes the variable to the next steps in a temporary file, which it deletes.
3. Runs `squarecloud <command>` in `workdir`. If the command fails, the step fails.

## Examples

Snippets that are not a full workflow show only the steps; keep `actions/checkout` before them.

### Test and build before the deploy

The deploy runs only if the tests and the build pass, and the built files go up with it. The action comes after them because every step that follows it can read the API key.

```yaml
name: Deploy

on:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7

      - uses: actions/setup-node@v7
        with:
          node-version: 26

      - run: npm ci
      - run: npm test
      - run: npm run build

      - uses: squarecloudofc/github-action@v2
        with:
          token: ${{ secrets.SQUARECLOUD_API_KEY }}
          command: commit ${{ vars.SQUARECLOUD_APP_ID }} --restart
```

Check that `squarecloud.ignore` does not list the build folder, or the application starts without it.

### Staging and production

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="https://cdn.squarecloud.app/png/github/band/staging-dark.png"><img alt="Each branch goes to its own application" src="https://cdn.squarecloud.app/png/github/band/staging-light.png" width="100%"></picture></p>

Pushes to `main` go to production and pushes to `develop` to staging. The run button in the Actions tab deploys the chosen branch by hand, and `concurrency` makes deploys of the same branch wait for each other instead of overlapping.

```yaml
name: Deploy

on:
  push:
    branches: [main, develop]
  workflow_dispatch:

concurrency:
  group: deploy-${{ github.ref_name }}

permissions:
  contents: read

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7

      - uses: squarecloudofc/github-action@v2
        with:
          token: ${{ secrets.SQUARECLOUD_API_KEY }}
          command: commit ${{ github.ref_name == 'main' && vars.PRODUCTION_APP_ID || vars.STAGING_APP_ID }} --restart
```

### Several applications in one repository

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="https://cdn.squarecloud.app/png/github/band/several-dark.png"><img alt="One repository, several applications" src="https://cdn.squarecloud.app/png/github/band/several-light.png" width="100%"></picture></p>

Each folder is its own application, with its own `squarecloud.app` and `squarecloud.ignore`. `fail-fast: false` keeps one failed deploy from cancelling the others, and `max-parallel: 1` sends one at a time: two commits from the same account within 2 seconds get a `429`.

```yaml
name: Deploy

on:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  deploy:
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      max-parallel: 1
      matrix:
        include:
          - folder: bot
            app: ${{ vars.BOT_APP_ID }}
          - folder: website
            app: ${{ vars.WEBSITE_APP_ID }}
    steps:
      - uses: actions/checkout@v7

      - uses: squarecloudofc/github-action@v2
        with:
          token: ${{ secrets.SQUARECLOUD_API_KEY }}
          workdir: ${{ matrix.folder }}
          command: commit ${{ matrix.app }} --restart
```

### Deploy when a release is published

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="https://cdn.squarecloud.app/png/github/band/release-dark.png"><img alt="A published release goes online" src="https://cdn.squarecloud.app/png/github/band/release-light.png" width="100%"></picture></p>

Only the code of a published release reaches the application; pushes and drafts do not. In the [quick start](#quick-start) workflow, replace `on` with:

```yaml
on:
  release:
    types: [published]
```

### Environment variables from secrets

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="https://cdn.squarecloud.app/png/github/band/secrets-dark.png"><img alt="Secrets become environment variables" src="https://cdn.squarecloud.app/png/github/band/secrets-light.png" width="100%"></picture></p>

Keep tokens and passwords in GitHub secrets and send them to the application before each deploy. `env set` adds or updates only the variables it lists, and the restart after the commit loads them. The key also needs the `envs:write` permission.

With `install-only`, the CLI and its key stay available to the next steps of the job, so you can run several commands:

```yaml
- uses: squarecloudofc/github-action@v2
  with:
    token: ${{ secrets.SQUARECLOUD_API_KEY }}
    install-only: true

- name: Update environment variables
  run: squarecloud app env set --app "$APP_ID" "DISCORD_TOKEN=$DISCORD_TOKEN" "DATABASE_URL=$DATABASE_URL"
  env:
    APP_ID: ${{ vars.SQUARECLOUD_APP_ID }}
    DISCORD_TOKEN: ${{ secrets.DISCORD_TOKEN }}
    DATABASE_URL: ${{ secrets.DATABASE_URL }}

- run: squarecloud commit ${{ vars.SQUARECLOUD_APP_ID }} --restart
```

Store each value in the secret without quotes around it. The CLI quotes values with spaces or characters such as `$`, `&`, `;` or `|`, so the application receives them exactly as stored.

Passing the secrets through `env`, instead of writing `${{ secrets.X }}` in the command, keeps their values out of the script that GitHub runs.

## Choosing what gets uploaded

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="https://cdn.squarecloud.app/png/github/band/ignore-dark.png"><img alt="The rules decide what goes into the zip" src="https://cdn.squarecloud.app/png/github/band/ignore-light.png" width="100%"></picture></p>

`commit`, `upload` and `zip` send the folder without what `squarecloud.ignore`, in the folder's root, lists. It uses gitignore syntax, and `.gitignore` itself is not read.

The CLI always leaves out `node_modules`, `.git`, `.github`, `.vscode`, `package-lock.json`, `pnpm-lock.yaml` and `yarn.lock`. To send one of them, re-include it with `!`:

```gitignore
.env
*.log
!package-lock.json
```

The [CLI documentation](https://github.com/squarecloudofc/cli#ignoring-files) has the full rules.

## Running the CLI in a workflow

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="https://cdn.squarecloud.app/png/github/band/clici-dark.png"><img alt="Any CLI command inside the workflow" src="https://cdn.squarecloud.app/png/github/band/clici-light.png" width="100%"></picture></p>

- `commit --restart` restarts the application after the upload, and starts it if it was stopped. Without `--restart`, the new files only run after the next restart.
- `commit` without an application ID uses the `ID=` line of the `squarecloud.app` in `workdir`, so `command: commit --restart` is enough once that line is there.
- Commands that change or delete data (`app delete`, `app env replace`, `app snapshot restore`, ...) ask for confirmation. A workflow has no terminal to answer, so add `-y`; without it, the command exits with code 1 and changes nothing.
- Commands that print data accept `--json` for machine-readable output.
- To trace each API request, set `SQUARECLOUD_DEBUG: 1` in the step's `env`. The trace shows method, path, status and duration, never headers or bodies.

## Supported runners

GitHub-hosted and self-hosted runners on Linux, Windows and macOS, x64 and arm64. A self-hosted runner needs a version that supports `node24` actions, and its proxy settings apply to the CLI download.

## Security

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="https://cdn.squarecloud.app/png/github/band/security-dark.png"><img alt="The key stays protected" src="https://cdn.squarecloud.app/png/github/band/security-light.png" width="100%"></picture></p>

- Keep the key in a secret, never in the workflow file. The action masks it in the logs.
- Give each repository its own key, limited to the applications it deploys, so you can revoke one without touching the others.
- Later steps of the same job can read `SQUARECLOUD_API_KEY`; other jobs cannot. Install, test and build before the action, and run actions you do not trust in a separate job.
- A CLI download that does not match the release checksums is never run.

## Upgrading from 2.1

`@v2` now points to 2.2, so your workflow keeps working unchanged. What changed:

- `workdir` is applied. Up to 2.1.2 it was ignored and commands ran in the repository root.
- The key is no longer passed on the command line or saved in a login file. The CLI reads it from `SQUARECLOUD_API_KEY`.
- Windows, macOS and arm64 runners are supported.
- The CLI download is checked against its checksums, and the new `version` input pins it.
- Finding the latest CLI no longer calls the GitHub API, so it is not affected by the API rate limit.
- The action runs on Node 24.

CLI 3.1 also leaves lockfiles out of uploads; add `!package-lock.json` (or your lockfile) to `squarecloud.ignore` to keep sending it.

## Contributing

Issues and pull requests are welcome. After changing `src/`, run:

```bash
npm ci
npm test
npm run build
```

Commit the rebuilt `dist/` with your change; the Check dist workflow fails when it is out of date.

## License

MIT, see [LICENSE](LICENSE).

<p align="center">
  <a href="https://squarecloud.app/en/signup"><img alt="Square Cloud: all-in-one cloud hosting. Applications, databases, storage, network and AI in one place" src="https://cdn.squarecloud.app/png/github/cover/footer-en.png" width="100%"></a>
</p>
