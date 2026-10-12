import { and, count, eq, gt } from "drizzle-orm";

import { db } from "../../config/db.js";
import { exams, purchases, questionSets, questions } from "../../db/schema.js";

import type { CreateExamInput } from "./exam.schema.js";
import { AppError } from "../../utils/appError.js";

const createExam = async (data: CreateExamInput) => {
    const questionSet = await db.query.questionSets.findFirst({
        where: and(
            eq(
                questionSets.id,
                data.questionSetId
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

    const [result] =  await db.select({
        count: count()
    })
    .from(questions)
    .where(
        and(
            eq(
                questions.questionSetId,
                data.questionSetId
            ),
            eq(
                questions.isActive,
                true
            )
        )
    )

   const availableQuestions = Number(result?.count ?? 0);

   if(data.totalQuestions > availableQuestions){
    throw new AppError(`Only ${availableQuestions} active questions are available`, 400)
   }

   const totalMarks  = Number(data.totalMarks);

   const passingMarks  = Number(data.passingMarks)

   if(passingMarks > totalMarks){
    throw new AppError("Passing marks cannot be greater than total marks", 400)

   }

   const [exam] = await db.insert(exams)
          .values({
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

export {createExam, startExam, getExamsByQuestionSet}