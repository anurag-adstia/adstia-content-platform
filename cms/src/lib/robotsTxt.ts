/**
 * Checks on the robots.txt a site's SEO settings hold (frontend/web serves it; empty means the
 * default rules). The one mistake refused is blocking every crawler from the whole site.
 */

/** True when the text disallows "/" for every crawler (a `User-agent: *` group). */
export function blocksWholeSite(text: string): boolean {
  let agents: string[] = [];
  let inRules = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    const match = /^([a-z-]+)\s*:\s*(.*)$/i.exec(line);
    if (!match) continue;
    const key = match[1]!.toLowerCase();
    const value = match[2]!.trim();
    if (key === 'user-agent') {
      // A user-agent after rules starts a new group.
      if (inRules) {
        agents = [];
        inRules = false;
      }
      agents.push(value);
    } else if (key === 'allow' || key === 'disallow') {
      inRules = true;
      if (key === 'disallow' && value === '/' && agents.includes('*')) return true;
    }
  }
  return false;
}

/** Field validation for the robots.txt text. */
export const validateRobotsTxt = (value: unknown): true | string =>
  typeof value === 'string' && blocksWholeSite(value)
    ? '"Disallow: /" for every crawler removes the whole site from search engines. Leave it out, or block only the paths you mean.'
    : true;
