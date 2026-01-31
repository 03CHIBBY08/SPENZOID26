import { sql, relations } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  decimal,
  integer,
  boolean,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  points: integer("points").default(0),
  streak: integer("streak").default(0),
  lastActiveDate: timestamp("last_active_date"),
  monthlyBudget: decimal("monthly_budget", { precision: 10, scale: 2 }).default('0'),
  // Questionnaire fields
  monthlyIncomeRange: varchar("monthly_income_range"), // "0-2000", "2000-5000", "5000-10000", "10000+"
  financialGoal: varchar("financial_goal"), // "Save", "Invest", "Education", "Emergency Fund"
  riskAppetite: varchar("risk_appetite"), // "Low", "Medium", "High"
  spendingHabit: varchar("spending_habit"), // "Saver", "Balanced", "Spender"
  profileCompleted: boolean("profile_completed").default(false),
  xpPoints: integer("xp_points").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Expenses table
export const expenses = pgTable("expenses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  description: varchar("description").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  category: varchar("category").notNull(),
  date: timestamp("date").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Goals table
export const goals = pgTable("goals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: varchar("title").notNull(),
  description: text("description"),
  targetAmount: decimal("target_amount", { precision: 10, scale: 2 }).notNull(),
  currentAmount: decimal("current_amount", { precision: 10, scale: 2 }).default('0'),
  targetDate: timestamp("target_date"),
  isCompleted: boolean("is_completed").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Badges table
export const badges = pgTable("badges", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull().unique(),
  description: text("description"),
  icon: varchar("icon").notNull(),
  pointsRequired: integer("points_required").default(0),
});

// User badges (many-to-many relationship)
export const userBadges = pgTable("user_badges", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  badgeId: varchar("badge_id").notNull().references(() => badges.id, { onDelete: 'cascade' }),
  earnedAt: timestamp("earned_at").defaultNow(),
});

// Learning modules table
export const learningModules = pgTable("learning_modules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title").notNull(),
  description: text("description"),
  difficulty: varchar("difficulty").notNull(), // 'Beginner', 'Intermediate', 'Advanced'
  pointsReward: integer("points_reward").default(0),
  lessonsCount: integer("lessons_count").default(0),
  estimatedTime: integer("estimated_time"), // in minutes
  createdAt: timestamp("created_at").defaultNow(),
});

// User progress on learning modules
export const userProgress = pgTable("user_progress", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  moduleId: varchar("module_id").notNull().references(() => learningModules.id, { onDelete: 'cascade' }),
  progress: integer("progress").default(0), // percentage 0-100
  isCompleted: boolean("is_completed").default(false),
  completedAt: timestamp("completed_at"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Quiz questions table
export const quizQuestions = pgTable("quiz_questions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  category: varchar("category").notNull(), // 'budgeting', 'investing', 'saving'
  question: text("question").notNull(),
  options: jsonb("options").notNull(), // Array of options
  correctAnswer: integer("correct_answer").notNull(), // Index of correct option
  difficulty: varchar("difficulty").notNull().default('Beginner'), // 'Beginner', 'Intermediate', 'Advanced'
  xpReward: integer("xp_reward").default(10),
  createdAt: timestamp("created_at").defaultNow(),
});

// Quiz progress table
export const quizProgress = pgTable("quiz_progress", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  questionId: varchar("question_id").notNull().references(() => quizQuestions.id, { onDelete: 'cascade' }),
  isCorrect: boolean("is_correct").notNull(),
  answeredAt: timestamp("answered_at").defaultNow(),
});

// Synthetic expense data table for ML training
export const syntheticExpenses = pgTable("synthetic_expenses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id"), // Can be null for general training data
  category: varchar("category").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  date: timestamp("date").notNull(),
  monthOfYear: integer("month_of_year").notNull(),
  dayOfWeek: integer("day_of_week").notNull(),
  isWeekend: boolean("is_weekend").notNull(),
  userIncomeRange: varchar("user_income_range"),
  userSpendingHabit: varchar("user_spending_habit"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  expenses: many(expenses),
  goals: many(goals),
  userBadges: many(userBadges),
  userProgress: many(userProgress),
  quizProgress: many(quizProgress),
}));

export const expensesRelations = relations(expenses, ({ one }) => ({
  user: one(users, {
    fields: [expenses.userId],
    references: [users.id],
  }),
}));

export const goalsRelations = relations(goals, ({ one }) => ({
  user: one(users, {
    fields: [goals.userId],
    references: [users.id],
  }),
}));

export const userBadgesRelations = relations(userBadges, ({ one }) => ({
  user: one(users, {
    fields: [userBadges.userId],
    references: [users.id],
  }),
  badge: one(badges, {
    fields: [userBadges.badgeId],
    references: [badges.id],
  }),
}));

export const userProgressRelations = relations(userProgress, ({ one }) => ({
  user: one(users, {
    fields: [userProgress.userId],
    references: [users.id],
  }),
  module: one(learningModules, {
    fields: [userProgress.moduleId],
    references: [learningModules.id],
  }),
}));

export const quizQuestionsRelations = relations(quizQuestions, ({ many }) => ({
  quizProgress: many(quizProgress),
}));

export const quizProgressRelations = relations(quizProgress, ({ one }) => ({
  user: one(users, {
    fields: [quizProgress.userId],
    references: [users.id],
  }),
  question: one(quizQuestions, {
    fields: [quizProgress.questionId],
    references: [quizQuestions.id],
  }),
}));

// Insert schemas
export const insertExpenseSchema = createInsertSchema(expenses).omit({ id: true, createdAt: true });
export const insertGoalSchema = createInsertSchema(goals).omit({ id: true, createdAt: true });
export const insertUserProgressSchema = createInsertSchema(userProgress).omit({ id: true, updatedAt: true });
export const insertQuizQuestionSchema = createInsertSchema(quizQuestions).omit({ id: true, createdAt: true });
export const insertQuizProgressSchema = createInsertSchema(quizProgress).omit({ id: true, answeredAt: true });
export const insertSyntheticExpenseSchema = createInsertSchema(syntheticExpenses).omit({ id: true, createdAt: true });
export const updateUserProfileSchema = createInsertSchema(users).pick({
  monthlyIncomeRange: true,
  financialGoal: true,
  riskAppetite: true,
  spendingHabit: true,
  profileCompleted: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;
export type Expense = typeof expenses.$inferSelect;
export type InsertGoal = z.infer<typeof insertGoalSchema>;
export type Goal = typeof goals.$inferSelect;
export type Badge = typeof badges.$inferSelect;
export type UserBadge = typeof userBadges.$inferSelect;
export type LearningModule = typeof learningModules.$inferSelect;
export type UserProgress = typeof userProgress.$inferSelect;
export type InsertUserProgress = z.infer<typeof insertUserProgressSchema>;
export type QuizQuestion = typeof quizQuestions.$inferSelect;
export type InsertQuizQuestion = z.infer<typeof insertQuizQuestionSchema>;
export type QuizProgress = typeof quizProgress.$inferSelect;
export type InsertQuizProgress = z.infer<typeof insertQuizProgressSchema>;
export type SyntheticExpense = typeof syntheticExpenses.$inferSelect;
export type InsertSyntheticExpense = z.infer<typeof insertSyntheticExpenseSchema>;
export type UpdateUserProfile = z.infer<typeof updateUserProfileSchema>;
