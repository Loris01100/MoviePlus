---
name: github-workflow
description: Conventions for GitHub issues, branches and pull requests in this repository. Use whenever creating or editing an issue, starting work on an issue, creating a branch, or opening or merging a pull request.
---

# GitHub workflow

## Language

Write every issue and pull request in English (title, body and comments), even when the user writes in another language. Use English branch names and commit messages too.

## Issues

- Search existing issues first: `gh issue list --state all --search "<keywords>"`.
- Title: short and imperative, for example `Add a settings page`.
- Body: `## Goal`, `## Tasks` (checkboxes), `## Done when` (a verifiable result), then `Depends on #N` if relevant.
- Write the body to a temporary file and pass it with `--body-file`.
- The repository is public: never include secrets or personal data.

## Branches

One issue = one branch, always based on `develop`, named `<type>/<issue-number>-<slug>`.
Types: `feat`, `fix`, `chore`, `docs`, `refactor`, `test`. The issue number is required: automation uses it to close the issue.

Check for an existing branch with `gh issue develop --list <N>`. If there is none, create it:

```bash
gh issue develop <N> --base develop --name <type>/<N>-<slug>
```

Branches may have been created long before the work starts, so update them first:

```bash
git fetch origin
git switch <branch>
git merge origin/develop
```

Never commit directly to `main` or `develop`.

## Pull requests

| Source | Target | Merge |
|---|---|---|
| Issue branch | `develop` | Automatic |
| `develop` | `main` | Manual: stable release, only when the user asks |

Before opening a pull request, run the available checks and push the branch. **Opening a non-draft pull request to `develop` merges it immediately**, so use `--draft` for unfinished work, then `gh pr ready` once it is complete.

```bash
gh pr create --base develop --head <branch> --title "<title>" --body-file <file>
```

For issue branches, always pass `--base develop`: the default branch is `main`. Body: `## Summary`, `## Testing` (what was actually run), then `Closes #<N>`.

After opening it, confirm the result with `gh pr view <PR> --json state` and `gh issue view <N> --json state`.

## Releases

A release is a pull request from `develop` to `main`. Open it only when the user asks, and never merge it without their explicit approval.

```bash
gh pr create --base main --head develop --title "Release: <summary>" --body-file <file>
```

List the included changes and their issues in the body. Merge with a merge commit (`gh pr merge <PR> --merge`), never squash, and never delete `develop`.

## Auto-merge

`.github/workflows/auto-merge-develop.yml` merges the pull request and closes the issue.

- On a conflict the workflow fails. Merge `origin/develop` into the branch, resolve, and push: the workflow runs again.
- If GitHub refuses the merge because the pull request changes `.github/workflows/`, merge it with `gh pr merge <PR> --merge` and close the issue with `gh issue close <N>`.
- When adding CI, make it a job in that workflow and add it to the merge job's `needs`. Otherwise pull requests merge before the checks finish.
