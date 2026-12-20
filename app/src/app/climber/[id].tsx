import { useLocalSearchParams } from 'expo-router';

import { Profile } from '@/screens/profile';

export default function ClimberRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Profile personId={id} />;
}
