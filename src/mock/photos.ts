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
