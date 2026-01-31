import { db } from "./db";
import { syntheticExpenses, quizQuestions, learningModules, badges } from "../shared/schema";

const categories = [
  "Food & Dining",
  "Transportation", 
  "Entertainment",
  "Shopping",
  "Bills & Utilities",
  "Healthcare",
  "Other"
];

const incomeRanges = ["0-2000", "2000-5000", "5000-10000", "10000+"];
const spendingHabits = ["Saver", "Balanced", "Spender"];

// Generate synthetic expense data
function generateSyntheticExpenses(count: number) {
  const expenses = [];
  const startDate = new Date("2023-01-01");
  const endDate = new Date("2024-12-31");
  
  for (let i = 0; i < count; i++) {
    const date = new Date(startDate.getTime() + Math.random() * (endDate.getTime() - startDate.getTime()));
    const category = categories[Math.floor(Math.random() * categories.length)];
    const incomeRange = incomeRanges[Math.floor(Math.random() * incomeRanges.length)];
    const spendingHabit = spendingHabits[Math.floor(Math.random() * spendingHabits.length)];
    
    // Generate realistic amounts based on category and income range
    let baseAmount = 50;
    switch (category) {
      case "Food & Dining": baseAmount = 35; break;
      case "Transportation": baseAmount = 45; break;
      case "Entertainment": baseAmount = 30; break;
      case "Shopping": baseAmount = 80; break;
      case "Bills & Utilities": baseAmount = 120; break;
      case "Healthcare": baseAmount = 90; break;
      case "Other": baseAmount = 40; break;
    }
    
    // Adjust by income range
    const incomeMultiplier = incomeRange === "0-2000" ? 0.7 : 
                            incomeRange === "2000-5000" ? 1.0 :
                            incomeRange === "5000-10000" ? 1.5 : 2.0;
    
    // Adjust by spending habit
    const habitMultiplier = spendingHabit === "Saver" ? 0.8 :
                           spendingHabit === "Balanced" ? 1.0 : 1.4;
    
    const amount = Math.round(baseAmount * incomeMultiplier * habitMultiplier * (0.5 + Math.random()) * 100) / 100;
    
    expenses.push({
      category,
      amount: amount.toString(),
      date,
      monthOfYear: date.getMonth() + 1,
      dayOfWeek: date.getDay(),
      isWeekend: date.getDay() === 0 || date.getDay() === 6,
      userIncomeRange: incomeRange,
      userSpendingHabit: spendingHabit,
    });
  }
  
  return expenses;
}

// Quiz questions data
const quizData = [
  {
    category: "budgeting",
    question: "What is the 50/30/20 budgeting rule?",
    options: [
      "50% needs, 30% wants, 20% savings",
      "50% savings, 30% needs, 20% wants", 
      "50% wants, 30% savings, 20% needs",
      "50% investments, 30% expenses, 20% emergency fund"
    ],
    correctAnswer: 0,
    difficulty: "Beginner",
    xpReward: 10
  },
  {
    category: "investing", 
    question: "What does diversification mean in investing?",
    options: [
      "Investing all money in one stock",
      "Spreading investments across different assets",
      "Only investing in bonds",
      "Timing the market perfectly"
    ],
    correctAnswer: 1,
    difficulty: "Beginner",
    xpReward: 10
  },
  {
    category: "saving",
    question: "How much should you ideally have in an emergency fund?",
    options: [
      "1 month of expenses",
      "3-6 months of expenses", 
      "12 months of expenses",
      "2 weeks of expenses"
    ],
    correctAnswer: 1,
    difficulty: "Beginner",
    xpReward: 10
  },
  {
    category: "investing",
    question: "What is compound interest?",
    options: [
      "Interest paid only on the principal",
      "Interest paid on both principal and previously earned interest",
      "A type of loan interest",
      "Interest that decreases over time"
    ],
    correctAnswer: 1,
    difficulty: "Intermediate",
    xpReward: 15
  },
  {
    category: "budgeting",
    question: "What is the purpose of tracking your expenses?",
    options: [
      "To make budgeting more complicated",
      "To understand where your money goes",
      "To increase your spending",
      "To avoid paying taxes"
    ],
    correctAnswer: 1,
    difficulty: "Beginner",
    xpReward: 10
  },
  {
    category: "budgeting",
    question: "What is zero-based budgeting?",
    options: [
      "Starting your budget from zero each month",
      "Having zero savings",
      "Spending all your income",
      "A budget with zero categories"
    ],
    correctAnswer: 0,
    difficulty: "Intermediate",
    xpReward: 15
  },
  {
    category: "investing",
    question: "What is a 401(k)?",
    options: [
      "A type of bank account",
      "An employer-sponsored retirement savings plan",
      "A government bond",
      "A type of insurance"
    ],
    correctAnswer: 1,
    difficulty: "Beginner",
    xpReward: 10
  },
  {
    category: "saving",
    question: "What is the difference between a savings account and a checking account?",
    options: [
      "No difference",
      "Savings accounts earn interest, checking accounts are for daily transactions",
      "Checking accounts earn more interest",
      "Savings accounts have higher fees"
    ],
    correctAnswer: 1,
    difficulty: "Beginner",
    xpReward: 10
  },
  {
    category: "investing",
    question: "What is dollar-cost averaging?",
    options: [
      "Buying only when prices are low",
      "Investing the same amount regularly regardless of price",
      "Averaging your investment costs",
      "A type of loan calculation"
    ],
    correctAnswer: 1,
    difficulty: "Intermediate",
    xpReward: 15
  },
  {
    category: "budgeting",
    question: "What percentage of your income should go to housing costs?",
    options: [
      "No more than 50%",
      "No more than 30%",
      "No more than 40%",
      "No more than 20%"
    ],
    correctAnswer: 1,
    difficulty: "Intermediate",
    xpReward: 15
  }
];

// Learning modules data
const learningModulesData = [
  {
    title: "Budgeting Basics",
    description: "Learn the fundamentals of creating and maintaining a personal budget. Master the art of tracking income and expenses.",
    difficulty: "Beginner",
    pointsReward: 50,
    lessonsCount: 6,
    estimatedTime: 45
  },
  {
    title: "Investment Fundamentals",
    description: "Discover the basics of investing and growing your wealth. Learn about stocks, bonds, and diversification.",
    difficulty: "Intermediate", 
    pointsReward: 100,
    lessonsCount: 8,
    estimatedTime: 60
  },
  {
    title: "Debt Management",
    description: "Strategies for paying off debt and avoiding financial pitfalls. Learn debt snowball vs avalanche methods.",
    difficulty: "Advanced",
    pointsReward: 75,
    lessonsCount: 5,
    estimatedTime: 40
  },
  {
    title: "Emergency Fund Planning",
    description: "Build a solid financial foundation with proper emergency fund planning and savings strategies.",
    difficulty: "Beginner",
    pointsReward: 40,
    lessonsCount: 4,
    estimatedTime: 30
  },
  {
    title: "Retirement Planning",
    description: "Plan for your golden years with smart retirement savings and investment strategies.",
    difficulty: "Intermediate",
    pointsReward: 90,
    lessonsCount: 7,
    estimatedTime: 55
  },
  {
    title: "Tax Optimization",
    description: "Learn how to minimize your tax burden through strategic financial planning and deductions.",
    difficulty: "Advanced",
    pointsReward: 120,
    lessonsCount: 6,
    estimatedTime: 50
  }
];

// Badges data
const badgesData = [
  {
    name: "Budget Master",
    description: "Completed the Budgeting Basics module",
    icon: "medal",
    pointsRequired: 50
  },
  {
    name: "Streak Keeper",
    description: "Maintained a 7-day learning streak",
    icon: "fire",
    pointsRequired: 0
  },
  {
    name: "Quick Learner",
    description: "Completed your first learning module",
    icon: "graduation-cap",
    pointsRequired: 0
  },
  {
    name: "Investment Pro",
    description: "Mastered investment fundamentals",
    icon: "trending-up",
    pointsRequired: 100
  },
  {
    name: "Quiz Champion",
    description: "Answered 50 quiz questions correctly",
    icon: "brain",
    pointsRequired: 0
  },
  {
    name: "Debt Destroyer",
    description: "Completed the Debt Management module",
    icon: "shield",
    pointsRequired: 75
  },
  {
    name: "Emergency Ready",
    description: "Learned emergency fund planning",
    icon: "life-buoy",
    pointsRequired: 40
  },
  {
    name: "Retirement Planner",
    description: "Completed retirement planning course",
    icon: "clock",
    pointsRequired: 90
  },
  {
    name: "Tax Wizard",
    description: "Mastered tax optimization strategies",
    icon: "calculator",
    pointsRequired: 120
  },
  {
    name: "Learning Enthusiast",
    description: "Earned 500 total XP points",
    icon: "star",
    pointsRequired: 500
  }
];

export async function seedDatabase() {
  try {
    console.log("🌱 Starting to seed database...");
    
    // Generate and insert synthetic expenses
    console.log("📊 Generating synthetic expense data...");
    const syntheticExpenseData = generateSyntheticExpenses(1000);
    
    // Insert in batches to avoid overwhelming the database
    const batchSize = 100;
    for (let i = 0; i < syntheticExpenseData.length; i += batchSize) {
      const batch = syntheticExpenseData.slice(i, i + batchSize);
      await db.insert(syntheticExpenses).values(batch);
    }
    console.log(`✅ Inserted ${syntheticExpenseData.length} synthetic expenses`);
    
    // Insert quiz questions
    console.log("🧠 Inserting quiz questions...");
    await db.insert(quizQuestions).values(quizData);
    console.log(`✅ Inserted ${quizData.length} quiz questions`);
    
    // Insert learning modules
    console.log("📚 Inserting learning modules...");
    await db.insert(learningModules).values(learningModulesData);
    console.log(`✅ Inserted ${learningModulesData.length} learning modules`);
    
    // Insert badges
    console.log("🏆 Inserting badges...");
    await db.insert(badges).values(badgesData);
    console.log(`✅ Inserted ${badgesData.length} badges`);
    
    console.log("🎉 Database seeding completed successfully!");
  } catch (error) {
    console.error("❌ Error seeding database:", error);
    throw error;
  }
}

// Run if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("Failed to seed database:", error);
      process.exit(1);
    });
}