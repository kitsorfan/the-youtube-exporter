/**
 * A plain HTTP request, for the doctor's "is the app running?" check.
 */
import { request as httpsRequest } from "node:https";

export interface Answer {
  status: number;
  text: string;
}

/**
 * An HTTP request, like fetch (redirects not followed). A local dev server on https often has a
 * self-signed certificate, so an https://localhost request accepts it: that request only, rather
 * than turning certificate checks off for the whole process, and for every other host they stay on.
 */
export function request(
  url: string,
  init: { method?: string; headers?: Record<string, string>; body?: string; timeoutMs?: number } = {}
): Promise<Answer> {
  const target = new URL(url);
  const local = target.hostname === "localhost" || target.hostname === "127.0.0.1";
  if (target.protocol !== "https:" || !local) {
    return fetch(url, {
      method: init.method,
      headers: init.headers,
      body: init.body,
      redirect: "manual",
      signal: init.timeoutMs ? AbortSignal.timeout(init.timeoutMs) : undefined,
    }).then(async (res) => ({ status: res.status, text: await res.text() }));
  }
  return new Promise((resolve, reject) => {
    const req = httpsRequest(
      target,
      { method: init.method ?? "GET", headers: init.headers, rejectUnauthorized: false, timeout: init.timeoutMs },
      (res) => {
        let text = "";
        res.setEncoding("utf8");
        res.on("data", (chunk: string) => (text += chunk));
        res.on("end", () => resolve({ status: res.statusCode ?? 0, text }));
        res.on("error", reject);
      }
    );
    req.on("timeout", () => req.destroy(new Error(`${url} did not answer in ${init.timeoutMs} ms`)));
    req.on("error", reject);
    req.end(init.body);
  });
}
