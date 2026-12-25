import type { ComponentProps, ElementType } from "react";
import Markdown, { type Components, type ExtraProps } from "react-markdown";
import remarkGfm from "remark-gfm";

function styled<T extends ElementType>(
  Tag: T,
  className: string,
  extra?: Partial<ComponentProps<T>>,
) {
  function Styled(props: ComponentProps<T> & ExtraProps) {
    const rest: Record<string, unknown> = { ...props };
    delete rest.node;
    const Element = Tag as ElementType;
    return <Element className={className} {...extra} {...rest} />;
  }
  return Styled;
}

const components: Components = {
  p: styled("p", "my-2 first:mt-0 last:mb-0"),
  ul: styled("ul", "my-2 list-disc space-y-1 pl-5"),
  ol: styled("ol", "my-2 list-decimal space-y-1 pl-5"),
  li: styled("li", "pl-1"),
  strong: styled("strong", "font-semibold text-foreground"),
  em: styled("em", "italic"),
  h1: styled("h3", "mt-3 mb-1 text-base font-semibold first:mt-0"),
  h2: styled("h3", "mt-3 mb-1 text-base font-semibold first:mt-0"),
  h3: styled("h4", "mt-3 mb-1 text-sm font-semibold first:mt-0"),
  h4: styled("h4", "mt-3 mb-1 text-sm font-semibold first:mt-0"),
  a: styled("a", "font-medium text-primary underline-offset-2 hover:underline", {
    target: "_blank",
    rel: "noreferrer",
  }),
  blockquote: styled(
    "blockquote",
    "my-2 border-l-2 border-primary/40 pl-3 text-muted-foreground",
  ),
  code: styled(
    "code",
    "rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.88em] text-foreground",
  ),
  pre: styled(
    "pre",
    "my-2 overflow-x-auto rounded-xl border border-border bg-background p-3 font-mono text-xs leading-relaxed [&_code]:bg-transparent [&_code]:p-0",
  ),
  table: styled(
    "table",
    "my-2 block w-full overflow-x-auto border-collapse text-xs sm:text-sm",
  ),
  th: styled(
    "th",
    "border-b border-border-strong px-2.5 py-1.5 text-left font-semibold",
  ),
  td: styled("td", "border-b border-border px-2.5 py-1.5"),
  hr: styled("hr", "my-3 border-border"),
};

export function ChatMarkdown({ text }: { readonly text: string }) {
  return (
    <div className="min-w-0 break-words leading-6">
      <Markdown remarkPlugins={[remarkGfm]} components={components} skipHtml>
        {text}
      </Markdown>
    </div>
  );
}
