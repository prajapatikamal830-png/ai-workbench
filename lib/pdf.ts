/**
 * Sovereign PDF Export Engine
 * Converts Markdown documents into print-ready, high-resolution vector PDFs.
 */

function simpleMarkdownToHtml(markdown: string): string {
  const lines = markdown.split("\n");
  const htmlLines: string[] = [];
  let inCodeBlock = false;
  let inList = false;
  let inTable = false;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    // Code blocks ```
    if (line.trim().startsWith("```")) {
      if (inCodeBlock) {
        htmlLines.push("</code></pre>");
        inCodeBlock = false;
      } else {
        if (inList) {
          htmlLines.push("</ul>");
          inList = false;
        }
        if (inTable) {
          htmlLines.push("</tbody></table>");
          inTable = false;
        }
        const lang = line.trim().replace(/^```/, "").trim();
        htmlLines.push(`<pre><code class="language-${lang}">`);
        inCodeBlock = true;
      }
      continue;
    }

    if (inCodeBlock) {
      // Escape HTML in code blocks
      const escaped = line
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
      htmlLines.push(escaped);
      continue;
    }

    // Horizontal Rule
    if (/^(\*\*\*|---|___)$/.test(line.trim())) {
      if (inList) {
        htmlLines.push("</ul>");
        inList = false;
      }
      htmlLines.push("<hr />");
      continue;
    }

    // Tables
    if (line.trim().startsWith("|") && line.trim().endsWith("|")) {
      const isSeparator = /^\|[\s-:]+\|/.test(line.trim());
      if (isSeparator) continue;

      const cells = line
        .trim()
        .slice(1, -1)
        .split("|")
        .map((c) => c.trim());

      if (!inTable) {
        if (inList) {
          htmlLines.push("</ul>");
          inList = false;
        }
        inTable = true;
        htmlLines.push("<table><thead><tr>");
        cells.forEach((c) => htmlLines.push(`<th>${formatInline(c)}</th>`));
        htmlLines.push("</tr></thead><tbody>");
      } else {
        htmlLines.push("<tr>");
        cells.forEach((c) => htmlLines.push(`<td>${formatInline(c)}</td>`));
        htmlLines.push("</tr>");
      }
      continue;
    } else if (inTable) {
      htmlLines.push("</tbody></table>");
      inTable = false;
    }

    // Headings
    if (/^#{1,6}\s/.test(line)) {
      if (inList) {
        htmlLines.push("</ul>");
        inList = false;
      }
      const match = line.match(/^(#{1,6})\s+(.*)$/);
      if (match) {
        const level = match[1].length;
        const text = formatInline(match[2]);
        htmlLines.push(`<h${level}>${text}</h${level}>`);
        continue;
      }
    }

    // Blockquote
    if (line.trim().startsWith(">")) {
      if (inList) {
        htmlLines.push("</ul>");
        inList = false;
      }
      const quoteText = formatInline(line.replace(/^>\s?/, ""));
      htmlLines.push(`<blockquote>${quoteText}</blockquote>`);
      continue;
    }

    // Unordered List (- or *)
    if (/^(\s*)[-*]\s+/.test(line)) {
      const text = line.replace(/^(\s*)[-*]\s+/, "");
      if (!inList) {
        htmlLines.push("<ul>");
        inList = true;
      }
      // Checkbox support
      if (/^\[([ xX])\]\s+/.test(text)) {
        const checked = /^\[[xX]\]/.test(text);
        const itemText = formatInline(text.replace(/^\[[ xX]\]\s+/, ""));
        htmlLines.push(
          `<li class="task-item"><input type="checkbox" ${
            checked ? "checked" : ""
          } disabled /> ${itemText}</li>`
        );
      } else {
        htmlLines.push(`<li>${formatInline(text)}</li>`);
      }
      continue;
    }

    // Numbered List
    if (/^\s*\d+\.\s+/.test(line)) {
      const text = line.replace(/^\s*\d+\.\s+/, "");
      if (!inList) {
        htmlLines.push("<ol>");
        inList = true;
      }
      htmlLines.push(`<li>${formatInline(text)}</li>`);
      continue;
    }

    // Close any open lists if line is regular text or empty
    if (inList && !line.trim()) {
      htmlLines.push("</ul>");
      inList = false;
      continue;
    }

    // Blank line
    if (!line.trim()) {
      continue;
    }

    // Regular Paragraph
    if (inList) {
      htmlLines.push("</ul>");
      inList = false;
    }
    htmlLines.push(`<p>${formatInline(line)}</p>`);
  }

  if (inList) htmlLines.push("</ul>");
  if (inTable) htmlLines.push("</tbody></table>");
  if (inCodeBlock) htmlLines.push("</code></pre>");

  return htmlLines.join("\n");
}

function formatInline(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    // Bold
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/__(.*?)__/g, "<strong>$1</strong>")
    // Italic
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/_(.*?)_/g, "<em>$1</em>")
    // Inline code
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    // Citations [1], [2]
    .replace(
      /\[(\d+)\]/g,
      '<span class="citation">[$1]</span>'
    );
}

export function exportMarkdownToPdf(options: {
  title?: string;
  markdown: string;
  modelName?: string;
}) {
  const docTitle = options.title || "Swaraj AI Workbench Document";
  const dateStr = new Date().toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const modelStr = options.modelName || "Local AI Engine";
  const bodyHtml = simpleMarkdownToHtml(options.markdown);

  const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${docTitle}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 18mm 16mm;
    }
    @media print {
      body {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .no-print { display: none !important; }
      h1, h2, h3 { page-break-after: avoid; }
      pre, blockquote, table { page-break-inside: avoid; }
    }
    * {
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      color: #0f172a;
      line-height: 1.6;
      font-size: 13.5px;
      margin: 0;
      padding: 0;
      background: #ffffff;
    }
    .header-bar {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-bottom: 2px solid #14213d;
      padding-bottom: 12px;
      margin-bottom: 24px;
    }
    .brand-title {
      font-size: 20px;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: #14213d;
      margin: 0;
    }
    .brand-subtitle {
      font-size: 11px;
      color: #64748b;
      margin: 2px 0 0 0;
      font-family: monospace;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .doc-meta {
      text-align: right;
      font-size: 11px;
      color: #64748b;
      font-family: monospace;
    }
    .doc-meta .date {
      color: #0f172a;
      font-weight: 600;
    }
    h1 {
      font-size: 22px;
      font-weight: 800;
      color: #14213d;
      margin: 24px 0 12px 0;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 6px;
    }
    h2 {
      font-size: 16px;
      font-weight: 700;
      color: #14213d;
      margin: 20px 0 8px 0;
    }
    h3 {
      font-size: 14px;
      font-weight: 600;
      color: #1e293b;
      margin: 16px 0 6px 0;
    }
    p {
      margin: 8px 0;
    }
    ul, ol {
      margin: 8px 0;
      padding-left: 22px;
    }
    li {
      margin: 4px 0;
    }
    li.task-item {
      list-style-type: none;
      margin-left: -18px;
    }
    blockquote {
      border-left: 3.5px solid #fca311;
      background: #f8fafc;
      margin: 12px 0;
      padding: 8px 14px;
      color: #334155;
      font-style: italic;
      border-radius: 0 6px 6px 0;
    }
    code {
      font-family: "JetBrains Mono", "Fira Code", monospace;
      font-size: 12px;
      background: #f1f5f9;
      color: #0f172a;
      padding: 2px 5px;
      border-radius: 4px;
      border: 1px solid #e2e8f0;
    }
    pre {
      background: #0f172a;
      color: #f8fafc;
      padding: 12px 14px;
      border-radius: 8px;
      overflow-x: auto;
      margin: 14px 0;
    }
    pre code {
      background: transparent;
      color: inherit;
      padding: 0;
      border: none;
      font-size: 11.5px;
      line-height: 1.5;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 16px 0;
      font-size: 12.5px;
    }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 7px 10px;
      text-align: left;
    }
    th {
      background: #f1f5f9;
      color: #0f172a;
      font-weight: 700;
    }
    tr:nth-child(even) td {
      background: #f8fafc;
    }
    .citation {
      display: inline-block;
      background: #fca311;
      color: #000000;
      font-weight: 700;
      font-size: 10px;
      padding: 1px 4px;
      border-radius: 4px;
      margin: 0 2px;
      vertical-align: baseline;
      font-family: monospace;
    }
    hr {
      border: none;
      border-top: 1px solid #e2e8f0;
      margin: 20px 0;
    }
    .doc-footer {
      margin-top: 36px;
      padding-top: 12px;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: #94a3b8;
      font-family: monospace;
    }
  </style>
</head>
<body>
  <div class="header-bar">
    <div>
      <h1 class="brand-title">${docTitle}</h1>
      <p class="brand-subtitle">Swaraj Sovereign AI Workbench // Grounded Document</p>
    </div>
    <div class="doc-meta">
      <div class="date">${dateStr}</div>
      <div>Engine: ${modelStr}</div>
    </div>
  </div>

  <main>
    ${bodyHtml}
  </main>

  <div class="doc-footer">
    <span>Confidential & Sovereign // 100% On-Premise Air-Gapped</span>
    <span>Swaraj AI • Generated via Local Ollama</span>
  </div>

  <script>
    window.onload = function() {
      setTimeout(function() {
        window.print();
      }, 300);
    };
  </script>
</body>
</html>`;

  // Create an invisible iframe to trigger print without disrupting the workbench UI
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "none";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document || iframe.contentDocument;
  if (doc) {
    doc.open();
    doc.write(fullHtml);
    doc.close();

    // Clean up iframe after print dialog completes
    setTimeout(() => {
      document.body.removeChild(iframe);
    }, 60000);
  }
}

