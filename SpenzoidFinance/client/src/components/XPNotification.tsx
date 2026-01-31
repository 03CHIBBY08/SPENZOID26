import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, Star, Zap, CheckCircle } from "lucide-react";

interface XPNotificationProps {
  isVisible: boolean;
  xpGained: number;
  newLevel?: number;
  levelUp?: boolean;
  onComplete?: () => void;
}

export default function XPNotification({ 
  isVisible, 
  xpGained, 
  newLevel, 
  levelUp = false, 
  onComplete 
}: XPNotificationProps) {
  const [showAnimation, setShowAnimation] = useState(false);

  useEffect(() => {
    if (isVisible) {
      setShowAnimation(true);
      const timer = setTimeout(() => {
        setShowAnimation(false);
        onComplete?.();
      }, levelUp ? 4000 : 3000);
      
      return () => clearTimeout(timer);
    }
  }, [isVisible, levelUp, onComplete]);

  return (
    <AnimatePresence>
      {showAnimation && (
        <motion.div
          initial={{ opacity: 0, scale: 0.5, y: 50 }}
          animate={{ 
            opacity: 1, 
            scale: 1, 
            y: 0,
            transition: {
              type: "spring",
              duration: 0.8,
              bounce: 0.4
            }
          }}
          exit={{ 
            opacity: 0, 
            scale: 0.8, 
            y: -50,
            transition: { duration: 0.5 }
          }}
          className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50"
          data-testid="xp-notification"
        >
          <Card className="p-6 bg-white dark:bg-gray-800 shadow-2xl border-primary/20 min-w-[300px]">
            <div className="text-center space-y-4">
              {/* Success Icon */}
              <motion.div
                initial={{ scale: 0 }}
                animate={{ 
                  scale: 1,
                  transition: { 
                    delay: 0.2, 
                    type: "spring", 
                    bounce: 0.6 
                  }
                }}
                className="mx-auto w-16 h-16 bg-green-500 rounded-full flex items-center justify-center"
              >
                <CheckCircle className="h-8 w-8 text-white" />
              </motion.div>

              {/* Correct Answer Text */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ 
                  opacity: 1, 
                  y: 0,
                  transition: { delay: 0.4 }
                }}
              >
                <h3 className="text-xl font-bold text-green-600">Correct!</h3>
                <p className="text-muted-foreground">Great job on that question!</p>
              </motion.div>

              {/* XP Gained */}
              <motion.div
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ 
                  opacity: 1, 
                  scale: 1,
                  transition: { 
                    delay: 0.6,
                    type: "spring",
                    bounce: 0.5
                  }
                }}
                className="space-y-2"
              >
                <Badge className="bg-yellow-500 text-white text-lg px-4 py-2" data-testid="xp-gained-badge">
                  <Trophy className="h-5 w-5 mr-2" />
                  +{xpGained} XP
                </Badge>

                {/* Level Up Animation */}
                {levelUp && newLevel && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ 
                      opacity: 1, 
                      y: 0,
                      transition: { delay: 1.0 }
                    }}
                    className="space-y-2"
                  >
                    <motion.div
                      animate={{
                        scale: [1, 1.1, 1],
                        rotate: [0, 5, -5, 0]
                      }}
                      transition={{
                        duration: 1,
                        repeat: 2,
                        delay: 1.2
                      }}
                      className="text-2xl"
                    >
                      🎉
                    </motion.div>
                    <Badge className="bg-purple-500 text-white text-lg px-4 py-2" data-testid="level-up-badge">
                      <Star className="h-5 w-5 mr-2" />
                      Level {newLevel}!
                    </Badge>
                    <p className="text-sm font-medium text-purple-600 dark:text-purple-400">
                      You leveled up!
                    </p>
                  </motion.div>
                )}
              </motion.div>

              {/* Floating XP Particles */}
              <div className="absolute inset-0 pointer-events-none">
                {Array.from({ length: 6 }).map((_, i) => (
                  <motion.div
                    key={i}
                    initial={{ 
                      opacity: 0, 
                      scale: 0,
                      x: 0,
                      y: 0
                    }}
                    animate={{
                      opacity: [0, 1, 0],
                      scale: [0, 1, 0.5],
                      x: (Math.random() - 0.5) * 200,
                      y: (Math.random() - 0.5) * 200,
                    }}
                    transition={{
                      duration: 2,
                      delay: 0.8 + i * 0.1,
                      ease: "easeOut"
                    }}
                    className="absolute top-1/2 left-1/2 text-yellow-400"
                  >
                    <Zap className="h-4 w-4" />
                  </motion.div>
                ))}
              </div>
            </div>
          </Card>
        </motion.div>
      )}
    </AnimatePresence>
  );
}