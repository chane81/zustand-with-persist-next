import type { ReactNode } from 'react';
import { useRef } from 'react';
import type { TCreateStore } from '../types';
import { createZustandContext } from './context';

/**
 * Provider 마다 store 를 생성하는 factory
 * @template TStore store 전체 타입 (state + action)
 * @template TInitState Provider 로 받는 초기값 타입 (보통 Partial<state>)
 */
type MakeContextProviderProps<TStore, TInitState> = (
  initState?: TInitState,
  name?: string,
) => TCreateStore<TStore>;

interface ProviderProps<TInitState> {
  initState?: TInitState;
  name?: string;
  children: ReactNode;
}

/** context 기반 store provider 생성 */
export const makeContextProvider = <TStore, TInitState = Partial<TStore>>(
  createStore: MakeContextProviderProps<TStore, TInitState>,
) => {
  const context = createZustandContext<TStore>();

  const ContextProvider = ({
    initState,
    name,
    children,
  }: ProviderProps<TInitState>) => {
    const storeRef = useRef<TCreateStore<TStore> | null>(null);

    if (!storeRef.current) {
      storeRef.current = createStore(initState, name);
    }

    return (
      <context.Provider value={storeRef.current ?? null}>
        {children}
      </context.Provider>
    );
  };

  return {
    ContextProvider,
    context,
  };
};
