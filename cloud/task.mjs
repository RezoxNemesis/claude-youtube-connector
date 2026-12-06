// Cloud task runner: applies a YouTube task file from this repo (subtitles, translated titles and
// descriptions, privacy changes) using the YT_CLOUD_KEY secret. Works while the owner's PC is off.
//
// Task file (JSON), path given in TASK_FILE: one task, or { "tasks": [ task, task, … ] }.
// {
//   "video_id": "abc123",
//   "captions": [ { "language": "hi", "name": "हिन्दी", "file": "tasks/x/hi.srt" } ],
//   "default_language": "en",
//   "localizations": { "hi": { "title": "…", "description": "…" } },
//   "privacy_status": "public",                    // optional
//   "publish_after_processed_seconds": 60          // optional: wait until processed, then this many seconds, then go public
// }

import fs from "node:fs";
import { createGoogle, refreshTokenAuth } from "../src/core.mjs";
import { runTask } from "./tasklib.mjs";

const log = (...a) => console.log(...a);

function credentials() {
  const raw = (process.env.YT_CLOUD_KEY || "").replace(/\s+/g, "");
  for (const text of [raw, Buffer.from(raw, "base64").toString("utf8")]) {
    try {
      const j = JSON.parse(text);
      if (j.client_id && j.client_secret && j.refresh_token) return j;
    } catch {}
  }
  throw new Error("YT_CLOUD_KEY secret is missing or not the cloud key.");
}

async function main() {
  const file = process.env.TASK_FILE;
  if (!file) throw new Error("TASK_FILE is required.");
  const file_task = JSON.parse(fs.readFileSync(file, "utf8"));
  // one task, or { "tasks": [ … ] } for several videos in one run (runs of this workflow queue in one group,
  // and a third dispatch made while one runs cancels the one waiting, so several videos go in one file)
  const tasks = Array.isArray(file_task.tasks) ? file_task.tasks : [file_task];
  const g = createGoogle(refreshTokenAuth(credentials()), log);
  const state = async (id) => {
    const [v] = await g.getVideos([id]);
    if (!v) return "not found";
    const s = v.status || {};
    return `${s.privacyStatus}${s.publishAt ? `, scheduled for ${s.publishAt}` : ", not scheduled"}`;
  };
  for (const task of tasks) {
    const id = task.video_id;
    log(`${id} before: ${await state(id)}`);
    const lines = await runTask(g, id, task, log);
    const after = await state(id);
    log(`${id} after: ${after}`);
    const caps = await g.listCaptions(id);
    const summary = [`## YouTube task for https://youtu.be/${id}`, "", ...lines.map((l) => `- ${l}`), `- Now: ${after}`, "", `Caption tracks: ${caps.map((c) => `${c.language}${c.trackKind === "asr" ? " (auto)" : ""}`).join(", ") || "none"}`];
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary.join("\n") + "\n");
  }
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
