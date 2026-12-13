import type { AccessActor } from "../admin/student-access.service.js";
import { readableSetScope, categoryIdScope, examScope, questionSetIdScope } from "../admin/content-access.service.js";
import { and, count, eq, gt, ilike, or } from "drizzle-orm";

import { db } from "../../config/db.js";
import { exams, purchases, questionSets, questions } from "../../db/index.js";

import type { CreateExamInput, UpdateExamInput } from "./exam.schema.js";
import { AppError } from "../../utils/appError.js";

const validateQuestionCount = async (actor: AccessActor, questionSetId: string, totalQuestions: number, connection: Pick<typeof db, "select" | "query">) => {
    const questionSet = await connection.query.questionSets.findFirst({
        where: and(
            categoryIdScope(actor, questionSets.categoryId),
            eq(
                questionSets.id,
                questionSetId
            ),
            eq(
                questionSets.isActive,
                true
            )
        )
    })

    if(!questionSet){
        throw new AppError("Question set not found or inactive", 404)
    }

    const [result] =  await connection.select({
        count: count()
    })
    .from(questions)
    .where(
        and(
            eq(
                questions.questionSetId,
                questionSetId
            ),
            eq(
                questions.isActive,
                true
            )
        )
    )

   const availableQuestions = Number(result?.count ?? 0);

   if(totalQuestions > availableQuestions){
    throw new AppError(`Only ${availableQuestions} active questions are available`, 400)
   }

};

const validateMarks = (passingMarks: string, totalMarks: string) => {
   if(Number(passingMarks) > Number(totalMarks)){
    throw new AppError("Passing marks cannot be greater than total marks", 400)

   }

};

const createExam = async (data: CreateExamInput, actor: AccessActor) => {
   await validateQuestionCount(actor, data.questionSetId, data.totalQuestions, db);
   validateMarks(data.passingMarks, data.totalMarks);
   const [exam] = await db.insert(exams)
          .values({
            createdBy: actor.id,
            questionSetId: data.questionSetId,
            title: data.title,
            description: data.description,
            durationMinutes: data.durationMinutes,
            totalQuestions: data.totalQuestions,
            totalMarks: String(data.totalMarks),
            passingMarks: String(data.passingMarks),
            randomizeQuestions: data.randomizeQuestions

          })
          .returning();
    return exam;

}

const startExam  = async (actor: AccessActor, examId: string) =>{
    //find active exam
    const exam  = await db.query.exams.findFirst({
        where: and (
            examScope(actor),
            eq(
                exams.id, examId
            ),
            eq(
                exams.isActive, true
            )
        )
    })

    if(!exam){
        throw new AppError("Exam not found or inactive", 404)
    }

    const now = new Date();

    const purchase  = await db.query.purchases.findFirst({
        where:  and (
            eq(
                purchases.userId,
                actor.id
            ),
            eq(
                purchases.questionSetId,
                exam.questionSetId
            ),
            eq(
                purchases.status,
                "COMPLETED"
            ),
            gt(
                purchases.expiresAt,
                now
            )
        )
    })

    if (!purchase) {
    throw new AppError(
      "You do not have access to this question set",
      403,
    );

    }

    const allQuestions =
        await db.query.questions.findMany({
          where: and(
            eq(
              questions.questionSetId,
              exam.questionSetId,
            ),
            eq(
              questions.isActive,
              true,
            ),
          ),
          with: {
            options: true,
          },
          orderBy: (
            questions,
            { asc },
          ) => [
            asc(questions.questionOrder),
          ],
        });
    
      // Check enough questions
      if (
        allQuestions.length <
        exam.totalQuestions
      ) {
        throw new AppError(
          "Not enough questions available for this exam",
          409,
        );
      }
    
      //  Randomize if enabled
      let selectedQuestions =
        allQuestions;
    
      if (exam.randomizeQuestions) {
        selectedQuestions = [
          ...allQuestions,
        ].sort(
          () => Math.random() - 0.5,
        );
      }
    
      selectedQuestions =
        selectedQuestions.slice(
          0,
          exam.totalQuestions,
        );
    
      //  Remove correct answer
      const safeQuestions =
        selectedQuestions.map(
          (question) => ({
            id: question.id,
            questionText:
              question.questionText,
            imageUrl:
              question.imageUrl,
            marks: question.marks,
            questionOrder:
              question.questionOrder,
    
            options:
              question.options
                .sort(
                  (a, b) =>
                    a.optionOrder -
                    b.optionOrder,
                )
                .map((option) => ({
                  id: option.id,
                  optionText:
                    option.optionText,
                  optionOrder:
                    option.optionOrder,
                })),
          }),
        );
    
      return {
        exam: {
          id: exam.id,
          title: exam.title,
          description:
            exam.description,
          durationMinutes:
            exam.durationMinutes,
          totalQuestions:
            exam.totalQuestions,
          totalMarks:
            exam.totalMarks,
          passingMarks:
            exam.passingMarks,
        },
    
        questions: safeQuestions,
      };

}

//List the active exams available for a question set the student has paid access to
const getExamsByQuestionSet = async (
  actor: AccessActor,
  questionSetId: string,
) => {
  const now = new Date();

  const purchase = await db.query.purchases.findFirst({
    where: and(
      eq(purchases.userId, actor.id),
      readableSetScope(actor, purchases.questionSetId),
      eq(purchases.questionSetId, questionSetId),
      eq(purchases.status, "COMPLETED"),
      gt(purchases.expiresAt, now),
    ),
  });

  if (!purchase) {
    throw new AppError(
      "You do not have access to this question set",
      403,
    );
  }

  return db.query.exams.findMany({
    where: and(
      eq(exams.questionSetId, questionSetId),
      examScope(actor),
      eq(exams.isActive, true),
    ),
    orderBy: (exams, { asc }) => [asc(exams.createdAt)],
  });
};

const listAdminExams = (actor: AccessActor, search?: string) => {
    let searchFilter;
    if (search) {
        const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
        searchFilter = or(ilike(exams.title, pattern), ilike(exams.description, pattern));
    }
    return db.query.exams.findMany({
        where: and(eq(exams.createdBy, actor.id), questionSetIdScope(actor, exams.questionSetId), eq(exams.isActive, true), searchFilter),
        orderBy: (exams, { desc }) => [desc(exams.createdAt), desc(exams.id)],
    });
};

const activeOwnedExam = (examId: string, actor: AccessActor) =>
    and(eq(exams.id, examId), eq(exams.createdBy, actor.id), questionSetIdScope(actor, exams.questionSetId), eq(exams.isActive, true));

const updateExam = (examId: string, actor: AccessActor, changes: UpdateExamInput) =>
    db.transaction(async tx => {
        const where = activeOwnedExam(examId, actor);
        const [exam] = await tx.select().from(exams).where(where).for("update");
        if (!exam) throw new AppError("Exam not found", 404);

        validateMarks(changes.passingMarks ?? exam.passingMarks, changes.totalMarks ?? exam.totalMarks);
        if (changes.questionSetId !== undefined || changes.totalQuestions !== undefined) {
            await validateQuestionCount(actor, changes.questionSetId ?? exam.questionSetId,
                changes.totalQuestions ?? exam.totalQuestions, tx);
        }
        const [updated] = await tx.update(exams).set({ ...changes, updatedAt: new Date() })
            .where(where).returning();
        return updated;
    });

const deleteExam = async (examId: string, actor: AccessActor) => {
    const [deleted] = await db.update(exams).set({ isActive: false, updatedAt: new Date() })
        .where(activeOwnedExam(examId, actor)).returning({ id: exams.id });
    if (!deleted) throw new AppError("Exam not found", 404);
};

export {createExam, startExam, getExamsByQuestionSet, listAdminExams, updateExam, deleteExam}
