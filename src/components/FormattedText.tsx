import React, { useState } from 'react';
import {
  CheckCircle2,
  ListOrdered,
  BookOpen,
  Lightbulb,
  Sparkles,
  Copy,
  Check,
  Code2,
} from 'lucide-react';
import { sanitizeMathHieroglyphs } from '../lib/clean-text';

interface FormattedTextProps {
  text: string;
  isLight?: boolean;
  isUser?: boolean;
  className?: string;
}

export const FormattedText: React.FC<FormattedTextProps> = ({
  text,
  isLight = false,
  isUser = false,
  className = '',
}) => {
  const [copiedCodeIdx, setCopiedCodeIdx] = useState<number | null>(null);

  if (!text) return null;

  // If message is from user, just show clean text
  if (isUser) {
    return <div className={`whitespace-pre-wrap ${className}`}>{text}</div>;
  }

  // 1. Sanitize all raw LaTeX, cryptic math codes, dollar signs, and hieroglyphs
  const sanitized = sanitizeMathHieroglyphs(text);

  // 2. Parse into blocks
  const lines = sanitized.split('\n');
  const blocks: Array<{
    type: 'header' | 'step' | 'list' | 'equation' | 'paragraph' | 'divider' | 'code';
    content: string;
    level?: number;
    badge?: string;
    icon?: 'result' | 'step' | 'rule' | 'bulb' | 'sparkle';
    codeLang?: string;
  }> = [];

  let inCodeBlock = false;
  let codeBuffer: string[] = [];
  let codeLanguage = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Code fence
    if (trimmed.startsWith('```')) {
      if (inCodeBlock) {
        blocks.push({
          type: 'code',
          content: codeBuffer.join('\n'),
          codeLang: codeLanguage || 'код',
        });
        codeBuffer = [];
        codeLanguage = '';
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
        codeLanguage = trimmed.replace(/^```/, '').trim();
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(line);
      continue;
    }

    // Dividers: --- or ***
    if (/^[-*_]{3,}$/.test(trimmed)) {
      blocks.push({ type: 'divider', content: '' });
      continue;
    }

    // Section headers: e.g. "### 1. ИТОГОВЫЙ ОТВЕТ" or "### ПОШАГОВОЕ РЕШЕНИЕ"
    const headerMatch = trimmed.match(/^(#{1,4})\s*(.*)$/);
    if (headerMatch) {
      const title = headerMatch[2].replace(/^\*+|\*+$/g, '').trim();
      let icon: 'result' | 'step' | 'rule' | 'bulb' | 'sparkle' | undefined;
      const lower = title.toLowerCase();

      if (lower.includes('итог') || lower.includes('ответ')) {
        icon = 'result';
      } else if (lower.includes('пошаг') || lower.includes('решен') || lower.includes('шаг')) {
        icon = 'step';
      } else if (lower.includes('правил') || lower.includes('теорем') || lower.includes('формул')) {
        icon = 'rule';
      } else if (lower.includes('пальцах') || lower.includes('объяснен') || lower.includes('просто')) {
        icon = 'bulb';
      } else if (lower.includes('закреплен') || lower.includes('похож') || lower.includes('задани')) {
        icon = 'sparkle';
      }

      blocks.push({
        type: 'header',
        content: title,
        level: headerMatch[1].length,
        icon,
      });
      continue;
    }

    // Check for bold standalone sections: e.g. "**ИТОГОВЫЙ ОТВЕТ:**"
    const boldSectionMatch = trimmed.match(/^\*\*([^*:]+)(:?)\*\*\s*(.*)$/);
    if (boldSectionMatch && !trimmed.includes('\n') && boldSectionMatch[1].length < 40) {
      const sectionName = boldSectionMatch[1].trim();
      const rest = boldSectionMatch[3].trim();
      const lower = sectionName.toLowerCase();

      if (
        lower.includes('ответ') ||
        lower.includes('решение') ||
        lower.includes('правило') ||
        lower.includes('шаг')
      ) {
        let icon: 'result' | 'step' | 'rule' | 'bulb' | 'sparkle' | undefined;
        if (lower.includes('ответ')) icon = 'result';
        else if (lower.includes('шаг') || lower.includes('решение')) icon = 'step';
        else if (lower.includes('правило')) icon = 'rule';

        blocks.push({
          type: 'header',
          content: sectionName,
          level: 3,
          icon,
        });

        if (rest) {
          blocks.push({ type: 'paragraph', content: rest });
        }
        continue;
      }
    }

    // Bulleted list: * or -
    const listMatch = line.match(/^(\s*)([-*•])\s+(.*)$/);
    if (listMatch) {
      blocks.push({
        type: 'list',
        content: listMatch[3],
        level: Math.floor(listMatch[1].length / 2),
      });
      continue;
    }

    // Numbered step: 1. or 1) or Шаг 1:
    const stepMatch = line.match(/^(\s*)(\d+[\.\)]|Шаг\s*\d+:?)\s+(.*)$/i);
    if (stepMatch) {
      blocks.push({
        type: 'step',
        content: stepMatch[3],
        badge: stepMatch[2].replace(/:$/, ''),
      });
      continue;
    }

    // Standalone mathematical equations: e.g. "x = 4" or "2x + 6 = 14" or "x + x/4 = 180° → x = 144°"
    const isEquationOnly =
      trimmed.length > 0 &&
      trimmed.length < 120 &&
      /^[a-zA-Z0-9_\s\+\-\*\/\=\(\)\.\,\^√±·×≤≥≈≠°%→←⇔]+$/.test(trimmed) &&
      (/=/.test(trimmed) || /→/.test(trimmed)) &&
      !/[а-яА-ЯёЁ]/.test(trimmed);

    if (isEquationOnly) {
      blocks.push({
        type: 'equation',
        content: trimmed,
      });
      continue;
    }

    // Empty lines or normal paragraphs
    if (trimmed === '') {
      // Avoid consecutive empty blocks
      if (blocks.length > 0 && blocks[blocks.length - 1].content !== '') {
        blocks.push({ type: 'paragraph', content: '' });
      }
    } else {
      blocks.push({ type: 'paragraph', content: line });
    }
  }

  // Handle unclosed code block if any
  if (inCodeBlock && codeBuffer.length > 0) {
    blocks.push({
      type: 'code',
      content: codeBuffer.join('\n'),
      codeLang: codeLanguage || 'код',
    });
  }

  // Helper to render inline markdown (bold, italic, inline code)
  const renderInline = (str: string) => {
    if (!str) return null;

    // Split by inline code: `code`
    const codeParts = str.split(/(`[^`]+`)/g);

    return codeParts.map((codePart, cIdx) => {
      if (codePart.startsWith('`') && codePart.endsWith('`') && codePart.length > 2) {
        return (
          <code
            key={cIdx}
            className={`px-1.5 py-0.5 rounded text-xs font-mono font-medium ${
              isLight ? 'bg-blue-50 text-blue-800 border border-blue-200' : 'bg-blue-950/60 text-blue-300 border border-blue-900/50'
            }`}
          >
            {codePart.slice(1, -1)}
          </code>
        );
      }

      // Split by bold: **bold**
      const boldParts = codePart.split(/(\*\*[^*]+\*\*)/g);

      return (
        <React.Fragment key={cIdx}>
          {boldParts.map((boldPart, bIdx) => {
            if (boldPart.startsWith('**') && boldPart.endsWith('**') && boldPart.length > 4) {
              const innerBold = boldPart.slice(2, -2);
              return (
                <strong
                  key={bIdx}
                  className={`font-semibold ${isLight ? 'text-slate-900' : 'text-white'}`}
                >
                  {innerBold}
                </strong>
              );
            }

            // Split by italic: *italic*
            const italicParts = boldPart.split(/(\*[^*]+\*)/g);
            return (
              <React.Fragment key={bIdx}>
                {italicParts.map((itPart, iIdx) => {
                  if (itPart.startsWith('*') && itPart.endsWith('*') && itPart.length > 2) {
                    return (
                      <em key={iIdx} className="italic opacity-90">
                        {itPart.slice(1, -1)}
                      </em>
                    );
                  }
                  return itPart;
                })}
              </React.Fragment>
            );
          })}
        </React.Fragment>
      );
    });
  };

  const handleCopyCode = (code: string, idx: number) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeIdx(idx);
    setTimeout(() => setCopiedCodeIdx(null), 2000);
  };

  return (
    <div className={`space-y-3 leading-relaxed text-sm ${className}`}>
      {blocks.map((block, idx) => {
        switch (block.type) {
          case 'header': {
            let headerStyle = isLight
              ? 'bg-blue-50/80 border-blue-200 text-blue-950'
              : 'bg-blue-950/30 border-blue-900/60 text-blue-200';
            let iconElement = null;

            if (block.icon === 'result') {
              headerStyle = isLight
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-emerald-950/30 border-emerald-900/60 text-emerald-300';
              iconElement = <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />;
            } else if (block.icon === 'step') {
              headerStyle = isLight
                ? 'bg-indigo-50 border-indigo-200 text-indigo-950'
                : 'bg-indigo-950/30 border-indigo-900/60 text-indigo-300';
              iconElement = <ListOrdered className="w-4 h-4 text-indigo-500 shrink-0" />;
            } else if (block.icon === 'rule') {
              headerStyle = isLight
                ? 'bg-purple-50 border-purple-200 text-purple-950'
                : 'bg-purple-950/30 border-purple-900/60 text-purple-300';
              iconElement = <BookOpen className="w-4 h-4 text-purple-500 shrink-0" />;
            } else if (block.icon === 'bulb') {
              headerStyle = isLight
                ? 'bg-amber-50 border-amber-200 text-amber-950'
                : 'bg-amber-950/30 border-amber-900/60 text-amber-300';
              iconElement = <Lightbulb className="w-4 h-4 text-amber-500 shrink-0" />;
            } else if (block.icon === 'sparkle') {
              headerStyle = isLight
                ? 'bg-sky-50 border-sky-200 text-sky-950'
                : 'bg-sky-950/30 border-sky-900/60 text-sky-300';
              iconElement = <Sparkles className="w-4 h-4 text-sky-500 shrink-0" />;
            }

            return (
              <div
                key={idx}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border font-semibold text-xs sm:text-sm mt-3 first:mt-0 ${headerStyle}`}
              >
                {iconElement}
                <span>{renderInline(block.content)}</span>
              </div>
            );
          }

          case 'step': {
            return (
              <div key={idx} className="flex items-start gap-2.5 my-1.5 pl-1">
                <span
                  className={`px-2 py-0.5 rounded-lg text-xs font-bold shrink-0 mt-0.5 ${
                    isLight
                      ? 'bg-blue-100 text-blue-700 border border-blue-200'
                      : 'bg-blue-950 text-blue-300 border border-blue-900/60'
                  }`}
                >
                  {block.badge}
                </span>
                <div className="flex-1 text-sm">{renderInline(block.content)}</div>
              </div>
            );
          }

          case 'list': {
            return (
              <div
                key={idx}
                className="flex items-start gap-2 my-1"
                style={{ paddingLeft: `${(block.level || 0) * 16 + 4}px` }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-2 shrink-0" />
                <div className="flex-1 text-sm">{renderInline(block.content)}</div>
              </div>
            );
          }

          case 'equation': {
            return (
              <div
                key={idx}
                className={`my-2 p-2.5 sm:px-4 rounded-xl border font-mono text-center text-sm font-semibold tracking-wide overflow-x-auto ${
                  isLight
                    ? 'bg-slate-50 border-blue-100 text-blue-950 shadow-xs'
                    : 'bg-[#060c1d] border-blue-900/50 text-blue-200 shadow-xs'
                }`}
              >
                {block.content}
              </div>
            );
          }

          case 'code': {
            return (
              <div
                key={idx}
                className="my-3 rounded-xl border overflow-hidden bg-[#0d1117] border-slate-800 text-slate-200 text-xs shadow-md"
              >
                <div className="flex items-center justify-between px-3 py-1.5 bg-[#161b22] border-b border-slate-800 text-slate-400">
                  <div className="flex items-center gap-1.5 font-mono text-[11px]">
                    <Code2 className="w-3.5 h-3.5 text-blue-400" />
                    <span>{block.codeLang}</span>
                  </div>
                  <button
                    onClick={() => handleCopyCode(block.content, idx)}
                    className="flex items-center gap-1 px-2 py-0.5 rounded hover:bg-slate-700 text-[11px] text-slate-300 transition"
                  >
                    {copiedCodeIdx === idx ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400">Скопировано</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Копировать</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-3 overflow-x-auto font-mono text-xs leading-relaxed">
                  <code>{block.content}</code>
                </pre>
              </div>
            );
          }

          case 'divider': {
            return (
              <hr
                key={idx}
                className={`my-3 border-t ${
                  isLight ? 'border-slate-200' : 'border-zinc-800/80'
                }`}
              />
            );
          }

          case 'paragraph':
          default: {
            if (block.content.trim() === '') {
              return <div key={idx} className="h-1.5" />;
            }
            return (
              <p key={idx} className="text-sm leading-relaxed">
                {renderInline(block.content)}
              </p>
            );
          }
        }
      })}
    </div>
  );
};
