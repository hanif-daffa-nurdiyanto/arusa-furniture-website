import type { MediaFilters, MediaItem, MediaList } from "../types";

class MediaRequestError extends Error {
  constructor(message: string, public status = 500) { super(message); }
}

const parseMediaResponse = async <T>(response: Response): Promise<T> => {
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new MediaRequestError(data?.error || "Permintaan media gagal.", response.status);
  }
  if (response.status === 204) return undefined as T;
  return response.json();
};

const fetchMedia = ({ search, page, readyOnly }: MediaFilters, signal: AbortSignal): Promise<MediaList> => {
  const params = new URLSearchParams({ search, page: String(page), ready: String(!!readyOnly) });
  return fetch(`/api/library-media?${params}`, { signal, cache: "no-store" }).then(parseMediaResponse<MediaList>);
};

const saveMediaAlt = (id: string, alt: string): Promise<MediaItem> => fetch(`/api/library-media/${id}`, {
  method: "PATCH", headers: { "Content-Type": "application/json", "X-CMS-Request": "1" }, body: JSON.stringify({ alt }),
}).then(parseMediaResponse<MediaItem>);

const removeMedia = (id: string): Promise<void> => fetch(`/api/library-media/${id}`, {
  method: "DELETE", headers: { "X-CMS-Request": "1" },
}).then(parseMediaResponse<void>);

const sendMedia = (file: File, onProgress: (progress: number) => void): Promise<MediaItem> => new Promise((resolve, reject) => {
  const request = new XMLHttpRequest();
  request.open("POST", "/api/library-media");
  request.setRequestHeader("X-CMS-Request", "1");
  request.timeout = 120_000;
  request.responseType = "json";
  request.upload.onprogress = (event) => {
    if (event.lengthComputable) onProgress(Math.min(99, Math.round(event.loaded / event.total * 100)));
  };
  request.onload = () => {
    if (request.status >= 200 && request.status < 300) {
      onProgress(100);
      resolve(request.response);
      return;
    }
    reject(new MediaRequestError(request.response?.error || "Upload gagal.", request.status));
  };
  request.onerror = () => reject(new MediaRequestError("Koneksi terputus saat upload."));
  request.ontimeout = () => reject(new MediaRequestError("Waktu upload habis. Periksa daftar media sebelum mencoba kembali."));
  request.onabort = () => reject(new MediaRequestError("Upload dibatalkan."));
  const form = new FormData();
  form.append("file", file);
  request.send(form);
});

export { MediaRequestError, fetchMedia, saveMediaAlt, removeMedia, sendMedia };
