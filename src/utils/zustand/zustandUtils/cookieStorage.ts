import type { StateStorage } from 'zustand/middleware';

/** 쿠키 유효기간 (1년, 초 단위) */
const MAX_AGE = 60 * 60 * 24 * 365;

/** 쿠키 이름의 정규식 특수문자 이스케이프 */
const escapeRegExp = (name: string) => name.replace(/([.*+?^${}()|[\]\\])/g, '\\$1');

/**
 * 쿠키 1개 크기 한도 (name + value, bytes)
 * - 브라우저는 이 크기를 넘는 쿠키를 에러 없이 버린다 → 저장이 조용히 실패
 */
const MAX_COOKIE_BYTES = 4096;

/** HTTPS 에서만 Secure 속성 부여 (http://localhost 개발 환경에선 Secure 쿠키가 저장되지 않음) */
const secureAttr = () => (location.protocol === 'https:' ? '; Secure' : '');

/**
 * 쿠키 기반 zustand persist storage
 * - localStorage 와 달리 쿠키는 요청에 실려 서버가 SSR 시점에 읽을 수 있음
 * - 서버가 초기 렌더에 persist 값을 반영 → hydration 깜빡임 제거
 * - 서버 환경(document 없음)에서는 no-op (서버 초기값은 next/headers 로 별도 주입)
 */
export const cookieStorage: StateStorage = {
  getItem: (name) => {
    if (typeof document === 'undefined') return null;

    const match = document.cookie.match(
      new RegExp(`(?:^|; )${escapeRegExp(name)}=([^;]*)`),
    );

    return match ? decodeURIComponent(match[1]) : null;
  },
  setItem: (name, value) => {
    if (typeof document === 'undefined') return;

    const encoded = encodeURIComponent(value);

    // encodeURIComponent 결과는 ASCII 라 length = bytes
    if (
      process.env.NODE_ENV === 'development' &&
      name.length + encoded.length > MAX_COOKIE_BYTES
    ) {
      console.warn(
        `[cookieStorage] '${name}' 쿠키가 ${MAX_COOKIE_BYTES} bytes 를 넘어 브라우저가 저장하지 않을 수 있습니다 (${name.length + encoded.length} bytes). partialize 로 저장 필드를 줄이세요.`,
      );
    }

    document.cookie = `${name}=${encoded}; path=/; max-age=${MAX_AGE}; SameSite=Lax${secureAttr()}`;
  },
  removeItem: (name) => {
    if (typeof document === 'undefined') return;

    document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax${secureAttr()}`;
  },
};
