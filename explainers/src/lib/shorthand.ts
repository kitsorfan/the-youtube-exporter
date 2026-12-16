import type { Actor, CastId, Face, HoldItem, Note, Pose, PropItem, PropKind } from "../types";

// Compact strings for beats, so an episode script stays readable:
//
//   cast:  who[:pose[:face]][@x[,y]][*scale][<|>|!][~toX][+desk|+chair|+front|+armchair|+perch][^hold[=text]][#TAG][|speech]
//          "!" faces the camera; "+front" seats the actor behind a front-facing desk (y = desk top).
//          "you:typing:tired@640+desk#YOU"   "greg:point:smug@1250<|Quick sync?"   "you:walk@200~900"
//          A speech starting with "?" is a thought bubble: "you:think|?Is this a meeting".
//   props: kind[:variant][@x[,y]][*scale][<][|text]
//          "door@1500|HR"   "plant:dead@300"   "papers@800,690*1.4"   "clock@960,300|9:00"
//   notes: TEXT@x,y[>x2,y2]   "$900/HOUR@1400,260>1300,420"

const num = (s: string | undefined) => (s === undefined || s === "" ? undefined : Number(s));

export const parseActor = (a: string | Actor): Actor => {
  if (typeof a !== "string") return a;
  let s = a;
  let say: string | undefined;
  const bar = s.indexOf("|");
  if (bar >= 0) {
    say = s.slice(bar + 1);
    s = s.slice(0, bar);
  }
  let tag: string | undefined;
  const hash = s.indexOf("#");
  if (hash >= 0) {
    tag = s.slice(hash + 1);
    s = s.slice(0, hash);
  }
  let hold: HoldItem | undefined;
  let holdText: string | undefined;
  const caret = s.indexOf("^");
  if (caret >= 0) {
    const h = s.slice(caret + 1);
    s = s.slice(0, caret);
    const eq = h.indexOf("=");
    hold = (eq >= 0 ? h.slice(0, eq) : h) as HoldItem;
    if (eq >= 0) holdText = h.slice(eq + 1);
  }
  // facing markers may appear anywhere after the position ("@900<+chair" or "@900+chair<")
  let facing: Actor["facing"];
  if (s.includes("!")) facing = "front";
  else if (s.includes("<")) facing = "left";
  else if (s.includes(">")) facing = "right";
  s = s.replace(/[<>!]/g, "");
  let furniture: Actor["furniture"];
  const plus = s.indexOf("+");
  if (plus >= 0) {
    furniture = s.slice(plus + 1) as Actor["furniture"];
    s = s.slice(0, plus);
  }
  let to: number | undefined;
  const tilde = s.indexOf("~");
  if (tilde >= 0) {
    to = Number(s.slice(tilde + 1));
    s = s.slice(0, tilde);
  }
  let scale: number | undefined;
  const star = s.indexOf("*");
  if (star >= 0) {
    scale = Number(s.slice(star + 1));
    s = s.slice(0, star);
  }
  let x: number | undefined;
  let y: number | undefined;
  const at = s.indexOf("@");
  if (at >= 0) {
    const [xs, ys] = s.slice(at + 1).split(",");
    x = num(xs);
    y = num(ys);
    s = s.slice(0, at);
  }
  const [who, pose, face] = s.split(":");
  const actor: Actor = { who: who as CastId };
  if (pose) actor.pose = pose as Pose;
  if (face) actor.face = face as Face;
  if (x !== undefined) actor.x = x;
  if (y !== undefined) actor.y = y;
  if (scale !== undefined) actor.scale = scale;
  if (facing) actor.facing = facing;
  if (to !== undefined) actor.to = to;
  if (furniture) actor.furniture = furniture;
  if (hold) actor.hold = hold;
  if (holdText !== undefined) actor.holdText = holdText;
  if (tag) actor.tag = tag;
  if (say !== undefined) {
    if (say.startsWith("?")) actor.think = say.slice(1);
    else actor.say = say;
  }
  return actor;
};

export const parseProp = (p: string | PropItem): PropItem => {
  if (typeof p !== "string") return p;
  let s = p;
  let text: string | undefined;
  const bar = s.indexOf("|");
  if (bar >= 0) {
    text = s.slice(bar + 1);
    s = s.slice(0, bar);
  }
  let flip = false;
  if (s.endsWith("<")) {
    flip = true;
    s = s.slice(0, -1);
  }
  let scale: number | undefined;
  const star = s.indexOf("*");
  if (star >= 0) {
    scale = Number(s.slice(star + 1));
    s = s.slice(0, star);
  }
  let x: number | undefined;
  let y: number | undefined;
  const at = s.indexOf("@");
  if (at >= 0) {
    const [xs, ys] = s.slice(at + 1).split(",");
    x = num(xs);
    y = num(ys);
    s = s.slice(0, at);
  }
  const [kind, variant] = s.split(":");
  const item: PropItem = { kind: kind as PropKind };
  if (variant) item.variant = variant;
  if (x !== undefined) item.x = x;
  if (y !== undefined) item.y = y;
  if (scale !== undefined) item.scale = scale;
  if (flip) item.flip = true;
  if (text !== undefined) item.text = text;
  return item;
};

export const parseNote = (n: string | Note): Note => {
  if (typeof n !== "string") return n;
  const at = n.lastIndexOf("@");
  if (at < 0) return { text: n, x: 960, y: 200 };
  const text = n.slice(0, at);
  const [pos, target] = n.slice(at + 1).split(">");
  const [x, y] = pos.split(",").map(Number);
  const note: Note = { text, x, y };
  if (target) {
    const [tx, ty] = target.split(",").map(Number);
    note.to = [tx, ty];
  }
  return note;
};
