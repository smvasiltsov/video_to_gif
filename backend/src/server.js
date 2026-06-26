import cors from "cors";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import multer from "multer";

const app = express();
const port = process.env.PORT || 3000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const storageRoot = path.resolve(__dirname, "../storage");
const uploadDir = path.join(storageRoot, "uploads");
const outputDir = path.join(storageRoot, "outputs");

fs.mkdirSync(uploadDir, { recursive: true });
fs.mkdirSync(outputDir, { recursive: true });

const allowedMimeTypes = new Set([
  "video/mp4",
  "video/quicktime",
  "video/x-matroska",
  "video/webm",
  "video/x-msvideo"
]);

const qualityPresets = {
  low: { fps: 8, scaleFlags: "bicubic" },
  medium: { fps: 12, scaleFlags: "lanczos" },
  high: { fps: 15, scaleFlags: "lanczos" }
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const extension = path.extname(file.originalname) || ".mp4";
    const baseName = path
      .basename(file.originalname, extension)
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .slice(0, 48);
    const safeBaseName = baseName || "upload";
    cb(null, `${Date.now()}-${safeBaseName}${extension}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 100 * 1024 * 1024
  },
  fileFilter: (_req, file, cb) => {
    if (allowedMimeTypes.has(file.mimetype)) {
      cb(null, true);
      return;
    }

    cb(new Error("Unsupported video format."));
  }
});

app.use(cors());
app.use(express.json());
app.use("/outputs", express.static(outputDir));

function validateOptions(body) {
  const preset = String(body.qualityPreset || "medium");
  const width = Number(body.width || 480);
  const requestedFps = body.fps === undefined ? null : Number(body.fps);

  if (!qualityPresets[preset]) {
    return { error: "Invalid quality preset." };
  }

  if (!Number.isFinite(width) || width < 120 || width > 1280) {
    return { error: "Width must be between 120 and 1280." };
  }

  if (
    requestedFps !== null &&
    (!Number.isFinite(requestedFps) || requestedFps < 5 || requestedFps > 20)
  ) {
    return { error: "FPS must be between 5 and 20." };
  }

  return {
    options: {
      qualityPreset: preset,
      width: Math.round(width),
      fps: requestedFps ?? qualityPresets[preset].fps,
      scaleFlags: qualityPresets[preset].scaleFlags
    }
  };
}

function runFfmpeg(inputPath, outputPath, options) {
  const filterGraph = `fps=${options.fps},scale=${options.width}:-1:flags=${options.scaleFlags}:force_original_aspect_ratio=decrease,split[s0][s1];[s0]palettegen=max_colors=128[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3`;

  return new Promise((resolve, reject) => {
    const ffmpeg = spawn("ffmpeg", [
      "-y",
      "-i",
      inputPath,
      "-vf",
      filterGraph,
      outputPath
    ]);

    let stderr = "";

    ffmpeg.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    ffmpeg.on("error", (error) => {
      reject(error);
    });

    ffmpeg.on("close", (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(stderr || `ffmpeg exited with code ${code}`));
    });
  });
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/api/convert", upload.single("video"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "Video file is required." });
    return;
  }

  const validation = validateOptions(req.body);

  if (validation.error) {
    fs.rmSync(req.file.path, { force: true });
    res.status(400).json({ error: validation.error });
    return;
  }

  const outputFileName = `${path.parse(req.file.filename).name}.gif`;
  const outputPath = path.join(outputDir, outputFileName);

  try {
    await runFfmpeg(req.file.path, outputPath, validation.options);

    res.json({
      ok: true,
      gifUrl: `/outputs/${outputFileName}`,
      fileName: outputFileName,
      options: validation.options
    });
  } catch (error) {
    res.status(500).json({
      error: "Failed to convert video to GIF.",
      details: error.message
    });
  } finally {
    fs.rmSync(req.file.path, { force: true });
  }
});

app.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError) {
    res.status(400).json({ error: error.message });
    return;
  }

  if (error instanceof Error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.status(500).json({ error: "Unexpected server error." });
});

app.listen(port, () => {
  console.log(`Backend listening on http://localhost:${port}`);
});
