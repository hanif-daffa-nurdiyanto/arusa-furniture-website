// Server/CLI implementation. App code imports the server-only storage facade.
import { resolve } from "node:path";
import { createLocalStorage } from "./local-storage";
import { MediaError } from "./media-error";
import { createS3Storage } from "./s3-storage";
import type { ObjectStorage } from "./storage-types";

let storage: ObjectStorage | undefined;

const getStorage = () => {
  if (storage) return storage;
  const driver = (process.env.CMS_STORAGE_DRIVER || "LOCAL").trim().toLowerCase();
  if (driver === "local") {
    storage = createLocalStorage(resolve(process.env.CMS_STORAGE_LOCAL_PATH || process.env.CMS_STORAGE_DIR || ".data/cms"));
  } else if (driver === "s3") {
    storage = createS3Storage();
  } else {
    throw new MediaError("CMS_STORAGE_DRIVER harus local atau s3.", 503);
  }
  return storage;
};

const storeObject = (key: string, body: Buffer, contentType: string) => getStorage().store(key, body, contentType);
const readObject = (key: string) => getStorage().read(key);
const removeObject = (key: string) => getStorage().remove(key);
const objectExists = (key: string) => getStorage().exists(key);

export { getStorage, storeObject, readObject, removeObject, objectExists };
