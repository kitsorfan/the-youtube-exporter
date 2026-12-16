// npm run episode:upload -- <channel> [<id>] [--dry] [--at=2026-12-11T17:00] [--private] [--force]
// npm run episode:upload -- <channel>/<id> [--dry] ...
// npm run episode:upload -- <channel> auth
//
// Uploads an episode to the channel's YouTube account: the final MP4, title, description, tags,
// thumbnail, the Studio settings from channel.json "youtube" (category, language, made for kids,
// altered-content answer) and the playlist. Without an id it takes the next one: the first episode,
// in id order, after the last one already on YouTube (recorded in channels/<channel>/uploads.json, or
// found on the channel under the same title). Instagram videos are skipped (post those by hand).
// It publishes right away unless --at schedules it (local time) or --private keeps it private.
// --dry shows the plan and what is missing, and uploads nothing.
//
// One-time setup (explainers/README.md, "Uploading to YouTube"):
//   1. A Google Cloud project with the YouTube Data API v3 on, an OAuth client of type "Desktop app";
//      save its JSON as secrets/youtube-client.json (one client serves every channel).
//   2. npm run episode:upload -- <channel> auth   signs in (pick the channel's account) and keeps a
//      refresh token in secrets/youtube-token-<channel>.json. secrets/ is never committed.
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { channelIds, checkEpisode, episodeFiles, episodeFilesOf, epKey, isInstagram, isShort, loadChannel, loadEpisode, main, parseArgs, readUploads, rel, ROOT, tagChars, writeUploads } from "./lib.mjs";

const SECRETS = path.join(ROOT, "secrets");
const CLIENT_FILE = path.join(SECRETS, "youtube-client.json");
const SCOPE = "https://www.googleapis.com/auth/youtube";
const API = "https://www.googleapis.com/youtube/v3";
const UPLOAD_API = "https://www.googleapis.com/upload/youtube/v3";
const CHUNK = 32 * 1024 * 1024; // resumable upload chunks must be multiples of 256 KiB
const SETUP = 'see "Uploading to YouTube" in explainers/README.md';

class Stop extends Error {}
const fail = (msg) => {
  throw new Stop(msg);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => s.toLowerCase().replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();
const mb = (n) => `${Math.round(n / 1024 / 1024)} MB`;

const { flags, positional } = parseArgs(process.argv.slice(2));

// ---------- which channel, which episode ----------

const [first, second] = positional;
if (!first) {
  console.error(`Name a channel: npm run episode:upload -- <channel> [--dry]   (channels: ${channelIds().join(", ") || "none"})`);
  process.exit(1);
}
const [channelId, idFromKey] = first.split("/");
const channel = loadChannel(channelId);
const yt = channel.youtube ?? {};
const channelTitle = yt.channelTitle ?? channel.name;
const TOKEN_FILE = path.join(SECRETS, `youtube-token-${channel.id}.json`);
const authMode = second === "auth" || idFromKey === "auth";
const wanted = idFromKey ?? (second && second !== "auth" ? second : null);

// ---------- sign-in (OAuth for installed apps: loopback redirect + PKCE) ----------

/** The OAuth client, or a reason it cannot be used. */
const clientStatus = () => {
  if (!fs.existsSync(CLIENT_FILE)) return { error: `missing ${rel(CLIENT_FILE)} (the OAuth client, type "Desktop app"; ${SETUP})` };
  let j;
  try {
    j = JSON.parse(fs.readFileSync(CLIENT_FILE, "utf8"));
  } catch {
    return { error: `${rel(CLIENT_FILE)} is not valid JSON (download it again from Google Cloud > Clients)` };
  }
  const c = j.installed ?? j.web;
  if (!c?.client_id || !c?.client_secret) return { error: `${rel(CLIENT_FILE)} is not an OAuth client file (download it from Google Cloud > Clients, type Desktop app)` };
  return { client: c };
};
const client = () => {
  const s = clientStatus();
  if (s.error) fail(`Cannot sign in: ${s.error}.`);
  return s.client;
};

const tokenRequest = async (params) => {
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams(params) });
  const j = await r.json();
  if (!r.ok) throw Object.assign(new Error(`${j.error}: ${j.error_description ?? ""}`), { code: j.error });
  return j;
};

const openBrowser = (url) => {
  const [cmd, args] = process.platform === "win32" ? ["rundll32", ["url.dll,FileProtocolHandler", url]] : [process.platform === "darwin" ? "open" : "xdg-open", [url]];
  try {
    spawn(cmd, args, { detached: true, stdio: "ignore" }).unref();
  } catch {}
};

let access = null;

const authorize = async () => {
  const c = client();
  const verifier = crypto.randomBytes(48).toString("base64url");
  const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
  const state = crypto.randomBytes(16).toString("hex");
  const server = http.createServer();
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const redirect = `http://127.0.0.1:${server.address().port}`;
  const url =
    "https://accounts.google.com/o/oauth2/v2/auth?" +
    new URLSearchParams({ client_id: c.client_id, redirect_uri: redirect, response_type: "code", scope: SCOPE, access_type: "offline", prompt: "consent", code_challenge: challenge, code_challenge_method: "S256", state });
  console.log(`Sign in with the Google account that owns the channel, and pick the "${channelTitle}" channel.`);
  console.log(`If the browser did not open, open this link:\n${url}\n`);
  openBrowser(url);
  const code = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("no sign-in within 10 minutes")), 10 * 60 * 1000);
    server.on("request", (req, res) => {
      const q = new URL(req.url, redirect).searchParams;
      if (!q.get("code") && !q.get("error")) return res.writeHead(404).end();
      const ok = q.get("state") === state && q.get("code");
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(ok ? "Signed in. You can close this tab." : `Sign-in failed: ${q.get("error") ?? "state mismatch"}`);
      clearTimeout(timer);
      if (ok) resolve(q.get("code"));
      else reject(new Error(q.get("error") ?? "state mismatch"));
    });
  }).finally(() => {
    server.closeAllConnections?.();
    server.close();
  });
  const tok = await tokenRequest({ code, client_id: c.client_id, client_secret: c.client_secret, redirect_uri: redirect, grant_type: "authorization_code", code_verifier: verifier });
  if (!tok.refresh_token) fail("Google returned no refresh token. Remove the app's access at https://myaccount.google.com/permissions and sign in again.");
  fs.mkdirSync(SECRETS, { recursive: true });
  fs.writeFileSync(TOKEN_FILE, JSON.stringify({ refresh_token: tok.refresh_token, scope: tok.scope, created: new Date().toISOString() }, null, 2), "utf8");
  access = { token: tok.access_token, expires: Date.now() + tok.expires_in * 1000 };
};

const signedIn = () => fs.existsSync(TOKEN_FILE);
const accessToken = async () => {
  if (access && access.expires > Date.now() + 60_000) return access.token;
  if (!signedIn()) fail(`Not signed in to YouTube for "${channel.id}": run npm run episode:upload -- ${channel.id} auth`);
  const c = client();
  try {
    const j = await tokenRequest({ client_id: c.client_id, client_secret: c.client_secret, refresh_token: JSON.parse(fs.readFileSync(TOKEN_FILE, "utf8")).refresh_token, grant_type: "refresh_token" });
    access = { token: j.access_token, expires: Date.now() + j.expires_in * 1000 };
    return access.token;
  } catch (e) {
    fail(
      `Google refused the saved sign-in (${e.code ?? "error"}). Run npm run episode:upload -- ${channel.id} auth again.\n` +
        `If this happens about once a week, the OAuth app is still in "Testing": publish it (Google Auth Platform > Audience > Publish app).`,
    );
  }
};

const api = async (method, url, body) => {
  const r = await fetch(API + url, {
    method,
    headers: { Authorization: `Bearer ${await accessToken()}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  const j = text ? JSON.parse(text) : {};
  if (!r.ok) throw new Error(`${method} ${url.split("?")[0]}: HTTP ${r.status} ${j.error?.message ?? text}`);
  return j;
};

const pages = async (url) => {
  const out = [];
  let token = "";
  do {
    const j = await api("GET", `${url}&maxResults=50${token ? `&pageToken=${token}` : ""}`);
    out.push(...(j.items ?? []));
    token = j.nextPageToken ?? "";
  } while (token);
  return out;
};

// ---------- the channel and the episodes ----------

const myChannel = async () => {
  const ch = (await api("GET", "/channels?part=snippet,contentDetails&mine=true")).items?.[0];
  if (!ch) fail(`This Google account has no YouTube channel. Run npm run episode:upload -- ${channel.id} auth and pick the channel.`);
  if (!norm(ch.snippet.title).includes(norm(channelTitle)))
    fail(`Signed in to the channel "${ch.snippet.title}", not "${channelTitle}". Run npm run episode:upload -- ${channel.id} auth and pick the right channel (or set youtube.channelTitle in channels/${channel.id}/channel.json).`);
  const videos = (await pages(`/playlistItems?part=snippet,status&playlistId=${ch.contentDetails.relatedPlaylists.uploads}`)).map((v) => ({
    id: v.snippet.resourceId.videoId,
    title: v.snippet.title,
    privacy: v.status?.privacyStatus,
  }));
  return { id: ch.id, title: ch.snippet.title, videos };
};

const record = readUploads(channel.id);
record.uploads ??= {};
const saveRecord = () => writeUploads(channel.id, record);

/** Where an episode already is on YouTube: recorded in uploads.json, or a channel video with its title. */
const findUpload = (ep, yt) => {
  const rec = record.uploads[ep.id];
  if (rec) return { id: rec.videoId, how: "uploads.json" };
  const v = yt?.videos.find((x) => norm(x.title) === norm(ep.title));
  return v ? { id: v.id, how: `on the channel (${v.privacy ?? "?"})` } : null;
};

const problemsFor = (ep, files) => {
  const p = [];
  const key = epKey(ep);
  if (!fs.existsSync(files.video)) p.push(`no final video ${rel(files.video)}: npm run episode:render -- ${key} (without --draft)`);
  if (ep.thumbnail) {
    if (!fs.existsSync(files.thumbnail)) p.push(`no thumbnail ${rel(files.thumbnail)}: npm run episode:kit -- ${key}`);
    else if (fs.statSync(files.thumbnail).size > 2 * 1024 * 1024) p.push(`${path.basename(files.thumbnail)} is over YouTube's 2 MB limit`);
  }
  if (!fs.existsSync(files.description)) p.push(`no description ${rel(files.description)}: npm run episode:render -- ${key}`);
  else {
    const d = fs.readFileSync(files.description, "utf8");
    if ([...d].length > 5000) p.push(`${path.basename(files.description)} is ${[...d].length} characters, over YouTube's 5,000`);
    if (/[<>]/.test(d)) p.push(`${path.basename(files.description)} contains < or >, which YouTube rejects`);
  }
  if (ep.title.length > 100) p.push(`title is ${ep.title.length} characters, over YouTube's 100`);
  if (/[<>]/.test(ep.title)) p.push("title contains < or >, which YouTube rejects");
  if (tagChars(ep.tags ?? []) > 500) p.push(`tags are ${tagChars(ep.tags)} characters as YouTube counts them, over 500`);
  for (const i of checkEpisode(ep).filter((i) => i.blocking)) p.push(`check: ${i.msg}`);
  return p;
};

// ---------- uploading ----------

const uploadVideo = async (file, meta) => {
  const size = fs.statSync(file).size;
  const init = await fetch(`${UPLOAD_API}/videos?uploadType=resumable&part=snippet,status`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Length": String(size), "X-Upload-Content-Type": "video/mp4" },
    body: JSON.stringify(meta),
  });
  if (!init.ok) throw new Error(`starting the upload: HTTP ${init.status} ${await init.text()}`);
  const session = init.headers.get("location");
  const fd = fs.openSync(file, "r");
  const nextOffset = (r) => {
    const range = r.headers.get("range"); // "bytes=0-1234": what the server has so far
    return range ? Number(range.split("-")[1]) + 1 : 0;
  };
  try {
    let offset = 0;
    let failures = 0;
    for (;;) {
      const len = Math.min(CHUNK, size - offset);
      const buf = Buffer.alloc(len);
      fs.readSync(fd, buf, 0, len, offset);
      let r = null;
      let err = "";
      try {
        r = await fetch(session, { method: "PUT", headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Range": `bytes ${offset}-${offset + len - 1}/${size}` }, body: buf });
      } catch (e) {
        err = e.message;
      }
      if (r && (r.status === 200 || r.status === 201)) return await r.json();
      if (r?.status === 308) {
        offset = nextOffset(r);
        failures = 0;
        console.log(`  ${mb(offset)} / ${mb(size)}`);
        continue;
      }
      if (r && r.status < 500 && ![408, 429].includes(r.status)) throw new Error(`upload: HTTP ${r.status} ${await r.text()}`);
      if (++failures > 8) throw new Error(`upload kept failing (${r ? `HTTP ${r.status}` : err})`);
      const wait = Math.min(64, 2 ** failures);
      console.log(`  ${r ? `HTTP ${r.status}` : err}: retrying in ${wait} s`);
      await sleep(wait * 1000);
      // ask the server how much it has, and go on from there
      const q = await fetch(session, { method: "PUT", headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Range": `bytes */${size}` }, body: Buffer.alloc(0) }).catch(() => null);
      if (q && (q.status === 200 || q.status === 201)) return await q.json();
      if (q?.status === 308) offset = nextOffset(q);
    }
  } finally {
    fs.closeSync(fd);
  }
};

const setThumbnail = async (videoId, file) => {
  const r = await fetch(`${UPLOAD_API}/thumbnails/set?videoId=${videoId}&uploadType=media`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "image/jpeg" },
    body: fs.readFileSync(file),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${await r.text()}`);
};

const addToPlaylist = async (videoId, name) => {
  const lists = await pages("/playlists?part=snippet&mine=true");
  const pl = lists.find((l) => norm(l.snippet.title) === norm(name));
  if (!pl) {
    const names = lists.map((l) => `"${l.snippet.title}"`).join(", ") || "none";
    throw new Error(`no playlist named "${name}" on the channel (playlists: ${names}); make it in Studio or fix youtube.playlist in channels/${channel.id}/channel.json`);
  }
  await api("POST", "/playlistItems?part=snippet", { snippet: { playlistId: pl.id, resourceId: { kind: "youtube#video", videoId } } });
  return pl.snippet.title;
};

// ---------- main ----------

main(async () => {
  try {
    await run();
  } catch (e) {
    if (e instanceof Stop) {
      console.error(`\n${e.message}`);
      process.exit(1);
    }
    throw e;
  }
});

async function run() {
  if (authMode) {
    await authorize();
    const ch = await myChannel();
    console.log(`Signed in to "${ch.title}" (${ch.videos.length} videos). Saved ${rel(TOKEN_FILE)} (keep it private; secrets/ is not committed).`);
    return;
  }

  const dry = Boolean(flags.dry);
  const setup = [];
  const cs = clientStatus();
  if (cs.error) setup.push(cs.error);
  if (!signedIn()) setup.push(`not signed in for "${channel.id}": missing ${rel(TOKEN_FILE)} (after step 1, run: npm run episode:upload -- ${channel.id} auth)`);
  if (setup.length && !dry) fail(`Not ready to upload to YouTube:\n${setup.map((s) => `- ${s}`).join("\n")}\nOne-time setup: ${SETUP}. Try --dry to see the plan.`);

  console.log(`Channel: ${channel.name} (channels/${channel.id}), YouTube channel "${channelTitle}"`);
  const live = setup.length ? null : await myChannel();
  console.log(live ? `Signed in: ${live.title} (${live.videos.length} videos)` : `Not signed in: only channels/${channel.id}/uploads.json is checked.`);

  const episodes = episodeFilesOf(channel.id)
    .map((e) => loadEpisode(`${channel.id}/${e.id}`))
    .filter((ep) => !isInstagram(ep));
  if (!episodes.length) fail(`channels/${channel.id}/episodes/ has no YouTube episodes.`);

  // remember episodes found on the channel by title, so later title edits in Studio don't hide them
  let learned = false;
  for (const ep of episodes) {
    const up = findUpload(ep, live);
    console.log(`  ${ep.id.padEnd(6)} ${(ep.format ?? "video").padEnd(6)} ${up ? `uploaded, ${up.how}: https://youtu.be/${up.id}` : "not uploaded"}`);
    if (up && !record.uploads[ep.id] && !dry) {
      record.uploads[ep.id] = { videoId: up.id, title: ep.title, foundOnChannel: new Date().toISOString().slice(0, 10) };
      learned = true;
    }
  }
  if (learned) saveRecord();

  // "next" is the episode after the last one on YouTube, so an older video whose title was edited in
  // Studio (and is not recognized) is never picked again
  const uploadedAt = episodes.map((e, i) => (findUpload(e, live) ? i : -1)).filter((i) => i >= 0);
  const ep = wanted ? episodes.find((e) => e.id === wanted) : episodes[uploadedAt.length ? Math.max(...uploadedAt) + 1 : 0];
  if (!ep) fail(wanted ? `No YouTube episode "${wanted}" in channels/${channel.id}/episodes/.` : "Every episode is already uploaded: make the next one first.");
  const already = findUpload(ep, live);
  if (already && !flags.force) fail(`${epKey(ep)} is already uploaded (https://youtu.be/${already.id}). Pass --force to upload it again.`);

  const files = episodeFiles(ep);
  const problems = problemsFor(ep, files);
  let publishAt = null;
  if (flags.at) {
    publishAt = new Date(flags.at); // without a time zone: local time
    if (Number.isNaN(publishAt.getTime())) fail(`--at=${flags.at} is not a date, e.g. --at=2026-12-11T17:00`);
    if (publishAt.getTime() < Date.now() + 15 * 60 * 1000) fail(`--at=${flags.at} must be at least 15 minutes from now.`);
  }
  const privacy = publishAt || flags.private ? "private" : "public";
  const description = fs.existsSync(files.description) ? fs.readFileSync(files.description, "utf8").trimEnd() : "";
  const short = isShort(ep);
  const playlist = short ? yt.shortsPlaylist : yt.playlist;
  const language = yt.language ?? channel.language ?? "en";

  console.log(`\n${wanted ? "Episode" : "Next"}: ${epKey(ep)} (${ep.format ?? "video"})`);
  console.log(`  Title:       ${ep.title} (${ep.title.length}/100)`);
  console.log(`  Video:       ${rel(files.video)}${fs.existsSync(files.video) ? ` (${mb(fs.statSync(files.video).size)})` : " (missing)"}`);
  console.log(`  Thumbnail:   ${ep.thumbnail ? rel(files.thumbnail) : "none (a frame chosen by YouTube)"}`);
  console.log(`  Description: ${description ? `${rel(files.description)} (${[...description].length}/5000)` : "missing"}`);
  console.log(`  Tags:        ${(ep.tags ?? []).length} (${tagChars(ep.tags ?? [])}/500)`);
  console.log(`  Settings:    category ${yt.categoryId ?? "27"}, language ${language}, made for kids: ${yt.madeForKids ? "yes" : "no"}, altered/synthetic: ${yt.containsSyntheticMedia ? "yes" : "no"}`);
  console.log(`  Playlist:    ${playlist ?? "none"}`);
  console.log(`  Visibility:  ${publishAt ? `scheduled for ${publishAt.toString()}` : privacy}`);

  if (dry) {
    const all = [...setup.map((s) => `setup: ${s}`), ...problems];
    if (all.length) {
      console.log(`\nDry run: nothing uploaded. Before a real upload, fix:\n${all.map((p) => `- ${p}`).join("\n")}`);
      if (setup.length) console.log(`One-time YouTube setup: ${SETUP}.`);
      process.exitCode = 1;
    } else console.log("\nDry run: nothing uploaded. Everything is ready; run it again without --dry.");
    return;
  }
  if (problems.length) fail(`Not uploading:\n${problems.map((p) => `- ${p}`).join("\n")}`);

  console.log(`\nUploading ${rel(files.video)}...`);
  const video = await uploadVideo(files.video, {
    snippet: { title: ep.title, description, tags: ep.tags ?? [], categoryId: yt.categoryId ?? "27", defaultLanguage: language, defaultAudioLanguage: language },
    status: {
      privacyStatus: privacy,
      ...(publishAt ? { publishAt: publishAt.toISOString() } : {}),
      selfDeclaredMadeForKids: yt.madeForKids ?? false,
      containsSyntheticMedia: yt.containsSyntheticMedia ?? false,
      embeddable: true,
      license: "youtube",
      publicStatsViewable: true,
    },
  });
  record.uploads[ep.id] = { videoId: video.id, title: ep.title, uploaded: new Date().toISOString(), ...(publishAt ? { publishAt: publishAt.toISOString() } : { privacy }) };
  saveRecord();
  console.log(`OK video https://youtu.be/${video.id} (recorded in channels/${channel.id}/uploads.json: commit it)`);

  const leftovers = [];
  if (ep.thumbnail && fs.existsSync(files.thumbnail)) {
    try {
      await setThumbnail(video.id, files.thumbnail);
      console.log("OK thumbnail");
    } catch (e) {
      leftovers.push(`thumbnail: upload ${rel(files.thumbnail)} by hand (${e.message.slice(0, 200)})`);
    }
  }
  if (playlist) {
    try {
      console.log(`OK playlist "${await addToPlaylist(video.id, playlist)}"`);
    } catch (e) {
      leftovers.push(`playlist: ${e.message.slice(0, 300)}`);
    }
  }

  console.log(`\nDone: ${epKey(ep)} is ${publishAt ? `scheduled for ${publishAt.toString()}` : privacy}.`);
  console.log(`  Watch: https://youtu.be/${video.id}`);
  console.log(`  Studio: https://studio.youtube.com/video/${video.id}/edit`);
  console.log("By hand in YouTube Studio (the API cannot do these):");
  if (!short) console.log("  - End screen: Editor > End screen (a Subscribe element and a video, over the end card).");
  else console.log("  - Related video: link the full video (Details > Related video).");
  console.log(`  - Pin a comment: ${ep.ask}`);
  for (const l of leftovers) console.log(`  - ${l}`);
}
