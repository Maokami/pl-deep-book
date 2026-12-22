# 보충 Lean 실습

저장소의 `lean/`에서 `lake build`를 실행한 뒤 각 파일을 열어 정리의 결론을 직접 바꿔 본다.

| 실습 | 개념과 확인할 점 |
| --- | --- |
| [Twice](../lean/PLDeep/Labs/Twice.lean) | 두 번 적용하는 함수에서 타입, 표현 관계, 효과 관찰을 분리한다. |
| [Index](../lean/PLDeep/Labs/Index.lean) | 범위 검사를 지우는 조건과, 다른 칸을 쓴 뒤 값을 읽는 조건을 구분한다. |
| [Bag](../lean/PLDeep/Labs/Bag.lean) | 순열에 대한 몫을 만들고 합이 몫 위에서 정의되는 이유를 확인한다. |
| [Scope](../lean/PLDeep/Labs/ScopeLab.lean) | 같은 이름을 두 번 묶고 함수가 저장한 환경과 호출자 환경을 비교한다. |
| [Ownership](../lean/PLDeep/Labs/OwnershipLab.lean) | 자원 이름과 이름이 가리키는 자원의 구분을 추적한다. |
| [Final](../lean/PLDeep/Labs/FinalLab.lean) | 잘못된 뺄셈 변환과 올바르지만 검증기가 거절하는 변환을 비교한다. |

```sh
cd lean
lake env lean PLDeep/Labs/FinalLab.lean
```
