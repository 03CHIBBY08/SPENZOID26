import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ChartLine, Target, GraduationCap } from "lucide-react";
import { useLocation } from "wouter";

export default function Landing() {
  const [, setLocation] = useLocation();

  const handleCreateAccount = () => setLocation('/onboarding');
  const handleLogin = () => setLocation('/login');

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-background to-secondary py-20 px-8">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl font-bold text-foreground mb-6" data-testid="hero-title">
            Welcome to Spenzoid – Your AI Finance Buddy
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto" data-testid="hero-description">
            Manage your finances effortlessly with AI-powered insights and personalized guidance.
          </p>
          <div className="flex gap-4 justify-center">
            <Button 
              size="lg" 
              className="px-8 py-4 text-lg"
              onClick={handleCreateAccount}
              data-testid="button-create-account"
            >
              Create Account
            </Button>
            <Button 
              variant="outline" 
              size="lg" 
              className="px-8 py-4 text-lg border-2 border-primary text-primary hover:bg-primary hover:text-primary-foreground"
              onClick={handleLogin}
              data-testid="button-login"
            >
              Login
            </Button>
          </div>
        </div>
      </section>
      
      {/* Feature Cards */}
      <section className="py-16 px-8">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12" data-testid="features-title">
            Why Choose Spenzoid?
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            {/* Smart Budgeting Card */}
            <Card className="text-center hover-lift cursor-pointer" data-testid="card-smart-budgeting">
              <CardContent className="p-6">
                <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-primary to-accent rounded-full flex items-center justify-center">
                  <ChartLine className="text-2xl text-white" size={32} />
                </div>
                <h3 className="text-xl font-semibold mb-4">Smart Budgeting</h3>
                <p className="text-muted-foreground">
                  AI helps you track spending and set realistic budgets.
                </p>
              </CardContent>
            </Card>
            
            {/* Personalized Goals Card */}
            <Card className="text-center hover-lift cursor-pointer" data-testid="card-personalized-goals">
              <CardContent className="p-6">
                <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-secondary-foreground to-muted-foreground rounded-full flex items-center justify-center">
                  <Target className="text-2xl text-white" size={32} />
                </div>
                <h3 className="text-xl font-semibold mb-4">Personalized Goals</h3>
                <p className="text-muted-foreground">
                  Achieve your financial dreams with tailored plans.
                </p>
              </CardContent>
            </Card>
            
            {/* Learn & Grow Card */}
            <Card className="text-center hover-lift cursor-pointer" data-testid="card-learn-grow">
              <CardContent className="p-6">
                <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-accent to-primary rounded-full flex items-center justify-center">
                  <GraduationCap className="text-2xl text-white" size={32} />
                </div>
                <h3 className="text-xl font-semibold mb-4">Learn & Grow</h3>
                <p className="text-muted-foreground">
                  Gamified modules to boost your financial literacy.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
