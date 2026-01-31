import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";

export default function Home() {
  const { user } = useAuth();

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  return (
    <div className="p-8">
      <div className="max-w-4xl mx-auto text-center">
        <h1 className="text-4xl font-bold mb-4" data-testid="home-title">
          Welcome back, {user?.firstName || 'User'}!
        </h1>
        <p className="text-xl text-muted-foreground mb-8">
          Ready to manage your finances with AI-powered insights?
        </p>
        
        <div className="flex gap-4 justify-center mb-8">
          <Link href="/dashboard">
            <Button size="lg" data-testid="button-dashboard">
              Go to Dashboard
            </Button>
          </Link>
          <Link href="/add-expense">
            <Button variant="outline" size="lg" data-testid="button-add-expense">
              Add Expense
            </Button>
          </Link>
        </div>
        
        <Button 
          variant="outline" 
          onClick={handleLogout}
          data-testid="button-logout"
        >
          Logout
        </Button>
      </div>
    </div>
  );
}
