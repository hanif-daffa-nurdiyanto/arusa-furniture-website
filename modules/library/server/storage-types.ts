type ObjectStorage = {
  driver: "local" | "s3";
  store: (key: string, body: Buffer, contentType: string) => Promise<void>;
  read: (key: string) => Promise<ReadableStream<Uint8Array>>;
  remove: (key: string) => Promise<void>;
  exists: (key: string) => Promise<boolean>;
};

export type { ObjectStorage };
