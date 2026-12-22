"""Check banned Lean tokens and prepare a compiler-backed theorem audit."""

from pathlib import Path
import re
import sys


TOKEN = re.compile(
    r'--[^\n]*|/-|r(#+)?"|"|«[^»]*»|[\w!?\'₀-₉]+|.', re.DOTALL
)
COMMENT = re.compile(r"/-|-/")


def violations(source):
    pos = 0
    while pos < len(source):
        match = TOKEN.match(source, pos)
        token = match[0]
        start, pos = pos, match.end()
        if token == "/-":
            depth = 1
            for delimiter in COMMENT.finditer(source, pos):
                depth += 1 if delimiter[0] == "/-" else -1
                if depth == 0:
                    pos = delimiter.end()
                    break
            else:
                return  # Lake diagnoses unclosed comments.
        elif token == '"':
            end = re.search(r'(?s)^(?:[^"\\]|\\.)*"', source[pos:])
            if not end:
                return
            pos += end.end()
        elif token.startswith("r") and token.endswith('"'):
            closer = '"' + (match[1] or "")
            end = source.find(closer, pos)
            if end < 0:
                return
            pos = end + len(closer)
        elif token.strip("«»") in {"sorry", "axiom", "admit", "native_decide"}:
            yield source.count("\n", 0, start) + 1, token


AUDIT = r"""
open Lean Elab Command

-- Same dependency collector as #print axioms, including transitive dependencies.
elab "#audit_chapters" : command => do
  let env ← getEnv
  let mut theorems : Std.HashMap ModuleIdx (Array Name) := {}
  for (name, info) in env.constants do
    if let .thmInfo _ := info then
      if let some idx := env.getModuleIdxFor? name then
        theorems := theorems.alter idx fun names => some (names.getD #[] |>.push name)
  for moduleName in auditModules do
    let some idx := env.getModuleIdx? moduleName
      | throwError "Could not find imported module {moduleName}"
    let names := (theorems[idx]?.getD #[]).qsort Name.lt
    logInfo m!"{moduleName} — {names.size} theorem(s)"
    for name in names do
      let axioms ← collectAxioms name
      let axioms := axioms.qsort Name.lt
      logInfo m!"  #print axioms {name}: {axioms.toList}"
      for ax in axioms do
        unless [`propext, `Classical.choice, `Quot.sound].contains ax do
          logError m!"{name} depends on unexpected axiom {ax}"

#audit_chapters
"""


def main():
    files = sorted(Path("PLDeep").rglob("*.lean"))
    issues = []
    for path in [Path("PLDeep.lean"), *files]:
        for line, token in violations(path.read_text(encoding="utf-8")):
            issues.append(f"{path}:{line}: 금지 토큰 {token}")
    if issues:
        sys.exit("\n".join(issues))

    chapters = re.findall(r"^import (PLDeep\.\w+)$", Path("PLDeep.lean").read_text(), re.M)
    modules = [".".join(path.with_suffix("").parts) for path in files]
    imports = "\n".join(
        f"import {module}" for module in modules
        if module not in chapters and not module.startswith("PLDeep.Workbook.")
    )
    ordered = chapters + [module for module in modules if module not in chapters]
    names = ", ".join(f"`{module}" for module in ordered)
    Path(sys.argv[1]).write_text(
        f"import Lean\nimport PLDeep\n{imports}\n"
        f"def auditModules : Array Lean.Name := #[{names}]\n{AUDIT}",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
