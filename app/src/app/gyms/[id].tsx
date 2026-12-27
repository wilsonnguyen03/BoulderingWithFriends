import { useLocalSearchParams } from 'expo-router';

import { GradeEditor } from '@/screens/grade-editor';

export default function GradeEditorRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <GradeEditor id={id} />;
}
