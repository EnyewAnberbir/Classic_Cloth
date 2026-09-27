export const ORDER_STATUSES = ["pending", "paid", "shipped", "fulfilled", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
