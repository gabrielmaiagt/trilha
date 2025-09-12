export type Category = {
  id: string;
  name: string;
  icon?: React.ComponentType<{ className?: string }>;
};

export type Mold = {
  id: string;
  title: string;
  categoryId: string;
  difficulty: 1 | 2 | 3;
  timeMin: number;
  tags: string[];
  previewUrl: string;
  fileUrl: string;
};

export type BonusItem = {
  id: string;
  title: string;
  description: string;
  url: string;
  type: 'pdf' | 'link' | 'video';
};
