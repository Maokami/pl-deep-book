# 독자 피드백·정정 유지보수 안내 (`pl-deep-book`)

이 문서는 《프로그램을 읽는 수학》(`Maokami/pl-deep-book`)에서 접수되는 독자 질문, 정정 제안, 그리고 PR 검토·출판 절차를 정리한다.

## 1. 접수 경로와 공개 원칙

1. **페이지 내 작성 창 (`composer.ts` → `pl-reader-intake` Worker)**:
   - 독자는 영문판(`/chapter-<id>/`) 또는 한국어판(`/ko/chapter-<id>/`)의 우측 문단 도구막대(`질문/정정`)나 장 하단 `질문과 의견` 패널에서 문단을 연결해 질문·정정 제안을 보낼 수 있다.
   - 접수 요청은 `book: "pl-deep-book"`과 장 식별자(`w01`–`tb-6`), 현재 커밋(`revision`), 문단 앵커(`reader-location.json` 대조)와 함께 공개 GitHub Issue(`textbook feedback` 라벨)로 등록된다.
   - 제출 직후 독자 브라우저에는 30일간 유지되는 로컬 접수 영수증이 해당 문단 바로 아래에 표시되며, 다음 사이트 출판 시 공개 질문·답변 카드(`.reader-notes`)로 전환된다.
2. **GitHub Issues 직접 작성**:
   - `.github/ISSUE_TEMPLATE/question.md` 또는 `correction.md` 서식을 통해 직접 제출할 수도 있다.
3. **라이선스 동의**:
   - 모든 기여는 본문 CC BY 4.0, 코드 Apache-2.0 조건에 따라 교재에 반영·공개되는 데 동의한 것으로 본다.

## 2. 정본·번역 동시 반영과 CODEOWNERS 승인

- 한국어 원고(`content/*.md`, `workbook/*.md`, `study/*.md`)가 정본이며, 영어 번역(`translations/en/**`)은 `translations/manifest.json`의 SHA-256 지문으로 잠금 동기화된다.
- `.github/CODEOWNERS`에 따라 `/translations/en/` 또는 `/.github/CODEOWNERS`를 변경하는 PR은 `@Maokami`의 검토·승인이 필요하다.
- 모든 원고 PR은 다음 검사를 통과해야 병합할 수 있다:
  1. `python3 -IB .github/check_template_drift.py --strict` (`pull_request_target` 0건 및 관리 파일 무결성)
  2. `tsc --noEmit` 및 `node ts/build.ts --check` (엄격 TypeScript 타입 검사 및 번들 동기화)
  3. `bash scripts/check-lean.sh` (`sorry`/`axiom`/`admit`/`native_decide` 금지 토큰 0건 및 공리 감사)
  4. `python3 verso/build_site.py` (한·영 사이트, MathML, `/lean/` 정적 소스 뷰어, 용어 팝오버·검색 인덱스 빌드)
  5. `python3 scripts/check-publication.py` 및 `python3 verso/check_licenses.py` (내부 링크·앵커 100% 유효성, 개인 경로 유출 0건, 라이선스 인벤토리)

## 3. Continuous AI 워크플로 보안 원칙

- 공개 저장소 보안을 위해 **어떠한 워크플로도 `pull_request_target` 트리거를 사용하지 않는다**.
- PR 이벤트 감지는 권한 없는 신호 전용 워크플로(`.github/workflows/pr-activity.yml`)와 기본 브랜치에서 실행되는 `workflow_run` / `issues` / `schedule` / `workflow_dispatch` 조합으로만 처리한다.
