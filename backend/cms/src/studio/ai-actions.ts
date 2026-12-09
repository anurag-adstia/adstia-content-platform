'use server';

import { checkAssist, tidyOptions } from '@/studio/lib/ai/assist';
import { buildArticlePage } from '@/studio/lib/ai/build';
import { checkEdit, tidyEdit } from '@/studio/lib/ai/edit';
import { checkBrief, checkPlan } from '@/studio/lib/ai/input';
import { AiFailure } from '@/studio/lib/ai/openrouter';
import { aiEnabled, aiProvider } from '@/studio/lib/ai/provider';
import type { AiAssistAnswer, AiPageEdit, AiPagePlan, AiResult } from '@/studio/lib/ai/types';
import { actionEditor } from '@/studio/lib/cms';
import { getSchema } from '@/studio/lib/schema-server';

/**
 * AI server actions (docs/architecture/studio-ai.md §3–§6). Each checks the STUDIO_AI switch
 * and the editor's session first; the page is created with the editor's own session, so the
 * CMS checks access as for any new page.
 */

const OFF = 'AI is turned off for this studio.';
const SIGNED_OUT = 'Your session has ended. Sign in again.';
const FAILED = 'AI could not answer. Try again.';
const UNREACHABLE = 'The CMS cannot be reached. Try again.';

/** A provider error: its own message when it is meant for the editor, else a general one. */
function failed(error: unknown): { ok: false; message: string } {
  if (error instanceof AiFailure) return { ok: false, message: error.message };
  console.error('[studio ai]', error);
  return { ok: false, message: FAILED };
}

const positive =(value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

/** Step 1 → 2 of New page with AI: a plan to review. */
export async function planPageWithAi(brief: unknown): Promise<AiResult<AiPagePlan>> {
  if (!aiEnabled()) return { ok: false, message: OFF };
  if (!(await actionEditor())) return { ok: false, message: SIGNED_OUT };
  const checked = checkBrief(brief);
  if (!checked.ok) return checked;
  const provider = aiProvider();
  try {
    return { ok: true, data: await provider.planPage(checked.value), sample: provider.sample };
  } catch (error) {
    return failed(error);
  }
}

/** Step 3: write the reviewed plan, build the page fields and create the draft. */
export async function createPageWithAi(input: {
  siteId: number;
  folder: number | null;
  brief: unknown;
  plan: unknown;
}): Promise<AiResult<{ id: number; skipped: string[] }>> {
  if (!aiEnabled()) return { ok: false, message: OFF };
  if (!positive(input?.siteId)) return { ok: false, message: 'Bad request.' };
  const brief = checkBrief(input.brief);
  if (!brief.ok) return brief;
  const plan = checkPlan(input.plan);
  if (!plan.ok) return plan;
  const cms = await actionEditor();
  if (!cms) return { ok: false, message: SIGNED_OUT };

  const provider = aiProvider();
  let content;
  try {
    content = await provider.writePage(brief.value, plan.value);
  } catch (error) {
    return failed(error);
  }

  try {
    const built = buildArticlePage(await getSchema(cms), plan.value, content);
    const result = await cms.create<{ id: number }>(
      'pages',
      {
        ...built.fields,
        // After the built fields: these are never the AI's to set.
        site: input.siteId,
        name: plan.value.name,
        template: brief.value.template,
        folder: positive(input.folder) ? input.folder : null,
      },
      { draft: true },
    );
    if (result.ok) {
      return {
        ok: true,
        data: { id: result.doc.id, skipped: built.skipped },
        sample: provider.sample,
      };
    }
    const fieldMessage = result.fieldErrors[0]?.message;
    return {
      ok: false,
      message:
        result.status === 403
          ? 'You may not create pages on this site.'
          : (fieldMessage ?? result.message),
    };
  } catch {
    return { ok: false, message: UNREACHABLE };
  }
}

/**
 * ✨ on a text field (§5): alternatives for the field's text. Nothing is saved here: the editor
 * applies the one chosen, as if typed.
 */
export async function assistTextWithAi(request: unknown): Promise<AiResult<AiAssistAnswer>> {
  if (!aiEnabled()) return { ok: false, message: OFF };
  if (!(await actionEditor())) return { ok: false, message: SIGNED_OUT };
  const checked = checkAssist(request);
  if (!checked.ok) return checked;
  const provider = aiProvider();
  try {
    const answer = await provider.assistText(checked.value);
    return {
      ok: true,
      data: {
        options: tidyOptions(answer?.options, checked.value.text, checked.value.field.multiline),
      },
      sample: provider.sample,
    };
  } catch (error) {
    return failed(error);
  }
}

/**
 * The AI tab (§6): proposed changes to the texts sent, and new sections. Nothing is saved here:
 * the editor reviews them, and applies the ones chosen as edits.
 */
export async function editPageWithAi(
  request: unknown,
): Promise<AiResult<AiPageEdit & { dropped: number }>> {
  if (!aiEnabled()) return { ok: false, message: OFF };
  if (!(await actionEditor())) return { ok: false, message: SIGNED_OUT };
  const checked = checkEdit(request);
  if (!checked.ok) return checked;
  const provider = aiProvider();
  try {
    const answer = await provider.editPage(checked.value);
    return { ok: true, data: tidyEdit(answer, checked.value), sample: provider.sample };
  } catch (error) {
    return failed(error);
  }
}
