/**
 * Keeps the studio's Tailwind theme and reset inside `.studio` (docs/architecture/studio-in-admin.md
 * §5). Runs after Tailwind, on the studio's stylesheet only:
 * - theme variables are declared on `.studio` instead of `:root, :host`, so names Payload also
 *   uses (colours, fonts) keep Payload's values on its own screens;
 * - the reset (Tailwind's preflight, layer `base`) is wrapped in `@scope (.studio)`, with `html`
 *   and `:host` meaning the studio's root element;
 * - sizes in rem become px at 16px per rem: Payload sets the page's root font size to 13px, and
 *   the studio is designed at 16px.
 */
const REM = /(-?\d*\.?\d+)rem\b/g;
const px = (value) => value.replace(REM, (_, n) => `${+(Number(n) * 16).toFixed(4)}px`);

const STUDIO_CSS = /[\\/]src[\\/]studio[\\/].*\.css$/;

const plugin = () => ({
  postcssPlugin: 'studio-scope',
  Once(root, { AtRule }) {
    if (!STUDIO_CSS.test(root.source?.input.file ?? '')) return;
    root.walkDecls((decl) => {
      if (decl.value.includes('rem')) decl.value = px(decl.value);
    });
    root.walkAtRules('media', (media) => {
      if (media.params.includes('rem')) media.params = px(media.params);
    });
    root.walkAtRules('layer', (layer) => {
      if (!layer.nodes) return;
      if (layer.params === 'theme') {
        layer.walkRules((rule) => {
          if (rule.selectors.every((s) => s === ':root' || s === ':host'))
            rule.selector = '.studio';
        });
      }
      if (layer.params === 'base') {
        layer.walkRules((rule) => {
          rule.selectors = rule.selectors.map((s) =>
            s === 'html' || s === ':host' ? ':scope' : s,
          );
        });
        const scope = new AtRule({ name: 'scope', params: '(.studio)' });
        scope.append(layer.nodes.map((node) => node.clone()));
        layer.removeAll();
        layer.append(scope);
      }
    });
  },
});
plugin.postcss = true;

export default plugin;
