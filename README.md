# 프로그램을 읽는 수학

수리논리에서 시작해 λ-계산, 타입 시스템, 프로그램 동치, 표시 의미론, 프로그램과 컴파일러 검증을 공부한다. 본편 43장과 추가 연습 344문항, Lean 풀이 129개가 있다.

- [한국어판](https://maokami.github.io/pl-deep-book/ko/)
- [English edition](https://maokami.github.io/pl-deep-book/) (본문과 추가 연습 전체)
- [교재 시리즈 모음](https://maokami.github.io/)
- [첫 수업](https://maokami.github.io/pl-deep-book/ko/first-lesson/)
- [120주 학습 계획](https://maokami.github.io/pl-deep-book/ko/schedule/)
- [증명 전 진단](https://maokami.github.io/pl-deep-book/ko/diagnostic/)
- [보충 실습](https://maokami.github.io/pl-deep-book/ko/labs/)
- [PL 강의 연결](https://maokami.github.io/pl-deep-book/ko/bridge/)

## Lean으로 실습하기

[Lean 설치 안내](https://lean-lang.org/install/)에 따라 Elan을 설치한다. `lean/`을 Lean 편집기에서 열거나 [Codespaces](https://github.com/codespaces/new?repo=Maokami/pl-deep-book)를 이용한다. 첫 실습 파일은 `lean/PLDeep/Labs/Twice.lean`이다.

```sh
(cd lean && lake build)
bash scripts/check-lean.sh
```

## 사이트 빌드와 원고

Python 3, Node.js 22 이상과 Elan이 필요하다. 아래 명령은 잠긴 Verso 의존성과 Lean 도구 체인을 사용하고 `verso/site/html-multi/`에 사이트를 출력한다.

```sh
python3 verso/build_site.py
python3 scripts/check-publication.py
python3 -m http.server 8000 --directory verso/site/html-multi
```

한국어 원고는 `content/`, 추가 연습은 `workbook/`, Lean 코드는 `lean/PLDeep/`에 있다. 영어 번역을 추가할 때 두 원고의 SHA-256을 [번역 매니페스트](translations/manifest.json)에 기록한다. 한쪽 원고가 바뀌면 대응 번역을 검토하고 매니페스트를 함께 수정한다. 질문과 오탈자는 [Issues](https://github.com/Maokami/pl-deep-book/issues/new/choose)에서 제보할 수 있고 읽기 토론은 [Discussions](https://github.com/Maokami/pl-deep-book/discussions)에서 할 수 있다.

## 라이선스

- **글**에는 한·영 원고의 산문, 수식, 연습문제와 해설, 그림, 용어집, 학습 자료와 문서가 포함된다. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)이 적용되며 전문은 [LICENSE-CONTENT](LICENSE-CONTENT)에 있다.
- **코드**에는 원고의 Lean 코드 블록, Lean 모듈, 빌드와 검증 스크립트, 사이트의 JavaScript와 CSS, GitHub 워크플로가 포함된다. [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)이 적용되며 전문은 [LICENSE](LICENSE)에 있다.
- **글과 코드의 경계는 파일 안의 구성 요소로 구분한다.** 연습문제 안의 Lean 코드 블록에는 Apache-2.0, 블록 앞뒤의 설명과 수식에는 CC BY 4.0이 적용된다. 원고 파일 전체를 재배포할 때는 두 고지를 함께 유지한다.
- **제3자 자료**는 원래 라이선스를 유지한다. 배포된 라이브러리와 생성기 자산은 [제3자 고지](verso/static/THIRD-PARTY-NOTICES.txt), 빌드 도구는 [빌드 의존성 목록](scripts/vendor/README.md)에 있다. 외부 교재와 논문은 [출처와 더 읽기](content/sources.md)에서 서지 정보와 링크로 참조한다.
- **기여**를 제출하면 저장소의 조건에 따라 본문 CC BY 4.0, 코드 Apache-2.0으로 쓰이는 데 동의한 것으로 본다. PR, 질문, 정정 제안에 인용한 제3자 자료는 출처와 원래 라이선스를 표시한다.
- **재사용 표기 예시**는 “《프로그램을 읽는 수학》”, 《프로그램을 읽는 수학》 저자, [한국어판](https://maokami.github.io/pl-deep-book/ko/), CC BY 4.0이다. 바꾼 내용이 있으면 함께 밝힌다.
