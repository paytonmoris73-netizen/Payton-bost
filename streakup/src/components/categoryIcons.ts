import { BookOpen, Crosshair, Footprints, HeartHandshake, House, Inbox, Palette } from 'lucide-react-native';
import type { CategoryId } from '@/domain/types';

export const CATEGORY_ICONS: Record<CategoryId, typeof BookOpen> = {
  learn: BookOpen,
  create: Palette,
  focus: Crosshair,
  organization: Inbox,
  movement: Footprints,
  kindness: HeartHandshake,
  everyday: House,
};
