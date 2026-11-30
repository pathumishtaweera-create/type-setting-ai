import React, { useEffect, useRef } from 'react';
import {
  FileCheck,
  Edit3,
  Eye,
  RotateCcw,
  ArrowLeft,
  Keyboard,
  ArrowDownToLine,
  SplitSquareVertical
} from 'lucide-react';
import {
  splitListMarkerAndText,
  type FormattedLetterBlock,
  type FormattedLetterDocument,
  type LetterBlockRole
} from '../utils/officialLetterFormatter';

interface OfficialLetterPreviewProps {
  formattedLetter: FormattedLetterDocument;
  originalWordCount: number;
  isWordCountPreserved: boolean;
  isEditing: boolean;
  showKeyboard: boolean;
  onToggleEdit: () => void;
  onToggleKeyboard: () => void;
  onUpdateBlockText: (blockId: string, newText: string) => void;
  onChangeBlockRole: (blockId: string, newRole: LetterBlockRole) => void;
  onMergeWithNextBlock: (blockId: string) => void;
  onSplitBlockLines: (blockId: string) => void;
  onActiveBlockFocus: (blockId: string, el: HTMLTextAreaElement) => void;
  onReturnToOriginal: () => void;
  onReformatFromOriginal: () => void;
  onDownloadFormattedDocx: () => void;
}

const ROLE_LABELS: Record<LetterBlockRole, string> = {
  senderHeader: 'Sender Header',
  date: 'Date',
  recipient: 'Recipient & Address',
  greeting: 'Greeting',
  subject: 'Subject',
  subheading: 'Subheading',
  body: 'Body Paragraph',
  listItem: 'List Item',
  closing: 'Closing',
  signature: 'Sender Name / Signature'
};

const ROLE_ORDER: LetterBlockRole[] = [
  'senderHeader',
  'date',
  'recipient',
  'greeting',
  'subject',
  'subheading',
  'body',
  'listItem',
  'closing',
  'signature'
];

function AutoResizeBlockTextarea({
  block,
  onChange,
  onFocusEl
}: {
  block: FormattedLetterBlock;
  onChange: (value: string) => void;
  onFocusEl: (el: HTMLTextAreaElement) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const value = block.lines.join('\n');

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  const roleStyle = (() => {
    switch (block.role) {
      case 'senderHeader':
      case 'date':
        return 'text-right text-[14px] leading-relaxed';
      case 'subject':
        return 'text-left text-[14.5px] font-bold underline underline-offset-4 leading-relaxed';
      case 'subheading':
        return 'text-left text-[14px] font-bold leading-relaxed';
      case 'listItem':
        return 'text-left text-[14px] leading-[1.75] pl-4';
      case 'body':
        return 'text-left text-[14px] leading-[1.85]';
      default:
        return 'text-left text-[14px] leading-relaxed';
    }
  })();

  return (
    <textarea
      ref={ref}
      value={value}
      rows={Math.max(1, block.lines.length)}
      onFocus={(e) => onFocusEl(e.currentTarget)}
      onClick={(e) => onFocusEl(e.currentTarget)}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full bg-amber-50/40 hover:bg-amber-50/70 focus:bg-white border border-stone-300 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 rounded px-2.5 py-1.5 resize-none overflow-hidden text-stone-900 font-sans transition-colors ${roleStyle}`}
    />
  );
}

export const OfficialLetterPreview: React.FC<OfficialLetterPreviewProps> = ({
  formattedLetter,
  originalWordCount,
  isWordCountPreserved,
  isEditing,
  showKeyboard,
  onToggleEdit,
  onToggleKeyboard,
  onUpdateBlockText,
  onChangeBlockRole,
  onMergeWithNextBlock,
  onSplitBlockLines,
  onActiveBlockFocus,
  onReturnToOriginal,
  onReformatFromOriginal,
  onDownloadFormattedDocx
}) => {
  const formattedWordCount = formattedLetter.blocks
    .flatMap((b) => b.lines)
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  const getBlockSpacingClass = (
    role: LetterBlockRole,
    idx: number,
    blocks: FormattedLetterBlock[]
  ) => {
    const prevRole = idx > 0 ? blocks[idx - 1].role : null;
    const nextRole = idx < blocks.length - 1 ? blocks[idx + 1].role : null;

    switch (role) {
      case 'senderHeader':
        return 'ml-auto max-w-[68%] text-right mb-1.5';
      case 'date':
        return 'ml-auto max-w-[68%] text-right mb-6';
      case 'recipient':
        return 'text-left mb-5';
      case 'greeting':
        return 'text-left mt-1 mb-4';
      case 'subject':
        return 'text-left mt-2 mb-5';
      case 'subheading':
        return 'text-left mt-4 mb-2';
      case 'listItem':
        return `text-left ${nextRole === 'listItem' ? 'mb-2' : 'mb-4'}`;
      case 'body':
        return 'text-left mb-4';
      case 'closing':
        return `ml-auto w-[48%] min-w-[180px] text-left ${
          prevRole === 'body' || prevRole === 'listItem' ? 'mt-7' : 'mt-4'
        } mb-1`;
      case 'signature':
        return 'ml-auto w-[48%] min-w-[180px] text-left mt-6';
      default:
        return 'text-left mb-4';
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Official Letter Toolbar */}
      <div className="px-4 py-2.5 border-b border-stone-200 bg-stone-50 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onReturnToOriginal}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-white hover:bg-stone-100 text-stone-700 border border-stone-300 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Original Transcription</span>
          </button>

          <button
            type="button"
            onClick={onReformatFromOriginal}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-white hover:bg-stone-100 text-stone-700 border border-stone-300 transition-colors whitespace-nowrap shrink-0"
            title="Re-generate official layout from the original transcription"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Re-format</span>
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onToggleKeyboard}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors border whitespace-nowrap shrink-0 ${
              showKeyboard
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-100'
            }`}
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span>සිංහල යතුරුපුවරුව</span>
          </button>

          <button
            type="button"
            onClick={onToggleEdit}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors border whitespace-nowrap shrink-0 ${
              isEditing
                ? 'bg-amber-100 text-amber-900 border-amber-300'
                : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-100'
            }`}
          >
            {isEditing ? (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span>A4 Preview</span>
              </>
            ) : (
              <>
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Formatted Letter</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onDownloadFormattedDocx}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors shadow-2xs whitespace-nowrap shrink-0"
          >
            <FileCheck className="w-3.5 h-3.5" />
            <span>Download Formatted Official Letter (.docx)</span>
          </button>
        </div>
      </div>

      {/* Quiet metadata line */}
      <div className="px-4 py-1.5 border-b border-stone-200 bg-white text-[11px] text-stone-500 flex flex-wrap items-center justify-between gap-2">
        <span>
          A4 Official Letter Preview · Independent copy (edits here do not alter Original Transcription)
        </span>
        <span className="tabular-nums text-stone-600">
          {isWordCountPreserved
            ? `All ${originalWordCount} original words preserved`
            : `Formatted words: ${formattedWordCount} / Original: ${originalWordCount}`}
        </span>
      </div>

      {/* Realistic A4 Desk Backdrop & Paper Sheet */}
      <div
        className={`flex-1 overflow-auto bg-stone-200/80 p-4 sm:p-6 ${
          showKeyboard ? 'h-[320px] sm:h-[360px]' : 'max-h-[680px]'
        }`}
      >
        <div
          className="mx-auto w-full max-w-[660px] min-h-[760px] bg-white border border-stone-300 shadow-md px-7 sm:px-12 py-8 sm:py-11 text-stone-900 font-sans"
          aria-label="A4 Official Letter Preview"
        >
          {formattedLetter.blocks.length === 0 ? (
            <p className="text-sm text-stone-400 text-center py-16">
              No text available to format.
            </p>
          ) : (
            formattedLetter.blocks.map((block, idx, blocks) => {
              const wrapperClass = getBlockSpacingClass(block.role, idx, blocks);

              if (isEditing) {
                const canMergeWithNext =
                  idx < blocks.length - 1 &&
                  (block.role === 'body' || block.role === 'listItem' || block.role === 'subject') &&
                  (blocks[idx + 1].role === 'body' || blocks[idx + 1].role === 'listItem');
                const canSplitLines =
                  (block.role === 'body' || block.role === 'listItem') &&
                  block.lines.length > 1;

                return (
                  <div key={block.id} className={wrapperClass}>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <select
                        value={block.role}
                        onChange={(e) =>
                          onChangeBlockRole(block.id, e.target.value as LetterBlockRole)
                        }
                        className="text-[11px] font-semibold text-stone-600 bg-stone-100 hover:bg-stone-200 border border-stone-200 rounded px-1.5 py-0.5 focus:outline-none focus:ring-1 focus:ring-blue-400"
                        aria-label="Change section role"
                      >
                        {ROLE_ORDER.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABELS[r]}
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center gap-1.5">
                        {canSplitLines && (
                          <button
                            type="button"
                            onClick={() => onSplitBlockLines(block.id)}
                            className="inline-flex items-center gap-1 text-[10px] font-medium text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 border border-stone-200 rounded px-1.5 py-0.5 transition-colors"
                            title="Split line breaks into separate paragraphs"
                          >
                            <SplitSquareVertical className="w-3 h-3" />
                            <span>Split lines</span>
                          </button>
                        )}
                        {canMergeWithNext && (
                          <button
                            type="button"
                            onClick={() => onMergeWithNextBlock(block.id)}
                            className="inline-flex items-center gap-1 text-[10px] font-medium text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 border border-stone-200 rounded px-1.5 py-0.5 transition-colors"
                            title="Join this paragraph with the next block"
                          >
                            <ArrowDownToLine className="w-3 h-3" />
                            <span>Join next</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <AutoResizeBlockTextarea
                      block={block}
                      onChange={(val) => onUpdateBlockText(block.id, val)}
                      onFocusEl={(el) => onActiveBlockFocus(block.id, el)}
                    />
                  </div>
                );
              }

              if (block.role === 'subject') {
                const unifiedSubject = block.lines.map((l) => l.trim()).filter(Boolean).join(' ');
                return (
                  <div key={block.id} className={wrapperClass}>
                    <p className="text-[14.5px] font-bold underline underline-offset-4 decoration-stone-800 leading-relaxed whitespace-pre-wrap">
                      {unifiedSubject}
                    </p>
                  </div>
                );
              }

              return (
                <div key={block.id} className={wrapperClass}>
                  {block.lines.map((line, lineIdx) => {
                    if (block.role === 'subheading') {
                      return (
                        <p
                          key={lineIdx}
                          className="text-[14px] font-bold text-stone-900 leading-relaxed whitespace-pre-wrap"
                        >
                          {line}
                        </p>
                      );
                    }
                    if (block.role === 'listItem') {
                      const parsed = splitListMarkerAndText(line);
                      if (parsed) {
                        return (
                          <div
                            key={lineIdx}
                            className="flex items-baseline gap-2.5 pl-4 text-[14px] leading-[1.75]"
                          >
                            <span className="min-w-[1.5rem] shrink-0 font-medium text-stone-800 select-text">
                              {parsed.marker}
                            </span>
                            <p className="flex-1 whitespace-pre-wrap">{parsed.content}</p>
                          </div>
                        );
                      }
                      return (
                        <p
                          key={lineIdx}
                          className="pl-7 text-[14px] leading-[1.75] whitespace-pre-wrap"
                        >
                          {line}
                        </p>
                      );
                    }
                    if (block.role === 'body') {
                      return (
                        <p
                          key={lineIdx}
                          className="text-[14px] leading-[1.85] whitespace-pre-wrap"
                        >
                          {line}
                        </p>
                      );
                    }
                    return (
                      <p
                        key={lineIdx}
                        className="text-[14px] leading-relaxed whitespace-pre-wrap"
                      >
                        {line}
                      </p>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
