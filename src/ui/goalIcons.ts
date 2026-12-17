import { Apple, Droplets, Heart, Leaf, Salad, Scale, Accessibility, Activity, Bandage, Dumbbell, Medal, Shield, Flame, HeartPulse, PersonStanding, Stethoscope, Target, TrendingUp, Trophy, Zap } from 'lucide-react-native';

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
  Endurance: Activity,
  'Weight maintenance': Scale,
  'Diabetes care': Droplets,
  'Heart health': Heart,
  'Gut health': Salad,
  'Hormonal balance': Leaf,
  'Sports nutrition': Medal,
  'Healthy eating': Apple,
  'Core strength': Shield,
  Posture: Accessibility,
  'Sports performance': Medal,
  'Injury recovery': Bandage,
};
