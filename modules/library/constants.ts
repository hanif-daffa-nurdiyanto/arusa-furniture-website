const MAX_MEDIA_SIZE = 10 * 1024 * 1024;
const MEDIA_PAGE_SIZE = 24;
const MEDIA_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MEDIA_ACCEPT = MEDIA_MIME_TYPES.join(",");

export { MAX_MEDIA_SIZE, MEDIA_PAGE_SIZE, MEDIA_MIME_TYPES, MEDIA_ACCEPT };
