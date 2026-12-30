#!/usr/bin/env python3
"""Verify or update Korean canonical ↔ English synchronized translation manifest & zero-Hangul parity."""
import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST_PATH = ROOT / "translations/manifest.json"
TERM_EVIDENCE_PATH = ROOT / "verso/term-evidence.json"
HANGUL_RE = re.compile(r"[\uac00-\ud7a3\u3131-\u318e]")


def sha256_text(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def check_english_no_hangul(source: str, rel_file: str) -> list[str]:
    errors: list[str] = []
    glossary = False
    fence = False
    for idx, line in enumerate(source.splitlines(), 1):
        trimmed = line.strip()
        if trimmed.startswith("```"):
            fence = not fence
            glossary = False
            continue
        if not fence and re.match(r"^\|\s*Korean\s*\|\s*English\s*\|", trimmed):
            glossary = True
        elif not trimmed.startswith("|"):
            glossary = False
        if not fence and re.match(r'^<a id="[\w\uac00-\ud7a3-]+"></a>$', trimmed):
            continue
        readable = re.sub(r"^\|[^|]*\|", "", trimmed) if glossary else trimmed
        if HANGUL_RE.search(readable):
            errors.append(f"Untranslated Korean text in translations/en/{rel_file}:{idx}: {trimmed[:80]}")
    return errors


def check_directive_parity(ko_text: str, en_text: str, rel_file: str) -> list[str]:
    errors: list[str] = []
    for kind in ("chapter-guide", "key-terms", "annotated-formula", "diagram", "proof-exercise"):
        ko_count = len(re.findall(rf"^ {{0,3}}:::{kind}\b", ko_text, re.M))
        en_count = len(re.findall(rf"^ {{0,3}}:::{kind}\b", en_text, re.M))
        if ko_count != en_count:
            errors.append(
                f"Directive count mismatch for :::{kind} in {rel_file} (ko={ko_count}, en={en_count})"
            )
    ko_diagrams = re.findall(r"^ {0,3}:::diagram\s+(\S+)", ko_text, re.M)
    en_diagrams = re.findall(r"^ {0,3}:::diagram\s+(\S+)", en_text, re.M)
    if ko_diagrams != en_diagrams:
        errors.append(f"Diagram ID mismatch in {rel_file}: ko={ko_diagrams} vs en={en_diagrams}")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--update", action="store_true", help="Recompute SHA-256 digests in translations/manifest.json")
    parser.add_argument("--verify", action="store_true", help="Verify manifest SHA-256 parity and 0-Hangul rule")
    args = parser.parse_args()

    manifest: dict[str, dict[str, str]] = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    terms: dict[str, dict] = (
        json.loads(TERM_EVIDENCE_PATH.read_text(encoding="utf-8")) if TERM_EVIDENCE_PATH.is_file() else {}
    )

    errors: list[str] = []
    updated: dict[str, dict[str, str]] = {}

    for rel_file in sorted(manifest):
        ko_path = ROOT / rel_file
        en_path = ROOT / "translations/en" / rel_file
        if not ko_path.is_file():
            errors.append(f"Missing Korean canonical file: {rel_file}")
            continue
        if not en_path.is_file():
            errors.append(f"Missing English translation file: translations/en/{rel_file}")
            continue
        ko_text = ko_path.read_text(encoding="utf-8")
        en_text = en_path.read_text(encoding="utf-8")

        for en_key, row in terms.items():
            for bad in row.get("forbidden", []):
                if bad and bad in ko_text:
                    errors.append(f"Forbidden term '{bad}' in {rel_file} (use '{row['ko']}' for {en_key})")

        errors.extend(check_english_no_hangul(en_text, rel_file))
        if rel_file.startswith("content/") and rel_file not in ("content/glossary.md",):
            errors.extend(check_directive_parity(ko_text, en_text, rel_file))

        ko_hash = sha256_text(ko_text)
        en_hash = sha256_text(en_text)
        updated[rel_file] = {"en": en_hash, "ko": ko_hash}

        if not args.update:
            if manifest[rel_file].get("ko") != ko_hash:
                errors.append(f"Korean SHA-256 drift in {rel_file}")
            if manifest[rel_file].get("en") != en_hash:
                errors.append(f"English SHA-256 drift in translations/en/{rel_file}")

    if errors:
        for err in errors:
            print(err, file=sys.stderr)
        return 1

    if args.update:
        MANIFEST_PATH.write_text(json.dumps(updated, indent=2, sort_keys=True) + "\n", encoding="utf-8")
        print(f"Updated translations/manifest.json ({len(updated)} entries).")
    else:
        print(f"Verified {len(updated)} synchronized KO/EN manuscript pairs (0 Hangul leaks, 0 term drift).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
