// Episode and channel JSON schemas. explainers/README.md is the authoring guide (looks, widgets,
// shorthand strings, formats, checks).

// ---------------------------------------------------------------- the cartoon stage

export type Face =
  | "neutral"
  | "happy"
  | "grin"
  | "sad"
  | "shock"
  | "angry"
  | "tired"
  | "dead"
  | "smug"
  | "nervous"
  | "blank"
  | "sleep"
  | "cry"
  | "wink"
  | "bored";

export type Pose =
  | "stand"
  | "wave"
  | "point"
  | "pointUp"
  | "shrug"
  | "armsUp"
  | "cheer"
  | "panic"
  | "facepalm"
  | "think"
  | "crossed"
  | "hips"
  | "typing"
  | "sit"
  | "slump"
  | "headDesk"
  | "sleep"
  | "walk"
  | "run"
  | "present"
  | "hold"
  | "carry"
  | "phone"
  | "clap"
  | "kneel"
  | "lie"
  | "jump"
  | "crouch"
  | "trustFall"
  | "catch"
  | "talk"
  | "dance"
  | "bow"
  | "read"
  | "sitFloor"
  | "shiver"
  | "nod"
  | "rest"
  | "chin";

/** The fictional cast (explainers/src/stage/Stick.tsx `LOOKS`; dialogue voices in voice/voices.json). Real people never appear as drawings: only in
 * licensed photos. */
export type CastId =
  | "you"
  | "greg"
  | "leon"
  | "owl"
  | "kevin"
  | "brenda"
  | "priya"
  | "dave"
  | "coach"
  | "it"
  | "guard"
  | "bot"
  | "vp"
  | "founder"
  | "extra"
  | "extra2"
  | "extra3"
  | "extra4"
  | "extra5"
  | "extra6"
  | "sam"
  /** Sam's parrot: a bird, not a stick figure (perches with `+perch`). */
  | "parrot"
  /** Generic extras: an official in a suit and tie, a soldier in a helmet. */
  | "diplomat"
  | "soldier";

export type HoldItem =
  | "mug"
  | "phone"
  | "briefcase"
  | "clipboard"
  | "box"
  | "paper"
  | "laptop"
  | "pizza"
  | "badge"
  | "mic"
  | "sticky"
  | "sign"
  | "bagel"
  | "trophy"
  | "suitcase"
  | "umbrella"
  | "stapler"
  | "tablet"
  | "ticket"
  /** A hand flag; the text is a country code from src/stage/Flags.tsx (`^flag=fr`). */
  | "flag"
  | "newspaper";

export type Actor = {
  who: CastId;
  pose?: Pose;
  face?: Face;
  x?: number;
  /** Ground line for this actor (default GROUND). */
  y?: number;
  scale?: number;
  /** "left" | "right"; default faces the stage center. "front" faces the camera (shorthand `!`). */
  facing?: "left" | "right" | "front";
  /** Speech bubble. */
  say?: string;
  /** Thought bubble. */
  think?: string;
  /** Red marker label above the head ("YOU"). */
  tag?: string;
  hold?: HoldItem;
  /** Text on a held sign/box. */
  holdText?: string;
  /** Walk/run to this x over the beat. */
  to?: number;
  /** Furniture placed with the actor. "front" = seated behind a desk that faces the camera; the
   * actor's `y` is then the desk top (default FRONT_DESK_Y) and the figure faces front. "perch" = a
   * bird stand (the parrot sits on top). "armchair" = a wooden armchair with a red seat. */
  furniture?: "desk" | "chair" | "front" | "armchair" | "perch";
  /** Frames to wait before the bubble pops. */
  delay?: number;
  /** Set by the engine: same bubble/tag as in the previous beat, no entrance animation. */
  steady?: boolean;
  /** Set by the engine: how open the mouth is right now (0..1) while this actor speaks a line. */
  mouth?: number;
};

export type PropKind =
  | "desk"
  | "chair"
  | "laptop"
  | "monitor"
  | "mug"
  | "papers"
  | "plant"
  | "door"
  | "gate"
  | "whiteboard"
  | "screen"
  | "printer"
  | "cooler"
  | "clock"
  | "pizza"
  | "box"
  | "briefcase"
  | "trophy"
  | "poster"
  | "building"
  | "car"
  | "bus"
  | "tree"
  | "bed"
  | "alarm"
  | "phone"
  | "server"
  | "fire"
  | "beanbag"
  | "pingpong"
  | "table"
  | "podium"
  | "stairs"
  | "helicopter"
  | "sticky"
  | "money"
  | "bagels"
  | "elevator"
  | "couch"
  | "umbrella"
  | "palm"
  | "suitcase"
  | "coffeeMachine"
  | "trash"
  | "house"
  | "raft"
  | "campfire"
  | "sign"
  | "cake"
  | "window"
  | "exit"
  | "rope"
  | "lamp"
  | "badge"
  | "chandelier"
  | "speaker"
  | "rug"
  | "binders"
  | "paperStack"
  | "cabinet"
  | "frontDesk"
  | "ticketMachine"
  | "queueSign"
  | "fridge"
  | "toaster"
  | "flag"
  | "deskFlag"
  | "tv"
  | "tanker"
  | "barrel"
  | "chip"
  | "warhead"
  | "globe"
  | "gasPump"
  | "pylon";

export type PropItem = {
  kind: PropKind;
  variant?: string;
  x?: number;
  y?: number;
  scale?: number;
  text?: string;
  flip?: boolean;
  /** Override the prop's default layer. */
  layer?: "back" | "front";
  tone?: string;
  count?: number;
  w?: number;
};

export type SetId =
  | "blank"
  | "office"
  | "openOffice"
  | "cubicles"
  | "meeting"
  | "home"
  | "bedroom"
  | "lobby"
  | "street"
  | "road"
  | "stairwell"
  | "serverRoom"
  | "forest"
  | "beach"
  | "cafeteria"
  | "hallway"
  | "ballroom"
  | "rooftop"
  | "startup"
  /** A summit hall: blue walls, a red carpet, a lit backdrop panel with `setText`. */
  | "summit"
  /** The stone courtyard of a seaside palace, arched windows, a pale sky. */
  | "palace"
  /** A control room: a wall of screens around a live world map. */
  | "monitor"
  /** Nothing: an underlay (a map widget with `under: true`) shows through. */
  | "none"
  // the data ("terminal") look
  /** A fine grid with faint data lines. */
  | "grid"
  /** Code rain only, darker. */
  | "void"
  /** The bright mood: a lighter background with slow coloured glows under the grid, no code rain. */
  | "aurora";

export type Fx = "confetti" | "rain" | "sweat" | "shake" | "alarm" | "zzz" | "flash" | "smoke" | "emails" | "papers" | "money" | "stars" | "hearts" | "question" | "sparkles" | "notifications" | "tickets";

/** A note is a red marker annotation, optionally with an arrow to a point. */
export type Note = { text: string; x: number; y: number; to?: [number, number]; color?: string; size?: number; rotate?: number; /** set by the engine: carried over from the previous beat, no entrance animation */ steady?: boolean };

export type Stat = Record<string, string>;

// ---------------------------------------------------------------- widgets

export type Widget =
  /** The title card. `kicker` defaults to the channel's `kicker`; "" hides it. */
  | { kind: "title"; title: string; sub?: string; kicker?: string }
  /** The channel mark (its name) with a tagline (default: the channel's) and an optional dictionary-style
   * `definition` of `term` (default: the channel name). */
  | { kind: "logo"; tagline?: string; definition?: string; term?: string }
  /** `count: false` shows the value at once instead of counting up (years: "1950"). */
  | { kind: "stat"; value: string; label?: string; sub?: string; tone?: string; count?: boolean }
  | { kind: "calendar"; title?: string; days?: string[]; events: string[]; tone?: string }
  | { kind: "inbox"; title?: string; count: number; items: string[] }
  | { kind: "chart"; title?: string; series: { name: string; points: number[]; tone?: string }[]; xLabels?: string[]; yLabel?: string }
  | { kind: "bars"; title?: string; bars: { label: string; value: number; tone?: string; text?: string }[] }
  | { kind: "org"; title?: string; levels: string[][]; highlight?: string; cross?: string }
  | { kind: "slide"; title: string; bullets?: string[]; footer?: string; big?: string }
  | { kind: "chat"; channel?: string; messages: { from: string; text: string; tone?: string }[] }
  | { kind: "email"; from: string; to?: string; subject: string; body?: string[]; button?: string; stamp?: string }
  | { kind: "list"; title?: string; items: string[]; style?: "check" | "bullet" | "number" | "cross" | "box"; stamp?: string }
  | { kind: "matrix"; title?: string; x: string; y: string; quadrants: [string, string, string, string]; dot?: [number, number]; dotLabel?: string }
  | { kind: "bell"; title?: string; labels?: [string, string, string]; highlight?: number; highlightLabel?: string }
  | { kind: "invoice"; title?: string; lines: [string, string][]; total: string; stamp?: string }
  | { kind: "phone"; title?: string; notifications: { app: string; text: string }[] }
  | { kind: "board"; title?: string; columns: string[]; cards: [number, string][] }
  | { kind: "memo"; from: string; title: string; body: string[]; sign?: string }
  | { kind: "clock"; time: string; label?: string; tone?: string }
  | { kind: "meter"; label: string; value: number; tone?: string; sub?: string }
  | { kind: "form"; title: string; rows: { label: string; rating?: number }[] }
  | { kind: "poster"; text: string; sub?: string; tone?: string }
  | { kind: "stickies"; title?: string; notes: string[] }
  | { kind: "ticket"; key: string; title: string; status: string; points?: string; fields?: [string, string][] }
  | { kind: "portal"; title?: string; heading?: string; fields: { label: string; value: string; error?: string }[]; button?: string; stamp?: string; tone?: string }
  /** The end card: the question for the comments (default: the episode's `ask`, then the channel's) and a
   * subscribe (YouTube) or follow (Instagram) button. */
  | { kind: "endcard"; next?: string; ask?: string }
  | { kind: "progress"; label: string; value: number; sub?: string; tone?: string }
  | { kind: "versus"; left: string; right: string; leftSub?: string; rightSub?: string; leftHead?: string; rightHead?: string }
  | MapWidget
  /** An exact statement, attributed. Never put a paraphrase in quote marks. */
  | { kind: "quote"; text: string; who: string; when?: string; tone?: string }
  | { kind: "scenarios"; title?: string; items: { label: string; text: string; odds?: string; tone?: string }[]; highlight?: number }
  /** A file card: photo (from public/, licensed in the channel's media.json) and typed-out fields. */
  | { kind: "dossier"; name: string; role?: string; photo?: string; focus?: string; fields: [string, string][]; status?: string; tone?: string; /** a country file: the flag (a code in src/stage/Flags.tsx) in the photo's place */ flag?: string }
  /** Terminal output: lines typed one after another; a line starting with "!" is red. */
  | { kind: "log"; title?: string; lines: string[]; tone?: string }
  /** A word whose letters are filled with flags (one flag per letter, cycling), with an optional kicker
   * above and a typed line under it (a title card). */
  | { kind: "flagword"; text: string; flags: string[]; kicker?: string; sub?: string }
  /** A grid of flag tiles that pop in one by one. A tile without `code` (or with `pending`) is a dashed
   * card with a question mark. `highlight` lifts some tiles and dims the rest; `shown` = the grid was on
   * screen in the previous beat (no pop-in). */
  | { kind: "flags"; title?: string; items: { code?: string; label: string; sub?: string; pending?: boolean }[]; highlight?: number[]; shown?: boolean; cols?: number }
  /** A rotating wireframe globe with highlighted countries, pins and arcs. */
  | { kind: "globe"; title?: string; rotate?: LonLat; spin?: number; regions?: { names: string[]; tone: string; label?: string; at?: LonLat }[]; pins?: { at: LonLat; label?: string; tone?: string }[]; arcs?: { from: LonLat; to: LonLat; tone?: string }[] };

/** A point on the map: [longitude, latitude]. */
export type LonLat = [number, number];

/** World map (Natural Earth 1:110m). Country names as in src/map/world.ts, or a group: "@americas",
 * "@europe", "@formerSoviet", "@eastAsia", "@gulf", "@brics", "@bricsPartners" (see src/map/world.ts). */
export type MapWidget = {
  kind: "map";
  title?: string;
  /** A preset ("world", "europe", "ukraine", "eastAsia", "taiwan", "americas", "greenland", "middleEast", "hormuz", "eurasia", "crimea", "africa", "southAsia", "oceania") or a [west, south, east, north] box. */
  focus?: string | [number, number, number, number];
  /** Start from this view and fly to `focus` during the first second. */
  from?: string | [number, number, number, number];
  regions?: { names: string[]; tone: string; label?: string; at?: LonLat; size?: number; /** already visible (no fade-in) */ shown?: boolean }[];
  /** Central longitude of the projection (default 0; 105 puts China in the middle). */
  center?: number;
  /** Outlined areas that are not countries (a disputed zone, a shipping lane's box): straight dashed
   * edges between the `points`, drawn on in the reveal order after the regions, with a faint fill. */
  zones?: { points: LonLat[]; tone?: string; label?: string; at?: LonLat; size?: number; /** already visible (no draw-on) */ shown?: boolean }[];
  pins?: { at: LonLat; label?: string; tone?: string }[];
  arrows?: { from: LonLat; to: LonLat; tone?: string; label?: string }[];
  /** Draw the map under the stage (set "none"): the cast stands in front of it. */
  under?: boolean;
  /** Reveal everything at once (no staggered fills). */
  instant?: boolean;
};

/** B-roll: a photo or clip from public/ (license recorded in the channel's media.json). */
export type Media = {
  src: string;
  /** center = full frame (default); left/right = a framed inset that leaves room for the cast. */
  side?: "center" | "left" | "right";
  /** Seconds into a video clip to start from. */
  from?: number;
  /** Slow camera move on photos (Ken Burns). Default "in". */
  move?: "in" | "out" | "left" | "right" | "none";
  /** Lower-third label ("HARBOUR, 1950"). */
  caption?: string;
  /** Keep the archive look (sepia) on top of the picture. */
  sepia?: boolean;
  /** Point of interest as CSS object-position ("50% 30%"): what stays in frame, and where the camera move zooms. */
  focus?: string;
  /** Enlarge the picture around `focus` (2 = twice as close): a detail of a large scan (a map's legend)
   * without cutting a separate file. The `focus` point moves toward the middle of the frame, as far as
   * the picture still fills it. */
  zoom?: number;
  /** Data look: a veil in the background colour over the picture (0.45 = 45%), so a title on a bright
   * photo stays readable (a Short's cover). */
  dim?: number;
  /** Data look: "green" = a cool monochrome (the default in the dark mood), "none" = original colours
   * (the default in the bright mood, where "green" asks for the monochrome). */
  tint?: "green" | "none";
  /** Data look: the header line on the frame ("ARCHIVE // 1950"). */
  label?: string;
};

export type WidgetSide = "center" | "left" | "right" | "top";

export type Beat = {
  /** Narration word(s) where this beat starts. The first beat of a scene starts with the scene. */
  cue?: string;
  /** Seconds after the cue word starts (a reaction shot in the pause after a line: cue the last word). */
  offset?: number;
  /** Background. Inherited from the previous beat (across scenes) when omitted. */
  set?: SetId;
  /** Night/inverted palette. Inherited together with `set`; giving `set` alone resets it to false. */
  dark?: boolean;
  /** Text on the set (meeting room screen, lobby logo, building sign). */
  setText?: string;
  /** Re-use the previous beat's cast, props, notes and fx; fields given here replace them. */
  keep?: boolean;
  cast?: (string | Actor)[];
  props?: (string | PropItem)[];
  widget?: Widget & { side?: WidgetSide };
  notes?: (string | Note)[];
  fx?: Fx | Fx[];
  /** HUD stat changes from this beat on (merged into the running HUD). */
  hud?: Stat;
  zoom?: "in" | "out" | "none" | "punch";
  /** Camera shot on the cartoon stage: "wide" (default), "close:who", "medium:who", "two:a,b",
   * "ots:from>to" (over the shoulder of `from`, looking at `to`), "low:who", "high", plus an optional
   * move "+push", "+pull", "+orbit" or "+pan". The stage zooms onto the framing. */
  camera?: string;
  /** B-roll on top of (or beside) the stage. */
  media?: Media;
  /** Colour treatment of the stage: "sepia" for an archive feel. Inherited with `set` like `dark`. */
  tone?: "sepia" | "none";
  /** Extra sound effects: "name[@seconds][*volume]"; negative seconds count back from the end of the beat. */
  sfx?: string[];
  /** false = no automatic sound effects on this beat (cut glitch, widget sounds). */
  sfxAuto?: boolean;
};

/** One spoken line of a dialogue scene. `who` is "narrator" (the episode's Kokoro voice) or a cast id
 * with a character voice in voice/voices.json. */
export type Line = { who: string; text: string; /** seconds of silence after the line */ pause?: number };

export type Scene = {
  id: string;
  /** Starts a YouTube chapter. */
  chapter?: string;
  /** Day card + top-left counter ("DAY 1", "Monday, 8:59 AM"). */
  day?: { label: string; sub?: string };
  /** HUD stat changes for this scene (merged into the running HUD). */
  hud?: Stat;
  noHud?: boolean;
  /** What is said. A dialogue scene gives `lines` instead; its narration is then the lines joined. */
  narration: string;
  lines?: Line[];
  beats: Beat[];
  /** Extra seconds of picture after the narration (end card). */
  holdSec?: number;
  /** This scene's narration speed, instead of the episode's (a faster hook). */
  speed?: number;
  /** Pause lengths for this scene, merged over the episode's `pacing` (shorter pauses for a hook). */
  pacing?: Pacing;
  /** A soundbite: the scene's sound is cut from a recording, `src` between `from` and `to` seconds,
   * instead of the narrator. `narration` is then the exact transcript of the cut (captions, cues);
   * `npm run episode:audio` times its words with Whisper and warns where they differ from what is heard.
   * A beat whose `media.src` is the same file, with no `from`, plays the picture in sync. */
  bite?: Bite;
};

export type Bite = { src: string; from: number; to: number };

export type Pacing = Record<string, number | boolean>;

export type Thumb = {
  /** Big text; wrap words in *stars* for the accent color. */
  text: string;
  sub?: string;
  bg?: string;
  /** Colour of the *starred* words: a tone ("red") or a hex colour. Data look default: the brand accent. */
  accent?: string;
  set?: SetId;
  dark?: boolean;
  cast?: (string | Actor)[];
  props?: (string | PropItem)[];
  notes?: (string | Note)[];
  chip?: string;
  fx?: Fx | Fx[];
  /** Data look: photos (from public/, licensed in media.json) side by side behind the title. */
  photos?: string[];
  /** CSS object-position per photo. */
  photoFocus?: string[];
  /** Enlarge a photo around its `photoFocus` (1.6 = closer), to match faces from a wide shot and a portrait. */
  photoZoom?: number[];
  /** Data look: a picture behind everything, in its own colours (a historical map); the `photos`
   * then stand in front of it on the right (a video) or across the middle (a Short), feathered into it. */
  backdrop?: string;
  backdropFocus?: string;
  /** Enlarge the backdrop around `backdropFocus` (1.35 = 35% closer), e.g. to keep a map's legend out of frame. */
  backdropZoom?: number;
  /** Data look: draw the title (`text`, without stars and line breaks) in letters filled with these
   * flags, one per letter; `sub` then becomes a big second line (*stars* in the accent). */
  flags?: string[];
  /** Data look without photos: a drawn picture behind the title instead ("globe" = the wireframe globe,
   * "map" = a world map with `regions`). Default: "globe". */
  art?: "globe" | "map";
  /** For `art: "map"`: countries or groups to light up (as in a map widget's regions). */
  regions?: { names: string[]; tone: string }[];
};

export type Look = "line" | "cel" | "terminal";

export type Episode = {
  /** "ep01". Unique inside its channel; letters and digits only (no dash). A Short is usually "ep01s",
   * an Instagram video "ep01i". */
  id: string;
  /** Set by the engine: the channel folder this episode lives in (channels/<channel>/episodes/). */
  channel: string;
  /** "terminal" (the dark data look), "cel" (painted cartoon sets) or "line" (cartoon line art).
   * Default: the channel's `look`. */
  look?: Look;
  /** Data look: "bright" lifts it (softer scanlines and vignette, photos in their own colours by
   * default; use the "aurora" set). Default: the channel's `mood`. */
  mood?: "dark" | "bright";
  /** "video" (default): 1920x1080. "short": a vertical 1080x1920 YouTube Short. "instagram": a vertical
   * 1080x1920 Instagram video that stands on its own. */
  format?: "video" | "short" | "instagram";
  /** Shorts and Instagram videos: the id of the full video. A Short names it in its description; both
   * are filed in its upload folder. */
  parent?: string;
  slug: string;
  /** YouTube title (100 characters at most). */
  title: string;
  /** First lines of the YouTube description (and of the Instagram caption). */
  hook: string;
  /** The question for the comments (description, pinned comment, end card). Default: the channel's `ask`. */
  ask?: string;
  /** Kokoro voice id. Default: the channel's `voice.narrator`. */
  voice: string;
  speed?: number;
  pacing?: Pacing;
  /** A bed id from public/music/catalogue.json. Default: the channel's `music`. */
  music?: string;
  tags?: string[];
  /** Hashtags for the description (default: the first tags) and the Instagram caption (5 at most). */
  hashtags?: string[];
  /** Required for a video (1280x720). Optional for a Short or an Instagram video (its cover): rendered
   * 1080x1920, photos stacked, title low. */
  thumbnail?: Thumb;
  /** Sources for the facts in the narration; listed in the YouTube description. A source without a
   * url is listed by title only (and `npm run episode:check` warns). */
  sources?: { title: string; url?: string }[];
  /** When the facts were last checked (YYYY-MM-DD); goes into the description and names the upload folder. */
  factsAsOf?: string;
  /** The published video's URL, set after upload. A Short's description links its parent's. */
  youtube?: string;
  /** Automatic sound effects on cuts and widget events (default off: effects stay sparse). */
  sfxAuto?: boolean;
  scenes: Scene[];
};

export type WordTiming = { word: string; start: number; end: number; /** speaker of a dialogue line (absent: narrator) */ who?: string };

export type AudioManifest = {
  episodeId: string;
  voice: string;
  speed: number;
  sampleRate: number;
  pacing?: Pacing;
  pronunciationsHash?: string;
  scenes: { id: string; file: string; wordsFile: string; durationSec: number; hash: string | null; narration?: string | null; voice?: string; speed?: number; pacing?: Pacing; bite?: Bite }[];
  totalSec: number;
};

// ---------------------------------------------------------------- channels (channels/<id>/channel.json)

/** Colours of the data look (the "terminal" palette). Every value is a #RRGGBB hex colour except
 * `panel`, which may be any CSS colour (it is usually translucent). */
export type BrandColors = {
  /** Frame background. */
  bg: string;
  /** A lighter shade of the background (glows, gradients). */
  bg2: string;
  /** Panel fill (glass). */
  panel: string;
  /** The one signal colour: kickers, cursors, the spoken caption word, the end-card button. */
  accent: string;
  accentDim: string;
  /** Wireframes and panel borders. */
  line: string;
  lineDim: string;
  /** The background grid. */
  grid: string;
  text: string;
  muted: string;
  /** Headlines. */
  white: string;
  // tones for maps, bars and panels ("tone": "red", ...)
  red: string;
  gold: string;
  blue: string;
  violet: string;
  yellow: string;
  teal: string;
};

/** Google Fonts by family name (see FONT_LIBRARY in src/theme.ts for the ones bundled). */
export type BrandFonts = {
  /** Headlines, title cards, thumbnails. Default: the body font. */
  title?: string;
  /** Captions, panels, labels. Default "Inter". */
  body?: string;
  /** Kickers, data, terminal text. Default "JetBrains Mono". */
  mono?: string;
  /** Font subsets to load (default ["latin"]; add "greek", "cyrillic", "latin-ext", ... for other scripts). */
  subsets?: string[];
};

export type Brand = { colors?: Partial<BrandColors>; fonts?: BrandFonts };

/** Words drawn on screen by the data look; translate them for a channel in another language. */
export type Labels = {
  subscribe: string;
  subscribed: string;
  follow: string;
  following: string;
  /** Header of a `quote` panel ("QUOTE // <who> // <when>"). */
  quote: string;
  /** Header of a `dossier` ("FILE // <name>"). */
  file: string;
  /** Header of a `memo` ("DOCUMENT // <from>"). */
  document: string;
  /** Default title of a `log` panel. */
  log: string;
  /** Default heads of a `versus` widget. */
  versusLeft: string;
  versusRight: string;
  /** Header of the stats panel (HUD). */
  hud: string;
  /** Default header of a full-frame clip or photo. */
  feed: string;
  image: string;
  /** Default end-card question. */
  endcardAsk: string;
  /** The word class after the `logo` widget's term ("noun"). */
  noun: string;
};

/** Editorial targets for one format: narration words [min, max] (warns outside), the runtime to aim for
 * (warns above) and the most allowed (blocks above). */
export type FormatTarget = { words?: [number, number]; targetSec?: number; maxSec?: number };

export type Channel = {
  /** Set by the engine: the folder name under channels/ (lowercase letters, digits and dashes). */
  id: string;
  /** The channel's name, as on YouTube. */
  name: string;
  tagline?: string;
  /** "@handle" on YouTube (and Instagram). */
  handle?: string;
  /** BCP-47 language of the narration and the text ("en"). */
  language?: string;
  /** The title card's default kicker ("Example // Explainer"). */
  kicker?: string;
  /** Default look and mood of its episodes. */
  look?: Look;
  mood?: "dark" | "bright";
  brand?: Brand;
  /** Narrator defaults; an episode (or a scene) can override voice, speed and pacing. */
  voice?: { narrator?: string; speed?: number; pacing?: Pacing };
  /** Default music bed (an id in public/music/catalogue.json). */
  music?: string;
  /** Default question for the comments. */
  ask?: string;
  labels?: Partial<Labels>;
  formats?: { video?: FormatTarget; short?: FormatTarget; instagram?: FormatTarget };
  /** Which editorial checks block a publish render. */
  checks?: {
    /** Every episode lists `sources` (a factual channel): true, or only the episodes of these looks
     * (["terminal"]: the data look needs sources, a cartoon does not). */
    requireSources?: boolean | Look[];
    /** Every episode has `factsAsOf`. */
    requireFactsAsOf?: boolean;
  };
  /** The record under the description's rule. */
  description?: {
    /** Lines after the chapters, before the rule (a channel line, links). */
    footer?: string[];
    /** The AI-voice disclosure. */
    aiVoice?: string;
    /** Credit line for episodes that show a map or globe. */
    mapNote?: string;
    /** Note after "Facts as of ..." (how analysis is marked). */
    analysisNote?: string;
    /** Fold the description to plain ASCII (typographic quotes, dashes and accents). Only for Latin-script
     * channels; `<` and `>` are always removed. */
    ascii?: boolean;
  };
  youtube?: {
    /** The channel title the upload sign-in must belong to (default: `name`). */
    channelTitle?: string;
    /** Playlist for videos, and for Shorts (optional). */
    playlist?: string;
    shortsPlaylist?: string;
    /** YouTube category id: 27 Education, 25 News & Politics, 22 People & Blogs, 23 Comedy, 28 Science & Technology. */
    categoryId?: string;
    /** Default language of title and description, and of the audio. */
    language?: string;
    madeForKids?: boolean;
    /** The "altered or synthetic content" answer. */
    containsSyntheticMedia?: boolean;
  };
};
