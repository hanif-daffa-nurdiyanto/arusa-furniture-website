import { readFile } from "node:fs/promises";
import { createFile } from "mp4box";

try {
  const bytes = await readFile(process.argv[2]);
  if (bytes.length > 50 * 1024 * 1024) throw new Error("Video too large");
  const file = createFile(false);
  let result;
  file.onError = () => { throw new Error("Invalid video"); };
  file.onReady = (info) => {
    const track = info.videoTracks[0];
    const durationMs = Math.round(info.duration / info.timescale * 1000);
    if (!track?.video || !durationMs || durationMs > 60000 || track.video.width <= 0 || track.video.height <= 0) throw new Error("Invalid video metadata");
    result = { width: track.video.width, height: track.video.height, durationMs };
  };
  const input = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  input.fileStart = 0;
  file.appendBuffer(input); file.flush();
  if (!result) throw new Error("Missing video metadata");
  process.stdout.write(JSON.stringify(result));
} catch { process.stderr.write("Video metadata could not be verified."); process.exitCode = 1; }
