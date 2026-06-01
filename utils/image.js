/** 本地默认占位图（避免 example.com / via.placeholder.com 等失效外链） */
const PLACEHOLDER = "/images/placeholder.png";

const BAD_HOST = /example\.com|via\.placeholder\.com/i;

function safeImageUrl(url) {
  if (!url || typeof url !== "string") return PLACEHOLDER;
  if (BAD_HOST.test(url)) return PLACEHOLDER;
  return url;
}

module.exports = { PLACEHOLDER, safeImageUrl };
