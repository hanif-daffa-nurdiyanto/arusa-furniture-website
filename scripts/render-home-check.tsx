import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import type { SiteContentDto } from "../modules/content/public-contracts";
import { HomePage } from "../modules/home/components/home-page";
import { ContentImage } from "../shared/ui/content-image";
import { toProductCard, selectProducts } from "../modules/home/content-adapter";

const check = () => {
  const content = JSON.parse(readFileSync(0, "utf8")) as SiteContentDto;
  const marker = "Published story paragraph <script>not executable</script>";
  content.stories.forEach((story) => { story.body = [marker]; });
  const html = renderToStaticMarkup(<HomePage content={content} />);
  assert.ok(!html.includes('/arusa/images/')); assert.ok(!html.includes('/arusa/videos/'));
  assert.ok(html.includes('/api/media/')); assert.ok(!html.includes('<script>not executable</script>'));
  assert.ok(html.includes('Published story paragraph &lt;script&gt;not executable&lt;/script&gt;'));
  for (const section of content.home.sections) assert.ok(html.includes(`id="${section.id}"`));
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((item) => item[1]);
  assert.equal(ids.length, new Set(ids).size, "Duplicate DOM IDs");
  const reversed = { ...content, home: { sections: [content.home.sections[0], ...content.home.sections.slice(1).reverse()] } };
  const reverseHtml = renderToStaticMarkup(<HomePage content={reversed} />);
  let previous = -1;
  for (const section of reversed.home.sections) { const position = reverseHtml.indexOf(`id="${section.id}"`); assert.ok(position > previous); previous = position; }
  const withoutStories = { ...content, home: { sections: content.home.sections.filter((section) => section.type !== "stories") } };
  assert.ok(!renderToStaticMarkup(<HomePage content={withoutStories} />).includes(marker.split(' <')[0]));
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
  console.log("Homepage SSR checks passed: published DTO rendering, complete body and escaping, section order/visibility, unique IDs, price units, product order, responsive media and normalized crop. Browser interactions require manual review.");
};
check();
