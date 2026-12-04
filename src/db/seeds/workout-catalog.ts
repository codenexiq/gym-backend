/*
 * Demo workout content: the exercise library and the gym-wide workout plans.
 * Used only by the development seed (demo.seed.ts).
 */
import type { muscleGroups } from '../schema/exercises/index.js';
import type { workoutCategories } from '../schema/workout-plans/index.js';

type MuscleGroup = (typeof muscleGroups)[number];
type Category = (typeof workoutCategories)[number];
type Level = 'beginner' | 'intermediate' | 'advanced';

// Free-to-use photos (Unsplash). In production, host your own images and store those URLs instead.
export const photo = (id: string) => `https://images.unsplash.com/${id}?w=900&q=80&auto=format&fit=crop`;

const LIFT_A = 'photo-1517836357463-d25dfeac3438';
const LIFT_B = 'photo-1581009146145-b5ef050c2e1e';
const LIFT_C = 'photo-1599058917212-d750089bc07e';
const LIFT_D = 'photo-1571019613454-1cb2f99b2d8b';
const WEIGHTS = 'photo-1534438327276-14e5300c3a48';
const GYM = 'photo-1549060279-7e168fcee0c2';
const HIIT = 'photo-1518611012118-696072aa579a';
const RUN = 'photo-1476480862126-209bfaa8edc8';
const YOGA = 'photo-1544367567-0f2fcb009e0b';

type ExerciseEntry = {
  name: string;
  muscleGroup: MuscleGroup;
  /** Other muscles worked, comma-separated. */
  secondary: string;
  equipment: string;
  /** Planned load when used in a plan; null for bodyweight moves. */
  kg: number | null;
  steps: [string, string, string];
  tip: string;
  image: string;
};

export const exerciseCatalog: ExerciseEntry[] = [
  {
    name: 'Bench Press', muscleGroup: 'chest', secondary: 'shoulders,triceps', equipment: 'Barbell', kg: 60, image: LIFT_B,
    steps: ['Lie flat with your eyes under the bar and your feet planted.', 'Lower the bar to mid-chest with elbows about 45° from your body.', 'Press up until your arms are straight, then repeat.'],
    tip: 'Keep your shoulder blades pinched together on the bench.',
  },
  {
    name: 'Overhead Press', muscleGroup: 'shoulders', secondary: 'triceps,core', equipment: 'Barbell', kg: 40, image: LIFT_A,
    steps: ['Stand tall with feet hip-width, bar at collarbone.', 'Brace your core and press straight overhead.', 'Lower slowly to the start over 2 seconds.'],
    tip: 'Keep ribs down — avoid arching the lower back.',
  },
  {
    name: 'Incline Dumbbell Press', muscleGroup: 'chest', secondary: 'shoulders,triceps', equipment: 'Dumbbells', kg: 22, image: WEIGHTS,
    steps: ['Set the bench to a 30° incline and hold a dumbbell in each hand at chest height.', 'Press the weights up and slightly together.', 'Lower under control until you feel a stretch in your chest.'],
    tip: 'Do not let the dumbbells drift behind your shoulders.',
  },
  {
    name: 'Pull-ups', muscleGroup: 'back', secondary: 'biceps,core', equipment: 'Bar', kg: null, image: LIFT_C,
    steps: ['Hang from the bar with hands just outside shoulder width.', 'Pull your chest toward the bar by driving your elbows down.', 'Lower slowly until your arms are fully straight.'],
    tip: 'Avoid swinging. Use a band if you cannot finish the reps.',
  },
  {
    name: 'Barbell Row', muscleGroup: 'back', secondary: 'biceps,hamstrings', equipment: 'Barbell', kg: 50, image: LIFT_D,
    steps: ['Hinge at the hips with a flat back, bar hanging below your knees.', 'Pull the bar to your lower ribs, squeezing your shoulder blades.', 'Lower with control without rounding your back.'],
    tip: 'Keep your neck in line with your spine.',
  },
  {
    name: 'Lateral Raise', muscleGroup: 'shoulders', secondary: 'core', equipment: 'Dumbbells', kg: 8, image: WEIGHTS,
    steps: ['Stand holding light dumbbells at your sides.', 'Raise your arms out to shoulder height with a slight elbow bend.', 'Lower slowly without swinging.'],
    tip: 'Lead with your elbows, not your hands.',
  },
  {
    name: 'Bicep Curl', muscleGroup: 'biceps', secondary: 'forearms', equipment: 'Dumbbells', kg: 12, image: WEIGHTS,
    steps: ['Stand with a dumbbell in each hand, palms facing forward.', 'Curl the weights up without moving your elbows.', 'Lower slowly to a full stretch.'],
    tip: 'Keep your elbows pinned to your sides.',
  },
  {
    name: 'Tricep Pushdown', muscleGroup: 'triceps', secondary: '', equipment: 'Cable', kg: 25, image: LIFT_B,
    steps: ['Stand facing the cable with your elbows tucked at your sides.', 'Press the handle down until your arms are straight.', 'Let it rise slowly until your forearms are parallel to the floor.'],
    tip: 'Keep your upper arms still throughout.',
  },
  {
    name: 'Back Squat', muscleGroup: 'quadriceps', secondary: 'glutes,core', equipment: 'Barbell', kg: 80, image: LIFT_D,
    steps: ['Rest the bar on your upper back with feet shoulder-width apart.', 'Sit down and back until your thighs are parallel to the floor.', 'Drive through your whole foot to stand up.'],
    tip: 'Keep your knees tracking over your toes.',
  },
  {
    name: 'Romanian Deadlift', muscleGroup: 'hamstrings', secondary: 'glutes,back', equipment: 'Barbell', kg: 70, image: LIFT_A,
    steps: ['Hold the bar at your thighs with soft knees.', 'Push your hips back, sliding the bar down your legs.', 'Squeeze your glutes to stand tall again.'],
    tip: 'Keep the bar close to you and your back flat.',
  },
  {
    name: 'Walking Lunges', muscleGroup: 'glutes', secondary: 'quadriceps,hamstrings', equipment: 'Dumbbells', kg: 14, image: LIFT_C,
    steps: ['Hold dumbbells at your sides and step forward.', 'Lower until both knees are bent about 90°.', 'Push through your front foot and step into the next lunge.'],
    tip: 'Keep your torso upright.',
  },
  {
    name: 'Standing Calf Raise', muscleGroup: 'calves', secondary: '', equipment: 'Machine', kg: 60, image: LIFT_B,
    steps: ['Place the balls of your feet on the platform.', 'Rise as high as you can onto your toes.', 'Pause, then lower until you feel a deep stretch.'],
    tip: 'Move slowly with no bouncing.',
  },
  {
    name: 'Burpees', muscleGroup: 'full_body', secondary: 'chest,quadriceps', equipment: 'Bodyweight', kg: null, image: HIIT,
    steps: ['From standing, drop your hands to the floor and jump your feet back.', 'Lower your chest to the floor, then push back up.', 'Jump your feet in and leap up with your arms overhead.'],
    tip: 'Land softly and keep your core tight.',
  },
  {
    name: 'Jump Rope', muscleGroup: 'cardio', secondary: 'calves', equipment: 'Rope', kg: null, image: HIIT,
    steps: ['Hold the handles at hip height with your elbows close.', 'Turn the rope with your wrists and hop lightly.', 'Stay on the balls of your feet and keep a steady rhythm.'],
    tip: 'Jump just high enough to clear the rope.',
  },
  {
    name: 'Mountain Climbers', muscleGroup: 'core', secondary: 'shoulders,quadriceps', equipment: 'Bodyweight', kg: null, image: GYM,
    steps: ['Start in a high plank with your hands under your shoulders.', 'Drive one knee toward your chest, then switch quickly.', 'Keep your hips low and move at a steady pace.'],
    tip: 'Do not let your hips pike upward.',
  },
  {
    name: 'Hip Mobility Flow', muscleGroup: 'full_body', secondary: 'glutes', equipment: 'Mat', kg: null, image: YOGA,
    steps: ['Start on all fours with a neutral spine.', 'Circle one knee out and around in a slow, large arc.', 'Repeat on both sides, breathing evenly.'],
    tip: 'Move only as far as feels comfortable.',
  },
  {
    name: 'Cat-Cow Stretch', muscleGroup: 'back', secondary: 'core', equipment: 'Mat', kg: null, image: YOGA,
    steps: ['Start on hands and knees, wrists under shoulders.', 'Inhale, drop your belly and lift your chest and tailbone.', 'Exhale and round your spine toward the ceiling.'],
    tip: 'Let your breath set the pace.',
  },
  {
    name: 'Plank Hold', muscleGroup: 'core', secondary: 'shoulders,glutes', equipment: 'Mat', kg: null, image: GYM,
    steps: ['Place your forearms on the floor with elbows under shoulders.', 'Straighten your body from head to heels.', 'Hold, breathing steadily, without letting your hips sag.'],
    tip: 'Squeeze your glutes to protect your lower back.',
  },
  {
    name: 'Russian Twist', muscleGroup: 'core', secondary: 'shoulders', equipment: 'Weight plate', kg: 8, image: GYM,
    steps: ['Sit with your knees bent and lean back slightly.', 'Rotate your torso to tap the weight beside each hip.', 'Keep your chest lifted and move with control.'],
    tip: 'Twist from your ribs, not just your arms.',
  },
  {
    name: 'Hanging Knee Raise', muscleGroup: 'core', secondary: 'forearms', equipment: 'Bar', kg: null, image: LIFT_C,
    steps: ['Hang from a bar with your arms straight.', 'Lift your knees toward your chest without swinging.', 'Lower slowly to a full hang.'],
    tip: 'Tilt your pelvis up at the top.',
  },
  {
    name: 'Push-ups', muscleGroup: 'chest', secondary: 'shoulders,triceps,core', equipment: 'Bodyweight', kg: null, image: LIFT_A,
    steps: ['Place your hands slightly wider than your shoulders in a plank.', 'Lower your chest to just above the floor.', 'Press back up, keeping your body in one straight line.'],
    tip: 'Keep your elbows at about 45° to your body.',
  },
  {
    name: 'Face Pull', muscleGroup: 'shoulders', secondary: 'back', equipment: 'Cable', kg: 20, image: LIFT_B,
    steps: ['Set the cable at face height with a rope attachment.', 'Pull the rope toward your face with your elbows high and wide.', 'Squeeze your shoulder blades, then return slowly.'],
    tip: 'Keep your wrists straight.',
  },
  {
    name: 'Sun Salutation', muscleGroup: 'full_body', secondary: 'shoulders,hamstrings', equipment: 'Mat', kg: null, image: YOGA,
    steps: ['Stand tall, then reach your arms overhead.', 'Fold forward, step back to plank, and lower down.', 'Flow through upward dog to downward dog, then return to standing.'],
    tip: 'Link each movement to one breath.',
  },
  {
    name: 'Warrior Pose', muscleGroup: 'quadriceps', secondary: 'glutes,shoulders', equipment: 'Mat', kg: null, image: YOGA,
    steps: ['Step one foot back and bend your front knee over your ankle.', 'Turn your back foot slightly out and raise your arms.', 'Hold the pose, then switch sides.'],
    tip: 'Keep your front knee stacked over your ankle.',
  },
  {
    name: 'Downward Dog', muscleGroup: 'hamstrings', secondary: 'shoulders,calves', equipment: 'Mat', kg: null, image: YOGA,
    steps: ['From all fours, lift your hips up and back.', 'Press your hands down and lengthen your spine.', 'Gently pedal your feet to stretch your calves.'],
    tip: 'Bend your knees if your hamstrings feel tight.',
  },
];

type Move = { name: string; sets: number; reps: number };
const move = (name: string, sets: number, reps: number): Move => ({ name, sets, reps });

type PlanEntry = {
  name: string;
  description: string;
  category: Category;
  level: Level;
  minutes: number;
  calories: number;
  image: string;
  moves: Move[];
};

export const planCatalog: PlanEntry[] = [
  {
    name: 'Upper Body Power', category: 'strength', level: 'intermediate', minutes: 45, calories: 420, image: WEIGHTS,
    description: 'Push, press and pull your way to a stronger chest, shoulders and back with controlled tempo sets.',
    moves: [move('Bench Press', 4, 10), move('Overhead Press', 3, 12), move('Incline Dumbbell Press', 3, 10), move('Pull-ups', 3, 8), move('Barbell Row', 4, 10), move('Lateral Raise', 3, 12), move('Bicep Curl', 3, 12), move('Tricep Pushdown', 3, 12)],
  },
  {
    name: 'Leg Day Strength', category: 'strength', level: 'advanced', minutes: 60, calories: 480, image: LIFT_D,
    description: 'Build strong quads, hamstrings, glutes and calves.',
    moves: [move('Back Squat', 4, 8), move('Romanian Deadlift', 4, 8), move('Walking Lunges', 3, 12), move('Standing Calf Raise', 4, 15)],
  },
  {
    name: 'Core Crusher', category: 'strength', level: 'intermediate', minutes: 20, calories: 180, image: LIFT_C,
    description: 'A short, sharp session for a strong and stable core.',
    moves: [move('Russian Twist', 3, 20), move('Hanging Knee Raise', 3, 12), move('Mountain Climbers', 3, 30)],
  },
  {
    name: 'Full Body Burn', category: 'strength', level: 'beginner', minutes: 35, calories: 350, image: LIFT_A,
    description: 'A balanced session that trains every major muscle group.',
    moves: [move('Back Squat', 3, 10), move('Push-ups', 3, 12), move('Barbell Row', 3, 10), move('Overhead Press', 3, 10), move('Mountain Climbers', 3, 20)],
  },
  {
    name: 'Push & Pull', category: 'strength', level: 'intermediate', minutes: 40, calories: 380, image: LIFT_B,
    description: 'Alternate pushing and pulling moves to train your upper body evenly.',
    moves: [move('Bench Press', 4, 8), move('Pull-ups', 4, 8), move('Overhead Press', 3, 10), move('Barbell Row', 3, 10), move('Face Pull', 3, 15), move('Bicep Curl', 3, 12)],
  },
  {
    name: 'HIIT Cardio Blast', category: 'hiit', level: 'intermediate', minutes: 25, calories: 300, image: HIIT,
    description: 'Short, hard intervals to spike your heart rate and burn calories.',
    moves: [move('Burpees', 4, 12), move('Jump Rope', 4, 50), move('Mountain Climbers', 4, 30), move('Walking Lunges', 3, 16)],
  },
  {
    name: 'Cardio Endurance', category: 'cardio', level: 'intermediate', minutes: 35, calories: 330, image: RUN,
    description: 'Build stamina with steady, rhythmic work.',
    moves: [move('Jump Rope', 4, 100), move('Mountain Climbers', 3, 40), move('Burpees', 3, 10), move('Walking Lunges', 3, 20)],
  },
  {
    name: 'Low-Impact Cardio', category: 'cardio', level: 'beginner', minutes: 30, calories: 250, image: GYM,
    description: 'Get your heart rate up without stressing your joints.',
    moves: [move('Jump Rope', 3, 60), move('Walking Lunges', 3, 12), move('Mountain Climbers', 3, 20)],
  },
  {
    name: 'Morning Mobility', category: 'mobility', level: 'beginner', minutes: 20, calories: 90, image: YOGA,
    description: 'Gentle stretching to loosen up and start the day.',
    moves: [move('Cat-Cow Stretch', 2, 10), move('Hip Mobility Flow', 2, 10), move('Downward Dog', 2, 8)],
  },
  {
    name: 'Sunrise Yoga Flow', category: 'yoga', level: 'beginner', minutes: 30, calories: 140, image: YOGA,
    description: 'A calm flow that builds flexibility, balance and focus.',
    moves: [move('Sun Salutation', 3, 5), move('Warrior Pose', 2, 6), move('Downward Dog', 2, 8), move('Cat-Cow Stretch', 2, 10)],
  },
];
