import { QueryProvider } from "../shared/providers/query-provider";
import { CartProvider } from "../modules/marketplace/client";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import type { SiteContentDto } from "../modules/content/public-contracts";
import { HomePage } from "../modules/home/components/home-page";
import { ContentImage } from "../shared/ui/content-image";
import { toProductCard, selectProducts } from "../modules/home/content-adapter";

const renderHome = (content: SiteContentDto) => renderToStaticMarkup(<QueryProvider><CartProvider><HomePage content={content} /></CartProvider></QueryProvider>);

const check = () => {
  const content = JSON.parse(readFileSync(0, "utf8")) as SiteContentDto;
  const marker = "Published story paragraph <script>not executable</script>";
  content.stories.forEach((story) => { story.body = [marker]; });
  const html = renderHome(content);
  assert.ok(!html.includes('/arusa/images/')); assert.ok(!html.includes('/arusa/videos/'));
  assert.ok(html.includes('/api/media/')); assert.ok(!html.includes('<script>not executable</script>'));
  assert.ok(!html.includes(marker), "Story bodies belong on the detail page");
  for (const story of content.stories) assert.ok(html.includes(`/blog/${story.slug}`));
  for (const section of content.home.sections) assert.ok(html.includes(`id="${section.id}"`));
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((item) => item[1]);
  assert.equal(ids.length, new Set(ids).size, "Duplicate DOM IDs");
  const reversed = { ...content, home: { sections: [content.home.sections[0], ...content.home.sections.slice(1).reverse()] } };
  const reverseHtml = renderHome(reversed);
  let previous = -1;
  for (const section of reversed.home.sections) { const position = reverseHtml.indexOf(`id="${section.id}"`); assert.ok(position > previous); previous = position; }
  const withoutStories = { ...content, home: { sections: content.home.sections.filter((section) => section.type !== "stories") } };
  assert.ok(!renderHome(withoutStories).includes(marker.split(' <')[0]));
  const sample = content.products[0];
  assert.equal(toProductCard({ ...sample, price: { kind: "display", label: "$4,990" } }, "en").priceLabel, "$4,990");
  assert.equal(toProductCard({ ...sample, price: { kind: "money", amountMinor: 12345, currency: "USD" } }, "en").priceLabel, "$123.45");
  assert.equal(toProductCard({ ...sample, price: { kind: "money", amountMinor: 12345, currency: "JPY" } }, "en").priceLabel, "¥12,345");
  assert.deepEqual(selectProducts([content.products[1].id, sample.id], content.products, "en").map((item) => item.id), [content.products[1].id, sample.id]);
  assert.deepEqual(selectProducts([], content.products, "en"), []);
  const crop = renderToStaticMarkup(<ContentImage image={{ src: sample.image.src, alt: "Crop check", width: 1000, height: 500, crop: { x: 0.25, y: 0.1, width: 0.5, height: 0.6 } }} sizes="100vw" />);
  assert.ok(crop.includes('viewBox="250 50 500 300"')); assert.ok(crop.includes('aria-label="Crop check"'));
  const decorative = renderToStaticMarkup(<ContentImage image={{ src: sample.image.src, alt: "", decorative: true, width: 1000, height: 500, crop: { x: 0, y: 0, width: 1, height: 1 } }} sizes="100vw" />);
  assert.ok(decorative.includes('aria-hidden="true"'));
  console.log("Homepage SSR checks passed: published DTO rendering, story detail links, section order/visibility, unique IDs, price units, product order, responsive media and normalized crop. Browser interactions require manual review.");
};
check();
