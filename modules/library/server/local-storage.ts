import { randomUUID } from "node:crypto";
import { mkdir, open, rename, rm, stat, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { Readable } from "node:stream";
import { MediaError } from "./media-error";
import type { ObjectStorage } from "./storage-types";

const isMissing = (error: unknown) => error instanceof Error && "code" in error && error.code === "ENOENT";

const createLocalStorage = (directory: string): ObjectStorage => {
  const root = resolve(directory);
  const objectPath = (key: string) => {
    if (!key || /[\\\u0000]/.test(key) || key.split("/").some((part) => !part || part === "." || part === "..")) {
      throw new MediaError("Object key tidak valid.");
    }
    const path = resolve(root, key);
    const location = relative(root, path);
    if (!location || location.startsWith("..") || isAbsolute(location)) throw new MediaError("Object key tidak valid.");
    return path;
  };

  return {
    driver: "local",
    store: async (key, body) => {
      const path = objectPath(key);
      await mkdir(dirname(path), { recursive: true, mode: 0o700 });
      const temporary = `${path}.${randomUUID()}.tmp`;
      try {
        await writeFile(temporary, body, { flag: "wx", mode: 0o600 });
        await rename(temporary, path);
      } finally { await rm(temporary, { force: true }); }
    },
    read: async (key) => {
      try {
        const file = await open(objectPath(key), "r");
        return Readable.toWeb(file.createReadStream()) as ReadableStream<Uint8Array>;
      } catch (error) {
        if (isMissing(error)) throw new MediaError("File tidak ditemukan pada penyimpanan lokal.", 404);
        throw error;
      }
    },
    remove: async (key) => { await rm(objectPath(key), { force: true }); },
    exists: async (key) => {
      try { return (await stat(objectPath(key))).isFile(); }
      catch (error) {
        if (isMissing(error)) return false;
        throw error;
      }
    },
  };
};

export { createLocalStorage };
