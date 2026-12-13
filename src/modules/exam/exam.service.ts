import { and, count, eq, gt, ilike, or } from "drizzle-orm";

import { db } from "../../config/db.js";
import { exams, purchases, questionSets, questions } from "../../db/index.js";

import type { CreateExamInput, UpdateExamInput } from "./exam.schema.js";
import { AppError } from "../../utils/appError.js";

const validateQuestionCount = async (questionSetId: string, totalQuestions: number, connection: Pick<typeof db, "select" | "query">) => {
    const questionSet = await connection.query.questionSets.findFirst({
        where: and(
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

const createExam = async (data: CreateExamInput, adminId: string) => {
   await validateQuestionCount(data.questionSetId, data.totalQuestions, db);
   validateMarks(data.passingMarks, data.totalMarks);
   const [exam] = await db.insert(exams)
          .values({
            createdBy: adminId,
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

const startExam  = async (userId: string, examId: string) =>{
    //find active exam
    const exam  = await db.query.exams.findFirst({
        where: and (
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
                userId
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
  userId: string,
  questionSetId: string,
) => {
  const now = new Date();

  const purchase = await db.query.purchases.findFirst({
    where: and(
      eq(purchases.userId, userId),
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
      eq(exams.isActive, true),
    ),
    orderBy: (exams, { asc }) => [asc(exams.createdAt)],
  });
};

const listAdminExams = (adminId: string, search?: string) => {
    let searchFilter;
    if (search) {
        const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
        searchFilter = or(ilike(exams.title, pattern), ilike(exams.description, pattern));
    }
    return db.query.exams.findMany({
        where: and(eq(exams.createdBy, adminId), eq(exams.isActive, true), searchFilter),
        orderBy: (exams, { desc }) => [desc(exams.createdAt), desc(exams.id)],
    });
};

const activeOwnedExam = (examId: string, adminId: string) =>
    and(eq(exams.id, examId), eq(exams.createdBy, adminId), eq(exams.isActive, true));

const updateExam = (examId: string, adminId: string, changes: UpdateExamInput) =>
    db.transaction(async tx => {
        const where = activeOwnedExam(examId, adminId);
        const [exam] = await tx.select().from(exams).where(where).for("update");
        if (!exam) throw new AppError("Exam not found", 404);

        validateMarks(changes.passingMarks ?? exam.passingMarks, changes.totalMarks ?? exam.totalMarks);
        if (changes.questionSetId !== undefined || changes.totalQuestions !== undefined) {
            await validateQuestionCount(changes.questionSetId ?? exam.questionSetId,
                changes.totalQuestions ?? exam.totalQuestions, tx);
        }
        const [updated] = await tx.update(exams).set({ ...changes, updatedAt: new Date() })
            .where(where).returning();
        return updated;
    });

const deleteExam = async (examId: string, adminId: string) => {
    const [deleted] = await db.update(exams).set({ isActive: false, updatedAt: new Date() })
        .where(activeOwnedExam(examId, adminId)).returning({ id: exams.id });
    if (!deleted) throw new AppError("Exam not found", 404);
};

export {createExam, startExam, getExamsByQuestionSet, listAdminExams, updateExam, deleteExam}
