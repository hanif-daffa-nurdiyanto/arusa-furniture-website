import { getObjectStorage } from "@/modules/media/server/storage-config";
import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { MediaError } from "./media-error";
import type { ObjectStorage } from "./storage-types";

const createS3Storage = (): ObjectStorage => {
  const { client, bucket } = getObjectStorage();
  const options = () => ({ abortSignal: AbortSignal.timeout(30_000) });

  return {
    driver: "s3",
    store: async (key, body, contentType) => {
      await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }), options());
    },
    read: async (key) => {
      const object = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }), options());
      if (!object.Body) throw new MediaError("File tidak ditemukan.", 404);
      return object.Body.transformToWebStream();
    },
    remove: async (key) => {
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }), options());
    },
    exists: async (key) => {
      try {
        await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }), options());
        return true;
      } catch (error) {
        if (error && typeof error === "object" && "$metadata" in error && (error.$metadata as { httpStatusCode?: number })?.httpStatusCode === 404) return false;
        throw error;
      }
    },
  };
};

export { createS3Storage };
