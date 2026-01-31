import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Trophy, Zap, Target } from "lucide-react";

interface XPTrackerProps {
  currentXP: number;
  previousXP?: number;
  level: number;
  xpToNextLevel: number;
  totalXPForNextLevel: number;
  showAnimation?: boolean;
}

export default function XPTracker({ 
  currentXP, 
  previousXP = 0, 
  level, 
  xpToNextLevel, 
  totalXPForNextLevel,
  showAnimation = false 
}: XPTrackerProps) {
  const [animatedXP, setAnimatedXP] = useState(previousXP);
  const [showXPGain, setShowXPGain] = useState(false);
  const xpGained = currentXP - previousXP;

  useEffect(() => {
    if (showAnimation && xpGained > 0) {
      setShowXPGain(true);
      
      // Animate XP counter
      const duration = Math.min(2000, Math.max(500, xpGained * 50));
      const startTime = Date.now();
      const startXP = previousXP;
      
      const animateCounter = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easeOut = 1 - Math.pow(1 - progress, 3);
        
        setAnimatedXP(Math.floor(startXP + (xpGained * easeOut)));
        
        if (progress < 1) {
          requestAnimationFrame(animateCounter);
        }
      };
      
      requestAnimationFrame(animateCounter);
      
      // Hide XP gain animation after delay
      setTimeout(() => setShowXPGain(false), duration + 1500);
    } else {
      setAnimatedXP(currentXP);
    }
  }, [currentXP, previousXP, xpGained, showAnimation]);

  const progressPercentage = ((totalXPForNextLevel - xpToNextLevel) / totalXPForNextLevel) * 100;

  const getLevelColor = (level: number) => {
    if (level >= 20) return "from-purple-500 to-pink-500";
    if (level >= 15) return "from-red-500 to-orange-500";
    if (level >= 10) return "from-blue-500 to-cyan-500";
    if (level >= 5) return "from-green-500 to-emerald-500";
    return "from-gray-500 to-gray-600";
  };

  return (
    <div className="relative">
      <Card className="bg-gradient-to-r from-primary/5 to-secondary/5 border-primary/20" data-testid="xp-tracker">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full bg-gradient-to-r ${getLevelColor(level)} flex items-center justify-center`}>
                <span className="text-white font-bold text-sm" data-testid="user-level">{level}</span>
              </div>
              <div>
                <h3 className="font-semibold text-sm">Level {level}</h3>
                <p className="text-xs text-muted-foreground">
                  <span data-testid="current-xp">{animatedXP.toLocaleString()}</span> XP
                </p>
              </div>
            </div>
            
            <div className="text-right">
              <div className="flex items-center gap-1 text-sm font-medium">
                <Zap className="h-4 w-4 text-yellow-500" />
                <span data-testid="xp-to-next-level">{xpToNextLevel}</span>
                <span className="text-muted-foreground text-xs">to next level</span>
              </div>
            </div>
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Progress to Level {level + 1}</span>
              <span>{Math.round(progressPercentage)}%</span>
            </div>
            <Progress value={progressPercentage} className="h-2" data-testid="xp-progress" />
          </div>
        </CardContent>
      </Card>

      {/* XP Gain Animation */}
      <AnimatePresence>
        {showXPGain && xpGained > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 0, scale: 0.5 }}
            animate={{ 
              opacity: 1, 
              y: -50, 
              scale: 1,
              transition: {
                duration: 0.6,
                ease: "easeOut"
              }
            }}
            exit={{ 
              opacity: 0, 
              y: -80, 
              scale: 0.5,
              transition: { duration: 0.4 }
            }}
            className="absolute top-0 right-0 transform translate-x-4 -translate-y-4 z-50"
            data-testid="xp-gain-animation"
          >
            <Badge className="bg-yellow-500 text-white border-yellow-400 shadow-lg">
              <Trophy className="h-3 w-3 mr-1" />
              +{xpGained} XP
            </Badge>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Utility function to calculate level from XP
export const calculateLevel = (xp: number): { level: number; xpToNextLevel: number; totalXPForNextLevel: number } => {
  // Progressive XP requirements: Level 1: 100 XP, Level 2: 250 XP, Level 3: 450 XP, etc.
  let level = 1;
  let totalXP = 0;
  
  while (totalXP <= xp) {
    const xpForNextLevel = level * 150 + (level - 1) * 50; // Progressive scaling
    if (totalXP + xpForNextLevel > xp) break;
    totalXP += xpForNextLevel;
    level++;
  }
  
  const xpForCurrentLevel = level * 150 + (level - 1) * 50;
  const xpToNextLevel = totalXP + xpForCurrentLevel - xp;
  
  return {
    level,
    xpToNextLevel,
    totalXPForNextLevel: xpForCurrentLevel
  };
};