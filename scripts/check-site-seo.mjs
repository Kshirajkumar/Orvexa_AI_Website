import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { access, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const manifest = JSON.parse(await readFile('site-pages.json', 'utf8'));
const vercel = JSON.parse(await readFile('vercel.json', 'utf8'));
const sitemap = await readFile('dist/sitemap.xml', 'utf8');
const robots = await readFile('dist/robots.txt', 'utf8');
const llms = await readFile('dist/llms.txt', 'utf8');
const screenshotHashes = new Set();
const sitemapUrls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
const socialImagePages = manifest.pages.filter((page) => page.socialImage !== false);

assert.ok(robots.includes(`Sitemap: ${manifest.siteUrl}/sitemap.xml`));
assert.ok(!sitemap.includes('/portal'));
assert.ok(!sitemap.includes('/verify-email'));
assert.equal(sitemapUrls.length, manifest.pages.filter((page) => page.indexable).length);
for (const section of [
  '## Audience and access',
  '## Product status',
  '## Accuracy, safety, and product limits',
  '## Guidance for AI assistants and search agents',
  '## Product and workflow',
  '## Access and policies',
  '## Website navigation'
]) {
  assert.ok(llms.includes(section), `AI-readable guide section: ${section}`);
}
assert.ok(llms.includes('Orvexa does not currently file tax returns'));
assert.ok(llms.includes('not currently available to download'));
for (const name of ['TaxFlow AI', 'Taxflow.AI']) {
  assert.ok(!llms.includes(name), `legacy brand name absent from llms.txt: ${name}`);
}
const portalPage = manifest.pages.find((page) => page.path === '/portal');
assert.ok(portalPage);
assert.ok(llms.includes(`[${portalPage.title}](${manifest.siteUrl}/portal)`));
assert.ok(llms.includes('not publicly specified instead of guessing'));

for (const page of manifest.pages) {
  const routeHtml = page.path === '/'
    ? 'dist/index.html'
    : resolve('dist', page.path.slice(1), 'index.html');
  const html = await readFile(routeHtml, 'utf8');
  const canonicalUrl = `${manifest.siteUrl}${page.path === '/' ? '' : page.path}`;
  const imageUrl = `${manifest.siteUrl}/social/${page.slug}.png`;
  const hasSocialImage = page.socialImage !== false;
  const meta = {
    title: html.match(/<title>(.*?)<\/title>/)?.[1],
    description: html.match(/<meta name="description" content="([^"]*)" \/>/)?.[1],
    canonical: html.match(/<link rel="canonical" href="([^"]+)" \/>/)?.[1],
    robots: html.match(/<meta name="robots" content="([^"]+)" \/>/)?.[1],
    openGraphTitle: html.match(/<meta property="og:title" content="([^"]*)" \/>/)?.[1],
    openGraphSiteName: html.match(/<meta property="og:site_name" content="([^"]*)" \/>/)?.[1],
    openGraphDescription: html.match(/<meta property="og:description" content="([^"]*)" \/>/)?.[1],
    author: html.match(/<meta name="author" content="([^"]*)" \/>/)?.[1],
    openGraphUrl: html.match(/<meta property="og:url" content="([^"]+)" \/>/)?.[1],
    openGraphImage: html.match(/<meta property="og:image" content="([^"]+)" \/>/)?.[1],
    twitterCard: html.match(/<meta name="twitter:card" content="([^"]+)" \/>/)?.[1],
    twitterImage: html.match(/<meta name="twitter:image" content="([^"]+)" \/>/)?.[1]
  };

  assert.equal(meta.title, `${page.title} | Orvexa`, `${page.path} title`);
  assert.equal(meta.description, page.description, `${page.path} description`);
  assert.equal(meta.canonical, canonicalUrl, `${page.path} canonical URL`);
  assert.equal(meta.robots, page.indexable ? 'index, follow, max-image-preview:large' : 'noindex, nofollow', `${page.path} robots`);
  assert.equal(meta.openGraphTitle, page.title, `${page.path} Open Graph title`);
  assert.equal(meta.openGraphSiteName, 'Orvexa', `${page.path} Open Graph site name`);
  assert.equal(meta.openGraphDescription, page.description, `${page.path} Open Graph description`);
  assert.equal(meta.author, 'Orvexa', `${page.path} author`);
  assert.equal(meta.openGraphUrl, canonicalUrl, `${page.path} Open Graph URL`);
  assert.equal(meta.openGraphImage, hasSocialImage ? imageUrl : undefined, `${page.path} Open Graph screenshot URL`);
  assert.equal(meta.twitterCard, hasSocialImage ? 'summary_large_image' : 'summary', `${page.path} Twitter card`);
  assert.equal(meta.twitterImage, hasSocialImage ? imageUrl : undefined, `${page.path} Twitter image URL`);
  assert.ok(sitemapUrls.includes(canonicalUrl) === page.indexable, `${page.path} sitemap inclusion`);

  if (hasSocialImage) {
    const imagePath = resolve('dist/social', `${page.slug}.png`);
    await access(imagePath);
    const screenshot = await readFile(imagePath);
    assert.equal(screenshot.toString('hex', 0, 4), '89504e47', `${page.path} PNG signature`);
    assert.equal(screenshot.readUInt32BE(16), 1200, `${page.path} screenshot width`);
    assert.equal(screenshot.readUInt32BE(20), 630, `${page.path} screenshot height`);
    screenshotHashes.add(createHash('sha256').update(screenshot).digest('hex'));
  }

  const jsonLd = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1];
  assert.ok(jsonLd, `${page.path} JSON-LD`);
  const schema = JSON.parse(jsonLd);
  const organization = schema['@graph'].find((entity) => entity['@type'] === 'Organization');
  assert.equal(organization.name, 'Orvexa');
  const website = schema['@graph'].find((entity) => entity['@type'] === 'WebSite');
  assert.equal(website.name, 'Orvexa');
  const webpage = schema['@graph'].find((entity) => ['WebPage', 'CollectionPage'].includes(entity['@type']));
  assert.equal(webpage.name, page.title);
  assert.equal(webpage.keywords, page.topics.join(', '));
  assert.equal(Boolean(webpage.primaryImageOfPage), hasSocialImage, `${page.path} structured-data image`);

  if (page.path !== '/') {
    assert.ok(
      vercel.rewrites.some((rewrite) => rewrite.source === page.path && rewrite.destination === `${page.path}/index.html`),
      `${page.path} Vercel route rewrite`
    );
  }
  if (page.indexable) {
    assert.ok(llms.includes(`[${page.title}](${canonicalUrl})`), `${page.path} AI-readable index link`);
    for (const topic of page.topics) assert.ok(llms.includes(topic), `${page.path} AI-readable topic: ${topic}`);
  }
  console.log(`Verified ${page.path}: SEO metadata, structured data, sitemap${hasSocialImage ? ', and screenshot' : ''}`);
}

assert.equal(screenshotHashes.size, socialImagePages.length, 'each social-image page should have its own screenshot');
assert.ok(await readFile('dist/sitemap/index.html', 'utf8'));
assert.ok((await readFile('dist/sitemap/index.html', 'utf8')).includes('og:title'));
console.log(`Verified ${sitemapUrls.length} indexable sitemap URLs and ${screenshotHashes.size} distinct page screenshots.`);
