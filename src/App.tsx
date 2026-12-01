import React, { useState, useRef, useId, useEffect } from 'react';
import {
  Copy,
  Check,
  Download,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Search,
  FileText,
  Eye,
  FileCheck,
  Sparkles,
  Upload,
  Image as ImageIcon,
  X,
  AlertCircle,
  HelpCircle,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
  Info,
  Keyboard,
  Trash2,
  ShieldCheck,
  FileSpreadsheet
} from 'lucide-react';
import { SinhalaKeyboard } from './components/SinhalaKeyboard';
import { OfficialLetterPreview } from './components/OfficialLetterPreview';
import {
  SECRET_DIAGNOSTIC_PATH,
  SecretOpenRouterDiagnostic
} from './components/SecretOpenRouterDiagnostic';
import {
  formatAsOfficialLetter,
  formattedLetterToPlainText,
  verifyExactTextPreservation,
  type FormattedLetterDocument,
  type LetterBlockRole
} from './utils/officialLetterFormatter';
import {
  buildFormattedLetterDocxBlob,
  buildOriginalTranscriptionDocxBlob
} from './utils/docxExport';
import {
  loadLocalDocuments,
  saveLocalDocuments,
  clearAllLocalDocuments,
  loadSelectedDocId,
  saveSelectedDocId
} from './utils/localStorageDb';

export interface UnclearWordItem {
  id: string;
  wordSnippet: string;
  context: string;
  lineNumber?: number;
  pageNumber?: number | string;
  note?: string;
  resolved?: boolean;
  correction?: string;
}

export interface DocumentItem {
  id: string;
  title: string;
  imagePath: string;
  transcription: string;
  unclearWords: UnclearWordItem[];
  formattedLetter?: FormattedLetterDocument;
  date: string;
  author: string;
  isUploaded?: boolean;
}

const OCR_TEMPORARILY_PAUSED = true;

function isSecretDiagnosticRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const pathname = window.location.pathname.replace(/\/+$/, '');
  const hash = window.location.hash.replace(/^#/, '').replace(/\/+$/, '');
  return pathname === SECRET_DIAGNOSTIC_PATH || hash === SECRET_DIAGNOSTIC_PATH;
}

export default function App() {
  if (isSecretDiagnosticRoute()) {
    return <SecretOpenRouterDiagnostic />;
  }
  return <MainWorkspace />;
}

function MainWorkspace() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>('');
  const [isStorageLoaded, setIsStorageLoaded] = useState<boolean>(false);
  const [copied, setCopied] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [viewMode, setViewMode] = useState<'original' | 'formatted'>('original');
  const [isEditingFormatted, setIsEditingFormatted] = useState(false);
  const [showKeyboard, setShowKeyboard] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const activeFormattedBlockRef = useRef<{ blockId: string; element: HTMLTextAreaElement } | null>(
    null
  );

  // Upload state
  const [selectedFile, setSelectedFile] = useState<{
    file: File;
    previewUrl: string;
    base64: string;
    name: string;
    sizeFormatted: string;
  } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<string>('');
  const [apiError, setApiError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Current document (safe if list is empty)
  const currentDoc: DocumentItem | undefined =
    documents.find((d) => d.id === selectedDocId) || documents[0];
  const [editableText, setEditableText] = useState('');
  const [unclearList, setUnclearList] = useState<UnclearWordItem[]>([]);
  const [correctionInputs, setCorrectionInputs] = useState<Record<string, string>>({});
  const [focusedUnclearId, setFocusedUnclearId] = useState<string | null>(null);

  const activeDocIdRef = useRef<string | null>(null);

  // Hydrate private per-browser storage on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const savedDocs = await loadLocalDocuments();
      const savedSelectedId = loadSelectedDocId();
      if (cancelled) return;

      setDocuments(savedDocs);
      const matched = savedDocs.find((d) => d.id === savedSelectedId) || savedDocs[0];
      setSelectedDocId(matched ? matched.id : '');
      setIsStorageLoaded(true);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Persist documents strictly in this user's browser storage (IndexedDB)
  useEffect(() => {
    if (!isStorageLoaded) return;
    void saveLocalDocuments(documents);
  }, [documents, isStorageLoaded]);

  // Persist selected document ID in this browser's localStorage
  useEffect(() => {
    if (!isStorageLoaded) return;
    saveSelectedDocId(selectedDocId);
  }, [selectedDocId, isStorageLoaded]);

  // Sync editor state only when the active document changes
  useEffect(() => {
    const nextId = currentDoc?.id ?? null;
    if (activeDocIdRef.current !== nextId) {
      activeDocIdRef.current = nextId;
      setEditableText(currentDoc?.transcription || '');
      setUnclearList(currentDoc?.unclearWords || []);
      setIsEditing(false);
      setViewMode('original');
      setIsEditingFormatted(false);
      activeFormattedBlockRef.current = null;
      setFocusedUnclearId(null);
      setCorrectionInputs({});
    }
  }, [currentDoc]);

  const updateCurrentDocContent = (nextText: string, nextUnclear?: UnclearWordItem[]) => {
    if (!currentDoc) return;
    const targetId = currentDoc.id;
    setDocuments((prev) =>
      prev.map((doc) =>
        doc.id === targetId
          ? {
              ...doc,
              transcription: nextText,
              unclearWords: nextUnclear ?? doc.unclearWords
            }
          : doc
      )
    );
  };

  // Code-based Official Letter Formatter (keeps original transcription completely untouched)
  const handleFormatAsOfficialLetter = (forceReformat = false) => {
    if (!currentDoc) return;
    const existing = currentDoc.formattedLetter;
    if (!forceReformat && existing && existing.sourceTextAtFormat === editableText) {
      setViewMode('formatted');
      setIsEditingFormatted(false);
      return;
    }

    const formatted = formatAsOfficialLetter(editableText);
    const targetId = currentDoc.id;
    setDocuments((prev) =>
      prev.map((doc) =>
        doc.id === targetId
          ? {
              ...doc,
              formattedLetter: formatted
            }
          : doc
      )
    );
    setViewMode('formatted');
    setIsEditingFormatted(false);
  };

  // Edit formatted document blocks independently without altering original transcription
  const handleUpdateFormattedBlock = (blockId: string, newText: string) => {
    if (!currentDoc?.formattedLetter) return;
    const targetId = currentDoc.id;
    const nextLines = newText.split('\n');
    setDocuments((prev) =>
      prev.map((doc) => {
        if (doc.id !== targetId || !doc.formattedLetter) return doc;
        return {
          ...doc,
          formattedLetter: {
            ...doc.formattedLetter,
            blocks: doc.formattedLetter.blocks.map((block) =>
              block.id === blockId ? { ...block, lines: nextLines } : block
            )
          }
        };
      })
    );
  };

  const handleChangeFormattedBlockRole = (blockId: string, newRole: LetterBlockRole) => {
    if (!currentDoc?.formattedLetter) return;
    const targetId = currentDoc.id;
    setDocuments((prev) =>
      prev.map((doc) => {
        if (doc.id !== targetId || !doc.formattedLetter) return doc;
        return {
          ...doc,
          formattedLetter: {
            ...doc.formattedLetter,
            blocks: doc.formattedLetter.blocks.map((block) =>
              block.id === blockId ? { ...block, role: newRole } : block
            )
          }
        };
      })
    );
  };

  const handleMergeFormattedWithNextBlock = (blockId: string) => {
    if (!currentDoc?.formattedLetter) return;
    const targetId = currentDoc.id;
    setDocuments((prev) =>
      prev.map((doc) => {
        if (doc.id !== targetId || !doc.formattedLetter) return doc;
        const blocks = [...doc.formattedLetter.blocks];
        const idx = blocks.findIndex((b) => b.id === blockId);
        if (idx === -1 || idx >= blocks.length - 1) return doc;
        const currentText = blocks[idx].lines.map((l) => l.trim()).filter(Boolean).join(' ');
        const nextText = blocks[idx + 1].lines.map((l) => l.trim()).filter(Boolean).join(' ');
        const merged = [currentText, nextText].filter(Boolean).join(' ');
        blocks[idx] = { ...blocks[idx], lines: [merged] };
        blocks.splice(idx + 1, 1);
        return {
          ...doc,
          formattedLetter: {
            ...doc.formattedLetter,
            blocks
          }
        };
      })
    );
  };

  const handleSplitFormattedBlockLines = (blockId: string) => {
    if (!currentDoc?.formattedLetter) return;
    const targetId = currentDoc.id;
    setDocuments((prev) =>
      prev.map((doc) => {
        if (doc.id !== targetId || !doc.formattedLetter) return doc;
        const blocks = [...doc.formattedLetter.blocks];
        const idx = blocks.findIndex((b) => b.id === blockId);
        if (idx === -1) return doc;
        const splitParts = blocks[idx].lines.map((l) => l.trim()).filter(Boolean);
        if (splitParts.length <= 1) return doc;
        const replacement = splitParts.map((line, i) => ({
          id: `${blockId}-split-${Date.now()}-${i}`,
          role: blocks[idx].role,
          lines: [line]
        }));
        blocks.splice(idx, 1, ...replacement);
        return {
          ...doc,
          formattedLetter: {
            ...doc.formattedLetter,
            blocks
          }
        };
      })
    );
  };

  // Handle file select
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processSelectedFile(file);
  };

  const processSelectedFile = (file: File) => {
    // Validate format: JPG, JPEG, PNG
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type) && !file.name.match(/\.(jpg|jpeg|png|webp)$/i)) {
      alert('කරුණාකර JPG, JPEG හෝ PNG ආකෘතියේ ඡායාරූපයක් උඩුගත කරන්න. (Please upload a JPG, JPEG, or PNG image)');
      return;
    }

    const sizeInMB = (file.size / (1024 * 1024)).toFixed(2);
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      setSelectedFile({
        file,
        previewUrl: URL.createObjectURL(file),
        base64,
        name: file.name,
        sizeFormatted: `${sizeInMB} MB`
      });
      setApiError(null);
    };
    reader.readAsDataURL(file);
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  const handleRemoveUploadedFile = () => {
    if (selectedFile?.previewUrl) {
      URL.revokeObjectURL(selectedFile.previewUrl);
    }
    setSelectedFile(null);
    setApiError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Remove any document from the active list
  const handleRemoveDocument = (docId: string) => {
    const remaining = documents.filter((d) => d.id !== docId);
    setDocuments(remaining);

    if (selectedDocId === docId) {
      const nextDoc = remaining[0];
      if (nextDoc) {
        setSelectedDocId(nextDoc.id);
        setEditableText(nextDoc.transcription);
        setUnclearList(nextDoc.unclearWords || []);
      } else {
        setSelectedDocId('');
        setEditableText('');
        setUnclearList([]);
      }
    }
  };

  const handleClearAllDocuments = async () => {
    await clearAllLocalDocuments();
    activeDocIdRef.current = null;
    setDocuments([]);
    setSelectedDocId('');
    setEditableText('');
    setUnclearList([]);
    setIsEditing(false);
    setFocusedUnclearId(null);
    setCorrectionInputs({});
  };

  // Virtual keyboard typing helpers (supports both Original Transcription and Formatted Letter without viewport scroll jumps)
  const handleInsertCharAtCursor = (char: string) => {
    if (viewMode === 'formatted') {
      if (!isEditingFormatted) setIsEditingFormatted(true);
      const activeBlock = activeFormattedBlockRef.current;
      if (!activeBlock || !currentDoc?.formattedLetter) return;

      const { blockId, element } = activeBlock;
      const currentVal = element.value;
      const start = element.selectionStart ?? currentVal.length;
      const end = element.selectionEnd ?? currentVal.length;
      const scrollX = window.scrollX;
      const scrollY = window.scrollY;

      const newVal = currentVal.substring(0, start) + char + currentVal.substring(end);
      handleUpdateFormattedBlock(blockId, newVal);

      requestAnimationFrame(() => {
        if (activeFormattedBlockRef.current?.element) {
          const el = activeFormattedBlockRef.current.element;
          el.focus({ preventScroll: true });
          const newPos = start + char.length;
          el.setSelectionRange(newPos, newPos);
        }
        if (window.scrollY !== scrollY || window.scrollX !== scrollX) {
          window.scrollTo(scrollX, scrollY);
        }
      });
      return;
    }

    if (!isEditing) setIsEditing(true);
    const textarea = textareaRef.current;
    if (!textarea) {
      const nextText = editableText + char;
      setEditableText(nextText);
      updateCurrentDocContent(nextText);
      return;
    }

    const start = textarea.selectionStart ?? editableText.length;
    const end = textarea.selectionEnd ?? editableText.length;
    const scrollTop = textarea.scrollTop;
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;

    const newText = editableText.substring(0, start) + char + editableText.substring(end);
    setEditableText(newText);
    updateCurrentDocContent(newText);

    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus({ preventScroll: true });
        const newPos = start + char.length;
        textareaRef.current.setSelectionRange(newPos, newPos);
        textareaRef.current.scrollTop = scrollTop;
      }
      if (window.scrollY !== scrollY || window.scrollX !== scrollX) {
        window.scrollTo(scrollX, scrollY);
      }
    });
  };

  const handleBackspaceAtCursor = () => {
    if (viewMode === 'formatted') {
      if (!isEditingFormatted) setIsEditingFormatted(true);
      const activeBlock = activeFormattedBlockRef.current;
      if (!activeBlock || !currentDoc?.formattedLetter) return;

      const { blockId, element } = activeBlock;
      const currentVal = element.value;
      const start = element.selectionStart ?? currentVal.length;
      const end = element.selectionEnd ?? currentVal.length;
      const scrollX = window.scrollX;
      const scrollY = window.scrollY;

      if (start === end && start > 0) {
        const newVal = currentVal.substring(0, start - 1) + currentVal.substring(end);
        handleUpdateFormattedBlock(blockId, newVal);
        requestAnimationFrame(() => {
          if (activeFormattedBlockRef.current?.element) {
            const el = activeFormattedBlockRef.current.element;
            el.focus({ preventScroll: true });
            el.setSelectionRange(start - 1, start - 1);
          }
          if (window.scrollY !== scrollY || window.scrollX !== scrollX) {
            window.scrollTo(scrollX, scrollY);
          }
        });
      } else if (start !== end) {
        const newVal = currentVal.substring(0, start) + currentVal.substring(end);
        handleUpdateFormattedBlock(blockId, newVal);
        requestAnimationFrame(() => {
          if (activeFormattedBlockRef.current?.element) {
            const el = activeFormattedBlockRef.current.element;
            el.focus({ preventScroll: true });
            el.setSelectionRange(start, start);
          }
          if (window.scrollY !== scrollY || window.scrollX !== scrollX) {
            window.scrollTo(scrollX, scrollY);
          }
        });
      }
      return;
    }

    if (!isEditing) setIsEditing(true);
    const textarea = textareaRef.current;
    if (!textarea) {
      const nextText = editableText.slice(0, -1);
      setEditableText(nextText);
      updateCurrentDocContent(nextText);
      return;
    }

    const start = textarea.selectionStart ?? editableText.length;
    const end = textarea.selectionEnd ?? editableText.length;
    const scrollTop = textarea.scrollTop;
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;

    if (start === end && start > 0) {
      const newText = editableText.substring(0, start - 1) + editableText.substring(end);
      setEditableText(newText);
      updateCurrentDocContent(newText);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.focus({ preventScroll: true });
          textareaRef.current.setSelectionRange(start - 1, start - 1);
          textareaRef.current.scrollTop = scrollTop;
        }
        if (window.scrollY !== scrollY || window.scrollX !== scrollX) {
          window.scrollTo(scrollX, scrollY);
        }
      });
    } else if (start !== end) {
      const newText = editableText.substring(0, start) + editableText.substring(end);
      setEditableText(newText);
      updateCurrentDocContent(newText);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.focus({ preventScroll: true });
          textareaRef.current.setSelectionRange(start, start);
          textareaRef.current.scrollTop = scrollTop;
        }
        if (window.scrollY !== scrollY || window.scrollX !== scrollX) {
          window.scrollTo(scrollX, scrollY);
        }
      });
    }
  };

  const handleSpaceAtCursor = () => handleInsertCharAtCursor(' ');
  const handleEnterAtCursor = () => handleInsertCharAtCursor('\n');

  // Compress/resize oversized images client-side so Vercel serverless 4.5MB payload limit is never exceeded
  const optimizeImageForApi = (
    dataUrl: string,
    originalMime: string
  ): Promise<{ base64: string; mimeType: string }> => {
    // Under ~2.8MB base64 (~2.1MB binary) is well within Vercel's 4.5MB limit
    if (dataUrl.length <= 2_800_000) {
      return Promise.resolve({ base64: dataUrl, mimeType: originalMime || 'image/png' });
    }

    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 2200;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const scale = maxDim / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ base64: dataUrl, mimeType: originalMime || 'image/png' });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.88);
        resolve({ base64: compressed, mimeType: 'image/jpeg' });
      };
      img.onerror = () => {
        resolve({ base64: dataUrl, mimeType: originalMime || 'image/png' });
      };
      img.src = dataUrl;
    });
  };

  // Process Document with AI Recognition
  const handleProcessDocument = async () => {
    if (OCR_TEMPORARILY_PAUSED || !selectedFile) return;

    setIsProcessing(true);
    setProcessingStatus('අත්අකුරු ලේඛනය විශ්ලේෂණය වෙමින් පවතී... (Analyzing Sinhala handwriting)');
    setApiError(null);

    try {
      const { base64, mimeType } = await optimizeImageForApi(
        selectedFile.base64,
        selectedFile.file.type || 'image/png'
      );

      const response = await fetch('/api/recognize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType
        })
      });

      const rawText = await response.text();
      let data: {
        error?: string;
        message?: string;
        title?: string;
        transcription?: string;
        unclearWords?: UnclearWordItem[];
      } = {};

      if (rawText) {
        try {
          data = JSON.parse(rawText);
        } catch {
          data = { message: rawText };
        }
      }

      if (!response.ok) {
        if (data.error === 'MISSING_API_KEY') {
          setApiError(
            'OpenRouter API යතුර සොයාගත නොහැකි විය. කරුණාකර Vercel Environment Variables (හෝ .env) තුළ OPENROUTER_API_KEY සකසන්න.'
          );
        } else if (data.error === 'INVALID_API_KEY') {
          setApiError(
            'OpenRouter API යතුර වලංගු නොවේ (Invalid OPENROUTER_API_KEY). කරුණාකර Vercel Environment Variables පරීක්ෂා කරන්න.'
          );
        } else if (data.error === 'INSUFFICIENT_CREDITS') {
          setApiError(
            'OpenRouter ගිණුමේ ශේෂය ප්‍රමාණවත් නොවේ (Insufficient OpenRouter credits).'
          );
        } else if (data.error === 'UNAVAILABLE_MODEL') {
          setApiError(
            data.message ||
              'තෝරාගත් OpenRouter මාදිලිය (google/gemini-4-argon) දැනට ලබාගත නොහැක.'
          );
        } else if (data.error === 'RATE_LIMIT_EXCEEDED' || response.status === 429) {
          setApiError(
            'OpenRouter ඉල්ලීම් සීමාව ඉක්මවා ඇත. කරුණාකර මොහොතකින් නැවත උත්සාහ කරන්න. (Rate limit exceeded)'
          );
        } else if (response.status === 413) {
          setApiError(
            'රූප ගොනුව ඉතා විශාලය. කරුණාකර කුඩා ප්‍රමාණයේ ඡායාරූපයක් උඩුගත කරන්න. (Image too large for server limit)'
          );
        } else if (data.error === 'REQUEST_TIMEOUT' || response.status === 504) {
          setApiError(
            'සේවාදායක කාලය ඉකුත් විය. කරුණාකර නැවත උත්සාහ කරන්න. (Server timeout)'
          );
        } else {
          setApiError(data.message || `හඳුනාගැනීමේ දෝෂයක් සිදු විය (HTTP ${response.status}).`);
        }
        setIsProcessing(false);
        return;
      }

      // Success: create new document item
      const newDocId = `upload-${Date.now()}`;
      const newDocTitle = data.title || selectedFile.name.replace(/\.[^/.]+$/, '');
      const newDoc: DocumentItem = {
        id: newDocId,
        title: `📄 ${newDocTitle}`,
        imagePath: selectedFile.base64, // Direct preview data
        transcription: data.transcription || '',
        unclearWords: data.unclearWords || [],
        date: new Date().toLocaleDateString('si-LK'),
        author: 'උඩුගත කළ ලේඛනය (User Document)',
        isUploaded: true
      };

      setDocuments((prev) => [newDoc, ...prev]);
      setSelectedDocId(newDocId);
      setEditableText(newDoc.transcription);
      setUnclearList(newDoc.unclearWords);
      setIsProcessing(false);
      setProcessingStatus('');
    } catch (err: any) {
      console.error('Error during recognition:', err);
      setApiError('සේවාදායකය හා සම්බන්ධ වීමට නොහැකි විය. (Connection to server failed)');
      setIsProcessing(false);
    }
  };

  // Copy active document text to clipboard
  const handleCopy = () => {
    const textToCopy =
      viewMode === 'formatted' && currentDoc?.formattedLetter
        ? formattedLetterToPlainText(currentDoc.formattedLetter)
        : editableText;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  // Download Plain Text (.txt)
  const handleDownloadTxt = () => {
    if (!currentDoc) return;
    const textToSave =
      viewMode === 'formatted' && currentDoc.formattedLetter
        ? formattedLetterToPlainText(currentDoc.formattedLetter)
        : editableText;
    const blob = new Blob([textToSave], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${currentDoc.author}-transcription.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const triggerBlobDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // 1. Download Original Transcription (.docx)
  const handleDownloadOriginalDocx = async () => {
    if (!currentDoc) return;
    try {
      const blob = await buildOriginalTranscriptionDocxBlob({
        title: currentDoc.title,
        transcription: editableText
      });
      const safeName = currentDoc.title.replace(/^📄\s*/, '').replace(/[\\/:*?"<>|]/g, '').trim() || 'Sinhala-Document';
      triggerBlobDownload(blob, `${safeName}-Original-Transcription.docx`);
    } catch (err) {
      console.error('Error generating original docx:', err);
      alert('Error generating Word document.');
    }
  };

  // 2. Download Formatted Official Letter (.docx)
  const handleDownloadFormattedDocx = async () => {
    if (!currentDoc?.formattedLetter) return;
    try {
      const blob = await buildFormattedLetterDocxBlob({
        title: currentDoc.title,
        formattedLetter: currentDoc.formattedLetter
      });
      const safeName = currentDoc.title.replace(/^📄\s*/, '').replace(/[\\/:*?"<>|]/g, '').trim() || 'Sinhala-Document';
      triggerBlobDownload(blob, `${safeName}-Official-Letter.docx`);
    } catch (err) {
      console.error('Error generating formatted letter docx:', err);
      alert('Error generating Formatted Official Letter Word document.');
    }
  };

  // Apply user correction from Unclear Words section into main transcription
  const handleApplyCorrection = (item: UnclearWordItem) => {
    const correctionText = (correctionInputs[item.id] || '').trim();
    if (!correctionText) return;

    // Replace the first placeholder or wordSnippet in transcription
    let updatedText = editableText;
    if (updatedText.includes('____')) {
      updatedText = updatedText.replace('____', correctionText);
    } else if (item.wordSnippet && updatedText.includes(item.wordSnippet)) {
      updatedText = updatedText.replace(item.wordSnippet, correctionText);
    } else {
      // Append or notice
      updatedText = `${updatedText} ${correctionText}`;
    }

    setEditableText(updatedText);

    // Mark unclear word as resolved and persist to browser storage
    const updatedUnclear = unclearList.map((w) =>
      w.id === item.id ? { ...w, resolved: true, correction: correctionText } : w
    );
    setUnclearList(updatedUnclear);
    updateCurrentDocContent(updatedText, updatedUnclear);
  };

  // Zoom and rotation controls
  const handleZoomIn = () => setZoomLevel((z) => Math.min(z + 0.25, 3));
  const handleZoomOut = () => setZoomLevel((z) => Math.max(z - 0.25, 0.75));
  const handleResetZoom = () => {
    setZoomLevel(1);
    setRotation(0);
  };
  const handleRotate = () => setRotation((r) => (r + 90) % 360);

  // Search highlighting
  const highlightMatches = (text: string) => {
    if (!searchQuery.trim()) return text;
    const parts = text.split(new RegExp(`(${searchQuery})`, 'gi'));
    return parts.map((part, i) =>
      part.toLowerCase() === searchQuery.toLowerCase() ? (
        <mark key={i} className="bg-amber-200 text-stone-900 rounded-xs px-0.5 font-medium">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  const uploadInputId = useId();

  return (
    <div className="min-h-screen bg-stone-50 text-stone-800 flex flex-col font-sans">
      {/* Top Header */}
      <header className="bg-white border-b border-stone-200 sticky top-0 z-30 px-4 sm:px-6 py-3.5 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-stone-900 to-stone-800 text-amber-400 flex items-center justify-center font-bold text-xl shadow-md border border-stone-700">
              සි
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-stone-900 flex items-center gap-2">
                සිංහල අත්අකුරු හඳුනාගැනීමේ සහ .docx නිර්මාණ පද්ධතිය
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-blue-600" /> Word (.docx) Ready
                </span>
              </h1>
              <p className="text-xs text-stone-500">
                Sinhala Handwriting Recognition • Clean Unicode Transcription • Unclear Words Inspection • Word (.docx) Export
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
            <button
              type="button"
              onClick={handleDownloadOriginalDocx}
              disabled={!currentDoc}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white transition-all shadow-sm hover:shadow whitespace-nowrap shrink-0"
              title="Download original handwritten transcription as Microsoft Word (.docx)"
            >
              <FileCheck className="w-4 h-4" />
              <span>Download Original Transcription (.docx)</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadFormattedDocx}
              disabled={!currentDoc?.formattedLetter}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white transition-all shadow-sm hover:shadow whitespace-nowrap shrink-0"
              title={
                currentDoc?.formattedLetter
                  ? 'Download formatted A4 official letter as Microsoft Word (.docx)'
                  : 'Click "Format as Official Letter" first to enable official letter download'
              }
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Download Formatted Official Letter (.docx)</span>
            </button>

            <button
              onClick={handleCopy}
              disabled={!currentDoc}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors border shadow-xs disabled:opacity-40 ${
                copied
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-stone-900 hover:bg-stone-800 text-white border-stone-900'
              }`}
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'පිටපත් විය (Copied)' : 'පිටපත් කරන්න'}</span>
            </button>

            <button
              onClick={handleDownloadTxt}
              disabled={!currentDoc}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white hover:bg-stone-100 disabled:opacity-40 text-stone-700 border border-stone-300 transition-colors shadow-xs"
              title="Download text file (.txt)"
            >
              <Download className="w-3.5 h-3.5" />
              <span>(.txt)</span>
            </button>

            {currentDoc && (
              <button
                type="button"
                onClick={() => handleRemoveDocument(currentDoc.id)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-200 hover:border-red-600 transition-colors shadow-xs"
                title="මෙම ලේඛනය මකන්න (Delete document)"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>ලේඛනය මකන්න (Delete)</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* SECTION 1: Original Document Upload Section */}
      <section className="bg-gradient-to-b from-stone-100 to-white border-b border-stone-200 px-4 sm:px-6 py-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 p-4 sm:p-5 bg-white rounded-xl border border-stone-200 shadow-xs">
            {/* Upload Area / Controls */}
            <div className="flex-1">
              {OCR_TEMPORARILY_PAUSED && (
                <div
                  role="alert"
                  className="mb-4 p-4 rounded-xl border border-amber-300 bg-amber-50 text-amber-950 flex items-start gap-3 shadow-2xs"
                >
                  <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-sm sm:text-base font-bold text-amber-950">
                      Free Credits Used Up, contact the owner for extra free credits
                    </p>
                    <p className="text-xs sm:text-sm font-medium text-amber-900">
                      නොමිලේ ලබා දුන් ණය (Credits) අවසන් වී ඇත. අමතර නොමිලේ Credits ලබා ගැනීමට හිමිකරු සම්බන්ධ කර ගන්න.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 mb-2">
                <Upload className="w-5 h-5 text-blue-600" />
                <h2 className="text-sm sm:text-base font-bold text-stone-900">
                  මුල් ලේඛනය උඩුගත කරන්න (Upload Original Document)
                </h2>
                <span className="text-xs bg-stone-100 text-stone-600 px-2 py-0.5 rounded-md font-normal border border-stone-200">
                  JPG, JPEG, PNG
                </span>
              </div>
              <p className="text-xs text-stone-600 mb-3">
                ඔබගේ අතින් ලියන ලද සිංහල ලේඛනයේ පැහැදිලි ඡායාරූපයක් උඩුගත කර ස්වයංක්‍රීයව පෙළ හඳුනාගන්න.
              </p>

              {/* Drag & Drop or File Select Box */}
              {!selectedFile ? (
                <div
                  onDragOver={(e) => {
                    if (!OCR_TEMPORARILY_PAUSED) handleDragOver(e);
                    else e.preventDefault();
                  }}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => {
                    if (!OCR_TEMPORARILY_PAUSED) handleDrop(e);
                    else e.preventDefault();
                  }}
                  onClick={() => {
                    if (!OCR_TEMPORARILY_PAUSED) fileInputRef.current?.click();
                  }}
                  aria-disabled={OCR_TEMPORARILY_PAUSED}
                  className={`border-2 border-dashed rounded-lg p-5 text-center transition-all ${
                    OCR_TEMPORARILY_PAUSED
                      ? 'border-stone-200 bg-stone-50/70 opacity-60 cursor-not-allowed'
                      : isDragOver
                      ? 'border-blue-500 bg-blue-50/50 cursor-pointer'
                      : 'border-stone-300 hover:border-blue-400 hover:bg-stone-50 cursor-pointer'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    id={uploadInputId}
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    disabled={OCR_TEMPORARILY_PAUSED}
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <div className="flex flex-col items-center justify-center gap-2">
                    <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-xs sm:text-sm font-semibold text-blue-600">
                        ඡායාරූපය තෝරන්න (Browse Image)
                      </span>
                      <span className="text-xs text-stone-500"> හෝ මෙතැනට ඇදගෙන එන්න (or drag & drop here)</span>
                    </div>
                    <span className="text-[11px] text-stone-400">උපරිම ප්‍රමාණය: 20MB • JPG, PNG</span>
                  </div>
                </div>
              ) : (
                /* Document Preview & Process Action Area */
                <div className="flex flex-col sm:flex-row items-center gap-4 p-3 bg-stone-50 rounded-lg border border-stone-200">
                  <div className="relative group w-20 h-20 sm:w-24 sm:h-24 bg-stone-200 rounded-md overflow-hidden border border-stone-300 shrink-0">
                    <img
                      src={selectedFile.previewUrl}
                      alt="Uploaded preview"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-stone-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Eye className="w-5 h-5 text-white" />
                    </div>
                  </div>

                  <div className="flex-1 min-w-0 text-center sm:text-left">
                    <div className="flex items-center gap-1.5 justify-center sm:justify-start">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span className="text-xs font-bold text-stone-800 truncate">{selectedFile.name}</span>
                    </div>
                    <p className="text-xs text-stone-500 mt-0.5">ප්‍රමාණය: {selectedFile.sizeFormatted}</p>
                    <p className="text-[11px] text-emerald-700 font-medium mt-1">
                      ලේඛනය සාර්ථකව පූරණය විය. දැන් හඳුනාගැනීම ආරම්භ කළ හැක.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
                    <button
                      onClick={handleProcessDocument}
                      disabled={OCR_TEMPORARILY_PAUSED || isProcessing}
                      className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isProcessing ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>හඳුනාගනිමින් පවතී...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>හඳුනාගැනීම ආරම්භ කරන්න (Process)</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={OCR_TEMPORARILY_PAUSED || isProcessing}
                      className="px-3 py-2 rounded-lg text-xs font-medium bg-white hover:bg-stone-100 text-stone-700 border border-stone-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Replace image"
                    >
                      මාරු කරන්න (Replace)
                    </button>

                    <button
                      onClick={handleRemoveUploadedFile}
                      disabled={isProcessing}
                      className="flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold text-red-600 hover:text-white bg-red-50 hover:bg-red-600 border border-red-200 hover:border-red-600 transition-colors"
                      title="තෝරාගත් ඡායාරූපය ඉවත් කරන්න (Remove image)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>ඉවත් කරන්න (Remove)</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Status or Error Notifications */}
              {isProcessing && (
                <div className="mt-2.5 flex items-center gap-2 text-xs text-blue-700 bg-blue-50 p-2.5 rounded-lg border border-blue-200">
                  <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
                  <span>{processingStatus}</span>
                </div>
              )}

              {apiError && (
                <div className="mt-2.5 flex items-start gap-2 text-xs text-amber-800 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-semibold">{apiError}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Document Selector Bar */}
      <div className="bg-white border-b border-stone-200 px-4 sm:px-6 py-2.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 overflow-x-auto flex-1 min-w-0">
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider whitespace-nowrap shrink-0">
              මගේ ලේඛන (My Browser Documents):
            </span>
            {documents.length === 0 ? (
              <span className="text-xs text-stone-400 italic">
                ලේඛන කිසිවක් නැත (No saved documents yet)
              </span>
            ) : (
              documents.map((doc) => (
                <div
                  key={doc.id}
                  className={`flex items-center rounded-lg transition-all ${
                    selectedDocId === doc.id
                      ? 'bg-stone-900 text-white shadow-xs'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  <button
                    onClick={() => setSelectedDocId(doc.id)}
                    className="px-3 py-1.5 text-xs font-medium whitespace-nowrap flex items-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{doc.title}</span>
                    {doc.unclearWords && doc.unclearWords.length > 0 && (
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                          selectedDocId === doc.id
                            ? 'bg-amber-400 text-stone-950'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                        title={`${doc.unclearWords.length} unclear words detected`}
                      >
                        {doc.unclearWords.length}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveDocument(doc.id);
                    }}
                    className={`ml-0.5 mr-1.5 px-1.5 py-0.5 rounded text-[11px] font-semibold flex items-center gap-1 transition-all ${
                      selectedDocId === doc.id
                        ? 'bg-red-600 hover:bg-red-500 text-white shadow-2xs'
                        : 'bg-red-50 hover:bg-red-100 text-red-600 border border-red-200'
                    }`}
                    title="මෙම ලේඛනය ඉවත් කරන්න (Delete document)"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>මකන්න</span>
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className="inline-flex items-center gap-1 text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md font-medium"
              title="Your documents are stored locally inside your own Chrome browser only and are never shared with other users or saved on the server."
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>මෙම බ්‍රවුසරයේ පමණක් සුරැකේ (Private to this browser)</span>
            </span>

            {documents.length > 0 && (
              <button
                type="button"
                onClick={handleClearAllDocuments}
                className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-200 hover:border-red-600 flex items-center gap-1 transition-colors"
                title="මෙම බ්‍රවුසරයේ සුරැකි සියලු ලේඛන මකන්න (Clear all local browser documents)"
              >
                <Trash2 className="w-3 h-3" />
                <span>සියල්ල මකන්න (Clear All)</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Workspace: 3-column Layout or Empty State */}
      {!currentDoc ? (
        <main className="flex-1 max-w-3xl w-full mx-auto p-6 flex flex-col items-center justify-center text-center">
          <div className="bg-white border border-stone-200 rounded-2xl p-8 shadow-xs w-full">
            {!isStorageLoaded ? (
              <div className="py-6 flex flex-col items-center gap-2 text-stone-500">
                <RefreshCw className="w-7 h-7 animate-spin text-stone-400" />
                <p className="text-xs font-medium">බ්‍රවුසර මතකය පූරණය වෙමින් පවතී...</p>
              </div>
            ) : (
              <>
                <FileText className="w-12 h-12 mx-auto text-stone-300 mb-3" />
                <h2 className="text-base font-bold text-stone-800 mb-1.5">
                  මෙම බ්‍රවුසරයේ දැනට ලේඛන කිසිවක් නොමැත (No Documents Yet)
                </h2>
                <p className="text-xs text-stone-500 max-w-lg mx-auto leading-relaxed mb-5">
                  ඔබ උඩුගත කරන සියලු අත්අකුරු ලේඛන සහ පිටපත් සුරැකෙන්නේ ඔබගේම Chrome බ්‍රවුසර මතකයේ පමණි.
                  වෙනත් කිසිදු පරිශීලකයෙකුට ඔබගේ ගොනු දැකිය නොහැක.
                </p>
                <div className="flex items-center justify-center gap-3 flex-wrap">
                  <button
                    type="button"
                    disabled={OCR_TEMPORARILY_PAUSED}
                    onClick={() => {
                      if (!OCR_TEMPORARILY_PAUSED) fileInputRef.current?.click();
                    }}
                    className="px-4 py-2.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 disabled:opacity-45 disabled:cursor-not-allowed text-white flex items-center gap-1.5 transition-colors shadow-xs"
                  >
                    <Upload className="w-4 h-4" />
                    <span>මුල් ලේඛනය උඩුගත කරන්න (Upload Original Document)</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </main>
      ) : (
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Original Photo Viewer (4 Cols) */}
        <section className="lg:col-span-4 flex flex-col bg-white rounded-xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-stone-200 bg-stone-50/70 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-stone-600" />
              <span className="text-xs font-semibold uppercase tracking-wider text-stone-700">
                මුල් අත්අකුරු ලේඛනය
              </span>
              <button
                type="button"
                onClick={() => handleRemoveDocument(currentDoc.id)}
                className="flex items-center gap-1 text-[11px] font-bold text-red-600 hover:text-white bg-red-50 hover:bg-red-600 px-2 py-0.5 rounded border border-red-200 hover:border-red-600 transition-colors shadow-2xs"
                title="මෙම ලේඛනය මකා දමන්න (Delete this document)"
              >
                <Trash2 className="w-3 h-3" />
                <span>මකන්න (Delete)</span>
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={handleZoomIn}
                className="p-1 rounded-md text-stone-600 hover:bg-stone-200 hover:text-stone-900 transition-colors"
                title="විශාලනය (Zoom In)"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={handleZoomOut}
                className="p-1 rounded-md text-stone-600 hover:bg-stone-200 hover:text-stone-900 transition-colors"
                title="කුඩා කිරීම (Zoom Out)"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                onClick={handleRotate}
                className="p-1 rounded-md text-stone-600 hover:bg-stone-200 hover:text-stone-900 transition-colors"
                title="කරකවන්න 90° (Rotate)"
              >
                <RotateCw className="w-4 h-4" />
              </button>
              <button
                onClick={handleResetZoom}
                className="px-1.5 py-0.5 text-xs rounded-md text-stone-600 hover:bg-stone-200 hover:text-stone-900 transition-colors"
                title="Reset Zoom"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-[460px] max-h-[720px] overflow-auto bg-stone-900/95 flex items-center justify-center p-3 relative select-none">
            <img
              src={currentDoc.imagePath}
              alt={currentDoc.title}
              style={{
                transform: `scale(${zoomLevel}) rotate(${rotation}deg)`,
                transformOrigin: 'center center',
                transition: 'transform 0.15s ease-out'
              }}
              className="max-h-[680px] w-auto object-contain rounded-sm shadow-2xl filter contrast-110"
            />
          </div>

          <div className="px-4 py-2.5 border-t border-stone-200 bg-stone-50 text-[11px] text-stone-500 flex justify-between items-center">
            <span>සටහන: {currentDoc.author}</span>
            <div className="flex items-center gap-2">
              <span>දිනය: {currentDoc.date}</span>
              <button
                type="button"
                onClick={() => handleRemoveDocument(currentDoc.id)}
                className="flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 px-2 py-0.5 rounded border border-red-200 transition-colors"
                title="මෙම ලේඛනය ඉවත් කරන්න"
              >
                <Trash2 className="w-3 h-3" />
                <span>ඉවත් කරන්න (Remove)</span>
              </button>
            </div>
          </div>
        </section>

        {/* Center Column: Editable Clean Transcription OR Formatted Official Letter (5 Cols) */}
        <section className="lg:col-span-5 flex flex-col bg-white rounded-xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-stone-200 bg-stone-50/70 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-600" />
              <span className="text-xs font-semibold uppercase tracking-wider text-stone-700">
                {viewMode === 'formatted'
                  ? 'නිල ලිපි ආකෘතිය (Official Letter)'
                  : 'ප්‍රධාන පිටපත (Main Transcription)'}
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {viewMode === 'original' && (
                <>
                  <button
                    type="button"
                    onClick={() => handleFormatAsOfficialLetter(false)}
                    disabled={!editableText.trim()}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold bg-stone-900 hover:bg-stone-800 disabled:opacity-40 text-white transition-colors shadow-2xs whitespace-nowrap shrink-0"
                    title="Arrange the recognised Sinhala text into an official A4 letter layout without changing any words"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Format as Official Letter</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const next = !showKeyboard;
                      setShowKeyboard(next);
                      if (next && !isEditing) setIsEditing(true);
                    }}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors border shadow-2xs whitespace-nowrap shrink-0 ${
                      showKeyboard
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-100'
                    }`}
                    title="සිංහල අතථ්‍ය යතුරුපුවරුව විවෘත කරන්න / සඟවන්න (Toggle Sinhala Virtual Keyboard)"
                  >
                    <Keyboard className="w-3.5 h-3.5" />
                    <span>සිංහල යතුරුපුවරුව {showKeyboard ? '(සඟවන්න)' : ''}</span>
                  </button>

                  <button
                    onClick={() => setIsEditing(!isEditing)}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors border whitespace-nowrap shrink-0 ${
                      isEditing
                        ? 'bg-amber-100 text-amber-900 border-amber-300'
                        : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-100'
                    }`}
                  >
                    {isEditing ? 'දසුන (View)' : 'සංස්කරණය (Edit)'}
                  </button>
                </>
              )}
            </div>
          </div>

          {viewMode === 'formatted' && currentDoc.formattedLetter ? (
            <OfficialLetterPreview
              formattedLetter={currentDoc.formattedLetter}
              originalWordCount={
                verifyExactTextPreservation(editableText, currentDoc.formattedLetter).originalWordCount
              }
              isWordCountPreserved={
                verifyExactTextPreservation(editableText, currentDoc.formattedLetter).preserved
              }
              isEditing={isEditingFormatted}
              showKeyboard={showKeyboard}
              onToggleEdit={() => setIsEditingFormatted((v) => !v)}
              onToggleKeyboard={() => {
                const next = !showKeyboard;
                setShowKeyboard(next);
                if (next && !isEditingFormatted) setIsEditingFormatted(true);
              }}
              onUpdateBlockText={handleUpdateFormattedBlock}
              onChangeBlockRole={handleChangeFormattedBlockRole}
              onMergeWithNextBlock={handleMergeFormattedWithNextBlock}
              onSplitBlockLines={handleSplitFormattedBlockLines}
              onActiveBlockFocus={(blockId, element) => {
                activeFormattedBlockRef.current = { blockId, element };
              }}
              onReturnToOriginal={() => setViewMode('original')}
              onReformatFromOriginal={() => handleFormatAsOfficialLetter(true)}
              onDownloadFormattedDocx={handleDownloadFormattedDocx}
            />
          ) : (
            <>
              {/* Search Bar */}
              <div className="px-4 py-2 border-b border-stone-100 bg-stone-50/40 flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-stone-400" />
                <input
                  type="text"
                  placeholder="පිටපතෙහි වචන සොයන්න..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="text-xs bg-transparent border-none focus:outline-none w-full text-stone-700 placeholder-stone-400"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="text-xs text-stone-400 hover:text-stone-600 px-1">
                    මකන්න
                  </button>
                )}
              </div>

              {/* Content Area (Scrollable text editor) */}
              <div className={`p-4 sm:p-5 overflow-auto flex flex-col ${showKeyboard ? 'h-[320px] sm:h-[350px]' : 'flex-1 max-h-[660px]'}`}>
                {isEditing ? (
                  <textarea
                    ref={textareaRef}
                    value={editableText}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditableText(val);
                      updateCurrentDocContent(val);
                    }}
                    className="w-full flex-1 p-3.5 font-normal text-stone-900 text-sm sm:text-base leading-relaxed bg-stone-50/50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none font-sans min-h-[220px]"
                    placeholder="මෙතැනින් පිටපත සංස්කරණය කරන්න හෝ පහත සිංහල යතුරුපුවරුවෙන් ටයිප් කරන්න..."
                  />
                ) : (
                  <article className="bg-stone-50/60 p-5 rounded-lg border border-stone-200 font-normal text-stone-900 text-sm sm:text-base leading-relaxed whitespace-pre-wrap select-text font-sans">
                    {highlightMatches(editableText)}
                  </article>
                )}
              </div>
            </>
          )}

          {/* Sinhala On-Screen Virtual Keyboard (Docked cleanly below the editor) */}
          {showKeyboard && (
            <div className="shrink-0 border-t border-stone-200">
              <SinhalaKeyboard
                onInsertChar={handleInsertCharAtCursor}
                onBackspace={handleBackspaceAtCursor}
                onSpace={handleSpaceAtCursor}
                onEnter={handleEnterAtCursor}
                onClose={() => setShowKeyboard(false)}
              />
            </div>
          )}

          {/* Footer Notice */}
          <div className="p-3.5 border-t border-stone-200 bg-stone-50 flex items-center justify-between text-xs text-stone-500">
            <div className="flex items-center gap-1.5 text-blue-700 font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Word ගොනුවට අපැහැදිලි ලේබල් එකතු නොවේ.</span>
            </div>
            <span>පේළි: {editableText.split('\n').length}</span>
          </div>
        </section>

        {/* SECTION 2: Separate "Unclear Words" Section (3 Cols) */}
        <section className="lg:col-span-3 flex flex-col bg-white rounded-xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-stone-200 bg-amber-50/50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-amber-600" />
              <span className="text-xs font-bold uppercase tracking-wider text-amber-950">
                අපැහැදිලි වචන (Unclear Words)
              </span>
            </div>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-200 text-amber-900">
              {unclearList.filter((w) => !w.resolved).length} අපැහැදිලියි
            </span>
          </div>

          {/* Explanation Header */}
          <div className="p-3 bg-amber-50/30 border-b border-amber-100 text-[11px] text-amber-800 leading-snug flex items-start gap-1.5">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
            <p>
              පහත වචන ස්වයංක්‍රීයව හඳුනාගැනීම අපහසු වූ බැවින් ප්‍රධාන පිටපතට අනවශ්‍ය ලෙස එකතු නොකර මෙහි වෙන් කර දක්වා ඇත.
              Word (.docx) බාගත කිරීමේදී මෙම වාර්තාව ඇතුළත් නොවේ.
            </p>
          </div>

          {/* List of Unclear Words */}
          <div className="flex-1 p-3 overflow-auto max-h-[600px] space-y-3">
            {unclearList.length === 0 ? (
              <div className="text-center py-12 text-stone-400">
                <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-500 mb-2 opacity-80" />
                <p className="text-xs font-medium text-stone-700">අපැහැදිලි වචන හමු නොවීය</p>
                <p className="text-[11px] text-stone-400 mt-0.5">සියලු අත්අකුරු සාර්ථකව හඳුනාගෙන ඇත.</p>
              </div>
            ) : (
              unclearList.map((item, index) => {
                const isSelected = focusedUnclearId === item.id;
                return (
                  <div
                    key={item.id || index}
                    onClick={() => setFocusedUnclearId(item.id)}
                    className={`p-3 rounded-lg border transition-all text-xs ${
                      item.resolved
                        ? 'bg-emerald-50/50 border-emerald-200 opacity-75'
                        : isSelected
                        ? 'bg-amber-50/80 border-amber-400 shadow-xs'
                        : 'bg-white border-stone-200 hover:border-amber-300'
                    }`}
                  >
                    {/* Header info */}
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
                          {item.wordSnippet || 'අපැහැදිලි පදය'}
                        </span>
                        {item.resolved && (
                          <span className="text-[10px] text-emerald-700 font-bold flex items-center gap-0.5">
                            <Check className="w-3 h-3" /> නිරවුල්
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-stone-400 font-medium">
                        පිටුව: {item.pageNumber || 1} {item.lineNumber ? `• පේළිය: ${item.lineNumber}` : ''}
                      </span>
                    </div>

                    {/* Context Sentence */}
                    {item.context && (
                      <div className="mb-1.5 bg-stone-50 p-1.5 rounded border border-stone-100 text-stone-700 text-[11px] italic">
                        <span className="font-semibold text-stone-500 not-italic">සන්දර්භය: </span>
                        {item.context}
                      </div>
                    )}

                    {/* Note / Analysis */}
                    {item.note && (
                      <p className="text-[11px] text-stone-600 mb-2">
                        <span className="font-medium text-stone-700">සටහන: </span>
                        {item.note}
                      </p>
                    )}

                    {/* Manual Resolution Control */}
                    {!item.resolved ? (
                      <div className="pt-2 border-t border-stone-100 flex items-center gap-1.5">
                        <input
                          type="text"
                          placeholder="නිවැරදි වචනය ඇතුළත් කරන්න..."
                          value={correctionInputs[item.id] || ''}
                          onChange={(e) =>
                            setCorrectionInputs({ ...correctionInputs, [item.id]: e.target.value })
                          }
                          className="flex-1 px-2 py-1 text-xs border border-stone-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                        />
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleApplyCorrection(item);
                          }}
                          className="px-2.5 py-1 text-xs font-semibold bg-stone-900 hover:bg-stone-800 text-white rounded transition-colors flex items-center gap-1 shrink-0"
                          title="Apply this word to replace placeholder in transcription"
                        >
                          <span>යොදන්න</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="text-[11px] text-emerald-800 font-medium bg-emerald-100/60 px-2 py-0.5 rounded">
                        යෙදූ සංශෝධනය: <span className="font-bold">{item.correction}</span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="p-3 border-t border-stone-200 bg-stone-50 text-[11px] text-stone-500 flex items-center justify-between">
            <span>මුළු අපැහැදිලි වචන: {unclearList.length}</span>
            <span className="text-emerald-700 font-medium">
              නිරවුල් කළ ගණන: {unclearList.filter((w) => w.resolved).length}
            </span>
          </div>
        </section>
      </main>
      )}
    </div>
  );
}
