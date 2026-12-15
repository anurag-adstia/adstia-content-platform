/** The id quote links jump to ("#zipCode", e.g. the table of contents' "Compare quotes"). */
export const ZIP_ANCHOR = 'zipCode';

type Page = Pick<Document, 'getElementById' | 'querySelector'>;

/**
 * Whether a ZIP form's field holds the page's one "#zipCode" id, once the page is in the
 * browser. A hero form holds it from the server render; it lets go when an earlier form has it
 * (two heroes). Another form takes it only when no form has it and it is the first ZIP form on
 * the page. So the id stays on one field, the first form, as when every form had it.
 */
export function holdsZipAnchor(
  page: Page,
  input: Element | null,
  form: Element | null,
  holds: boolean,
): boolean {
  const current = page.getElementById(ZIP_ANCHOR);
  if (holds) return !current || current === input;
  return !current && form !== null && page.querySelector('form.zipcodeForm') === form;
}
