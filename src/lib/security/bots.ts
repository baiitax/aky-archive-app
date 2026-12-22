const BOT_UA_REGEX = /bot|crawler|spider|crawling|slurp|bingpreview|facebookexternalhit|headlesschrome|phantomjs|selenium|playwright|puppeteer|wget|libwww/i;

export function isBotUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent || !userAgent.trim()) return true;
  return BOT_UA_REGEX.test(userAgent);
}
