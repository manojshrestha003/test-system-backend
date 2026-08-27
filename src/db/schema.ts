
import { pgTable, pgEnum, uuid, varchar, timestamp, 
  boolean,text, decimal, integer} from "drizzle-orm/pg-core";

export const userRoleEnum =  pgEnum("user_role", [
    "ADMIN", 
    "STUDENT"
])

export const userStatusEnum =  pgEnum ("user_status", [
    "ACTIVE",
    "INACTIVE",
    "SUSPENDED"
])


export const users = pgTable("users", {
    id:uuid("id")
      .defaultRandom()
      .primaryKey(),
    
    name: varchar("name", {
        length:100
    }).notNull(),

    email: varchar("email", {
        length: 255
    }).notNull().unique(),

    phone: varchar("phone", {
        length:15
    }).unique(),

    passwordHash: varchar("password_hash", {
        length: 255
    }).notNull(),

    role: userRoleEnum("role")
     .default("STUDENT")
     .notNull(),

    status: userStatusEnum("status")
      .default("ACTIVE")
      .notNull(),
    
    emailVerified: boolean("email_verified")
    .default(false)
    .notNull(),

    emailVerifiedAt: timestamp("email_verified_at", {
  withTimezone: true,
}),

    createdAt: timestamp("created_at", {
        withTimezone: true
    }).defaultNow()
    .notNull(),

    updatedAt : timestamp("updated_at", {
        withTimezone: true
    }).defaultNow().notNull()

        
})

//Category Schema

export const categories = pgTable("categories", {
  id: uuid("id")
    .defaultRandom()
    .primaryKey(),

  name: varchar("name", {
    length: 100,
  }).notNull().unique(),

  description: text("description"),

  isActive: boolean("is_active")
    .default(true)
    .notNull(),

  createdAt: timestamp("created_at", {
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  updatedAt: timestamp("updated_at", {
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),
});


// Schema for question 

export const questionSets =  pgTable("questuin_stes", {
  id: uuid("id")
    .defaultRandom()
    .primaryKey(),

    categoryId: uuid("category_id")
     .notNull()
     .references(()=> categories.id),

    title: varchar("title", {
      length:150
    }).notNull(),

    description: text("description"),

    price: decimal("price", {
    precision: 10,
    scale: 2,
  }).notNull(),

  currency: varchar("currency", {
    length: 3,
  })
    .default("NPR")
    .notNull(),

  accessDurationDays: integer(
    "access_duration_days",
  ).notNull(),

  isActive: boolean("is_active")
    .default(true)
    .notNull(),

  createdAt: timestamp("created_at", {
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  updatedAt: timestamp("updated_at", {
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),


    
})