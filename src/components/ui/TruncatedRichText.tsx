import RichTextRenderer from "@/components/ui/RichTextRenderer";

export function TruncatedRichText({
  content,
  maxChars = 205,
}: {
  content: any;
  maxChars?: number;
}) {
  const extract = (node: any) => {
    let text = "";
    const walk = (arr: any[]) => {
      for (const n of arr) {
        if (n.text) text += n.text;
        if (n.content) walk(n.content);
        if (text.length >= maxChars) break;
      }
    };
    walk(node.content || []);
    return text;
  };

  const truncated = extract(content);

  return (
    <p>{truncated.length > maxChars ? truncated.slice(0, maxChars).trim() + "…" : truncated}</p>
  );
}
