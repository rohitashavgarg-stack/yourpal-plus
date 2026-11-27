import { Dumbbell, Flame, HeartPulse, PersonStanding, Stethoscope, Target, TrendingUp, Trophy, Zap } from 'lucide-react-native';

// The icon each plan goal wears in a chip, the same ones as the Draft with AI goal step.
export const GOAL_ICON: Record<string, typeof Flame> = {
  'Weight loss': Flame,
  'Muscle gain': Dumbbell,
  'Lean body': Target,
  Strength: Trophy,
  Flexibility: PersonStanding,
  Agility: Zap,
  'General fitness': HeartPulse,
  'Weight gain': TrendingUp,
  'Disease management': Stethoscope,
};
