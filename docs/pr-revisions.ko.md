# PR 개정 요청과 자동 점검 안내 (`pl-deep-book`)

이 문서는 원고·번역·독자 피드백 PR을 수정하거나 재검토할 때 지키는 절차다.

## 1. PR 수정 시 필수 확인 사항

1. **한·영 양방향 정합성**:
   - 한국어 정본(`content/*.md`, `workbook/*.md`, `study/first-lesson.md`)이 바뀌면 반드시 `translations/en/`의 대응 번역과 `translations/manifest.json`을 함께 갱신한다.
   - `python3 scripts/check_translation_sync.py --verify`가 통과해야 한다.
2. **시맨틱 구조 보존**:
   - 각 장의 `:::chapter-guide`, `**Lean 4** · ...`, `:::key-terms`, `:::annotated-formula`, 개념 쌍 대조표, `*증명 전략.*` / `*Proof strategy.*`, `:::proof-exercise`, 그리고 `Lean 4 형식화` 접이식 카드의 링크와 선언 앵커(`lean/<Module>.html#<decl>`)가 깨지지 않았는지 확인한다.
3. **Lean 4 무공리·무`sorry` 검증**:
   - Lean 코드를 수정한 경우 `bash scripts/check-lean.sh`로 `PLDeep` 및 `PLDeep.Workbook` 전체 모듈에 금지 토큰(`sorry`, `axiom`, `admit`, `native_decide`)과 비표준 공리가 없음을 확인한다.

## 2. 병합 정책

- 자동화나 에이전트는 PR 준비·개정 요청만으로 병합이나 배포 승인을 추론하지 않는다.
- 모든 인간·독자 제안 PR은 CI 검증 통과 및 필요한 CODEOWNERS 승인 후 수동으로 병합한다.
