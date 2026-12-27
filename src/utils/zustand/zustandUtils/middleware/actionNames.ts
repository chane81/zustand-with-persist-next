import type { StateCreator, StoreMutatorIdentifier } from 'zustand';

/** devtools 가 세 번째 인자로 받는 액션 (문자열이면 type 으로 사용) */
type TAction = string | { type: string; [key: string]: unknown };

/** 이 미들웨어가 다루는 set 의 런타임 모양 (partial, replace, action) */
type TNamedSet = (
  partial: unknown,
  replace?: boolean,
  action?: TAction,
) => unknown;

/**
 * 액션 이름 자동 부여 미들웨어
 * - store 가 돌려준 객체의 함수 필드(= action)를 감싸서, 그 action 이 실행되는 동안
 *   호출되는 set 에 `${prefix}/${필드명}` 을 액션 이름으로 넘긴다 (prefix 가 없으면 필드명만)
 *   → Redux DevTools 에 anonymous 대신 `fooStore/setInc` 처럼 표시
 * - set 에 액션 이름을 직접 넘기면 그 값이 우선
 * - action 안에서 다른 action 을 호출하면 안쪽 이름으로 기록되고, 끝나면 바깥 이름으로 복귀
 * - 한계: await 이후의 set 은 action 실행 구간 밖이라 이름이 붙지 않는다 (필요하면 직접 넘김)
 *
 * 시그니처는 zustand 공식 ssrSafe 미들웨어와 같은 형태: store 타입을 바꾸지 않으므로
 * 끼우거나 빼도 다른 코드의 타입이 바뀌지 않는다.
 * 위치: 사용자 store 를 가장 먼저 받도록 가장 안쪽에 둔다
 *   ex) devtools(persist(immer(actionNames(store, 'fooStore'))))
 *   (immer · persist 는 set 의 추가 인자를 그대로 바깥으로 전달한다)
 */
export const actionNames =
  <
    T,
    Mps extends [StoreMutatorIdentifier, unknown][] = [],
    Mcs extends [StoreMutatorIdentifier, unknown][] = [],
    U = T,
  >(
    config: StateCreator<T, Mps, Mcs, U>,
    prefix?: string,
  ): StateCreator<T, Mps, Mcs, U> =>
  (set, get, api) => {
    /** 지금 실행 중인 action 이름 */
    let current: string | undefined;

    const rawSet = set as unknown as TNamedSet;
    const namedSet: TNamedSet = (partial, replace, action) =>
      rawSet(
        partial,
        replace,
        // 이름이 없으면 undefined 를 넘겨 devtools 기본 동작(anonymous)에 맡긴다
        action ?? (current && (prefix ? `${prefix}/${current}` : current)),
      );

    const state = config(namedSet as unknown as typeof set, get, api);

    if (state && typeof state === 'object') {
      const record = state as Record<string, unknown>;

      for (const key of Object.keys(record)) {
        const fn = record[key];

        if (typeof fn !== 'function') continue;

        // store 생성 시 한 번만 감싸므로 함수 참조는 항상 같다 (리렌더링 영향 없음)
        record[key] = (...args: unknown[]) => {
          const prev = current;
          current = key;

          try {
            return fn(...args);
          } finally {
            current = prev;
          }
        };
      }
    }

    return state;
  };
