# 영문판 동기화 번역 표준 (`translations/en/`)

《프로그램을 읽는 수학》(`pl-deep-book`)은 한국어 마크다운(`content/`, `workbook/`, `study/`)을 정본으로 삼고, 영문판(`translations/en/`)을 `translations/manifest.json`으로 1:1 잠금 동기화한다.

## 1. 매니페스트 검증 규칙

- `scripts/render-verso.ts`는 빌드 시점에 모든 등록 원고에 대해 다음 세 가지를 검사한다:
  1. 한국어 원본 파일의 SHA-256 === `translations/manifest.json`의 `ko` 해시
  2. 영어 번역 파일의 SHA-256 === `translations/manifest.json`의 `en` 해시
  3. 영어 번역 파일 내 미번역 한글(`\p{Script=Hangul}`) **0건** (단, `## Glossary` 표의 첫 번째 `Korean` 열 및 `<a id="..."></a>` 호환 앵커는 예외)

## 2. 시맨틱 블록 1:1 대응

| 한국어 정본 (`content/*.md`) | 영어 번역본 (`translations/en/content/*.md`) |
|---|---|
| `:::chapter-guide` (`*이 장에서.*` / `*선수 지식.*` / `*이어지는 내용.*`) | `:::chapter-guide` (`*In this chapter.*` / `*Prerequisites.*` / `*Next.*`) |
| `**Lean 4** · ...` | `**Lean 4** · ...` |
| `:::key-terms` (4열 요약표) | `:::key-terms` (4-column summary table) |
| `:::annotated-formula <제목>` | `:::annotated-formula <Title>` |
| `:::diagram <id>` (동일 도식 ID 사용) | `:::diagram <id>` (renders English SVG layer) |
| `*증명 전략.*` | `*Proof strategy.*` |
| `:::proof-exercise` | `:::proof-exercise` |
| `<details><summary>Lean 4 형식화 · ...</summary>` | `<details><summary>Lean 4 formalization · ...</summary>` |

## 3. 매니페스트 갱신 절차

한국어 원고와 대응 영문 번역을 함께 수정한 뒤 아래 명령으로 매니페스트와 사이트 빌드를 검증한다:

```sh
python3 scripts/check_translation_sync.py --verify
python3 verso/build_site.py
python3 scripts/check-publication.py
```
