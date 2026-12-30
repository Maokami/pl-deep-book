#!/usr/bin/env python3
"""Inspect a pull_request workflow_run safely from the default branch using the GitHub API."""
import json
import os
import urllib.request

API = "https://api.github.com"


def api_get(path: str, token: str) -> dict:
    req = urllib.request.Request(
        f"{API}{path}",
        headers={
            "Accept": "application/vnd.github+json",
            "Authorization": f"Bearer {token}",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "pl-deep-book-pr-event",
        },
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def write_outputs(values: dict[str, str]) -> None:
    out_path = os.environ.get("GITHUB_OUTPUT")
    if not out_path:
        for k, v in values.items():
            print(f"{k}={v}")
        return
    with open(out_path, "a", encoding="utf-8") as fh:
        for k, v in values.items():
            fh.write(f"{k}={v}\n")


def main() -> int:
    repo = os.environ.get("GITHUB_REPOSITORY", "Maokami/pl-deep-book")
    run_id = os.environ.get("RUN_ID", "")
    token = os.environ.get("GH_TOKEN", "")
    if not (run_id.isdigit() and token):
        write_outputs({"valid": "false", "number": "", "same_repo": "false"})
        return 0
    run_data = api_get(f"/repos/{repo}/actions/runs/{run_id}", token)
    prs = run_data.get("pull_requests") or []
    if len(prs) != 1:
        write_outputs({"valid": "false", "number": "", "same_repo": "false"})
        return 0
    number = int(prs[0]["number"])
    pr = api_get(f"/repos/{repo}/pulls/{number}", token)
    same_repo = (pr.get("head") or {}).get("repo", {}).get("full_name") == repo
    write_outputs(
        {
            "valid": "true",
            "number": str(number),
            "same_repo": "true" if same_repo else "false",
            "head_sha": str((pr.get("head") or {}).get("sha") or ""),
        }
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
