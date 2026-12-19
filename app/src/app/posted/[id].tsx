import { useLocalSearchParams } from 'expo-router';

import { Posted } from '@/screens/posted';

export default function PostedRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Posted id={id} />;
}
