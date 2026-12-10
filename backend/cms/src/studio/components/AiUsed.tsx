/**
 * "Used: Site writing guide, Topic: Car insurance" under an AI answer
 * (studio-ai-knowledge.md §4): which of the site's knowledge was sent with the request; and
 * "Answered by: <model>", the model OpenRouter used (AI_MODELS), so a poor answer can be traced.
 */
export function AiUsed({ used, models }: { used?: string[]; models?: string[] }) {
  if (!used?.length && !models?.length) return null;
  return (
    <>
      {used?.length ? (
        <p className="text-xs text-slate-500" data-testid="ai-used">
          <span className="font-medium text-slate-600">Used:</span> {used.join(', ')}
        </p>
      ) : null}
      {models?.length ? (
        <p className="text-xs text-slate-500" data-testid="ai-model">
          <span className="font-medium text-slate-600">Answered by:</span> {models.join(', ')}
        </p>
      ) : null}
    </>
  );
}
