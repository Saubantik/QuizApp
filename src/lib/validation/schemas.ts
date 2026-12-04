import { z } from "zod";
import { Difficulty, QuestionType, QuizMode, PublicationStatus, ReviewStatus } from "@prisma/client";

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
    username: z
      .string()
      .trim()
      .min(3, "Username must be at least 3 characters")
      .max(32)
      .regex(/^[a-zA-Z0-9_.-]+$/, "Username can only contain letters, numbers, underscores, dots, and hyphens"),
    email: z.string().trim().email("Please enter a valid email address").max(160).toLowerCase(),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128)
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
      .regex(/[a-z]/, "Password must contain at least one lowercase letter")
      .regex(/[0-9]/, "Password must contain at least one number"),
    confirmPassword: z.string(),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: "You must accept the terms to register" }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  identifier: z.string().trim().min(2, "Enter your username or email").max(160),
  password: z.string().min(1, "Enter your password").max(128),
  rememberMe: z.boolean().optional().default(false),
  totpCode: z.string().trim().max(12).optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(16, "Invalid reset token"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128)
      .regex(/[A-Z]/, "Must include an uppercase letter")
      .regex(/[a-z]/, "Must include a lowercase letter")
      .regex(/[0-9]/, "Must include a number"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional().nullable(),
  icon: z.string().trim().max(40).optional().nullable(),
  displayOrder: z.number().int().min(0).max(9999).optional().default(0),
  isActive: z.boolean().optional().default(true),
  parentId: z.string().cuid().optional().nullable(),
});

export const questionOptionSchema = z.object({
  id: z.string().min(1).max(32),
  text: z.string().trim().min(1).max(1000),
});

export const questionSchema = z.object({
  categoryId: z.string().min(1, "Category is required"),
  difficulty: z.nativeEnum(Difficulty).default(Difficulty.MEDIUM),
  questionType: z.nativeEnum(QuestionType).default(QuestionType.SINGLE_CHOICE),
  answerFormat: z.string().trim().max(60).optional().nullable(),
  questionText: z.string().trim().min(5, "Question text must be at least 5 characters").max(4000),
  options: z.array(questionOptionSchema).optional().nullable(),
  correctAnswer: z.unknown(),
  acceptedAliases: z.array(z.string().trim().min(1)).optional().nullable(),
  numericalTolerance: z.number().min(0).max(100000).optional().nullable(),
  explanation: z.string().trim().max(4000).optional().nullable(),
  hint: z.string().trim().max(1000).optional().nullable(),
  maxMarks: z.number().min(0.25).max(100).default(1),
  negativeMarks: z.number().min(0).max(100).default(0),
  timeLimitSec: z.number().int().min(5).max(3600).optional().nullable(),
  codeSnippet: z.string().max(8000).optional().nullable(),
  codeLanguage: z.string().max(40).optional().nullable(),
  mathNotation: z.string().max(2000).optional().nullable(),
  imageUrl: z.string().max(500).optional().nullable(),
  sourceRef: z.string().max(300).optional().nullable(),
  reviewStatus: z.nativeEnum(ReviewStatus).optional().default(ReviewStatus.APPROVED),
  publicationStatus: z.nativeEnum(PublicationStatus).optional().default(PublicationStatus.PUBLISHED),
  tags: z.array(z.string().trim().min(1).max(40)).optional().default([]),
  changeNote: z.string().trim().max(300).optional(),
});

export const quizSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(1500).optional().nullable(),
  instructions: z.string().trim().max(3000).optional().nullable(),
  categoryId: z.string().optional().nullable(),
  difficulty: z.nativeEnum(Difficulty).optional().nullable(),
  mode: z.nativeEnum(QuizMode).default(QuizMode.CLASSIC),
  isPublic: z.boolean().default(true),
  publicationStatus: z.nativeEnum(PublicationStatus).default(PublicationStatus.PUBLISHED),
  questionCount: z.number().int().min(1).max(200).default(10),
  timeLimitSec: z.number().int().min(0).max(14400).default(600),
  perQuestionSec: z.number().int().min(5).max(600).optional().nullable(),
  passingPercent: z.number().int().min(1).max(100).default(60),
  negativeMarking: z.boolean().default(false),
  partialMarking: z.boolean().default(false),
  randomizeQuestions: z.boolean().default(true),
  randomizeOptions: z.boolean().default(true),
  allowHints: z.boolean().default(true),
  showExplanations: z.boolean().default(true),
  maxAttempts: z.number().int().min(1).max(100).optional().nullable(),
  rankedEligible: z.boolean().default(true),
  questionIds: z.array(z.string()).optional(),
});

export const customQuizStartSchema = z.object({
  categoryIds: z.array(z.string()).optional().default([]),
  difficulty: z.nativeEnum(Difficulty).optional().nullable(),
  questionTypes: z.array(z.nativeEnum(QuestionType)).optional().default([]),
  questionCount: z.number().int().min(1).max(100).default(10),
  timeLimitSec: z.number().int().min(0).max(7200).default(600),
  mode: z.nativeEnum(QuizMode).default(QuizMode.CLASSIC),
  passingPercent: z.number().int().min(1).max(100).default(60),
  negativeMarking: z.boolean().default(false),
  partialMarking: z.boolean().default(false),
  randomizeQuestions: z.boolean().default(true),
  randomizeOptions: z.boolean().default(true),
  allowHints: z.boolean().default(true),
  showExplanations: z.boolean().default(true),
});

export const examinationSchema = z.object({
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().max(2000).optional().nullable(),
  subject: z.string().trim().min(2).max(120),
  instructions: z.string().trim().max(4000).optional().nullable(),
  categoryId: z.string().optional().nullable(),
  scheduledStart: z.string().datetime(),
  scheduledEnd: z.string().datetime(),
  durationSec: z.number().int().min(60).max(21600).default(1800),
  passingMarks: z.number().min(0).max(10000).default(40),
  negativeMarking: z.boolean().default(false),
  maxAttempts: z.number().int().min(1).max(10).default(1),
  randomizeQuestions: z.boolean().default(true),
  randomizeOptions: z.boolean().default(true),
  restrictNavigation: z.boolean().default(false),
  allowReviewAfterPublish: z.boolean().default(true),
  certificateEligible: z.boolean().default(true),
  assignToAll: z.boolean().default(true),
  classroomId: z.string().optional().nullable(),
  questionIds: z.array(z.string()).min(1, "Select at least one question"),
});

export const classroomSchema = z.object({
  name: z.string().trim().min(2).max(120),
  subject: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1500).optional().nullable(),
});

export const assignmentSchema = z.object({
  title: z.string().trim().min(2).max(160),
  instructions: z.string().trim().max(3000).optional().nullable(),
  classroomId: z.string().min(1),
  quizId: z.string().optional().nullable(),
  dueAt: z.string().datetime(),
  maxMarks: z.number().min(1).max(1000).default(100),
  maxAttempts: z.number().int().min(1).max(20).default(1),
  allowLate: z.boolean().default(false),
});

export const manualGradeSchema = z.object({
  attemptQuestionId: z.string().min(1),
  marks: z.number().min(0).max(1000),
  comment: z.string().trim().max(2000).optional().nullable(),
  reason: z.string().trim().min(3, "Provide a brief grading or correction reason").max(500).optional(),
});

export const contactFeedbackSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(3000),
});
