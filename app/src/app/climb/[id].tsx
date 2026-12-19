import { useLocalSearchParams } from 'expo-router';

import { ClimbDetail } from '@/screens/climb-detail';

export default function ClimbDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ClimbDetail id={id} />;
}
