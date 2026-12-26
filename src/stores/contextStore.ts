'use client';

import {
  makeContextProvider,
  makeContextStoreHook,
} from '@/utils/zustand/zustandContextUtils';
import { makeStore } from '@/utils/zustand/zustandUtils';

interface IUser {
  name: string;
  age: number;
}

/** state */
interface IState {
  count: number;
  isOn: boolean;
  users: IUser[];
  car: {
    name: string;
    price: number;
  };
}

/** action */
interface IAction {
  setInc: () => void;
  setDesc: () => void;
  setSwitch: () => void;
  getCount: () => number;
}

/** store */
export type TState = IState;
export type TStore = IState & IAction;

/** 초기화 값 */
const defaultState: IState = {
  count: 0,
  isOn: false,
  users: [],
  car: {
    name: 'bmw',
    price: 500,
  },
};

/** store */
const createStore = (
  initState?: Partial<IState>,
  name = 'contextStore',
) =>
  makeStore<TStore>((set, get) => ({
    ...defaultState,
    ...initState,
    setInc: () => {
      set((state) => {
        state.count += 1;
      });
    },
    setDesc: () => {
      set((state) => {
        state.count -= 1;
      });
    },
    setSwitch: () => {
      set((state) => {
        state.isOn = !state.isOn;
      });
    },
    getCount: () => {
      return get().count;
    },
  }), {
    persist: 'cookie',
    name,
    // 쿠키는 매 요청에 실리므로 화면에 필요한 필드만 저장
    partialize: (state) => ({ count: state.count, isOn: state.isOn }),
  });

const { ContextProvider, context } = makeContextProvider(createStore);

export { ContextProvider };
export const useContextStore = makeContextStoreHook(context);
