import { shallow } from 'zustand/shallow';

import { useHydrated } from '@/hooks';
import type { TCompare, TCreateStore, TSelector } from '../types';

/**
 * create store hook with hydrate (createHook 과 비교용으로 남겨둔 버전)
 * - 주의: 반환한 콜백 안에서 hook 을 호출하므로 rules of hooks 위반 구조.
 *   콜백을 컴포넌트 최상단에서 매 렌더 1회 호출할 때만 우연히 동작한다.
 *   실사용은 createHook 을 쓴다.
 */
export const useStoreHook = <T, U>(createStore: TCreateStore<T>) => {
  const hydrated = useHydrated();

  return (selector: TSelector<T, U>, compare?: TCompare<U>) => {
    const store = createStore(selector, compare ?? shallow);

    return hydrated ? store : selector(createStore.getInitialState());
  };
};

/**
 * create hook
 * - hydration 전에는 getInitialState() 를 fallback 으로 사용
 * - getInitialState() 는 persist 복원 "전" 상태 = initializer 결과
 *   (초기 데이터 + 실제 action 함수 포함 → 서버 렌더 결과와 동일, action 이 undefined 가 되지 않음)
 */
export const createHook =
  <TStore>(createStore: TCreateStore<TStore>) =>
  <U>(selector: TSelector<TStore, U>, compare?: TCompare<U>) => {
    const hydrated = useHydrated();

    const store = createStore(selector, compare ?? shallow);

    return hydrated ? store : selector(createStore.getInitialState());
  };
