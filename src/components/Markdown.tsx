import ReactMarkdown from "react-markdown";

/** Renders AI text. Raw HTML in the text is not rendered. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-ai text-[15px]">
      <ReactMarkdown
        components={{
          h1: (p) => <h3 className="mb-2 mt-4 text-lg font-bold" {...p} />,
          h2: (p) => <h3 className="mb-2 mt-4 text-lg font-bold" {...p} />,
          h3: (p) => <h4 className="mb-2 mt-3 font-bold" {...p} />,
          ul: (p) => <ul className="list-disc" {...p} />,
          ol: (p) => <ol className="list-decimal" {...p} />,
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noreferrer noopener" className="text-acc underline">
              {children}
            </a>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
