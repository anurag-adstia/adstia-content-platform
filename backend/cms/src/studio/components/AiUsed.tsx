/**
 * "Used: Site writing guide, Topic: Car insurance" under an AI answer
 * (studio-ai-knowledge.md §4): which of the site's knowledge was sent with the request.
 */
export function AiUsed({ used }: { used?: string[] }) {
  if (!used?.length) return null;
  return (
    <p className="text-xs text-slate-500" data-testid="ai-used">
      <span className="font-medium text-slate-600">Used:</span> {used.join(', ')}
    </p>
  );
}
