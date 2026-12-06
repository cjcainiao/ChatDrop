// 用户状态

export const USER_STATUS = {
  // 禁用
  DISABLED: 0,
  // 正常
  ACTIVE: 1,
  // 锁定
  LOCKED: 2,
} as const

// 所有允许的用户状态
export type UserStatus = (typeof USER_STATUS)[keyof typeof USER_STATUS]
