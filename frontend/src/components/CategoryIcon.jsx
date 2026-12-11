import { BookOpen, GraduationCap, Laptop, PenLine, Shirt, Watch } from 'lucide-react';

const ICONS = {
  Books: BookOpen,
  Electronics: Laptop,
  Stationery: PenLine,
  Clothing: Shirt,
  Accessories: Watch,
  'College Essentials': GraduationCap,
};

const CategoryIcon = ({ category, size = 22, ...props }) => {
  const Icon = ICONS[category] || GraduationCap;
  return <Icon size={size} {...props} />;
};

export default CategoryIcon;
