import { pgEnum } from "drizzle-orm/pg-core"

export const userRoleEnum =  pgEnum("user_role", [
    "SUPER_ADMIN",
    "ADMIN", 
    "STUDENT"
])

export const userStatusEnum =  pgEnum ("user_status", [
    "ACTIVE",
    "INACTIVE",
    "SUSPENDED"
])

export const  paymentStatusEnum = pgEnum("payment_status",
  ["PENDING", "SUCCESS", "FAILED"]
)

export const paymentMethodEnum = pgEnum("payment_method", 
  ["ESEWA", "KHALTI","BANK", "OTHER"]
)

export  const purchaseSchemaEnum = pgEnum(
    "purchase_status",
    ["PENDING", "COMPLETED", "CANCELLED", "EXPIRED"]
  )

export const attemptStatusEnum  = pgEnum("attempt_status", 
  [
    "IN_PROGRESS",
    "COMPLETED",
    "EXPIRED",
    "CANCELLED"
  ]
)
