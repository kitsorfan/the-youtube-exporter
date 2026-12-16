// Remotion Studio settings for the episode engine (npm run episode:studio passes this file with
// --config). Plain JavaScript on purpose: a remotion.config.ts would need a tsconfig.json at the repo
// root. The episode scripts (explainers/scripts/*.mjs) set the same values themselves.
import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(92);
Config.setOverwriteOutput(true);
Config.setCodec("h264");
Config.setCrf(18);
Config.setPixelFormat("yuv420p");
Config.setAudioCodec("aac");
Config.setAudioBitrate("192k");
