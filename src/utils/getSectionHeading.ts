export function getSectionHeading(content: any): string | null {
  if (!content?.content) return null;

  for (const node of content.content) {
    if (node.type === "heading" && node.attrs?.level === 2) {
      return node.content?.map((child: any) => child.text).join("") ?? null;
    }
  }

  return null;
}
