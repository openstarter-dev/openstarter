// Utility type helpers shared across billing hooks.

/**
 * 用 U 的字段覆盖 T 中的同名字段（其余保持 T）。
 * 供 billing/mobile 的 usePaywall 对「基础回调集 + provider 特化回调」做类型合成。
 */
export type Override<T, U> = Omit<T, keyof U> & U;
