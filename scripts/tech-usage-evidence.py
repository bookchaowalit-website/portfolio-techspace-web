#!/usr/bin/env python3
"""Count which of the owner's live Vercel sites use each tech shown on TechSpace.

Reads the Solo Empire Vercel registry and the local repository clones, then writes
content/usage-evidence.json (or prints it with --stdout). Nothing is guessed: a tech
counts for a site only when that site's own repository files show it.

Live site = a registry entry with a url and no status (archived or paused entries
are skipped, the same way the registry marks them).

Usage signals, checked in the repository's files (repo root and one level down):
  react       "react" in package.json dependencies or devDependencies
  nextjs      "next" in package.json dependencies or devDependencies
  typescript  "typescript" in package.json dependencies or devDependencies, or a tsconfig.json
  rust        a Cargo.toml file
  roboflow    "roboflow" in package.json, pyproject.toml or requirements*.txt
  databricks  "databricks" in package.json, pyproject.toml, requirements*.txt or databricks.yml

Usage:
  python3 scripts/tech-usage-evidence.py \
      --registry ~/code/bookchaowalit-empire/repository-catalog/registries/vercel-projects.yaml \
      --repos ~/code/bookchaowalit-empire/repositories/github
  python3 scripts/tech-usage-evidence.py ... --stdout   # print instead of writing

Needs PyYAML (python3 -c 'import yaml'). Repositories without a local clone are
counted in "unmatched_repositories" so the numbers show what could not be checked.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
from pathlib import Path
from urllib.parse import urlparse

import yaml

TECHS = ["react", "nextjs", "typescript", "rust", "roboflow", "databricks"]
JS_DEP_KEYS = {"react": "react", "nextjs": "next", "typescript": "typescript"}
SKIP_DIRS = {"node_modules", ".git", ".next", "dist", "build", ".venv", "venv"}
DEFAULT_OUT = Path(__file__).resolve().parent.parent / "content" / "usage-evidence.json"


def is_live(entry: dict) -> bool:
    return bool(entry.get("url")) and not entry.get("status")


def find_clone(repository: str, repos_root: Path, index: dict[str, list[Path]]) -> Path | None:
    """Match 'org/name' to a clone whose basename is 'name' and whose path mentions the org (when several match)."""
    owner, _, name = repository.partition("/")
    candidates = index.get(name, [])
    if not candidates:
        return None
    with_owner = [path for path in candidates if owner in path.parts]
    pool = with_owner or candidates
    return sorted(pool, key=lambda path: (len(path.parts), str(path)))[0]


def index_clones(repos_root: Path) -> dict[str, list[Path]]:
    """Map repository basename -> directories that hold a .git entry (bounded depth)."""
    index: dict[str, list[Path]] = {}
    root_depth = len(repos_root.parts)
    for current, dirs, files in os.walk(repos_root):
        depth = len(Path(current).parts) - root_depth
        if ".git" in files or ".git" in dirs:
            # A clone (or worktree, whose .git is a file): record it and do not descend into it.
            index.setdefault(Path(current).name, []).append(Path(current))
            dirs[:] = []
            continue
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS] if depth < 6 else []
    return index


def read_text(path: Path) -> str:
    try:
        return path.read_text(encoding="utf-8", errors="ignore")
    except OSError:
        return ""


def repo_files(clone: Path) -> list[Path]:
    """Dependency and config files at the clone root and one level down (no node_modules)."""
    found: list[Path] = []
    for base in [clone, *[p for p in clone.iterdir() if p.is_dir() and p.name not in SKIP_DIRS and not p.name.startswith(".")]]:
        if not base.is_dir():
            continue
        for item in base.iterdir():
            if item.is_file():
                found.append(item)
    return found


def package_deps(clone: Path) -> set[str]:
    deps: set[str] = set()
    for pkg in repo_files(clone):
        if pkg.name != "package.json":
            continue
        try:
            data = json.loads(read_text(pkg) or "{}")
        except json.JSONDecodeError:
            continue
        for section in ("dependencies", "devDependencies"):
            deps.update((data.get(section) or {}).keys())
    return deps


def python_text(clone: Path) -> str:
    chunks = []
    for item in repo_files(clone):
        if item.name == "pyproject.toml" or item.name == "databricks.yml" or re.fullmatch(r"requirements.*\.txt", item.name):
            chunks.append(read_text(item).lower())
    return "\n".join(chunks)


def detect(clone: Path) -> list[str]:
    deps = package_deps(clone)
    files = repo_files(clone)
    names = {item.name for item in files}
    py = python_text(clone)
    found = []
    for tech in TECHS:
        if tech in JS_DEP_KEYS and JS_DEP_KEYS[tech] in deps:
            found.append(tech)
    if "typescript" not in found and "tsconfig.json" in names:
        found.append("typescript")
    if "Cargo.toml" in names:
        found.append("rust")
    if "roboflow" in {d.lower() for d in deps} or "roboflow" in py:
        found.append("roboflow")
    if "databricks" in {d.lower() for d in deps} or "databricks" in py:
        found.append("databricks")
    return [tech for tech in TECHS if tech in found]


def site_label(url: str) -> str:
    host = urlparse(url).netloc.lower()
    return host[4:] if host.startswith("www.") else host


def build(registry: Path, repos_root: Path) -> dict:
    data = yaml.safe_load(registry.read_text(encoding="utf-8"))
    projects = data.get("projects", [])
    live = [entry for entry in projects if is_live(entry)]
    index = index_clones(repos_root)
    usage: dict[str, list[dict]] = {tech: [] for tech in TECHS}
    unmatched: list[str] = []
    for entry in live:
        repository = entry["repository"]
        clone = find_clone(repository, repos_root, index)
        if clone is None:
            unmatched.append(repository)
            continue
        for tech in detect(clone):
            usage[tech].append({"site": site_label(entry["url"]), "url": entry["url"]})
    for tech in usage:
        usage[tech].sort(key=lambda item: item["site"])
    # Repository names are left out on purpose: some repositories are private, and only public site URLs are written.
    return {
        "schema_version": "techspace.usage-evidence.v1",
        "registry": str(registry.name),
        "live_sites": len(live),
        "archived_or_paused_skipped": len(projects) - len(live),
        "unmatched_repositories": len(unmatched),
        "techs": {tech: {"count": len(usage[tech]), "sites": usage[tech]} for tech in TECHS},
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--registry", type=Path, required=True)
    parser.add_argument("--repos", type=Path, required=True)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--stdout", action="store_true")
    args = parser.parse_args()
    result = build(args.registry.expanduser(), args.repos.expanduser())
    text = json.dumps(result, indent=2, ensure_ascii=False) + "\n"
    if args.stdout:
        sys.stdout.write(text)
    else:
        args.out.write_text(text, encoding="utf-8")
        print(f"wrote {args.out} (live sites {result['live_sites']}, unmatched {result['unmatched_repositories']})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
