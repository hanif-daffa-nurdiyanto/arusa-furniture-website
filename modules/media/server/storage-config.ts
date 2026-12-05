import "server-only";
import { S3Client } from "@aws-sdk/client-s3";
import { z } from "zod";
import { CmsError } from "@/shared/server/cms-error";

const endpointSchema = z.url().refine((value) => {
  const url = new URL(value);
  return !url.username && !url.password && !url.search && !url.hash && (url.protocol === "https:" || (process.env.NODE_ENV !== "production" && url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname)));
});
const getObjectStorage = () => {
  const region = process.env.S3_REGION || process.env.CMS_S3_REGION;
  const bucket = process.env.S3_BUCKET || process.env.CMS_S3_BUCKET;
  const endpoint = process.env.S3_ENDPOINT || process.env.CMS_S3_ENDPOINT || undefined;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
  const sessionToken = process.env.S3_SESSION_TOKEN || undefined;
  const forcePathStyle = process.env.S3_FORCE_PATH_STYLE ?? process.env.CMS_S3_FORCE_PATH_STYLE ?? (endpoint ? "true" : "false");
  const result = z.object({ region: z.string().trim().min(1), bucket: z.string().trim().min(1), endpoint: endpointSchema.optional(), forcePathStyle: z.enum(["true", "false"]) }).safeParse({ region, bucket, endpoint, forcePathStyle });
  if (!result.success || Boolean(accessKeyId) !== Boolean(secretAccessKey) || (sessionToken && !accessKeyId)) throw new CmsError(503, "Object storage configuration is incomplete or invalid.");
  return {
    bucket: result.data.bucket,
    client: new S3Client({
      region: result.data.region, endpoint: result.data.endpoint, forcePathStyle: result.data.forcePathStyle === "true",
      credentials: accessKeyId && secretAccessKey ? { accessKeyId, secretAccessKey, sessionToken } : undefined,
      // Retain default AWS checksums; third-party endpoints may support only required checksums.
      ...(endpoint ? { requestChecksumCalculation: "WHEN_REQUIRED" as const, responseChecksumValidation: "WHEN_REQUIRED" as const } : {}),
      maxAttempts: 2, requestHandler: { connectionTimeout: 5000, requestTimeout: 60000 },
    }),
  };
};
export { getObjectStorage };
