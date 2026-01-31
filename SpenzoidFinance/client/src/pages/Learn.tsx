import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Flame, Star, Trophy, Play, BookOpen, Loader2 } from "lucide-react";
import Quiz from "@/components/Quiz";
import XPTracker, { calculateLevel } from "@/components/XPTracker";
import type { LearningModule, UserProgress, User, UserBadge, Badge as BadgeType } from "@shared/schema";

interface ModuleWithProgress extends LearningModule {
  progress?: number;
}

export default function Learn() {
  const [quizOpen, setQuizOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>();

  // Fetch user data
  const { data: user, isLoading: userLoading, error: userError } = useQuery<User>({
    queryKey: ['/api/auth/user']
  });

  // Fetch learning modules
  const { data: modules = [], isLoading: modulesLoading, error: modulesError } = useQuery<LearningModule[]>({
    queryKey: ['/api/learning/modules']
  });

  // Fetch user progress
  const { data: userProgress = [], isLoading: progressLoading, error: progressError } = useQuery<(UserProgress & { module: LearningModule })[]>({
    queryKey: ['/api/learning/progress']
  });

  // Fetch user badges
  const { data: userBadges = [], isLoading: badgesLoading, error: badgesError } = useQuery<(UserBadge & { badge: BadgeType })[]>({
    queryKey: ['/api/badges']
  });

  // Fetch leaderboard
  const { data: leaderboardData = [], isLoading: leaderboardLoading, error: leaderboardError } = useQuery<{ user: User; totalPoints: number }[]>({
    queryKey: ['/api/leaderboard']
  });

  // Transform modules with progress - with proper error handling
  const modulesWithProgress: ModuleWithProgress[] = Array.isArray(modules) 
    ? modules.map(module => {
        const progress = Array.isArray(userProgress) 
          ? userProgress.find(p => p.moduleId === module.id) 
          : undefined;
        return {
          ...module,
          progress: progress?.progress || 0
        };
      }) 
    : [];

  // Format leaderboard for display - privacy-safe (no email exposure)
  const leaderboard = Array.isArray(leaderboardData) 
    ? leaderboardData.map((entry, index) => ({
        name: entry.user.firstName && entry.user.lastName 
          ? `${entry.user.firstName} ${entry.user.lastName}`
          : `User ${index + 1}`, // Privacy-safe fallback instead of email
        points: entry.totalPoints || 0,
        isCurrentUser: entry.user.id === user?.id
      }))
    : [];

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "Beginner":
        return "bg-primary";
      case "Intermediate":
        return "bg-accent";
      case "Advanced":
        return "bg-secondary-foreground";
      default:
        return "bg-primary";
    }
  };

  return (
    <div className="p-8">
      <div className="max-w-6xl mx-auto">
        {/* XP Tracker */}
        {user && !userLoading && (
          <div className="mb-6">
            <XPTracker
              currentXP={user.xpPoints || 0}
              level={calculateLevel(user.xpPoints || 0).level}
              xpToNextLevel={calculateLevel(user.xpPoints || 0).xpToNextLevel}
              totalXPForNextLevel={calculateLevel(user.xpPoints || 0).totalXPForNextLevel}
            />
          </div>
        )}
        
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold" data-testid="learn-title">Learn & Grow</h1>
          
          {/* Gamification Stats */}
          <div className="flex items-center space-x-6">
            {userLoading ? (
              <div className="flex items-center space-x-6">
                <Skeleton className="w-24 h-6" />
                <Skeleton className="w-24 h-6" />
                <Skeleton className="w-24 h-6" />
                <Skeleton className="w-24 h-6" />
              </div>
            ) : (
              <>
                <div className="flex items-center space-x-2" data-testid="user-streak">
                  <Flame className="text-orange-500" size={20} />
                  <span className="font-semibold">{user?.streak || 0} Day Streak</span>
                </div>
                <div className="flex items-center space-x-2" data-testid="user-points">
                  <Star className="text-blue-500" size={20} />
                  <span className="font-semibold">{user?.points || 0} Points</span>
                </div>
                <div className="flex items-center space-x-2" data-testid="user-xp">
                  <Trophy className="text-yellow-500" size={20} />
                  <span className="font-semibold">{user?.xpPoints || 0} XP</span>
                </div>
                <div className="flex items-center space-x-2" data-testid="user-badges">
                  <Trophy className="text-purple-500" size={20} />
                  <span className="font-semibold">{userBadges.length} Badges</span>
                </div>
              </>
            )}
          </div>
        </div>
        
        {/* Learning Modules Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {modulesLoading ? (
            Array.from({ length: 6 }).map((_, index) => (
              <Card key={index} className="p-6">
                <Skeleton className="h-6 w-3/4 mb-4" />
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-2/3 mb-4" />
                <Skeleton className="h-2 w-full mb-4" />
                <div className="flex justify-between">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-4 w-1/4" />
                </div>
              </Card>
            ))
          ) : (
            modulesWithProgress.map((module) => (
              <Card 
                key={module.id} 
                className="hover:shadow-lg transition-shadow" 
                data-testid={`learning-module-${module.id}`}
              >
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold">{module.title}</h3>
                    <Badge className={`text-xs px-2 py-1 ${getDifficultyColor(module.difficulty)} text-white`}>
                      {module.difficulty}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">{module.description}</p>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Progress</span>
                      <span>{module.progress || 0}%</span>
                    </div>
                    <Progress value={module.progress || 0} className="h-2" />
                  </div>
                  <div className="flex justify-between items-center mt-4 mb-4">
                    <span className="text-sm text-muted-foreground">{module.lessonsCount} lessons</span>
                    <div className="flex items-center space-x-1">
                      <Star className="text-yellow-500" size={12} />
                      <span className="text-sm">+{module.pointsReward} points</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="flex-1"
                      onClick={() => {
                        // Map module titles to quiz categories
                        const category = module.title.toLowerCase().includes('budget') ? 'budgeting' : 
                                        module.title.toLowerCase().includes('invest') ? 'investing' : 
                                        module.title.toLowerCase().includes('debt') ? 'budgeting' :
                                        module.title.toLowerCase().includes('emergency') ? 'saving' :
                                        module.title.toLowerCase().includes('retirement') ? 'investing' :
                                        module.title.toLowerCase().includes('tax') ? 'budgeting' : 'saving';
                        setSelectedCategory(category);
                        setQuizOpen(true);
                      }}
                      data-testid={`quiz-button-${module.id}`}
                    >
                      <Play className="h-4 w-4 mr-1" />
                      Quiz
                    </Button>
                    <Button size="sm" className="flex-1" data-testid={`learn-button-${module.id}`}>
                      <BookOpen className="h-4 w-4 mr-1" />
                      Learn
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
        
        {/* Leaderboard and Badges */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Leaderboard */}
          <Card data-testid="leaderboard-card">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-4">Leaderboard</h3>
              {leaderboardLoading ? (
                <div className="space-y-4">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <Skeleton className="w-6 h-6 rounded-full" />
                        <Skeleton className="w-24 h-4" />
                      </div>
                      <Skeleton className="w-12 h-4" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {leaderboard.slice(0, 10).map((entry, index) => (
                    <div 
                      key={entry.name} 
                      className={`flex items-center justify-between p-2 rounded-lg transition-colors ${
                        entry.isCurrentUser ? 'bg-primary/10 border border-primary/20' : ''
                      }`}
                      data-testid={`leaderboard-position-${index + 1}`}
                    >
                      <div className="flex items-center space-x-3">
                        <span 
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold text-white ${
                            index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-gray-400' : index === 2 ? 'bg-amber-600' : 'bg-gray-500'
                          }`}
                        >
                          {index + 1}
                        </span>
                        <span className={`font-medium ${
                          entry.isCurrentUser ? 'text-primary font-semibold' : ''
                        }`}>
                          {entry.isCurrentUser ? 'You' : entry.name}
                        </span>
                      </div>
                      <span className="text-sm text-muted-foreground">{entry.points} pts</span>
                    </div>
                  ))}
                  {leaderboard.length === 0 && (
                    <p className="text-center text-muted-foreground py-4">No leaderboard data available</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
          
          {/* Badges */}
          <Card data-testid="badges-card">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-4">Your Badges</h3>
              {badgesLoading ? (
                <div className="grid grid-cols-3 gap-4">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <div key={index} className="text-center">
                      <Skeleton className="w-12 h-12 rounded-full mx-auto mb-2" />
                      <Skeleton className="w-16 h-3 mx-auto" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-4">
                  {userBadges.slice(0, 6).map((userBadge) => (
                    <div key={userBadge.id} className="text-center" data-testid={`badge-${userBadge.id}`}>
                      <div className="w-12 h-12 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full flex items-center justify-center mx-auto mb-2 shadow-lg">
                        <Trophy className="text-white" size={20} />
                      </div>
                      <p className="text-xs font-medium text-center">{userBadge.badge.name}</p>
                    </div>
                  ))}
                  
                  {/* Show placeholder badges if user has less than 6 */}
                  {Array.from({ length: Math.max(0, 6 - userBadges.length) }).map((_, index) => (
                    <div key={`placeholder-${index}`} className="text-center opacity-30">
                      <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-2">
                        <Trophy className="text-muted-foreground" size={20} />
                      </div>
                      <p className="text-xs font-medium">Earn More</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
        
        {/* Quiz Component */}
        <Quiz 
          isOpen={quizOpen} 
          onClose={() => setQuizOpen(false)} 
          category={selectedCategory}
        />
      </div>
    </div>
  );
}
