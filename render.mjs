import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { chromium } from "playwright";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, "output");

const args = process.argv.slice(2);

function getArg(name, fallback) {
  const i = args.indexOf("--" + name);
  return i >= 0 ? args[i + 1] : fallback;
}

const engineArg = getArg("engine", "both");
const seconds = Number(getArg("seconds", "10"));
const fps = Number(getArg("fps", "30"));
const width = Number(getArg("width", "3840"));
const height = Number(getArg("height", "2160"));
const quality = Number(getArg("quality", "92"));

const engines =
  engineArg === "both"
    ? ["clay", "papercut"]
    : [engineArg];

const concepts = [
  "moonlit-village",
  "iftar-dinner",
  "ramadan-market",
  "eid-town",
  "kindness-village",
  "lantern-town",
  "dragon-festival",
  "lion-celebration",
  "lunar-reunion",
  "fireworks-city"
];

if (!engines.every(x => ["clay", "papercut"].includes(x))) {
  throw new Error("Engine must be clay, papercut or both");
}

if (!Number.isInteger(seconds) || seconds < 5 || seconds > 60) {
  throw new Error("Seconds must be between 5 and 60");
}

if (!Number.isInteger(fps) || fps < 24 || fps > 60) {
  throw new Error("FPS must be between 24 and 60");
}

if (!Number.isInteger(width) || !Number.isInteger(height)) {
  throw new Error("Invalid resolution");
}

if (width < 640 || height < 360 || width > 3840 || height > 2160) {
  throw new Error("Resolution must be between 640x360 and 3840x2160");
}

if (!Number.isInteger(quality) || quality < 70 || quality > 100) {
  throw new Error("JPEG quality must be between 70 and 100");
}

const totalFrames = seconds * fps;

fs.mkdirSync(OUT, { recursive: true });

// --------------------------------------------------
// STATIC SERVER
// --------------------------------------------------

const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".json": "application/json"
};

const server = http.createServer((req, res) => {
  try {
    const url = new URL(req.url, "http://127.0.0.1");
    let pathname = decodeURIComponent(url.pathname);

    if (pathname === "/") pathname = "/index.html";

    const file = path.resolve(ROOT, "." + pathname);

    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }

    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }

    res.writeHead(200, {
      "Content-Type": mime[path.extname(file)] || "application/octet-stream",
      "Cache-Control": "no-store"
    });

    fs.createReadStream(file).pipe(res);

  } catch (error) {
    res.writeHead(500);
    res.end(error.message);
  }
});

function startServer() {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(4173, "127.0.0.1", resolve);
  });
}

// --------------------------------------------------
// COMMAND EXECUTOR
// --------------------------------------------------

function runCommand(command, commandArgs) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, commandArgs, {
      stdio: "inherit"
    });

    child.on("error", reject);

    child.on("close", code => {
      if (code === 0) resolve();
      else reject(new Error(command + " exited with " + code));
    });
  });
}

// --------------------------------------------------
// CAPTURE COMMAND OUTPUT
// --------------------------------------------------

function captureCommand(command, commandArgs) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, commandArgs);

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", data => {
      stdout += data.toString();
    });

    child.stderr.on("data", data => {
      stderr += data.toString();
    });

    child.on("error", reject);

    child.on("close", code => {
      if (code === 0) {
        resolve(stdout);
      } else {
        reject(new Error(stderr || command + " failed"));
      }
    });
  });
}

// --------------------------------------------------
// RENDER ONE ENGINE
// --------------------------------------------------

async function renderEngine(browser, engine, concept) {

  console.log("\n================================");
  console.log("ENGINE:", engine.toUpperCase());
  console.log("RESOLUTION:", width, "x", height);
  console.log("DURATION:", seconds);
  console.log("FPS:", fps);
  console.log("FRAMES:", totalFrames);
  console.log("================================\n");

  const engineOut = path.join(OUT, engine);
  const frameDir = path.join(OUT, ".frames-" + engine);

  fs.rmSync(frameDir, {
    recursive: true,
    force: true
  });

  fs.mkdirSync(engineOut, { recursive: true });
  fs.mkdirSync(frameDir, { recursive: true });

  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1
  });

  try {
    page.on("console", message => {
      if (message.type() === "error") {
        console.error("BROWSER:", message.text());
      }
    });

    page.on("pageerror", error => {
      console.error("PAGE ERROR:", error.message);
    });

    const url =
  `http://127.0.0.1:4173/` +
  `?engine=${engine}` +
  `&concept=${concept}` +
  `&width=${width}` +
  `&height=${height}`;

    await page.goto(url, {
      waitUntil: "networkidle",
      timeout: 120000
    });

    await page.waitForFunction(
      () => window.__READY === true,
      { timeout: 120000 }
    );

    const canvas = page.locator("#stage");

    for (let i = 0; i < totalFrames; i++) {

      const time = i / fps;

      await page.evaluate(
        t => window.renderAt(t),
        time
      );

      const filename =
        "frame_" + String(i).padStart(5, "0") + ".jpg";

      const framePath = path.join(frameDir, filename);

      await canvas.screenshot({
        path: framePath,
        type: "jpeg",
        quality
      });

      if (i === Math.floor(totalFrames / 2)) {
        fs.copyFileSync(
          framePath,
          path.join(engineOut, "preview.jpg")
        );
      }

      if (
        i === 0 ||
        (i + 1) % 30 === 0 ||
        i === totalFrames - 1
      ) {
        console.log(
          `[${engine}] Frame ${i + 1}/${totalFrames}`
        );
      }
    }

  } finally {
    await page.close();
  }

  // ------------------------------------------------
  // VIDEO ENCODING
  // ------------------------------------------------

  const videoName =
  `miniature_${engine}_${concept}_${width}x${height}_${seconds}s.mp4`;

  const videoPath = path.join(engineOut, videoName);

  await runCommand("ffmpeg", [
    "-y",
    "-hide_banner",
    "-loglevel", "warning",

    "-framerate", String(fps),
    "-start_number", "0",
    "-i", path.join(frameDir, "frame_%05d.jpg"),

    "-frames:v", String(totalFrames),
    "-c:v", "libx264",
    "-preset", "medium",
    "-crf", "18",
    "-pix_fmt", "yuv420p",
    "-r", String(fps),
    "-movflags", "+faststart",

    videoPath
  ]);

  // ------------------------------------------------
  // VERIFY OUTPUT
  // ------------------------------------------------

  console.log("\nVERIFYING VIDEO:", videoName);

  const probeText = await captureCommand("ffprobe", [
    "-v", "error",
    "-select_streams", "v:0",
    "-show_entries",
    "stream=codec_name,width,height,r_frame_rate",
    "-show_entries",
    "format=duration",
    "-of", "json",
    videoPath
  ]);

  const probe = JSON.parse(probeText);
  const stream = probe.streams?.[0];

  if (!stream) {
    throw new Error("No video stream found");
  }

  console.log("VIDEO VERIFICATION:", stream);

  if (
    stream.codec_name !== "h264" ||
    stream.width !== width ||
    stream.height !== height ||
    stream.r_frame_rate !== `${fps}/1`
  ) {
    throw new Error("Video failed technical verification");
  }

  const actualDuration = Number(probe.format.duration);

  if (
    !Number.isFinite(actualDuration) ||
    Math.abs(actualDuration - seconds) > 0.1
  ) {
    throw new Error("Incorrect video duration: " + actualDuration);
  }

  console.log("VIDEO PASSED TECHNICAL VERIFICATION");

  // ------------------------------------------------
  // CLEAN TEMPORARY FRAMES
  // ------------------------------------------------

  fs.rmSync(frameDir, {
    recursive: true,
    force: true
  });

  console.log("OUTPUT:", videoPath);
  console.log("ENGINE COMPLETED:", engine);
}

// --------------------------------------------------
// MAIN
// --------------------------------------------------

async function main() {

  await startServer();

  let browser;

  try {
    browser = await chromium.launch({
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-dev-shm-usage",
        "--enable-webgl",
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
        "--disable-gpu-sandbox"
      ]
    });

    for (const engine of engines) {
      await renderEngine(browser, engine);
    }

    console.log("\nALL RENDERS COMPLETED.");

  } finally {
    if (browser) {
      await browser.close();
    }

    if (server.listening) {
      await new Promise(resolve => server.close(resolve));
    }
  }
}

main().catch(error => {
  console.error("\nRENDER FAILED:", error);
  process.exitCode = 1;
});
