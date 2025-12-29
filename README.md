# Semantic Release Preview Action

This GitHub Action provides a preview of the next version and release notes that would result from merging a Pull Request. It is designed for projects that use `semantic-release` to manage their releases.

## Features

- Runs on Pull Request events.
- Uses `semantic-release` in dry-run mode to determine the next version and release notes.
- Posts a comment on the Pull Request with the preview.
- Updates the existing comment if the action runs multiple times on the same PR.

## Usage

Create a workflow file (e.g., `.github/workflows/release-preview.yml`) in your repository:

```yaml
name: Release Preview

on:
  pull_request:
    branches:
      - main

jobs:
  preview:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - name: Semantic Release Preview
        uses: ./ # Path to the action
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
```

## Inputs

| Input          | Description                                           | Required | Default                                                                       |
| -------------- | ----------------------------------------------------- | -------- | ----------------------------------------------------------------------------- |
| `github-token` | GitHub token for authentication and posting comments. | Yes      | `${{ github.token }}`                                                         |
| `branches`     | Comma-separated list of branches to run on.           | No       | (Uses `semantic-release` defaults)                                            |
| `plugins`      | Comma-separated list of `semantic-release` plugins.   | No       | `@semantic-release/commit-analyzer,@semantic-release/release-notes-generator` |

## How it works

The action identifies the current PR context, runs `semantic-release` with the `--dry-run` flag, and extracts the `nextRelease` information. It then uses the GitHub API to post or update a comment on the PR.

To identify its own comment, it adds a hidden HTML comment `<!-- semantic-release-preview-action -->` to the body.
