// The form clips we have (silent, about 6 seconds, looping), by exercise name. Each has a still frame that shows until it plays.
type Clip = { video: number; thumb: number };
const CLIPS: Record<string, Clip> = {
  'Barbell Bench Press': { video: require('../../assets/exercises/bench-press.mp4'), thumb: require('../../assets/exercises/thumbs/bench-press.jpg') },
  'Barbell Front Squat': { video: require('../../assets/exercises/front-squat.mp4'), thumb: require('../../assets/exercises/thumbs/front-squat.jpg') },
  Crunch: { video: require('../../assets/exercises/crunch.mp4'), thumb: require('../../assets/exercises/thumbs/crunch.jpg') },
  'Leg Raise': { video: require('../../assets/exercises/leg-raise-crunch.mp4'), thumb: require('../../assets/exercises/thumbs/leg-raise-crunch.jpg') },
  'Back Extension': { video: require('../../assets/exercises/back-extension.mp4'), thumb: require('../../assets/exercises/thumbs/back-extension.jpg') },
  'Bench Dip': { video: require('../../assets/exercises/triceps-dip.mp4'), thumb: require('../../assets/exercises/thumbs/triceps-dip.jpg') },
};

export const clipFor = (name: string): Clip | undefined => CLIPS[name.trim()];
