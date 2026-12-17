import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

/* Lets $x^2$ and $$...$$ show as proper maths. Some answers use \( \) and \[ \] instead, so those are
   turned into dollar signs first. Code blocks are left alone. */
function normaliseMath(text: string): string {
  return text
    .split(/(```[\s\S]*?```)/g)
    .map((part, i) =>
      i % 2 === 1
        ? part
        : part
            .replace(/\\\[([\s\S]+?)\\\]/g, (_, m: string) => "\n\n$$\n" + m.trim() + "\n$$\n\n")
            // $$...$$ shows as its own centred line only with line breaks around it.
            .replace(/\$\$([^$]+?)\$\$/g, (_, m: string) => "\n\n$$\n" + m.trim() + "\n$$\n\n")
            .replace(/\\\(([\s\S]+?)\\\)/g, (_, m: string) => "$" + m.trim() + "$"),
    )
    .join("");
}

/** Renders AI text, with tables and maths. Raw HTML in the text is not rendered. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-ai text-[15px]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, [remarkMath, { singleDollarTextMath: true }]]}
        rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: "ignore" }]]}
        components={{
          h1: (p) => <h3 className="mb-2 mt-4 text-lg font-bold" {...p} />,
          h2: (p) => <h3 className="mb-2 mt-4 text-lg font-bold" {...p} />,
          h3: (p) => <h4 className="mb-2 mt-3 font-bold" {...p} />,
          ul: (p) => <ul className="list-disc" {...p} />,
          ol: (p) => <ol className="list-decimal" {...p} />,
          table: (p) => (
            <div className="my-3 overflow-x-auto">
              <table className="md-table" {...p} />
            </div>
          ),
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noreferrer noopener" className="text-acc underline">
              {children}
            </a>
          ),
        }}
      >
        {normaliseMath(children)}
      </ReactMarkdown>
    </div>
  );
}

/** Short text (a quiz question, an option, a card) that may hold maths. Plain text stays plain. */
export function MathText({ children }: { children: string }) {
  if (!/\$|\\\(|\\\[/.test(children)) return <>{children}</>;
  return (
    <span className="prose-ai">
      <ReactMarkdown
        remarkPlugins={[[remarkMath, { singleDollarTextMath: true }]]}
        rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: "ignore" }]]}
        components={{ p: ({ children: c }) => <>{c}</> }}
      >
        {normaliseMath(children)}
      </ReactMarkdown>
    </span>
  );
}
