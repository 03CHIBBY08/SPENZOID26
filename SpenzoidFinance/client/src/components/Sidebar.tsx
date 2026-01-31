import { Link, useLocation } from "wouter";
import { 
  Home, 
  UserPlus, 
  ClipboardList, 
  PlusCircle, 
  BarChart3, 
  Bot, 
  GraduationCap, 
  FileBarChart 
} from "lucide-react";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: BarChart3 },
  { name: "Add Expense", href: "/add-expense", icon: PlusCircle },
  { name: "AI Chat", href: "/ai-chat", icon: Bot },
  { name: "Learn", href: "/learn", icon: GraduationCap },
  { name: "Reports", href: "/reports", icon: FileBarChart },
];

export default function Sidebar() {
  const [location] = useLocation();

  return (
    <aside className="w-[280px] bg-sidebar border-r border-sidebar-border p-6 fixed left-0 top-0 h-full overflow-y-auto">
      {/* Logo */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-primary" data-testid="app-logo">Spenzoid</h1>
        <p className="text-sm text-muted-foreground">Your AI Finance Buddy</p>
      </div>
      
      {/* Navigation Menu */}
      <nav className="space-y-2">
        {navigation.map((item) => {
          const isActive = location === item.href;
          const Icon = item.icon;
          
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center space-x-3 px-4 py-3 rounded-lg hover:bg-sidebar-accent transition-colors font-medium",
                isActive && "active-nav"
              )}
              data-testid={`nav-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
