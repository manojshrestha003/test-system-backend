
import { pgTable, pgEnum, uuid, varchar, timestamp, 
  boolean,text, decimal, integer} from "drizzle-orm/pg-core";

import {
  relations,
} from "drizzle-orm";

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


// Schema for question sets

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


//Scheman for question
export const questions = pgTable("questions", {
  id: uuid("id")
    .defaultRandom()
    .primaryKey(),

  questionSetId: uuid("question_set_id")
    .notNull()
    .references(() => questionSets.id, {
      onDelete: "cascade",
    }),

  questionText: text("question_text")
    .notNull(),

  imageUrl: text("image_url"),

  explanation: text("explanation"),

  marks: decimal("marks", {
    precision: 5,
    scale: 2,
  })
    .default("1.00")
    .notNull(),

  questionOrder: integer("question_order")
    .notNull(),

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

//Sechma  for  Options
export const questionOptions = pgTable(
  "question_options",
  {
    id: uuid("id")
      .defaultRandom()
      .primaryKey(),

    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id, {
        onDelete: "cascade",
      }),

    optionText: text("option_text")
      .notNull(),

    isCorrect: boolean("is_correct")
      .default(false)
      .notNull(),

    optionOrder: integer("option_order")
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
  },
);

//Relations

export const questionSetsRelations =
  relations(
    questionSets,
    ({ one, many }) => ({
      category: one(categories, {
        fields: [
          questionSets.categoryId,
        ],
        references: [
          categories.id,
        ],
      }),

      questions: many(questions),
    }),
  );


  export const questionsRelations =
  relations(
    questions,
    ({ one, many }) => ({
      questionSet: one(questionSets, {
        fields: [
          questions.questionSetId,
        ],
        references: [
          questionSets.id,
        ],
      }),

      options: many(questionOptions),
    }),
  );  


  export const questionOptionsRelations =
  relations(
    questionOptions,
    ({ one }) => ({
      question: one(questions, {
        fields: [
          questionOptions.questionId,
        ],
        references: [
          questions.id,
        ],
      }),
    }),
  );