type MediaItem = {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  alt: string;
  status: "UPLOADING" | "READY" | "DELETING" | "FAILED";
  createdAt: string;
  usageCount: number;
};

type MediaList = { items: MediaItem[]; total: number; page: number; pageSize: number };
type MediaFilters = { search: string; page: number; readyOnly?: boolean };

export type { MediaItem, MediaList, MediaFilters };
