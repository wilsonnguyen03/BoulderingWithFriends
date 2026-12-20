import { ME } from '@/data/sample';
import { Profile } from '@/screens/profile';

export default function MyWallRoute() {
  return <Profile personId={ME} />;
}
