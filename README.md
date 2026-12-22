# 프로그램을 읽는 수학

수리논리에서 시작해 λ-계산, 타입 시스템, 프로그램 동치, 표시 의미론, 프로그램과 컴파일러 검증을 공부한다. 본편 43장과 추가 연습 344문항, Lean 풀이 129개가 있다.

- [한국어판](https://maokami.github.io/pl-deep-book/ko/)
- [English edition](https://maokami.github.io/pl-deep-book/), 번역 대기 중인 장은 영어판 차례에서도 한국어 원문으로 열린다.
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

저작권은 [LICENSE](LICENSE), 저자·교과서·논문 정보는 [출처와 더 읽기](content/sources.md)를 참고한다.
