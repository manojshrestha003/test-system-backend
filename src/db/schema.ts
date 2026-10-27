
import { pgTable, pgEnum, uuid, varchar, timestamp, 
  boolean,text, decimal, integer, uniqueIndex, unique} from "drizzle-orm/pg-core";

import {
  relations,
  sql,
} from "drizzle-orm";
import { timeStamp } from "node:console";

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

    avatar: text("avatar"),

    avatarPublicId: text("avatar_public_id"),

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




  //Purchase Schema
export  const purchaseSchemaEnum = pgEnum(
    "purchase_status",
    ["PENDING", "COMPLETED", "CANCELLED", "EXPIRED"]
  )

export const purchases = pgTable("purchases", {
  id: uuid("id")
    .defaultRandom()
    .primaryKey(),

  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),

  questionSetId: uuid("question_set_id")
    .notNull()
    .references(() => questionSets.id),

  amount: decimal("amount", {
    precision: 10,
    scale: 2,
  }).notNull(),

  currency: varchar("currency", {
    length: 3,
  })
    .default("NPR")
    .notNull(),

  status: purchaseSchemaEnum("status")
    .default("PENDING")
    .notNull(),

  purchasedAt: timestamp("purchased_at", {
    withTimezone: true,
  }),

  expiresAt: timestamp("expires_at", {
    withTimezone: true,
  }),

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
}, (table) => [
  uniqueIndex("purchases_user_question_set_pending_idx")
    .on(table.userId, table.questionSetId)
    .where(sql`${table.status} = 'PENDING'`),
]);


//For payment  module , payment schema
export const  paymentStatusEnum = pgEnum("payment_status",
  ["PENDING", "SUCCESS", "FAILED"]
)

export const paymentMethodEnum = pgEnum("payment_method", 
  ["ESEWA", "KHALTI","BANK", "OTHER"]
)


export const payments = pgTable("payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  purchaseId: uuid("purchase_id").notNull()
    .references(() => purchases.id),
  transactionId: varchar("transaction_id", {
    length: 255
  }),
  amount: decimal("amount", {
    precision: 10,
    scale: 2
  }).notNull(),

  currency: varchar("currency", {
    length:3
  }).default("NPR").notNull(),

  paymentMethod: paymentMethodEnum("payment_method").notNull(),

  status: paymentStatusEnum("status")
   .default("PENDING").notNull(),

  failureReason: text("failure_reason"),
  
  paidAt: timestamp("paid_at", {
    withTimezone: true
  }),

  updatedAt: timestamp("updated_at",{
    withTimezone: true
  }).defaultNow().notNull()
})

//relations

export const purchasesRelations = relations(
  purchases,
  ({ one, many }) => ({
    user: one(users, {
      fields: [purchases.userId],
      references: [users.id],
    }),

    questionSet: one(questionSets, {
      fields: [purchases.questionSetId],
      references: [questionSets.id],
    }),

    payments: many(payments),
  }),
);

export const paymentsRelations = relations(
  payments,
  ({ one }) => ({
    purchase: one(purchases, {
      fields: [payments.purchaseId],
      references: [purchases.id],
    }),
  }),
);


// Schema for Exam module 
export const exams = pgTable("exams", {
  id: uuid("id")
    .defaultRandom()
    .primaryKey(),

  questionSetId: uuid("question_set_id")
    .notNull()
    .references(() => questionSets.id),

  title: varchar("title", {
    length: 150,
  }).notNull(),

  description: text("description"),

  durationMinutes: integer(
    "duration_minutes",
  ).notNull(),

  totalQuestions: integer(
    "total_questions",
  ).notNull(),

  totalMarks: decimal("total_marks", {
    precision: 10,
    scale: 2,
  }).notNull(),

  passingMarks: decimal("passing_marks", {
    precision: 10,
    scale: 2,
  }).notNull(),

  randomizeQuestions: boolean(
    "randomize_questions",
  )
    .default(false)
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


//for attempts 

export const attemptStatusEnum  = pgEnum("attempt_status", 
  [
    "IN_PROGRESS",
    "COMPLETED",
    "EXPIRED",
    "CANCELLED"
  ]
)


//attempts table 
export const attempts = pgTable("attempts", {
  id: uuid("id")
    .defaultRandom()
    .primaryKey(),

  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),

  examId: uuid("exam_id")
    .notNull()
    .references(() => exams.id),

  startedAt: timestamp("started_at", {
    withTimezone: true,
  })
    .defaultNow()
    .notNull(),

  endsAt: timestamp("ends_at", {
    withTimezone: true,
  }).notNull(),

  submittedAt: timestamp("submitted_at", {
    withTimezone: true,
  }),

  status: attemptStatusEnum("status")
    .default("IN_PROGRESS")
    .notNull(),

  score: decimal("score", {
    precision: 10,
    scale: 2,
  }),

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




export const attemptAnswers = pgTable(
  "attempt_answers",
  {
    id: uuid("id")
      .defaultRandom()
      .primaryKey(),

    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => attempts.id, {
        onDelete: "cascade",
      }),

    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id),

    selectedOptionId: uuid(
      "selected_option_id",
    ).references(() => questionOptions.id),

    answeredAt: timestamp("answered_at", {
      withTimezone: true,
    })
      .defaultNow()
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

  (table) => ({
    attemptQuestionUnique: unique().on(
      table.attemptId,
      table.questionId,
    ),
  }),
);

//Schema for question assigned to an attempt

// export const attemptQuestions  = pgTable (
//   "attempt_questions", {
//     id: uuid("id").defaultRandom().primaryKey(),
//     attemptId: uuid("attempt_id").notNull().references(()=> attempts.id, {onDelete: "cascade"}),
//     questionId: uuid("question_id").notNull().references(()=> questions.id),
//     questionOrder: integer("question_order").notNull(),
//     marks: decimal("marks", {
//       precision: 5,
//       scale:2
//     }).default("1.00").notNull(),
//     createdAt: timestamp("created_at", {
//       withTimezone: true
//     }).defaultNow().notNull(),
//   },
//   (table)=>({
//     attemptQuestionUnique: unique().on(
//       table.attemptId,
//       table.questionId
//     )
//   })
// )
export const attemptQuestions = pgTable(
  "attempt_questions",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => attempts.id, { onDelete: "cascade" }),

    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id),

    questionOrder: integer("question_order").notNull(),

    // Preserve the marks assigned when this attempt started.
    marks: decimal("marks", {
      precision: 5,
      scale: 2,
    })
      .default("1.00")
      .notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    attemptQuestionUnique: unique().on(
      table.attemptId,
      table.questionId,
    ),
  }),
);

