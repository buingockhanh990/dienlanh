import { existsSync, readFileSync, readdirSync } from 'node:fs';

const SOURCE_URL = 'https://buingockhanh990.github.io/dienlanh/';
const errors = [];
const pages = readdirSync('.').filter((file) => file.endsWith('.html'));
const html = new Map(pages.map((page) => [page, readFileSync(page, 'utf8')]));

const checkLinks = (page, text) => {
  for (const [, link] of text.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    if (/^(?:[a-z]+:|\/\/)/i.test(link)) {
      continue;
    }
    const [path, anchor] = link.split('#');
    const target = path.split('?')[0] || page;
    if (!existsSync(target)) {
      errors.push(`${page}: không tìm thấy ${link}`);
    } else if (anchor && html.has(target) && !html.get(target).includes(`id="${anchor}"`)) {
      errors.push(`${page}: không có mục #${anchor} trong ${target}`);
    }
  }
};

const checkSchema = (page, text) => {
  for (const [, json] of text.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
    try {
      JSON.parse(json);
    } catch (error) {
      errors.push(`${page}: dữ liệu cấu trúc sai JSON (${error.message})`);
    }
  }
};

const titles = new Map();
for (const [page, text] of html) {
  checkLinks(page, text);
  checkSchema(page, text);
  const title = text.match(/<title>([^<]+)<\/title>/)?.[1];
  if (!title) {
    errors.push(`${page}: thiếu title`);
  } else if (titles.has(title)) {
    errors.push(`${page}: trùng title với ${titles.get(title)}`);
  }
  titles.set(title, page);
  if (text.match(/<h1[\s>]/g)?.length !== 1) {
    errors.push(`${page}: phải có đúng một h1`);
  }
  if (!text.includes('name="robots" content="noindex"') && !text.includes(`rel="canonical" href="${SOURCE_URL}`)) {
    errors.push(`${page}: thiếu canonical`);
  }
}

for (const [, url] of readFileSync('sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) {
  const path = url.replace(SOURCE_URL, '') || 'index.html';
  if (!existsSync(path)) {
    errors.push(`sitemap.xml: không tìm thấy ${url}`);
  }
}

await import(`${process.cwd()}/js/config.js`);
await import(`${process.cwd()}/js/search-index.js`);
for (const [url] of globalThis.SEARCH_INDEX) {
  if (!existsSync(url.split('#')[0])) {
    errors.push(`search-index.js: không tìm thấy ${url}`);
  }
}
if (!/^[\d\s.+-]{8,}$/.test(globalThis.SITE_CONFIG.phone)) {
  console.log('::warning file=js/config.js::Chưa điền số điện thoại thật, nút Gọi và Zalo chưa hoạt động.');
}

for (const error of errors) {
  console.log(`::error::${error}`);
}
console.log(`Đã kiểm tra ${pages.length} trang, ${errors.length} lỗi.`);
process.exitCode = errors.length > 0 ? 1 : 0;
