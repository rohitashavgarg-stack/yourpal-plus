import type { ImageSourcePropType } from 'react-native';

// Member photos by name (stand-in portraits for the mock data). A photo that fails to load falls back to initials.
export const photos: Record<string, ImageSourcePropType> = {
  'Aarav Mehta': require('../../assets/person-1.jpg'),
  'Diya Nair': { uri: 'https://randomuser.me/api/portraits/women/44.jpg' },
  'Kabir Shah': { uri: 'https://randomuser.me/api/portraits/men/45.jpg' },
  'Isha Rao': { uri: 'https://randomuser.me/api/portraits/women/68.jpg' },
  'Vikram Joshi': { uri: 'https://randomuser.me/api/portraits/men/12.jpg' },
  'Meera Iyer': { uri: 'https://randomuser.me/api/portraits/women/21.jpg' },
  'Rohan Kapoor': { uri: 'https://randomuser.me/api/portraits/men/67.jpg' },
  'Nisha Verma': { uri: 'https://randomuser.me/api/portraits/women/33.jpg' },
  'Rahul Sethi': { uri: 'https://randomuser.me/api/portraits/men/52.jpg' },
  'Ananya Gupta': { uri: 'https://randomuser.me/api/portraits/women/17.jpg' },
  'Karan Malhotra': { uri: 'https://randomuser.me/api/portraits/men/75.jpg' },
  'Sneha Kulkarni': { uri: 'https://randomuser.me/api/portraits/women/55.jpg' },
  'Arjun Reddy': { uri: 'https://randomuser.me/api/portraits/men/22.jpg' },
  'Pooja Bansal': { uri: 'https://randomuser.me/api/portraits/women/90.jpg' },
  'Nikhil Chawla': { uri: 'https://randomuser.me/api/portraits/men/36.jpg' },
  'Tanvi Desai': { uri: 'https://randomuser.me/api/portraits/women/26.jpg' },
  'Mohit Arora': { uri: 'https://randomuser.me/api/portraits/men/60.jpg' },
  'Simran Kaur': { uri: 'https://randomuser.me/api/portraits/women/79.jpg' },
};

// Stand-in transformation photos (workout and physique shots) until members' real progress pictures exist. Men and women get their own sets;
// each member starts at a different place in the set, so the Members list is not the same pair on every card.
const MEN = ['1605296867304-46d5465a13f1', '1581009146145-b5ef050c2e1e', '1507398941214-572c25f4b1dc'];
const WOMEN = ['1594381898411-846e7d193883', '1518611012118-696072aa579a', '1571019614242-c5c5dee9f50b'];
export const sharedPhotos = (name: string, n = 2, female = false): string[] => {
  const set = female ? WOMEN : MEN;
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return Array.from({ length: n }, (_, i) => 'https://images.unsplash.com/photo-' + set[(h + i) % set.length] + '?w=700&h=900&fit=crop');
};
