import React, { useState } from 'react';
import { Delete, CornerDownLeft, Space, X, Sparkles, BookOpen } from 'lucide-react';

interface SinhalaKeyboardProps {
  onInsertChar: (char: string) => void;
  onBackspace: () => void;
  onSpace: () => void;
  onEnter: () => void;
  onClose: () => void;
}

const CONSONANTS = [
  'ක', 'ඛ', 'ග', 'ඝ', 'ඞ', 'ඟ',
  'ච', 'ඡ', 'ජ', 'ඣ', 'ඤ', 'ඥ', 'ඦ',
  'ට', 'ඨ', 'ඩ', 'ඪ', 'ණ', 'ඬ',
  'ත', 'ථ', 'ද', 'ධ', 'න', 'ඳ',
  'ප', 'ඵ', 'බ', 'භ', 'ම', 'ඹ',
  'ය', 'ර', 'ල', 'ව',
  'ශ', 'ෂ', 'ස', 'හ', 'ළ', 'ෆ'
];

const VOWELS = [
  'අ', 'ආ', 'ඇ', 'ඈ', 'ඉ', 'ඊ', 'උ', 'ඌ',
  'ඍ', 'ඎ', 'එ', 'ඒ', 'ඓ', 'ඔ', 'ඕ', 'ඖ'
];

const DIACRITICS = [
  { char: '්', name: 'හල් කිරීම', preview: 'ක්' },
  { char: 'ා', name: 'ඇලපිල්ල', preview: 'කා' },
  { char: 'ැ', name: 'ඇදය', preview: 'කැ' },
  { char: 'ෑ', name: 'දිග ඇදය', preview: 'කෑ' },
  { char: 'ි', name: 'ඉස්පිල්ල', preview: 'කි' },
  { char: 'ී', name: 'දිග ඉස්පිල්ල', preview: 'කී' },
  { char: 'ු', name: 'පාපිල්ල', preview: 'කු' },
  { char: 'ූ', name: 'දිග පාපිල්ල', preview: 'කූ' },
  { char: 'ෘ', name: 'ගැටපිල්ල', preview: 'කෘ' },
  { char: 'ෲ', name: 'දිග ගැටපිල්ල', preview: 'කෲ' },
  { char: 'ෙ', name: 'කොම්බුව', preview: 'කෙ' },
  { char: 'ේ', name: 'කොම්බුව හා හල් කිරීම', preview: 'කේ' },
  { char: 'ෛ', name: 'දෙකොම්බුව', preview: 'කෛ' },
  { char: 'ො', name: 'කොම්බුව හා ඇලපිල්ල', preview: 'කො' },
  { char: 'ෝ', name: 'කොම්බුව හා හල් සහිත ඇලපිල්ල', preview: 'කෝ' },
  { char: 'ෞ', name: 'කොම්බුව හා ගයනුකිත්ත', preview: 'කෞ' },
  { char: 'ං', name: 'අනුස්වාරය (බිංදුව)', preview: 'කං' },
  { char: 'ඃ', name: 'විසර්ගය', preview: 'කඃ' }
];

const LIGATURES = [
  'ක්ෂ', 'ශ්‍රී', 'ප්‍ර', 'ක්‍ර', 'ත්‍ර', 'ද්‍ර', 'ග්‍ර', 'භ්‍ර', 'ව්‍ර',
  'න්ද', 'න්ත', 'න්ති', 'න්ත්‍ර', 'න්ධ', 'ඤ්ඤ', 'ණ්ඩ', 'ම්බ', 'ංස'
];

const NUMBERS_PUNCTUATION = [
  '1', '2', '3', '4', '5', '6', '7', '8', '9', '0',
  '.', ',', '-', ':', ';', '?', '!', '"', '\'', '(', ')', '/', '%', '+'
];

export const SinhalaKeyboard: React.FC<SinhalaKeyboardProps> = ({
  onInsertChar,
  onBackspace,
  onSpace,
  onEnter,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'consonants' | 'vowels' | 'diacritics' | 'ligatures'>('all');

  // CRITICAL: Prevent mousedown default so the textarea NEVER loses focus
  // and the browser does NOT scroll the viewport/window when typing!
  const preventScrollOnMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
  };

  return (
    <div
      onMouseDown={preventScrollOnMouseDown}
      className="bg-stone-100 border-t border-stone-300 p-3 sm:p-3.5 shadow-xs select-none"
    >
      {/* Keyboard Header / Tab Bar */}
      <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-stone-200 flex-wrap">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold text-stone-700 flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5 text-blue-600" />
            සිංහල යතුරුපුවරුව (Sinhala Keyboard)
          </span>
        </div>

        {/* Categories */}
        <div className="flex items-center gap-1 flex-wrap">
          <button
            type="button"
            onMouseDown={preventScrollOnMouseDown}
            onClick={() => setActiveTab('all')}
            className={`px-2 py-0.5 text-xs font-medium rounded transition-colors ${
              activeTab === 'all'
                ? 'bg-stone-900 text-white'
                : 'bg-white text-stone-700 hover:bg-stone-200 border border-stone-200'
            }`}
          >
            සියල්ල
          </button>
          <button
            type="button"
            onMouseDown={preventScrollOnMouseDown}
            onClick={() => setActiveTab('consonants')}
            className={`px-2 py-0.5 text-xs font-medium rounded transition-colors ${
              activeTab === 'consonants'
                ? 'bg-stone-900 text-white'
                : 'bg-white text-stone-700 hover:bg-stone-200 border border-stone-200'
            }`}
          >
            ව්‍යංජන
          </button>
          <button
            type="button"
            onMouseDown={preventScrollOnMouseDown}
            onClick={() => setActiveTab('vowels')}
            className={`px-2 py-0.5 text-xs font-medium rounded transition-colors ${
              activeTab === 'vowels'
                ? 'bg-stone-900 text-white'
                : 'bg-white text-stone-700 hover:bg-stone-200 border border-stone-200'
            }`}
          >
            ස්වර
          </button>
          <button
            type="button"
            onMouseDown={preventScrollOnMouseDown}
            onClick={() => setActiveTab('diacritics')}
            className={`px-2 py-0.5 text-xs font-medium rounded transition-colors ${
              activeTab === 'diacritics'
                ? 'bg-stone-900 text-white'
                : 'bg-white text-stone-700 hover:bg-stone-200 border border-stone-200'
            }`}
          >
            පිල්ලම්
          </button>
          <button
            type="button"
            onMouseDown={preventScrollOnMouseDown}
            onClick={() => setActiveTab('ligatures')}
            className={`px-2 py-0.5 text-xs font-medium rounded transition-colors ${
              activeTab === 'ligatures'
                ? 'bg-stone-900 text-white'
                : 'bg-white text-stone-700 hover:bg-stone-200 border border-stone-200'
            }`}
          >
            සංයුක්ත
          </button>
        </div>

        <button
          type="button"
          onMouseDown={preventScrollOnMouseDown}
          onClick={onClose}
          className="p-1 rounded text-stone-400 hover:text-stone-700 hover:bg-stone-200 transition-colors"
          title="යතුරුපුවරුව සඟවන්න"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Keys Content - Compact and organized */}
      <div className="space-y-2 max-h-[175px] overflow-y-auto pr-1">
        {/* Vowels Row */}
        {(activeTab === 'all' || activeTab === 'vowels') && (
          <div>
            <span className="text-[10px] font-semibold text-stone-500 uppercase tracking-wider block mb-1">
              ස්වර (Vowels)
            </span>
            <div className="flex flex-wrap gap-1">
              {VOWELS.map((v) => (
                <button
                  key={v}
                  type="button"
                  onMouseDown={preventScrollOnMouseDown}
                  onClick={() => onInsertChar(v)}
                  className="w-7 h-7 sm:w-8 sm:h-8 bg-white hover:bg-amber-50 active:bg-amber-200 text-stone-900 font-medium text-sm sm:text-base rounded border border-stone-300 shadow-2xs hover:border-amber-400 transition-colors flex items-center justify-center font-sans"
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Diacritics (Pillam) */}
        {(activeTab === 'all' || activeTab === 'diacritics') && (
          <div>
            <span className="text-[10px] font-semibold text-stone-500 uppercase tracking-wider block mb-1">
              පිල්ලම් (Vowel Signs)
            </span>
            <div className="flex flex-wrap gap-1">
              {DIACRITICS.map((d) => (
                <button
                  key={d.name}
                  type="button"
                  onMouseDown={preventScrollOnMouseDown}
                  onClick={() => onInsertChar(d.char)}
                  title={d.name}
                  className="h-7 sm:h-8 px-1.5 bg-blue-50/80 hover:bg-blue-100 active:bg-blue-200 text-blue-900 font-bold text-xs sm:text-sm rounded border border-blue-200 shadow-2xs transition-colors flex items-center justify-center gap-1 font-sans"
                >
                  <span>{d.preview}</span>
                  <span className="text-[9px] text-blue-600 font-normal hidden sm:inline">({d.char})</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Consonants */}
        {(activeTab === 'all' || activeTab === 'consonants') && (
          <div>
            <span className="text-[10px] font-semibold text-stone-500 uppercase tracking-wider block mb-1">
              ව්‍යංජන (Consonants)
            </span>
            <div className="flex flex-wrap gap-1">
              {CONSONANTS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onMouseDown={preventScrollOnMouseDown}
                  onClick={() => onInsertChar(c)}
                  className="w-7 h-7 sm:w-8 sm:h-8 bg-white hover:bg-stone-50 active:bg-stone-200 text-stone-900 font-medium text-sm sm:text-base rounded border border-stone-300 shadow-2xs hover:border-stone-400 transition-colors flex items-center justify-center font-sans"
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Ligatures */}
        {(activeTab === 'all' || activeTab === 'ligatures') && (
          <div>
            <span className="text-[10px] font-semibold text-stone-500 uppercase tracking-wider block mb-1">
              සංයුක්ත අක්ෂර (Ligatures)
            </span>
            <div className="flex flex-wrap gap-1">
              {LIGATURES.map((lig) => (
                <button
                  key={lig}
                  type="button"
                  onMouseDown={preventScrollOnMouseDown}
                  onClick={() => onInsertChar(lig)}
                  className="h-7 sm:h-8 px-2 bg-purple-50 hover:bg-purple-100 active:bg-purple-200 text-purple-900 font-medium text-xs sm:text-sm rounded border border-purple-200 shadow-2xs transition-colors flex items-center justify-center font-sans"
                >
                  {lig}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Numbers & Punctuation */}
        {activeTab === 'all' && (
          <div>
            <span className="text-[10px] font-semibold text-stone-500 uppercase tracking-wider block mb-1">
              ඉලක්කම් හා සලකුණු
            </span>
            <div className="flex flex-wrap gap-1">
              {NUMBERS_PUNCTUATION.map((p) => (
                <button
                  key={p}
                  type="button"
                  onMouseDown={preventScrollOnMouseDown}
                  onClick={() => onInsertChar(p)}
                  className="w-6 h-6 sm:w-7 sm:h-7 bg-stone-50 hover:bg-stone-200 active:bg-stone-300 text-stone-800 text-xs font-semibold rounded border border-stone-200 transition-colors flex items-center justify-center"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Control Action Bar */}
      <div className="mt-2.5 pt-2 border-t border-stone-200 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 flex-1 max-w-sm">
          <button
            type="button"
            onMouseDown={preventScrollOnMouseDown}
            onClick={onSpace}
            className="flex-1 py-1 px-2.5 bg-white hover:bg-stone-200 active:bg-stone-300 text-stone-800 rounded border border-stone-300 shadow-2xs text-xs font-medium flex items-center justify-center gap-1 transition-colors"
          >
            <Space className="w-3.5 h-3.5" />
            <span>හිස්තැන (Space)</span>
          </button>

          <button
            type="button"
            onMouseDown={preventScrollOnMouseDown}
            onClick={onBackspace}
            className="py-1 px-2.5 bg-stone-200 hover:bg-stone-300 active:bg-stone-400 text-stone-800 rounded border border-stone-300 shadow-2xs text-xs font-medium flex items-center gap-1 transition-colors"
            title="අකුරක් මකන්න"
          >
            <Delete className="w-3.5 h-3.5" />
            <span>මකන්න</span>
          </button>

          <button
            type="button"
            onMouseDown={preventScrollOnMouseDown}
            onClick={onEnter}
            className="py-1 px-2.5 bg-stone-800 hover:bg-stone-900 active:bg-black text-white rounded shadow-2xs text-xs font-medium flex items-center gap-1 transition-colors"
            title="නව පේළියක් අරඹන්න"
          >
            <CornerDownLeft className="w-3.5 h-3.5" />
            <span>Enter</span>
          </button>
        </div>

        <div className="flex items-center gap-1 text-[11px] text-stone-500">
          <Sparkles className="w-3 h-3 text-amber-500" />
          <span>අකුරු සහ පිල්ලම් ක්ලික් කර නිදහසේ ටයිප් කරන්න.</span>
        </div>
      </div>
    </div>
  );
};
