import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { parseActor, parseProp } from "../lib/shorthand";
import { POSES } from "../stage/figure";
import { LOOKS } from "../stage/Stick";
import { Shot, type ShotSpec } from "../stage/Shot";
import { fonts, GROUND } from "../theme";
import type { CastId, Pose, PropKind, SetId, Widget, WidgetSide } from "../types";
import { WidgetView } from "../widgets/Widgets";

// Visual QA sheets (Remotion Studio > dev). Frame n shows page n.

const empty: ShotSpec = { set: "blank", dark: false, cast: [], props: [], notes: [], fx: [] };

const Label: React.FC<{ x: number; y: number; text: string }> = ({ x, y, text }) => (
  <div style={{ position: "absolute", left: x - 120, width: 240, top: y, textAlign: "center", fontFamily: fonts.mono, fontSize: 20, fontWeight: 700, color: "#E5484D" }}>{text}</div>
);

export const PoseSheet: React.FC = () => {
  const frame = useCurrentFrame();
  const poses = Object.keys(POSES) as Pose[];
  const page = Math.floor(frame / 30) % 3;
  const list = poses.slice(page * 14, page * 14 + 14);
  const cast = list.map((p, i) => {
    const row = Math.floor(i / 7);
    const furniture = p === "typing" || p === "headDesk" ? "+desk" : p === "sit" || p === "slump" || p === "sleep" ? "+chair" : "";
    return parseActor(`you:${p}@${140 + (i % 7) * 270},${row === 0 ? 470 : GROUND}*0.72>${furniture}`);
  });
  return (
    <AbsoluteFill>
      <Shot shot={{ ...empty, cast }} frame={frame % 30} duration={60} t={frame / 30} zoomDir="none" />
      {list.map((p, i) => (
        <Label key={p} x={140 + (i % 7) * 270} y={Math.floor(i / 7) === 0 ? 480 : 850} text={p} />
      ))}
    </AbsoluteFill>
  );
};

export const CastSheet: React.FC = () => {
  const frame = useCurrentFrame();
  const ids = Object.keys(LOOKS) as CastId[];
  const faces = ["neutral", "happy", "grin", "sad", "shock", "angry", "tired", "dead", "smug", "nervous", "sleep", "cry", "wink", "bored", "blank", "neutral", "happy", "shock", "smug"];
  const cast = ids.map((id, i) => parseActor(`${id}:stand:${faces[i % faces.length]}@${120 + (i % 10) * 185},${i < 10 ? 470 : GROUND}*0.8>`));
  return (
    <AbsoluteFill>
      <Shot shot={{ ...empty, cast }} frame={frame} duration={60} t={frame / 30} zoomDir="none" />
      {ids.map((id, i) => (
        <Label key={id} x={120 + (i % 10) * 185} y={i < 10 ? 480 : 850} text={`${id}/${faces[i % faces.length]}`} />
      ))}
    </AbsoluteFill>
  );
};

const PROPS: PropKind[] = [
  "desk", "chair", "laptop", "monitor", "mug", "papers", "plant", "door", "gate", "whiteboard", "screen", "printer", "cooler", "clock",
  "pizza", "box", "briefcase", "trophy", "poster", "building", "car", "bus", "tree", "bed", "alarm", "phone", "server", "fire",
  "beanbag", "pingpong", "table", "podium", "stairs", "helicopter", "sticky", "money", "bagels", "elevator", "couch", "umbrella", "palm", "suitcase",
  "coffeeMachine", "trash", "house", "raft", "campfire", "sign", "cake", "window", "exit", "rope", "lamp", "badge", "chandelier", "speaker",
];

export const PropSheet: React.FC = () => {
  const frame = useCurrentFrame();
  const page = Math.floor(frame / 30) % 4;
  const list = PROPS.slice(page * 14, page * 14 + 14);
  const props = list.map((k, i) => {
    const x = 140 + (i % 7) * 270;
    const y = i < 7 ? 470 : GROUND;
    const big = ["building", "bus", "helicopter", "house", "table", "stairs", "palm", "umbrella", "bed", "couch", "pingpong", "screen", "whiteboard", "badge"].includes(k);
    return parseProp(`${k}${k === "car" ? ":angry" : k === "bus" ? ":passengers" : ""}@${x},${y}*${big ? 0.38 : 0.62}|${k === "clock" ? "9:45" : k === "gate" ? "DENIED" : k === "sticky" ? "FEWER MEETINGS" : "TEXT"}`);
  });
  return (
    <AbsoluteFill>
      <Shot shot={{ ...empty, props: props.map((p) => ({ ...p, layer: "front" as const })) }} frame={frame} duration={60} t={frame / 30} zoomDir="none" />
      {list.map((k, i) => (
        <Label key={k} x={140 + (i % 7) * 270} y={i < 7 ? 480 : 850} text={k} />
      ))}
    </AbsoluteFill>
  );
};

const SETS: SetId[] = ["blank", "monitor", "summit", "palace", "office", "openOffice", "cubicles", "meeting", "home", "bedroom", "lobby", "street", "road", "stairwell", "serverRoom", "forest", "beach", "cafeteria", "hallway", "ballroom", "rooftop", "startup"];

export const SetSheet: React.FC = () => {
  const frame = useCurrentFrame();
  const set = SETS[Math.floor(frame / 10) % SETS.length];
  const dark = Math.floor(frame / (10 * SETS.length)) % 2 === 1;
  return (
    <AbsoluteFill>
      <Shot shot={{ ...empty, set, dark, setText: "Q3 SYNERGY", cast: [parseActor("you:stand@700"), parseActor("greg:point@1150<|Quick sync?")] }} frame={20} duration={60} t={1} zoomDir="none" />
      <Label x={960} y={20} text={`${set}${dark ? " (dark)" : ""}`} />
    </AbsoluteFill>
  );
};

const WIDGETS: (Widget & { side?: WidgetSide })[] = [
  { kind: "title", title: "How it works", sub: "From a script to a video." },
  { kind: "logo", definition: "a sample definition of the channel's name, typed under the mark." },
  { kind: "map", title: "Three regions", regions: [{ names: ["@americas"], tone: "blue", label: "Americas", at: [-95, 40] }, { names: ["Russia", "@formerSoviet"], tone: "red", label: "North Asia", at: [90, 62] }, { names: ["China", "Taiwan"], tone: "gold", label: "East Asia", at: [103, 35] }] },
  { kind: "map", title: "Zoom in", from: "world", focus: "europe", regions: [{ names: ["@europe"], tone: "violet", label: "Europe", at: [10, 50] }], pins: [{ at: [2.35, 48.86], label: "Paris" }] },
  { kind: "map", focus: "hormuz", pins: [{ at: [56.3, 26.6], label: "Strait of Hormuz" }], arrows: [{ from: [50, 24], to: [58.5, 25.5], tone: "gold" }] },
  { kind: "quote", text: "Measure twice, cut once.", who: "A proverb", tone: "blue" },
  { kind: "scenarios", title: "Three scenarios", items: [{ label: "1. The photo", text: "Warm words, no details.", odds: "most likely" }, { label: "2. Small but real", text: "A hotline. A working group." }, { label: "3. The quiet deal", text: "Nothing signed. Nobody interferes.", odds: "the fear" }], highlight: 0 },
  { kind: "stat", value: "8,000,000", label: "emails", sub: "and counting" },
  { kind: "calendar", title: "YOUR MONDAY", events: ["Sync", "Pre-sync", "Sync about the sync", "Lunch & Learn", "Quick chat", "Alignment", "Kickoff", "Retro"] },
  { kind: "calendar", title: "YOUR WEEK", days: ["MON", "TUE", "WED", "THU", "FRI"], events: Array.from({ length: 30 }, (_, i) => ["Sync", "1:1", "All-hands", "Standup", "Review"][i % 5]) },
  { kind: "inbox", count: 12408, items: ["RE: RE: Parking policy", "Please remove me", "STOP REPLYING ALL", "RE: Please remove me", "Unsubscribe", "Who is this?"] },
  { kind: "chart", title: "OUTPUT VS MEETINGS", series: [{ name: "Output", points: [100, 92, 81, 63, 38] }, { name: "Meetings", points: [2, 5, 9, 14, 22], tone: "blue" }], xLabels: ["MON", "TUE", "WED", "THU", "FRI"] },
  { kind: "bars", title: "WHO DOES THE WORK", bars: [{ label: "Managers", value: 4 }, { label: "Consultants", value: 6 }, { label: "You", value: 1 }] },
  { kind: "org", title: "ANTHILL INC.", levels: [["Leon (CEO)"], ["Greg", "Cecil"], ["Penny", "Flynn", "Owlford"], ["You"]], highlight: "You" },
  { kind: "slide", title: "Q3 STRATEGIC ALIGNMENT", bullets: ["Leverage synergies", "Align on alignment", "Circle back on circling back", "Do more with less (you)"], footer: "CONFIDENTIAL · DRAFT v14" },
  { kind: "chat", channel: "# all-company", messages: [{ from: "Greg", text: "Quick sync?" }, { from: "Priya", text: "Is this about the last sync?" }, { from: "Greg", text: "Yes" }] },
  { kind: "email", from: "hr@anthill.inc", to: "All-Staff-Global (40,112)", subject: "Updated Parking Policy", body: ["Hi all,", "Please see the attached parking policy.", "Thanks!"], button: "Open PDF", stamp: "MANDATORY" },
  { kind: "list", title: "TIMESHEET", items: ["9:00 Filled in timesheet", "9:15 Filled in timesheet", "9:30 Meeting about timesheets"], style: "check", stamp: "APPROVED" },
  { kind: "matrix", x: "EFFORT", y: "VISIBILITY", quadrants: ["Promoted", "Promoted", "You", "Fired"], dot: [0.8, 0.2], dotLabel: "YOU" },
  { kind: "bell", highlight: 0.08, highlightLabel: "Kevin (on vacation)" },
  { kind: "invoice", title: "OWLFORD CONSULTING", lines: [["Discovery workshop", "$180,000"], ["Post-it notes", "$12,400"], ["Slide 1 of 400", "$9,000"]], total: "$4,200,000", stamp: "PAID" },
  { kind: "phone", side: "right", title: "11:47 PM", notifications: [{ app: "Slack", text: "Greg: you up?" }, { app: "Calendar", text: "Pre-standup in 8h" }, { app: "Email", text: "RE: RE: RE: Q3" }] },
  { kind: "board", columns: ["To Do", "In Progress", "In Review", "Review of Review", "Blocked", "Done"], cards: [[0, "Fix login"], [1, "Estimate the estimate"], [3, "Review the reviewer"], [4, "Waiting on approval"], [5, "Rename team"]] },
  { kind: "memo", from: "LEON, CEO", title: "We are an AI-first company", body: ["Effective immediately, every team will have an AI strategy.", "Please submit it by Friday.", "Use AI to write it."], sign: "Leon" },
  { kind: "clock", time: "5:40 AM", label: "Alarm" },
  { kind: "meter", label: "Morale", value: 12, sub: "and falling" },
  { kind: "form", title: "SELF-ASSESSMENT", rows: [{ label: "Embodies our values", rating: 4 }, { label: "Drives synergy", rating: 3 }, { label: "Remembers March", rating: 1 }] },
  { kind: "poster", text: "Synergy", sub: "Together we achieve more meetings." },
  { kind: "stickies", title: "OUR VALUES", notes: ["Integrity", "Passion", "Synergy", "Pizza?", "Bias for action", "Fun (mandatory)"] },
  { kind: "ticket", key: "ANT-4471", title: "Request access to request access", status: "Ready for review of review", points: "13", fields: [["Assignee", "You"], ["Reporter", "Greg"], ["Priority", "Highest (again)"]] },
  { kind: "endcard", next: "Return to Office: 5 Days Survival", ask: "Would you survive?" },
  { kind: "progress", label: "Downloading return-to-office policy", value: 87, sub: "please badge in" },
  { kind: "versus", left: "We're a family here.", right: "Please work this weekend." },
];

export const WidgetSheet: React.FC = () => {
  const frame = useCurrentFrame();
  const i = Math.floor(frame / 60) % WIDGETS.length;
  const bt = frame % 60;
  const w = WIDGETS[i];
  return (
    <AbsoluteFill>
      <Shot shot={{ ...empty, set: "office", cast: w.side ? [parseActor("you:point:shock@420")] : [] }} frame={bt} duration={60} t={frame / 30} zoomDir="none">
        <WidgetView widget={w} bt={bt + 50} bd={60} />
      </Shot>
      <Label x={960} y={4} text={`${w.kind} (${i})`} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ the cel look
// Frame n = page n: every cel set with a sample cast, a desk close-up, the cast's faces, the new props.

const CEL_PAGES: SetId[] = ["monitor", "summit", "palace", "office", "cubicles", "openOffice", "meeting", "hallway", "lobby", "cafeteria", "serverRoom", "home", "bedroom", "street", "blank", "startup"];
const CEL_FACES = ["neutral", "happy", "grin", "sad", "shock", "angry", "tired", "dead", "smug", "nervous", "sleep", "cry", "wink", "bored"];

export const CelSheet: React.FC = () => {
  const frame = useCurrentFrame();
  const page = frame % (CEL_PAGES.length + 10);
  const t = 1.1;
  const cel = { ...empty, look: "cel" as const };
  let shot: ShotSpec;
  let label: string;
  if (page < CEL_PAGES.length) {
    const set = CEL_PAGES[page];
    shot = {
      ...cel,
      set,
      setText: "SUBMIT A TICKET",
      cast: ["you:stand:nervous@560", "priya:talk:happy@960<|Did he just ban talking?", "kevin:clap:grin@1360<"].map(parseActor),
    };
    label = set;
  } else if (page === CEL_PAGES.length) {
    shot = {
      ...cel,
      set: "office",
      cast: [parseActor("you:rest:shock@960*2.4+front")],
      props: ["binders@150,1080*1.5", "paperStack@520,1000*1.3", "paperStack@1420,1010*1.4", "binders@1760,1080*1.6"].map(parseProp).map((p) => ({ ...p, layer: "front" as const })),
    };
    label = "close-up: you:rest:shock@960*2.4+front";
  } else if (page === CEL_PAGES.length + 1) {
    shot = {
      ...cel,
      set: "cubicles",
      cast: [parseActor("you:chin:tired@620*1.9+front"), parseActor("kevin:stand:smug@1400!*1.4")],
    };
    label = "chin + front-facing stand";
  } else if (page >= CEL_PAGES.length + 2 && page <= CEL_PAGES.length + 4) {
    const q = page - CEL_PAGES.length - 2;
    const ids = (Object.keys(LOOKS) as CastId[]).slice(q * 10, q * 10 + 10);
    shot = { ...cel, set: "blank", cast: ids.map((id, i) => parseActor(`${id}:stand:${q === 2 ? "neutral" : CEL_FACES[(i + q * 3) % CEL_FACES.length]}@${140 + i * 182}*1.0>`)) };
    label = ids.join("  ");
  } else if (page === CEL_PAGES.length + 5) {
    // a summit: fictional delegates facing the camera, larger
    const ids = ["diplomat", "soldier", "sam", "priya", "leon"];
    shot = { ...cel, set: "summit", setText: "SUMMIT", cast: ids.map((id, i) => parseActor(`${id}:stand:${["smug", "neutral", "bored", "tired", "nervous"][i]}@${260 + i * 350}*1.25!`)) };
    label = "summit, front";
  } else if (page === CEL_PAGES.length + 6) {
    shot = {
      ...cel,
      set: "palace",
      tone: "sepia",
      cast: ["diplomat:sit:neutral@560+armchair>", "sam:sit:neutral@960+armchair>", "soldier:sit:neutral@1360+armchair<"].map(parseActor),
    };
    label = "palace, armchairs (sepia)";
  } else if (page === CEL_PAGES.length + 7) {
    shot = {
      ...cel,
      set: "monitor",
      setText: "LIVE: SUMMIT",
      props: ["flag:fr@200", "flag:jp@420", "flag:br@640", "deskFlag:gb@900,700", "tv@1200|BREAKING NEWS", "globe@1620"].map(parseProp),
      cast: [parseActor("you:hold:nervous@1000^newspaper=BIG NEWS?"), parseActor("sam:wave:happy@1780<^flag=gb")],
    };
    label = "flag deskFlag tv globe + held newspaper/flag";
  } else if (page === CEL_PAGES.length + 8) {
    shot = { ...cel, set: "blank", cast: CEL_FACES.slice(0, 7).map((fc, i) => parseActor(`you:stand:${fc}@${200 + i * 255},560*0.9!`)).concat(CEL_FACES.slice(7).map((fc, i) => parseActor(`you:stand:${fc}@${200 + i * 255},1000*0.9!`))) };
    label = CEL_FACES.join(" ");
  } else {
    shot = {
      ...cel,
      set: "office",
      props: ["binders@200", "paperStack@480", "cabinet@760", "ticketMachine@1000", "fridge@1260|CLEANING\nNEEDS A TICKET", "queueSign@1620,300|4012", "frontDesk@960,960*0.6"].map(parseProp),
    };
    label = "binders paperStack cabinet ticketMachine fridge queueSign frontDesk";
  }
  return (
    <AbsoluteFill>
      <Shot shot={shot} frame={20} duration={60} t={t} zoomDir="none" />
      <Label x={960} y={4} text={label} />
    </AbsoluteFill>
  );
};
