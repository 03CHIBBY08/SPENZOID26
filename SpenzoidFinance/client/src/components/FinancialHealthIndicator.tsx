import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { 
  Heart, AlertTriangle, CheckCircle, TrendingUp, TrendingDown, 
  Target, Shield, Wallet, PiggyBank, Activity, Info
} from 'lucide-react';
import { useState, useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface FinancialMetrics {
  monthlyIncome: number;
  monthlyExpenses: number;
  savings: number;
  debt: number;
  emergencyFund: number;
  investmentValue?: number;
  creditScore?: number;
  budgetAdherence: number; // percentage
}

interface FinancialHealthIndicatorProps {
  metrics: FinancialMetrics;
  goals?: {
    emergencyFundTarget: number;
    savingsRateTarget: number; // percentage
    debtToIncomeTarget: number; // percentage
  };
  height?: number;
}

interface HealthFactorProps {
  title: string;
  score: number;
  maxScore: number;
  description: string;
  recommendations?: string[];
  icon: React.ComponentType<any>;
  color: string;
}

function HealthFactor({ title, score, maxScore, description, recommendations, icon: Icon, color }: HealthFactorProps) {
  const [showDetails, setShowDetails] = useState(false);
  const percentage = (score / maxScore) * 100;
  
  const getScoreColor = (percentage: number) => {
    if (percentage >= 80) return 'text-green-600';
    if (percentage >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreLabel = (percentage: number) => {
    if (percentage >= 80) return 'Excellent';
    if (percentage >= 60) return 'Good';
    if (percentage >= 40) return 'Fair';
    return 'Needs Improvement';
  };

  return (
    <div className="p-4 border rounded-lg space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Icon className="h-4 w-4" style={{ color }} />
          <span className="font-medium text-sm">{title}</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className={`text-sm font-medium ${getScoreColor(percentage)}`}>
            {score.toFixed(1)}/{maxScore}
          </span>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setShowDetails(!showDetails)}
            data-testid={`toggle-details-${title.toLowerCase().replace(/\s+/g, '-')}`}
          >
            <Info className="h-3 w-3" />
          </Button>
        </div>
      </div>
      
      <div className="space-y-2">
        <div className="flex justify-between items-center text-xs">
          <span className="text-muted-foreground">{description}</span>
          <Badge variant={percentage >= 80 ? "default" : percentage >= 60 ? "secondary" : "destructive"}>
            {getScoreLabel(percentage)}
          </Badge>
        </div>
        <Progress value={percentage} className="h-2" />
      </div>

      {showDetails && recommendations && (
        <div className="pt-2 border-t">
          <h5 className="text-xs font-medium mb-2">Recommendations:</h5>
          <ul className="text-xs text-muted-foreground space-y-1">
            {recommendations.map((rec, index) => (
              <li key={index} className="flex items-start space-x-1">
                <span>•</span>
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function FinancialHealthIndicator({ 
  metrics, 
  goals = {
    emergencyFundTarget: 3, // 3 months of expenses
    savingsRateTarget: 20, // 20% savings rate
    debtToIncomeTarget: 30 // max 30% debt-to-income ratio
  },
  height = 400 
}: FinancialHealthIndicatorProps) {
  
  // Calculate financial health metrics
  const healthScores = useMemo(() => {
    const {
      monthlyIncome,
      monthlyExpenses,
      savings,
      debt,
      emergencyFund,
      investmentValue = 0,
      creditScore = 0,
      budgetAdherence
    } = metrics;

    // 1. Cash Flow Health (0-25 points)
    const netIncome = monthlyIncome - monthlyExpenses;
    const savingsRate = monthlyIncome > 0 ? (netIncome / monthlyIncome) * 100 : 0;
    const cashFlowScore = Math.min(25, Math.max(0, (savingsRate / goals.savingsRateTarget) * 25));

    // 2. Emergency Fund Health (0-20 points)
    const monthsOfExpenses = monthlyExpenses > 0 ? emergencyFund / monthlyExpenses : 0;
    const emergencyFundScore = Math.min(20, (monthsOfExpenses / goals.emergencyFundTarget) * 20);

    // 3. Debt Health (0-20 points)
    const debtToIncomeRatio = monthlyIncome > 0 ? (debt / (monthlyIncome * 12)) * 100 : 0;
    const debtScore = Math.max(0, 20 - (debtToIncomeRatio / goals.debtToIncomeTarget) * 20);

    // 4. Budget Management (0-15 points)
    const budgetScore = (budgetAdherence / 100) * 15;

    // 5. Investment/Savings Health (0-10 points)
    const totalWealth = savings + investmentValue;
    const wealthToIncomeRatio = monthlyIncome > 0 ? totalWealth / (monthlyIncome * 12) : 0;
    const investmentScore = Math.min(10, wealthToIncomeRatio * 10);

    // 6. Credit Health (0-10 points) - if available
    const creditHealthScore = creditScore > 0 ? Math.min(10, (creditScore / 850) * 10) : 5; // Default to 5 if no credit score

    const totalScore = cashFlowScore + emergencyFundScore + debtScore + budgetScore + investmentScore + creditHealthScore;

    return {
      cashFlow: {
        score: cashFlowScore,
        maxScore: 25,
        percentage: savingsRate,
        recommendations: [
          savingsRate < 10 ? "Increase your savings rate by reducing expenses" : "",
          savingsRate < 20 ? "Consider additional income sources" : "",
          "Review and optimize recurring expenses"
        ].filter(Boolean)
      },
      emergencyFund: {
        score: emergencyFundScore,
        maxScore: 20,
        monthsOfExpenses,
        recommendations: [
          monthsOfExpenses < 1 ? "Start building emergency fund immediately" : "",
          monthsOfExpenses < 3 ? "Aim for 3-6 months of expenses in emergency fund" : "",
          "Keep emergency fund in high-yield savings account"
        ].filter(Boolean)
      },
      debt: {
        score: debtScore,
        maxScore: 20,
        debtToIncomeRatio,
        recommendations: [
          debtToIncomeRatio > 40 ? "Consider debt consolidation or payment plan" : "",
          debtToIncomeRatio > 30 ? "Focus on paying down high-interest debt first" : "",
          "Avoid taking on new debt unless necessary"
        ].filter(Boolean)
      },
      budget: {
        score: budgetScore,
        maxScore: 15,
        adherence: budgetAdherence,
        recommendations: [
          budgetAdherence < 80 ? "Review and adjust budget categories" : "",
          budgetAdherence < 90 ? "Set up automatic savings transfers" : "",
          "Track expenses weekly to stay on target"
        ].filter(Boolean)
      },
      investment: {
        score: investmentScore,
        maxScore: 10,
        wealthRatio: wealthToIncomeRatio,
        recommendations: [
          totalWealth < monthlyIncome * 3 ? "Start investing for long-term growth" : "",
          "Consider retirement account contributions",
          "Diversify investment portfolio"
        ].filter(Boolean)
      },
      credit: {
        score: creditHealthScore,
        maxScore: 10,
        creditScore,
        recommendations: [
          creditScore < 650 ? "Focus on improving credit score" : "",
          creditScore < 750 ? "Pay bills on time and reduce credit utilization" : "",
          "Monitor credit report regularly"
        ].filter(Boolean)
      },
      overall: {
        score: totalScore,
        maxScore: 100,
        grade: totalScore >= 80 ? 'A' : totalScore >= 70 ? 'B' : totalScore >= 60 ? 'C' : totalScore >= 50 ? 'D' : 'F'
      }
    };
  }, [metrics, goals]);

  // Prepare data for visualization
  const scoreBreakdown = [
    { name: 'Cash Flow', value: healthScores.cashFlow.score, maxValue: healthScores.cashFlow.maxScore, color: '#22c55e' },
    { name: 'Emergency Fund', value: healthScores.emergencyFund.score, maxValue: healthScores.emergencyFund.maxScore, color: '#3b82f6' },
    { name: 'Debt Management', value: healthScores.debt.score, maxValue: healthScores.debt.maxScore, color: '#f59e0b' },
    { name: 'Budget Control', value: healthScores.budget.score, maxValue: healthScores.budget.maxScore, color: '#8b5cf6' },
    { name: 'Investments', value: healthScores.investment.score, maxValue: healthScores.investment.maxScore, color: '#06b6d4' },
    { name: 'Credit Health', value: healthScores.credit.score, maxValue: healthScores.credit.maxScore, color: '#ec4899' }
  ];

  const getOverallHealthStatus = (score: number) => {
    if (score >= 80) return { status: 'Excellent', color: 'text-green-600', icon: CheckCircle, bg: 'bg-green-50' };
    if (score >= 70) return { status: 'Good', color: 'text-blue-600', icon: TrendingUp, bg: 'bg-blue-50' };
    if (score >= 60) return { status: 'Fair', color: 'text-yellow-600', icon: Activity, bg: 'bg-yellow-50' };
    return { status: 'Needs Improvement', color: 'text-red-600', icon: AlertTriangle, bg: 'bg-red-50' };
  };

  const healthStatus = getOverallHealthStatus(healthScores.overall.score);
  const HealthIcon = healthStatus.icon;

  return (
    <Card data-testid="financial-health-indicator" className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Heart className="h-5 w-5 text-primary" />
            <CardTitle>Financial Health Score</CardTitle>
          </div>
          <Badge className={`${healthStatus.color} ${healthStatus.bg}`}>
            Grade: {healthScores.overall.grade}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Overall Score Display */}
        <div className={`p-6 rounded-lg ${healthStatus.bg} border`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <HealthIcon className={`h-8 w-8 ${healthStatus.color}`} />
              <div>
                <h3 className="text-2xl font-bold">{healthScores.overall.score.toFixed(0)}/100</h3>
                <p className={`text-sm font-medium ${healthStatus.color}`}>{healthStatus.status}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Financial Health</p>
              <div className="w-20 h-20 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { value: healthScores.overall.score, fill: healthStatus.color.replace('text-', '') === 'green-600' ? '#22c55e' : 
                                 healthStatus.color.replace('text-', '') === 'blue-600' ? '#3b82f6' :
                                 healthStatus.color.replace('text-', '') === 'yellow-600' ? '#f59e0b' : '#ef4444' },
                        { value: 100 - healthScores.overall.score, fill: '#e5e7eb' }
                      ]}
                      cx="50%"
                      cy="50%"
                      innerRadius="70%"
                      outerRadius="100%"
                      startAngle={90}
                      endAngle={450}
                      dataKey="value"
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xs font-bold">{healthScores.overall.score.toFixed(0)}</span>
                </div>
              </div>
            </div>
          </div>
          <Progress value={healthScores.overall.score} className="h-3" />
        </div>

        {/* Health Factors Breakdown */}
        <div className="space-y-4">
          <h4 className="font-medium">Health Factors Breakdown</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <HealthFactor
              title="Cash Flow Management"
              score={healthScores.cashFlow.score}
              maxScore={healthScores.cashFlow.maxScore}
              description={`${healthScores.cashFlow.percentage.toFixed(1)}% savings rate`}
              recommendations={healthScores.cashFlow.recommendations}
              icon={Wallet}
              color="#22c55e"
            />
            
            <HealthFactor
              title="Emergency Preparedness"
              score={healthScores.emergencyFund.score}
              maxScore={healthScores.emergencyFund.maxScore}
              description={`${healthScores.emergencyFund.monthsOfExpenses.toFixed(1)} months of expenses saved`}
              recommendations={healthScores.emergencyFund.recommendations}
              icon={Shield}
              color="#3b82f6"
            />
            
            <HealthFactor
              title="Debt Management"
              score={healthScores.debt.score}
              maxScore={healthScores.debt.maxScore}
              description={`${healthScores.debt.debtToIncomeRatio.toFixed(1)}% debt-to-income ratio`}
              recommendations={healthScores.debt.recommendations}
              icon={AlertTriangle}
              color="#f59e0b"
            />
            
            <HealthFactor
              title="Budget Discipline"
              score={healthScores.budget.score}
              maxScore={healthScores.budget.maxScore}
              description={`${healthScores.budget.adherence.toFixed(1)}% budget adherence`}
              recommendations={healthScores.budget.recommendations}
              icon={Target}
              color="#8b5cf6"
            />
            
            <HealthFactor
              title="Wealth Building"
              score={healthScores.investment.score}
              maxScore={healthScores.investment.maxScore}
              description={`${(healthScores.investment.wealthRatio * 100).toFixed(1)}% wealth-to-income ratio`}
              recommendations={healthScores.investment.recommendations}
              icon={PiggyBank}
              color="#06b6d4"
            />
            
            <HealthFactor
              title="Credit Health"
              score={healthScores.credit.score}
              maxScore={healthScores.credit.maxScore}
              description={healthScores.credit.creditScore > 0 ? `${healthScores.credit.creditScore} credit score` : 'Credit data not available'}
              recommendations={healthScores.credit.recommendations}
              icon={Activity}
              color="#ec4899"
            />
          </div>
        </div>

        {/* Quick Actions */}
        <Separator />
        <div className="space-y-4">
          <h4 className="font-medium">Recommended Actions</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {healthScores.overall.score < 80 && (
              <div className="p-3 border rounded-lg">
                <h5 className="font-medium text-sm mb-2">Priority Improvements</h5>
                <ul className="text-sm text-muted-foreground space-y-1">
                  {healthScores.cashFlow.score < 15 && <li>• Focus on increasing savings rate</li>}
                  {healthScores.emergencyFund.score < 12 && <li>• Build emergency fund</li>}
                  {healthScores.debt.score < 15 && <li>• Reduce debt burden</li>}
                  {healthScores.budget.score < 10 && <li>• Improve budget adherence</li>}
                </ul>
              </div>
            )}
            
            <div className="p-3 border rounded-lg">
              <h5 className="font-medium text-sm mb-2">Long-term Goals</h5>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Maintain 6 months emergency fund</li>
                <li>• Achieve 20%+ savings rate</li>
                <li>• Keep debt-to-income below 30%</li>
                <li>• Build diversified investment portfolio</li>
              </ul>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}