import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { useLocation } from "wouter";

export default function Onboarding() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    monthlyIncome: "",
    monthlyBudget: "",
    financialGoals: [] as string[],
    riskTolerance: "",
  });
  const [, setLocation] = useLocation();

  const totalSteps = 4;
  const progress = (step / totalSteps) * 100;

  const financialGoals = [
    "Build Emergency Fund",
    "Pay Off Debt",
    "Save for House",
    "Retirement Planning",
    "Investment Growth",
    "Travel Fund",
  ];

  const handleNext = () => {
    if (step < totalSteps) {
      setStep(step + 1);
    } else {
      // Complete onboarding
      setLocation("/dashboard");
    }
  };

  const handlePrevious = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const toggleGoal = (goal: string) => {
    setFormData(prev => ({
      ...prev,
      financialGoals: prev.financialGoals.includes(goal)
        ? prev.financialGoals.filter(g => g !== goal)
        : [...prev.financialGoals, goal]
    }));
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold text-center" data-testid="step1-title">
              Let's start with your income
            </h2>
            <p className="text-muted-foreground text-center">
              This helps us create a personalized budget for you
            </p>
            <div className="space-y-2">
              <Label htmlFor="income">Monthly Income (after taxes)</Label>
              <Input
                id="income"
                type="number"
                placeholder="Enter your monthly income"
                value={formData.monthlyIncome}
                onChange={(e) => setFormData(prev => ({ ...prev, monthlyIncome: e.target.value }))}
                data-testid="input-monthly-income"
              />
            </div>
          </div>
        );
      
      case 2:
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold text-center" data-testid="step2-title">
              Set your monthly budget
            </h2>
            <p className="text-muted-foreground text-center">
              How much do you want to allocate for monthly expenses?
            </p>
            <div className="space-y-2">
              <Label htmlFor="budget">Monthly Budget</Label>
              <Input
                id="budget"
                type="number"
                placeholder="Enter your monthly budget"
                value={formData.monthlyBudget}
                onChange={(e) => setFormData(prev => ({ ...prev, monthlyBudget: e.target.value }))}
                data-testid="input-monthly-budget"
              />
            </div>
          </div>
        );
      
      case 3:
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold text-center" data-testid="step3-title">
              What are your financial goals?
            </h2>
            <p className="text-muted-foreground text-center">
              Select all that apply to you
            </p>
            <div className="grid grid-cols-2 gap-3">
              {financialGoals.map((goal) => (
                <Button
                  key={goal}
                  variant={formData.financialGoals.includes(goal) ? "default" : "outline"}
                  onClick={() => toggleGoal(goal)}
                  className="text-sm"
                  data-testid={`goal-${goal.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  {goal}
                </Button>
              ))}
            </div>
          </div>
        );
      
      case 4:
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold text-center" data-testid="step4-title">
              What's your risk tolerance?
            </h2>
            <p className="text-muted-foreground text-center">
              This helps us provide better investment advice
            </p>
            <div className="space-y-3">
              {["Conservative", "Moderate", "Aggressive"].map((risk) => (
                <Button
                  key={risk}
                  variant={formData.riskTolerance === risk ? "default" : "outline"}
                  onClick={() => setFormData(prev => ({ ...prev, riskTolerance: risk }))}
                  className="w-full"
                  data-testid={`risk-${risk.toLowerCase()}`}
                >
                  {risk}
                </Button>
              ))}
            </div>
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <div className="p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-8" data-testid="onboarding-title">
          Welcome to Spenzoid!
        </h1>
        
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between text-sm text-muted-foreground mb-2">
            <span>Step {step} of {totalSteps}</span>
            <span>{Math.round(progress)}% Complete</span>
          </div>
          <Progress value={progress} className="h-2" data-testid="progress-bar" />
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-center">Setup Your Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {renderStep()}
            
            <div className="flex justify-between">
              <Button
                variant="outline"
                onClick={handlePrevious}
                disabled={step === 1}
                data-testid="button-previous"
              >
                Previous
              </Button>
              <Button
                onClick={handleNext}
                data-testid="button-next"
              >
                {step === totalSteps ? "Complete Setup" : "Next"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
