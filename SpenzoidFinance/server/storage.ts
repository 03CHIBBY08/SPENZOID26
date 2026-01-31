import {
  users,
  expenses,
  goals,
  userBadges,
  badges,
  learningModules,
  userProgress,
  syntheticExpenses,
  quizQuestions,
  quizProgress,
  type User,
  type UpsertUser,
  type Expense,
  type InsertExpense,
  type Goal,
  type InsertGoal,
  type Badge,
  type UserBadge,
  type LearningModule,
  type UserProgress,
  type InsertUserProgress,
  type QuizQuestion,
  type QuizProgress,
  type SyntheticExpense,
} from "../shared/schema";
import { db } from "./db";
import { eq, desc, and, sql, sum, gte, lte } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Expense operations
  getExpenses(userId: string): Promise<Expense[]>;
  getExpensesByDateRange(userId: string, startDate: Date, endDate: Date): Promise<Expense[]>;
  createExpense(expense: InsertExpense): Promise<Expense>;
  updateExpense(id: string, expense: Partial<InsertExpense>): Promise<Expense>;
  deleteExpense(id: string): Promise<void>;
  
  // Goal operations
  getGoals(userId: string): Promise<Goal[]>;
  createGoal(goal: InsertGoal): Promise<Goal>;
  updateGoal(id: string, goal: Partial<InsertGoal>): Promise<Goal>;
  deleteGoal(id: string): Promise<void>;
  
  // Gamification operations
  getUserBadges(userId: string): Promise<(UserBadge & { badge: Badge })[]>;
  getAllBadges(): Promise<Badge[]>;
  awardBadge(userId: string, badgeId: string): Promise<UserBadge>;
  updateUserPoints(userId: string, points: number): Promise<User>;
  updateUserStreak(userId: string, streak: number): Promise<User>;
  updateUserProfile(userId: string, profile: Partial<Pick<User, 'monthlyIncomeRange' | 'primaryFinancialGoal' | 'riskAppetite' | 'spendingHabit'>>): Promise<User>;
  
  // Learning operations
  getLearningModules(): Promise<LearningModule[]>;
  getUserProgress(userId: string): Promise<(UserProgress & { module: LearningModule })[]>;
  updateUserProgress(progress: InsertUserProgress): Promise<UserProgress>;
  
  // Analytics operations
  getExpensesByCategory(userId: string): Promise<{ category: string; total: string }[]>;
  getMonthlyExpenseStats(userId: string): Promise<{ month: string; total: string }[]>;
  getLeaderboard(): Promise<{ user: User; totalPoints: number }[]>;
  
  // Synthetic data operations
  getSyntheticExpensesByProfile(profile: { incomeRange?: string; spendingHabit?: string }): Promise<(Omit<SyntheticExpense, 'userId'> & { userId: null })[]>;
  
  // Quiz operations
  getQuizQuestions(category?: string): Promise<QuizQuestion[]>;
  getQuizQuestion(id: string): Promise<QuizQuestion | undefined>;
  recordQuizProgress(progress: { userId: string; questionId: string; isCorrect: boolean }): Promise<void>;
  getCorrectQuizAnswers(userId: string): Promise<number>;
  getTotalQuizAnswers(userId: string): Promise<number>;
  
  // User XP operations
  updateUserXP(userId: string, xp: number): Promise<User>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Expense operations
  async getExpenses(userId: string): Promise<Expense[]> {
    return await db
      .select()
      .from(expenses)
      .where(eq(expenses.userId, userId))
      .orderBy(desc(expenses.date));
  }

  async getExpensesByDateRange(userId: string, startDate: Date, endDate: Date): Promise<Expense[]> {
    return await db
      .select()
      .from(expenses)
      .where(
        and(
          eq(expenses.userId, userId),
          gte(expenses.date, startDate),
          lte(expenses.date, endDate)
        )
      )
      .orderBy(desc(expenses.date));
  }

  async createExpense(expense: InsertExpense): Promise<Expense> {
    const [newExpense] = await db
      .insert(expenses)
      .values(expense)
      .returning();
    return newExpense;
  }

  async updateExpense(id: string, expense: Partial<InsertExpense>): Promise<Expense> {
    const [updatedExpense] = await db
      .update(expenses)
      .set(expense)
      .where(eq(expenses.id, id))
      .returning();
    return updatedExpense;
  }

  async deleteExpense(id: string): Promise<void> {
    await db.delete(expenses).where(eq(expenses.id, id));
  }

  // Goal operations
  async getGoals(userId: string): Promise<Goal[]> {
    return await db
      .select()
      .from(goals)
      .where(eq(goals.userId, userId))
      .orderBy(desc(goals.createdAt));
  }

  async createGoal(goal: InsertGoal): Promise<Goal> {
    const [newGoal] = await db
      .insert(goals)
      .values(goal)
      .returning();
    return newGoal;
  }

  async updateGoal(id: string, goal: Partial<InsertGoal>): Promise<Goal> {
    const [updatedGoal] = await db
      .update(goals)
      .set(goal)
      .where(eq(goals.id, id))
      .returning();
    return updatedGoal;
  }

  async deleteGoal(id: string): Promise<void> {
    await db.delete(goals).where(eq(goals.id, id));
  }

  // Gamification operations
  async getUserBadges(userId: string): Promise<(UserBadge & { badge: Badge })[]> {
    const results = await db
      .select()
      .from(userBadges)
      .innerJoin(badges, eq(userBadges.badgeId, badges.id))
      .where(eq(userBadges.userId, userId));
    
    return results.map(result => ({
      ...result.user_badges,
      badge: result.badges
    }));
  }

  async getAllBadges(): Promise<Badge[]> {
    return await db.select().from(badges);
  }

  async awardBadge(userId: string, badgeId: string): Promise<UserBadge> {
    const [userBadge] = await db
      .insert(userBadges)
      .values({ userId, badgeId })
      .returning();
    return userBadge;
  }

  async updateUserPoints(userId: string, points: number): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ points, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async updateUserStreak(userId: string, streak: number): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ streak, lastActiveDate: new Date(), updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async updateUserProfile(userId: string, profile: Partial<Pick<User, 'monthlyIncomeRange' | 'financialGoal' | 'riskAppetite' | 'spendingHabit' | 'monthlyBudget' | 'profileCompleted'>>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...profile, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // Learning operations
  async getLearningModules(): Promise<LearningModule[]> {
    return await db.select().from(learningModules);
  }

  async getUserProgress(userId: string): Promise<(UserProgress & { module: LearningModule })[]> {
    const results = await db
      .select()
      .from(userProgress)
      .innerJoin(learningModules, eq(userProgress.moduleId, learningModules.id))
      .where(eq(userProgress.userId, userId));
    
    return results.map(result => ({
      ...result.user_progress,
      module: result.learning_modules
    }));
  }

  async updateUserProgress(progress: InsertUserProgress): Promise<UserProgress> {
    const [existingProgress] = await db
      .select()
      .from(userProgress)
      .where(
        and(
          eq(userProgress.userId, progress.userId),
          eq(userProgress.moduleId, progress.moduleId)
        )
      );

    if (existingProgress) {
      const [updatedProgress] = await db
        .update(userProgress)
        .set({ ...progress, updatedAt: new Date() })
        .where(eq(userProgress.id, existingProgress.id))
        .returning();
      return updatedProgress;
    } else {
      const [newProgress] = await db
        .insert(userProgress)
        .values(progress)
        .returning();
      return newProgress;
    }
  }

  // Analytics operations
  async getExpensesByCategory(userId: string): Promise<{ category: string; total: string }[]> {
    return await db
      .select({
        category: expenses.category,
        total: sql<string>`SUM(${expenses.amount})::text`,
      })
      .from(expenses)
      .where(eq(expenses.userId, userId))
      .groupBy(expenses.category);
  }

  async getMonthlyExpenseStats(userId: string): Promise<{ month: string; total: string }[]> {
    return await db
      .select({
        month: sql<string>`TO_CHAR(${expenses.date}, 'YYYY-MM')`,
        total: sql<string>`SUM(${expenses.amount})::text`,
      })
      .from(expenses)
      .where(eq(expenses.userId, userId))
      .groupBy(sql`TO_CHAR(${expenses.date}, 'YYYY-MM')`)
      .orderBy(sql`TO_CHAR(${expenses.date}, 'YYYY-MM') DESC`);
  }

  async getLeaderboard(): Promise<{ user: User; totalPoints: number }[]> {
    const result = await db
      .select({
        user: users,
        totalPoints: users.points,
      })
      .from(users)
      .orderBy(desc(users.points))
      .limit(10);
    
    return result.map(r => ({ user: r.user, totalPoints: r.totalPoints || 0 }));
  }

  // Synthetic data operations
  async getSyntheticExpensesByProfile(profile: { incomeRange?: string; spendingHabit?: string }): Promise<(Omit<SyntheticExpense, 'userId'> & { userId: null })[]> {
    const baseQuery = db.select().from(syntheticExpenses);
    
    const conditions = [];
    if (profile.incomeRange) {
      conditions.push(eq(syntheticExpenses.userIncomeRange, profile.incomeRange));
    }
    if (profile.spendingHabit) {
      conditions.push(eq(syntheticExpenses.userSpendingHabit, profile.spendingHabit));
    }
    
    const results = conditions.length > 0 
      ? await baseQuery.where(and(...conditions)).limit(50)
      : await baseQuery.limit(50);
    
    return results.map(expense => ({
      ...expense,
      userId: null // Remove userId for privacy
    }));
  }
  
  // Quiz operations
  async getQuizQuestions(category?: string): Promise<QuizQuestion[]> {
    const baseQuery = db.select().from(quizQuestions);
    
    return category 
      ? await baseQuery.where(eq(quizQuestions.category, category))
      : await baseQuery;
  }

  async getQuizQuestion(id: string): Promise<QuizQuestion | undefined> {
    const [question] = await db
      .select()
      .from(quizQuestions)
      .where(eq(quizQuestions.id, id));
    return question;
  }

  async recordQuizProgress(progress: { userId: string; questionId: string; isCorrect: boolean }): Promise<void> {
    await db.insert(quizProgress).values(progress);
  }

  async getCorrectQuizAnswers(userId: string): Promise<number> {
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(quizProgress)
      .where(and(
        eq(quizProgress.userId, userId),
        eq(quizProgress.isCorrect, true)
      ));
    
    return result?.count || 0;
  }

  async getTotalQuizAnswers(userId: string): Promise<number> {
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(quizProgress)
      .where(eq(quizProgress.userId, userId));
    
    return result?.count || 0;
  }
  
  // User XP operations
  async updateUserXP(userId: string, xp: number): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ xpPoints: xp, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async updateUserProfile(userId: string, profile: Partial<Pick<User, 'monthlyIncomeRange' | 'primaryFinancialGoal' | 'riskAppetite' | 'spendingHabit'>>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...profile, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }
}

// If no DATABASE_URL is configured, export a lightweight in-memory storage
// implementation so the app can run in demo/dev mode without a database.
class InMemoryStorage implements IStorage {
  users: Map<string, any> = new Map();
  expenses: any[] = [];
  goals: any[] = [];
  badges: any[] = [];
  learningModules: any[] = [];
  userProgress: any[] = [];

  async getUser(id: string) {
    return this.users.get(id);
  }

  async upsertUser(userData: any) {
    const existing = this.users.get(userData.id);
    const user = {
      id: userData.id,
      email: userData.email,
      firstName: userData.firstName || 'Demo',
      lastName: userData.lastName || 'User',
      points: existing?.points || 0,
      streak: existing?.streak || 0,
      monthlyBudget: existing?.monthlyBudget || '0',
      monthlyIncomeRange: existing?.monthlyIncomeRange,
      financialGoal: existing?.financialGoal,
      riskAppetite: existing?.riskAppetite,
      spendingHabit: existing?.spendingHabit,
      profileCompleted: existing?.profileCompleted || false,
      xpPoints: existing?.xpPoints || 0,
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.users.set(user.id, user);
    return user;
  }

  async getExpenses(userId: string) {
    return this.expenses.filter(e => e.userId === userId);
  }

  async getExpensesByDateRange(userId: string, startDate: Date, endDate: Date) {
    return this.expenses.filter(e => e.userId === userId && new Date(e.date) >= startDate && new Date(e.date) <= endDate);
  }

  async createExpense(expense: any) {
    const newExp = { ...expense, id: (Math.random() + 1).toString(36).substring(7), createdAt: new Date().toISOString() };
    this.expenses.push(newExp);
    return newExp;
  }

  async updateExpense(id: string, expense: Partial<any>) {
    const idx = this.expenses.findIndex(e => e.id === id);
    if (idx === -1) throw new Error('Not found');
    this.expenses[idx] = { ...this.expenses[idx], ...expense, updatedAt: new Date().toISOString() };
    return this.expenses[idx];
  }

  async deleteExpense(id: string) {
    this.expenses = this.expenses.filter(e => e.id !== id);
  }

  async getGoals(userId: string) { return this.goals.filter(g => g.userId === userId); }
  async createGoal(goal: any) { const newG = { ...goal, id: (Math.random() + 1).toString(36).substring(7), createdAt: new Date().toISOString() }; this.goals.push(newG); return newG; }
  async updateGoal(id: string, goal: Partial<any>) { const idx = this.goals.findIndex(g => g.id === id); this.goals[idx] = { ...this.goals[idx], ...goal }; return this.goals[idx]; }
  async deleteGoal(id: string) { this.goals = this.goals.filter(g => g.id !== id); }

  async getUserBadges(userId: string) { return []; }
  async getAllBadges() { return this.badges; }
  async awardBadge(userId: string, badgeId: string) { const ub = { id: (Math.random()+1).toString(36).slice(2), userId, badgeId, earnedAt: new Date().toISOString() }; return ub as any; }
  async updateUserPoints(userId: string, points: number) { const user = this.users.get(userId); user.points = points; this.users.set(userId, user); return user; }
  async updateUserStreak(userId: string, streak: number) { const user = this.users.get(userId); user.streak = streak; this.users.set(userId, user); return user; }
  async updateUserProfile(userId: string, profile: any) { const user = this.users.get(userId) || { id: userId }; const updated = { ...user, ...profile, updatedAt: new Date().toISOString() }; this.users.set(userId, updated); return updated; }

  async getLearningModules() { return this.learningModules; }
  async getUserProgress(userId: string) { return this.userProgress.filter(p => p.userId === userId).map(p => ({ ...p, module: this.learningModules.find(m => m.id === p.moduleId) })); }
  async updateUserProgress(progress: any) { const existing = this.userProgress.find(p => p.userId === progress.userId && p.moduleId === progress.moduleId); if (existing) { Object.assign(existing, progress); return existing; } this.userProgress.push(progress); return progress; }

  async getExpensesByCategory(userId: string) { const grouped: Record<string, number> = {}; this.expenses.filter(e => e.userId === userId).forEach(e => { grouped[e.category] = (grouped[e.category] || 0) + parseFloat(e.amount); }); return Object.entries(grouped).map(([category, total]) => ({ category, total: total.toFixed(2) })); }
  async getMonthlyExpenseStats(userId: string) { const grouped: Record<string, number> = {}; this.expenses.filter(e => e.userId === userId).forEach(e => { const d = new Date(e.date); const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; grouped[key] = (grouped[key] || 0) + parseFloat(e.amount); }); return Object.entries(grouped).map(([month, total]) => ({ month, total: total.toFixed(2) })); }
  async getLeaderboard() { return Array.from(this.users.values()).sort((a,b) => (b.points||0)-(a.points||0)).slice(0,10).map(u => ({ user: u, totalPoints: u.points || 0 })); }

  async getSyntheticExpensesByProfile(_profile: any) { return []; }
  async getQuizQuestions(_category?: string) { return []; }
  async getQuizQuestion(_id: string) { return undefined; }
  async recordQuizProgress(_progress: any) { return; }
  async getCorrectQuizAnswers(_userId: string) { return 0; }
  async getTotalQuizAnswers(_userId: string) { return 0; }
  async updateUserXP(userId: string, xp: number) { const user = this.users.get(userId); user.xpPoints = xp; this.users.set(userId, user); return user; }
}

export const storage = process.env.DATABASE_URL ? new DatabaseStorage() : new InMemoryStorage();
