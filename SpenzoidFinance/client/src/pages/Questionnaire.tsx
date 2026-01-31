import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, DollarSign, Target, TrendingUp, Wallet } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";

const profileSchema = z.object({
  monthlyIncomeRange: z.string().min(1, "Please select your income range"),
  financialGoal: z.string().min(1, "Please select your financial goal"),
  riskAppetite: z.enum(["Low", "Medium", "High"], {
    required_error: "Please select your risk appetite"
  }),
  spendingHabit: z.enum(["Saver", "Balanced", "Spender"], {
    required_error: "Please select your spending habit"
  })
});

type ProfileFormData = z.infer<typeof profileSchema>;

const steps = [
  { id: 1, title: "Income", icon: DollarSign },
  { id: 2, title: "Goals", icon: Target },
  { id: 3, title: "Risk", icon: TrendingUp },
  { id: 4, title: "Habits", icon: Wallet }
];

export default function Questionnaire() {
  const [currentStep, setCurrentStep] = useState(1);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      monthlyIncomeRange: "",
      financialGoal: "",
      riskAppetite: undefined,
      spendingHabit: undefined
    }
  });

  const updateProfileMutation = useMutation({
    mutationFn: (data: ProfileFormData) => apiRequest('PUT', '/api/profile', data),
    onSuccess: (updatedUser) => {
      console.log('Profile updated successfully:', updatedUser);
      
      // Update the cache with the new user data
      queryClient.setQueryData(['/api/auth/user'], updatedUser);
      
      toast({
        title: "Profile Updated!",
        description: "Your financial profile has been saved successfully."
      });
      
      // Force hard navigation to dashboard using window.location
      setTimeout(() => {
        console.log('Forcing navigation to dashboard...');
        window.location.href = '/dashboard';
      }, 200);
    },
    onError: (error: any) => {
      console.error('Profile update failed:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to update profile",
        variant: "destructive"
      });
    }
  });

  const onSubmit = (data: ProfileFormData) => {
    updateProfileMutation.mutate(data);
  };

  const nextStep = () => {
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const progress = (currentStep / 4) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-secondary p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="questionnaire-title">
            Welcome to Spenzoid! 
          </h1>
          <p className="text-muted-foreground" data-testid="questionnaire-subtitle">
            Let's personalize your financial experience with a few quick questions
          </p>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between mb-2">
            {steps.map((step) => {
              const Icon = step.icon;
              const isActive = step.id === currentStep;
              const isComplete = step.id < currentStep;
              
              return (
                <div key={step.id} className="flex flex-col items-center">
                  <div className={`
                    w-12 h-12 rounded-full flex items-center justify-center mb-2
                    ${isComplete ? 'bg-primary text-primary-foreground' : ''}
                    ${isActive ? 'bg-primary text-primary-foreground ring-4 ring-primary/20' : ''}
                    ${!isActive && !isComplete ? 'bg-muted text-muted-foreground' : ''}
                  `}>
                    {isComplete ? <CheckCircle size={20} /> : <Icon size={20} />}
                  </div>
                  <span className={`text-xs ${isActive ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                    {step.title}
                  </span>
                </div>
              );
            })}
          </div>
          <Progress value={progress} className="w-full" data-testid="progress-bar" />
        </div>

        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {(() => {
                const Icon = steps[currentStep - 1].icon;
                return <Icon size={24} />;
              })()}
              Step {currentStep} of 4
            </CardTitle>
            <CardDescription>
              {currentStep === 1 && "Tell us about your monthly income to help us provide better recommendations"}
              {currentStep === 2 && "What's your primary financial goal? This helps us tailor our advice"}
              {currentStep === 3 && "How comfortable are you with investment risk?"}
              {currentStep === 4 && "Describe your typical spending behavior"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {currentStep === 1 && (
                  <FormField
                    control={form.control}
                    name="monthlyIncomeRange"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel data-testid="label-income">What's your monthly income range?</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-income">
                              <SelectValue placeholder="Select your income range" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="0-2000" data-testid="income-0-2000">$0 - $2,000</SelectItem>
                            <SelectItem value="2000-5000" data-testid="income-2000-5000">$2,000 - $5,000</SelectItem>
                            <SelectItem value="5000-10000" data-testid="income-5000-10000">$5,000 - $10,000</SelectItem>
                            <SelectItem value="10000+" data-testid="income-10000+">$10,000+</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                {currentStep === 2 && (
                  <FormField
                    control={form.control}
                    name="financialGoal"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel data-testid="label-goal">What's your financial goal?</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-goal">
                              <SelectValue placeholder="Select your goal" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="emergency-fund" data-testid="goal-emergency-fund">Build Emergency Fund</SelectItem>
                            <SelectItem value="debt-payoff" data-testid="goal-debt-payoff">Pay Off Debt</SelectItem>
                            <SelectItem value="save-house" data-testid="goal-save-house">Save for House</SelectItem>
                            <SelectItem value="retirement" data-testid="goal-retirement">Retirement Savings</SelectItem>
                            <SelectItem value="investment" data-testid="goal-investment">Grow Investments</SelectItem>
                            <SelectItem value="vacation" data-testid="goal-vacation">Save for Vacation</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                {currentStep === 3 && (
                  <FormField
                    control={form.control}
                    name="riskAppetite"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel data-testid="label-risk">What's your risk appetite for investments?</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-risk">
                              <SelectValue placeholder="Select your risk tolerance" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Low" data-testid="risk-low">Low - I prefer safe, steady returns</SelectItem>
                            <SelectItem value="Medium" data-testid="risk-medium">Medium - I'm comfortable with some fluctuation</SelectItem>
                            <SelectItem value="High" data-testid="risk-high">High - I want maximum growth potential</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                {currentStep === 4 && (
                  <FormField
                    control={form.control}
                    name="spendingHabit"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel data-testid="label-spending">How would you describe your spending habits?</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-spending">
                              <SelectValue placeholder="Select your spending style" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Saver" data-testid="spending-saver">Saver - I'm very careful with money</SelectItem>
                            <SelectItem value="Balanced" data-testid="spending-balanced">Balanced - I spend wisely but enjoy life</SelectItem>
                            <SelectItem value="Spender" data-testid="spending-spender">Spender - I like to enjoy my money</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                {/* Navigation Buttons */}
                <div className="flex justify-between pt-6">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={prevStep}
                    disabled={currentStep === 1}
                    data-testid="button-previous"
                  >
                    Previous
                  </Button>
                  
                  {currentStep < 4 ? (
                    <Button 
                      type="button" 
                      onClick={nextStep}
                      disabled={!form.watch(
                        currentStep === 1 ? 'monthlyIncomeRange' :
                        currentStep === 2 ? 'financialGoal' :
                        currentStep === 3 ? 'riskAppetite' : 'spendingHabit'
                      )}
                      data-testid="button-next"
                    >
                      Next
                    </Button>
                  ) : (
                    <Button 
                      type="submit" 
                      disabled={updateProfileMutation.isPending}
                      data-testid="button-complete"
                    >
                      {updateProfileMutation.isPending ? 'Saving...' : 'Complete Setup'}
                    </Button>
                  )}
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}