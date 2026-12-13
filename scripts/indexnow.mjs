// Tells IndexNow search engines (Bing, and through it DuckDuckGo; also Yandex,
// Seznam and Naver) which pages exist, so changes are picked up sooner.
// Google and Brave do not use IndexNow. Run after a deploy: npm run indexnow
const SITE = "https://shineakhanda.dev";
// Public by design: the protocol checks it against /<key>.txt on the site.
const KEY = "330a3a8b75dc92c8a38a3c0427669988";

async function get(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.text();
}

const served = (await get(`${SITE}/${KEY}.txt`)).trim();
if (served !== KEY) throw new Error("The IndexNow key file is not live yet. Deploy first.");

const sitemap = await get(`${SITE}/sitemap.xml`);
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map((match) => match[1])
  .filter((url) => url.startsWith(SITE));
if (urlList.length === 0) throw new Error("No URLs found in the sitemap.");

const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host: new URL(SITE).host,
    key: KEY,
    keyLocation: `${SITE}/${KEY}.txt`,
    urlList,
  }),
});
if (response.status !== 200 && response.status !== 202) {
  throw new Error(`IndexNow returned ${response.status}: ${await response.text()}`);
}
console.log(`Submitted ${urlList.length} URLs to IndexNow (${response.status}).`);
