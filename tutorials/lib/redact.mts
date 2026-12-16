/**
 * Masks secrets in what the tools print. Playwright's errors carry the URL it was opening and a log
 * of its calls, values included: a sign-in redirect can hold a session token in its URL, and a
 * sign-in form's fill() holds the password. These commands usually run inside Claude Code, so
 * whatever they print ends up in a transcript. Every entry point prints its errors through here
 * (runMain).
 */

/** Query or fragment parameters that carry a session or a secret. */
const SECRET_PARAMS =
  /([?&#;](?:auth-token|session-id|app-token|access_token|id_token|refresh_token|token|code|password|secret|sig|signature)=)[^&#\s"'`)<>]+/gi;
const BEARER = /\b(Bearer\s+)[\w.~+/=-]+/gi;
/** Environment variables whose value is a secret: MY_APP_PASSWORD, TUTORIAL_PASSWORD, *_SECRET, *_TOKEN. */
const SECRET_NAMES = /(PASSWORD|PASS|SECRET|TOKEN)$/i;

/** The secret values in the environment, longest first, and the forms they're printed in. */
function secretValues() {
  const values = new Set<string>();
  for (const [name, value] of Object.entries(process.env)) {
    if (!value || value.length < 4 || !SECRET_NAMES.test(name)) continue;
    values.add(value);
    values.add(encodeURIComponent(value));
    values.add(JSON.stringify(value).slice(1, -1));
  }
  return [...values].sort((a, b) => b.length - a.length);
}

/** `text` with session tokens, bearer tokens and the environment's secrets replaced by ***. */
export function redact(text: string): string {
  let out = text.replace(SECRET_PARAMS, "$1***").replace(BEARER, "$1***");
  for (const value of secretValues()) out = out.split(value).join("***");
  return out;
}

/** What to print for an error: its message, masked. */
export function errorMessage(error: unknown): string {
  return redact(error instanceof Error ? error.message : String(error));
}

/**
 * Runs a command's main, and prints any error it ends with (thrown, rejected or uncaught) masked,
 * instead of Node's own report, which would print the message and stack as they are.
 */
export function runMain(main: () => Promise<unknown>) {
  const fail = (error: unknown) => {
    console.error(errorMessage(error));
    process.exit(1);
  };
  process.on("uncaughtException", fail);
  process.on("unhandledRejection", fail);
  main().catch(fail);
}
