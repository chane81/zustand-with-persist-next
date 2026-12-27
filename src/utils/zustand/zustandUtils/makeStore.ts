import type { StateCreator } from 'zustand';
import type { StateStorage } from 'zustand/middleware';
import { createJSONStorage, devtools, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { shallow } from 'zustand/shallow';
import { createWithEqualityFn as create } from 'zustand/traditional';

import { cookieStorage } from './cookieStorage';

type WithImmer = ['zustand/immer', never];
type TMakeStore<T> = StateCreator<T, [WithImmer], []>;

/** persist storage 종류 */
type TPersistType = 'cookie' | 'localStorage';

/**
 * makeStore 옵션
 * - persist 미지정: 메모리 전용. name 은 devtools 표시용(선택)
 * - persist 지정: name 필수 (persist 키 = 쿠키/localStorage 키, devtools 표시명 겸용)
 */
type TMakeStoreOptions<T> =
  | {
      persist?: undefined;
      /** devtools 에 표시할 store 이름 */
      name?: string;
    }
  | {
      /** persist storage 종류 */
      persist: TPersistType;
      /** persist 키. devtools 표시명으로도 사용 */
      name: string;
      /**
       * 저장할 필드만 골라내는 함수. 미지정 시 state 전체 저장
       * - cookie persist 는 매 요청에 실리므로 필요한 필드만 저장 권장
       */
      partialize?: (state: T) => Partial<T>;
    };

/**
 * persist 종류별 storage
 * - cookie: 요청에 실려 서버가 SSR 시점에 읽음 → 초기 렌더 반영 → 깜빡임 없음.
 *   SSR 초기값 주입(readCookieState)과 함께 사용. 매 요청에 실리므로 작은 UI 상태에만 적합
 * - localStorage: 클라 전용. 서버가 못 읽어 SSR 페이지에선 hydration 깜빡임 가능. 대용량 가능
 */
const storages: Record<TPersistType, () => StateStorage> = {
  cookie: () => cookieStorage,
  localStorage: () => localStorage,
};

/**
 * store 생성 통합 진입점
 * - 미들웨어 순서: devtools(persist(immer(store)))
 *   devtools 를 가장 바깥에 둬야 persist 의 storage 복원(hydrate)까지 devtools 에 기록된다
 *   (안쪽에 두면 persist 가 devtools 를 거치지 않은 set 으로 복원해 로그에서 빠짐)
 *
 * ex) makeStore(creator)                                         // 메모리 전용
 *     makeStore(creator, { persist: 'cookie', name: 'ctx' })        // 쿠키 persist
 *     makeStore(creator, { persist: 'localStorage', name: 'foo' })  // localStorage persist
 */
export const makeStore = <T>(
  store: TMakeStore<T>,
  options: TMakeStoreOptions<T> = {},
) => {
  const devtoolsOptions = {
    name: options.name,
    enabled: process.env.NODE_ENV === 'development',
  };

  if (!options.persist) {
    return create<T>()(devtools(immer(store), devtoolsOptions), shallow);
  }

  const { persist: persistType, name, partialize } = options;

  return create<T>()(
    devtools(
      persist(immer(store), {
        name,
        storage: createJSONStorage(storages[persistType]),
        // undefined 를 그대로 넘기면 persist 기본값((state) => state)을 덮어써서 저장 시 에러 → 있을 때만 전달
        ...(partialize && { partialize }),
      }),
      devtoolsOptions,
    ),
    shallow,
  );
};
