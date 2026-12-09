"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { MediaFilters, MediaItem, MediaList } from "../types";
import { fetchMedia, MediaRequestError, removeMedia, saveMediaAlt, sendMedia } from "../lib/media-api";

const mediaKeys = { all: ["media"] as const, list: (filters: MediaFilters) => ["media", "list", filters] as const };

const useMedia = (filters: MediaFilters) => useQuery({
  queryKey: mediaKeys.list(filters),
  queryFn: ({ signal }) => fetchMedia(filters, signal),
  placeholderData: keepPreviousData,
  retry: (attempt, error) => !(error instanceof MediaRequestError && error.status < 500) && attempt < 1,
});

const useMediaUpload = () => {
  const client = useQueryClient();
  const [progress, setProgress] = useState(0);
  const mutation = useMutation({
    mutationFn: (file: File) => { setProgress(0); return sendMedia(file, setProgress); },
    onSettled: () => Promise.all([client.invalidateQueries({ queryKey: mediaKeys.all }), client.invalidateQueries({ queryKey: ["cms", "counts"] })]),
  });
  return { ...mutation, progress };
};

const useMediaAlt = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, alt }: { id: string; alt: string }) => saveMediaAlt(id, alt),
    onMutate: async ({ id, alt }) => {
      await client.cancelQueries({ queryKey: mediaKeys.all });
      const snapshot = client.getQueriesData<MediaList>({ queryKey: mediaKeys.all });
      client.setQueriesData<MediaList>({ queryKey: mediaKeys.all }, (previous) => previous && ({
        ...previous, items: previous.items.map((item) => item.id === id ? { ...item, alt } : item),
      }));
      return { snapshot };
    },
    onError: (_error, { id }, context) => context?.snapshot.forEach(([key, data]) => {
      const original = data?.items.find((item) => item.id === id);
      if (!original) return;
      client.setQueryData<MediaList>(key, (current) => current && ({
        ...current, items: current.items.map((item) => item.id === id ? { ...item, alt: original.alt } : item),
      }));
    }),
    onSuccess: (saved: MediaItem) => client.setQueriesData<MediaList>({ queryKey: mediaKeys.all }, (previous) => previous && ({
      ...previous, items: previous.items.map((item) => item.id === saved.id ? saved : item),
    })),
    onSettled: () => Promise.all([client.invalidateQueries({ queryKey: mediaKeys.all }), client.invalidateQueries({ queryKey: ["cms", "counts"] })]),
  });
};

const useMediaDelete = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: removeMedia,
    onSettled: () => Promise.all([client.invalidateQueries({ queryKey: mediaKeys.all }), client.invalidateQueries({ queryKey: ["cms", "counts"] })]),
  });
};

export { useMedia, useMediaUpload, useMediaAlt, useMediaDelete };
