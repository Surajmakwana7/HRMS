// The app only accepts known hosts, so it is called by its local name.
const APP = "http://localhost:3000";
// How that name appears in the links the API builds to uploaded files.
const APP_LINK = "https://localhost:3000";

/** Passes every request on to the app through the private tunnel. */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const target = new URL(url.pathname + url.search, APP);
    const forwarded = new Request(target, request);
    forwarded.headers.set("X-Forwarded-Proto", "https");
    const response = await env.APP.fetch(forwarded, { redirect: "manual" });

    if (!response.headers.get("content-type")?.includes("application/json")) return response;
    const body = (await response.text()).replaceAll(APP_LINK, url.origin);
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.delete("content-encoding");
    return new Response([204, 304].includes(response.status) ? null : body, { status: response.status, headers });
  },
};
