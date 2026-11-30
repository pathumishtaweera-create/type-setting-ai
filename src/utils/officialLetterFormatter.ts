export type LetterBlockRole =
  | 'senderHeader'
  | 'date'
  | 'recipient'
  | 'greeting'
  | 'subject'
  | 'subheading'
  | 'body'
  | 'listItem'
  | 'closing'
  | 'signature';

export interface FormattedLetterBlock {
  id: string;
  role: LetterBlockRole;
  lines: string[];
}

export interface FormattedLetterDocument {
  blocks: FormattedLetterBlock[];
  sourceTextAtFormat: string;
  formattedAt: string;
}

export interface TextPreservationCheck {
  preserved: boolean;
  originalWordCount: number;
  formattedWordCount: number;
}

interface IndexedLine {
  index: number;
  text: string;
  trimmed: string;
}

interface ParagraphGroup {
  lines: IndexedLine[];
}

const SINHALA_MONTHS =
  '(?:ජනවාරි|පෙබරවාරි|මාර්තු|අප්‍රේල්|මැයි|ජූනි|ජූලි|අගෝස්තු|සැප්තැම්බර්|ඔක්තෝබර්|නොවැම්බර්|දෙසැම්බර්)';
const ENGLISH_MONTHS =
  '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';

// Strong title / addressee markers that identify a Recipient block (distinguished from sender's own school/office)
const STRONG_RECIPIENT_KEYWORDS = [
  'විදුහල්පති',
  'නියෝජ්‍ය විදුහල්පති',
  'අධ්‍යක්ෂ',
  'ප්‍රාදේශීය ලේකම්',
  'ලේකම්',
  'සභාපති',
  'කළමනාකරු',
  'කළමනාකාර',
  'කොමසාරිස්',
  'අමාත්‍ය',
  'ග්‍රාම නිලධාරී',
  'නිලධාරී',
  'නිලධාරි',
  'පන්ති භාර',
  'අධිකාරී',
  'පරීක්ෂක',
  'වෛද්‍ය',
  'ආචාර්ය',
  'මහාචාර්ය',
  'මහත්මයා',
  'මහත්මිය',
  'වෙත',
  'Principal',
  'Director',
  'Secretary',
  'Chairman',
  'Manager',
  'Commissioner',
  'Officer',
  'Office of'
];

const INSTITUTION_KEYWORDS = [
  'කාර්යාලය',
  'දෙපාර්තමේන්තුව',
  'අධ්‍යාපන කලාප',
  'කලාප අධ්‍යාපන',
  'මහා විද්‍යාලය',
  'විද්‍යාලය',
  'විදුහල',
  'පාසල',
  'අමාත්‍යාංශය',
  'ප්‍රාදේශීය සභාව',
  'නගර සභාව',
  'බැංකුව',
  'සභාව',
  'මණ්ඩලය',
  'Ministry',
  'Department',
  'College',
  'School'
];

const PROSE_ENDING_RE =
  /(?:සිටිමි|කරමි|දන්වමි|පතමි|ලබමි|වන්නෙමු|කරන්නෙමු|ලබන්නෙමු|ලදී|විය|ඇත|වේ|බවත්ය|නොහැක|පවසමි|ඉල්ලමි|වන්න|දෙන්න|ගන්න|තිබේ)[.!?]*$/;

const TERMINAL_PUNCT_RE = /[.!?։:;…'"”’)\]]$/;

function stripEdgePunct(text: string): string {
  return text.trim().replace(/[,.:;]+$/g, '').trim();
}

export function isDateLine(line: string): boolean {
  const clean = stripEdgePunct(line);
  if (!clean || clean.length > 55) return false;

  const patterns = [
    /^(?:දිනය\s*[:\-]?\s*|Date\s*[:\-]?\s*)?\d{4}\s*[./\-]\s*\d{1,2}\s*[./\-]\s*\d{1,2}$/i,
    /^(?:දිනය\s*[:\-]?\s*|Date\s*[:\-]?\s*)?\d{1,2}\s*[./\-]\s*\d{1,2}\s*[./\-]\s*\d{4}$/i,
    new RegExp(
      `^(?:දිනය\\s*[:\\-]?\\s*)?\\d{4}\\s+${SINHALA_MONTHS}\\s+\\d{1,2}(?:\\s+වැනිදා|\\s+දින)?$`
    ),
    new RegExp(`^(?:දිනය\\s*[:\\-]?\\s*)?\\d{1,2}\\s+${SINHALA_MONTHS}\\s+\\d{4}$`),
    new RegExp(
      `^(?:Date\\s*[:\\-]?\\s*)?(?:\\d{1,2}\\s+)?${ENGLISH_MONTHS}\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+\\d{4}$`,
      'i'
    ),
    new RegExp(`^(?:Date\\s*[:\\-]?\\s*)?\\d{1,2}\\s+${ENGLISH_MONTHS}\\s+\\d{4}$`, 'i')
  ];

  return patterns.some((re) => re.test(clean));
}

export function isProseSentence(line: string): boolean {
  const t = line.trim();
  if (t.length > 85) return true;
  return PROSE_ENDING_RE.test(t);
}

export function isClosingLine(line: string): boolean {
  const t = line.trim();
  if (!t || t.length > 55) return false;
  if (
    /^(?:මීට|මෙයට|විශ්වාසී|මෙයට විශ්වාසී|මීට විශ්වාසී|ඔබේ විශ්වාසී|ඔබගේ විශ්වාසී|මීට හිතවත්|මෙයට හිතවත්|හිතවත්|ඔබේ හිතවත්|ස්තුතියි|බොහෝම ස්තුතියි|කෘතඥතා පූර්වකව)[,.:!]*$/.test(
      t
    )
  ) {
    return true;
  }
  if (
    /^(?:Yours faithfully|Yours sincerely|Sincerely|Yours truly|Best regards|Thank you)[,.:!]*$/i.test(
      t
    )
  ) {
    return true;
  }
  return false;
}

export function isGreetingLine(line: string): boolean {
  const t = line.trim();
  if (!t || t.length > 80) return false;
  if (isSubjectLine(t) || isClosingLine(t) || isProseSentence(t)) return false;

  if (
    /(?:මහත්මයාණෙනි|මහත්මයානෙනි|මහත්මියනි|මහතාණෙනි|මැතිතුමනි|තුමනි|තුමියනි|ගුරුතුමනි|ගුරුතුමියනි|විදුහල්පතිතුමනි|ලේකම්තුමනි|අධ්‍යක්ෂතුමනි|සභාපතිතුමනි|මහත්වරුනි)[,!.:]*$/.test(
      t
    )
  ) {
    return true;
  }
  if (
    /^(?:හිතවත්|ගරු|ප්‍රිය)\s+.{1,55}(?:තුමනි|තුමියනි|මහත්මයාණෙනි|මහත්මියනි|මහතාණෙනි)[,!.:]*$/.test(
      t
    )
  ) {
    return true;
  }
  if (/^(?:Dear\s+.+|Respected\s+.+|Sir\s*\/?\s*Madam|To whom it may concern)[,.:]*$/i.test(t)) {
    return true;
  }
  return false;
}

export function isSubjectLine(line: string): boolean {
  const t = line.trim();
  if (!t || t.length > 180) return false;
  if (isDateLine(t) || isClosingLine(t)) return false;

  if (/^(?:විෂය|මාතෘකාව|Subject|Sub|Re)\s*[:\-]/i.test(t)) {
    return true;
  }
  if (/(?:සම්බන්ධවයි|සම්බන්ධවේ|සම්බන්ධව|පිළිබඳවයි|පිළිබඳවේ|පිළිබඳව|පිළිබඳ|ගැනයි)[.!]*$/.test(t)) {
    return true;
  }
  return false;
}

export function hasRecipientKeyword(line: string): boolean {
  const t = line.trim();
  if (!t || t.length > 80) return false;
  if (isProseSentence(t) || isGreetingLine(t) || isSubjectLine(t) || isClosingLine(t)) {
    return false;
  }
  const lower = t.toLowerCase();
  return (
    STRONG_RECIPIENT_KEYWORDS.some((kw) => lower.includes(kw.toLowerCase())) ||
    INSTITUTION_KEYWORDS.some((kw) => lower.includes(kw.toLowerCase()))
  );
}

function hasStrongRecipientTitle(line: string): boolean {
  const t = line.trim();
  if (!t || t.length > 80) return false;
  if (isProseSentence(t) || isGreetingLine(t) || isSubjectLine(t) || isClosingLine(t)) {
    return false;
  }
  const lower = t.toLowerCase();
  return STRONG_RECIPIENT_KEYWORDS.some((kw) => lower.includes(kw.toLowerCase()));
}

function hasInstitutionKeyword(line: string): boolean {
  const lower = line.trim().toLowerCase();
  return INSTITUTION_KEYWORDS.some((kw) => lower.includes(kw.toLowerCase()));
}

function isShortAddressLikeLine(line: string): boolean {
  const t = line.trim();
  if (!t || t.length > 70) return false;
  if (
    isDateLine(t) ||
    isGreetingLine(t) ||
    isSubjectLine(t) ||
    isClosingLine(t) ||
    isProseSentence(t) ||
    Boolean(splitListMarkerAndText(t))
  ) {
    return false;
  }
  return true;
}

/**
 * Extracts a leading numbered or bulleted list marker (if present) and the item body.
 */
export function splitListMarkerAndText(line: string): { marker: string; content: string } | null {
  const t = line.trim();
  if (!t) return null;

  // Numeric markers: 1. / 1) / (1) / 12.
  const numMatch = t.match(/^(\(?\d{1,3}[.)])\s+(.+)$/);
  if (numMatch) {
    return { marker: numMatch[1], content: numMatch[2] };
  }

  // Roman numeral markers: i. / (ii) / iv)
  const romanMatch = t.match(/^(\(?(?:i|ii|iii|iv|v|vi|vii|viii|ix|x)[.)])\s+(.+)$/i);
  if (romanMatch) {
    return { marker: romanMatch[1], content: romanMatch[2] };
  }

  // Sinhala single-letter markers: අ) / (ආ) / ක.
  const sinhalaLetterMatch = t.match(/^(\(?[\u0D85-\u0DC6][.)])\s+(.+)$/);
  if (sinhalaLetterMatch) {
    return { marker: sinhalaLetterMatch[1], content: sinhalaLetterMatch[2] };
  }

  // Single ASCII letter markers: a) / (b) — skip if content starts with another single initial (e.g., "A. B. Silva")
  const asciiLetterMatch = t.match(/^(\(?[a-zA-Z][.)])\s+(.+)$/);
  if (asciiLetterMatch && !/^[A-Z]\.\s/.test(asciiLetterMatch[2])) {
    return { marker: asciiLetterMatch[1], content: asciiLetterMatch[2] };
  }

  // Bullet / symbol markers: • / ● / - / * (avoid "---" rule lines)
  const bulletMatch = t.match(/^([•●◦▪▫■□▸►✳❇*\-–—])\s+(.+)$/);
  if (bulletMatch && !/^[-–—]{2,}/.test(bulletMatch[2])) {
    return { marker: bulletMatch[1], content: bulletMatch[2] };
  }

  return null;
}

function isSignatureLikeLine(line: string): boolean {
  const t = line.trim();
  if (!t || t.length > 75) return false;
  if (isClosingLine(t) || isProseSentence(t) || Boolean(splitListMarkerAndText(t))) {
    return false;
  }
  return true;
}

const SENTENCE_STARTER_RE =
  /^(?:ඒ\s+සඳහා|මේ\s+සඳහා|මෙම|එම|ඉහත|පහත\s+සඳහන්|තවද|එබැවින්|නමුත්|මගේ|අපගේ|ඔබගේ|ඔබතුමාගේ|ඔබතුමියගේ|මා|අප|ඔබ|මේ\s+බව|මේ\s+අනුව|This|That|These|Those|Therefore|However|For\s+this|In\s+this)\b/i;

function isSubheadingLine(
  line: string,
  prevLineText: string | null,
  hasFollowingContent: boolean,
  isIsolatedSingleLineGroup: boolean,
  nextGroupStartsWithListOrFreshParagraph: boolean
): boolean {
  const t = line.trim();
  if (!t || t.length < 2 || t.length > 68) return false;
  if (
    isDateLine(t) ||
    isGreetingLine(t) ||
    isSubjectLine(t) ||
    isClosingLine(t) ||
    isProseSentence(t) ||
    Boolean(splitListMarkerAndText(t))
  ) {
    return false;
  }
  // Never treat pure unclear placeholders or rules as subheadings
  if (/^[_\-.\s]+$/.test(t)) return false;

  const words = t.split(/\s+/).filter(Boolean);
  if (words.length > 9) return false;

  // Explicit subheading label ending with colon (":", ":-") inside the body (e.g., "අවශ්‍ය ලියකියවිලි:")
  if (/[:-]+$/.test(t) && !/[.!?]\s+\S/.test(t) && hasFollowingContent) {
    if (!prevLineText || TERMINAL_PUNCT_RE.test(prevLineText.trim())) {
      return true;
    }
  }

  // Standalone short nominal title separated by blank lines, not starting like a prose sentence,
  // and followed by a list or distinct paragraph (never flag unfinished sentence clauses)
  if (
    isIsolatedSingleLineGroup &&
    hasFollowingContent &&
    nextGroupStartsWithListOrFreshParagraph &&
    t.length <= 42 &&
    words.length <= 4 &&
    !/[.!?,;…]$/.test(t) &&
    !SENTENCE_STARTER_RE.test(t) &&
    !hasStrongRecipientTitle(t)
  ) {
    return true;
  }

  return false;
}

function endsMidSentence(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  if (TERMINAL_PUNCT_RE.test(t)) return false;
  if (t.length <= 30) return false;
  return true;
}

function splitIntoParagraphGroups(text: string): {
  groups: ParagraphGroup[];
  allNonEmpty: IndexedLine[];
} {
  const rawLines = text.split(/\r?\n/);
  const groups: ParagraphGroup[] = [];
  const allNonEmpty: IndexedLine[] = [];
  let current: IndexedLine[] = [];

  rawLines.forEach((raw, idx) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      if (current.length > 0) {
        groups.push({ lines: current });
        current = [];
      }
    } else {
      const item: IndexedLine = { index: idx, text: raw, trimmed };
      allNonEmpty.push(item);
      current.push(item);
    }
  });

  if (current.length > 0) {
    groups.push({ lines: current });
  }

  return { groups, allNonEmpty };
}

/**
 * Deterministic, zero-API-call Sinhala Official Letter formatter.
 * Reconstructs wrapped handwritten lines into proper paragraphs while preserving
 * 100% of original words verbatim without rewriting, inventing, or deleting anything.
 */
export function formatAsOfficialLetter(originalText: string): FormattedLetterDocument {
  const { groups, allNonEmpty } = splitIntoParagraphGroups(originalText);

  if (allNonEmpty.length === 0) {
    return {
      blocks: [],
      sourceTextAtFormat: originalText,
      formattedAt: new Date().toISOString()
    };
  }

  const assignedRoleByLineIndex = new Map<number, LetterBlockRole>();

  // 1. Footer detection (scan up to last 3 paragraph groups for closing + signature block)
  let footerStartGroupIdx = groups.length;
  for (let gIdx = Math.max(0, groups.length - 3); gIdx < groups.length; gIdx++) {
    const grp = groups[gIdx];
    const closingPos = grp.lines.findIndex((l) => isClosingLine(l.trimmed));
    if (closingPos !== -1) {
      for (let i = closingPos; i < grp.lines.length; i++) {
        const line = grp.lines[i];
        if (isClosingLine(line.trimmed)) {
          assignedRoleByLineIndex.set(line.index, 'closing');
        } else if (isSignatureLikeLine(line.trimmed)) {
          assignedRoleByLineIndex.set(line.index, 'signature');
        }
      }
      // Consume trailing short signature groups (sender name, designation, office/school)
      for (let tailIdx = gIdx + 1; tailIdx < groups.length; tailIdx++) {
        const nextGrp = groups[tailIdx];
        if (
          nextGrp.lines.length <= 5 &&
          nextGrp.lines.every((l) => isSignatureLikeLine(l.trimmed))
        ) {
          nextGrp.lines.forEach((l) => assignedRoleByLineIndex.set(l.index, 'signature'));
        } else {
          break;
        }
      }
      footerStartGroupIdx = gIdx;
      break;
    }
  }

  // 2. Header detection (scan groups before footer until body prose begins)
  let sawRecipient = false;
  let sawDate = false;
  let sawGreeting = false;
  let sawSubject = false;
  const candidateSenderGroups: ParagraphGroup[] = [];

  for (let gIdx = 0; gIdx < footerStartGroupIdx; gIdx++) {
    const grp = groups[gIdx];
    const unassignedLines = grp.lines.filter((l) => !assignedRoleByLineIndex.has(l.index));
    if (unassignedLines.length === 0) continue;

    const allShortAddressOrDate = unassignedLines.every(
      (l) => isDateLine(l.trimmed) || isShortAddressLikeLine(l.trimmed)
    );
    const hasStrongRecip = unassignedLines.some((l) => hasStrongRecipientTitle(l.trimmed));
    const startsWithInstitution = hasInstitutionKeyword(unassignedLines[0].trimmed);
    const laterGroupHasStrongRecip = groups
      .slice(gIdx + 1, Math.min(footerStartGroupIdx, gIdx + 3))
      .some((nextGrp) => nextGrp.lines.some((nl) => hasStrongRecipientTitle(nl.trimmed)));

    const containsRecipientSignal =
      hasStrongRecip || (startsWithInstitution && !laterGroupHasStrongRecip);
    const containsGreeting = unassignedLines.some((l) => isGreetingLine(l.trimmed));
    const containsSubject = unassignedLines.some((l) => isSubjectLine(l.trimmed));

    // Group contains only Date(s)
    if (unassignedLines.every((l) => isDateLine(l.trimmed)) && !sawDate) {
      unassignedLines.forEach((l) => assignedRoleByLineIndex.set(l.index, 'date'));
      sawDate = true;
      continue;
    }

    // Recipient block (may include a trailing Date line)
    if (!sawRecipient && containsRecipientSignal && allShortAddressOrDate && unassignedLines.length <= 6) {
      unassignedLines.forEach((l) => {
        if (isDateLine(l.trimmed) && !sawDate) {
          assignedRoleByLineIndex.set(l.index, 'date');
          sawDate = true;
        } else {
          assignedRoleByLineIndex.set(l.index, 'recipient');
        }
      });
      sawRecipient = true;
      continue;
    }

    // Top block before Recipient/Greeting/Subject that looks like Sender Details & Address (may include Date)
    if (
      !sawRecipient &&
      !sawGreeting &&
      !sawSubject &&
      candidateSenderGroups.length === 0 &&
      gIdx <= 1 &&
      allShortAddressOrDate &&
      unassignedLines.length <= 6 &&
      !containsRecipientSignal &&
      !containsGreeting &&
      !containsSubject
    ) {
      candidateSenderGroups.push(grp);
      continue;
    }

    // Greeting + optional Subject (supports wrapped 2-3 line subject headings)
    if (containsGreeting || containsSubject) {
      let hitBodyInGroup = false;
      let activeSubjectCount = 0;

      for (let i = 0; i < unassignedLines.length; i++) {
        const l = unassignedLines[i];
        if (hitBodyInGroup) break;

        if (!sawDate && isDateLine(l.trimmed) && activeSubjectCount === 0) {
          assignedRoleByLineIndex.set(l.index, 'date');
          sawDate = true;
        } else if (!sawGreeting && isGreetingLine(l.trimmed) && activeSubjectCount === 0) {
          assignedRoleByLineIndex.set(l.index, 'greeting');
          sawGreeting = true;
        } else if (!sawSubject && isSubjectLine(l.trimmed)) {
          assignedRoleByLineIndex.set(l.index, 'subject');
          sawSubject = true;
          activeSubjectCount = 1;
        } else if (
          activeSubjectCount > 0 &&
          activeSubjectCount < 3 &&
          !isProseSentence(l.trimmed) &&
          !isGreetingLine(l.trimmed) &&
          !isClosingLine(l.trimmed) &&
          !splitListMarkerAndText(l.trimmed) &&
          l.trimmed.length <= 90 &&
          // Only attach as subject continuation if previous subject line did not already end with a sentence period
          !/[.!?]$/.test(unassignedLines[i - 1].trimmed)
        ) {
          assignedRoleByLineIndex.set(l.index, 'subject');
          activeSubjectCount++;
        } else {
          hitBodyInGroup = true;
        }
      }

      if (!hitBodyInGroup) continue;
    }

    // Stop header scanning once body prose or list begins
    if (
      unassignedLines.some(
        (l) => isProseSentence(l.trimmed) || Boolean(splitListMarkerAndText(l.trimmed))
      )
    ) {
      break;
    }

    if (sawRecipient || sawGreeting || sawSubject) {
      break;
    }
  }

  // Promote candidateSenderGroups to 'senderHeader' ONLY when genuine letter components exist
  const hasFooterLetterSignal = Array.from(assignedRoleByLineIndex.values()).some(
    (r) => r === 'closing' || r === 'signature'
  );
  const hasAnyLetterSignal =
    sawDate || sawRecipient || sawGreeting || sawSubject || hasFooterLetterSignal;

  if (hasAnyLetterSignal && candidateSenderGroups.length > 0) {
    for (const grp of candidateSenderGroups) {
      for (const l of grp.lines) {
        if (isDateLine(l.trimmed) && !sawDate) {
          assignedRoleByLineIndex.set(l.index, 'date');
          sawDate = true;
        } else if (!assignedRoleByLineIndex.has(l.index)) {
          assignedRoleByLineIndex.set(l.index, 'senderHeader');
        }
      }
    }
  }

  // 3. Extract structured header, footer, and remaining body line groups
  const usedLineIndices = new Set<number>();

  const senderHeaderLines: string[] = [];
  const dateLines: string[] = [];
  const recipientLines: string[] = [];
  const greetingLines: string[] = [];
  const subjectLines: string[] = [];
  const closingLines: string[] = [];
  const signatureLines: string[] = [];

  const bodyLineGroups: IndexedLine[][] = [];

  groups.forEach((grp) => {
    const unassignedInGroup: IndexedLine[] = [];

    grp.lines.forEach((l) => {
      if (usedLineIndices.has(l.index)) return;
      usedLineIndices.add(l.index);

      const role = assignedRoleByLineIndex.get(l.index);
      switch (role) {
        case 'senderHeader':
          senderHeaderLines.push(l.trimmed);
          break;
        case 'date':
          dateLines.push(l.trimmed);
          break;
        case 'recipient':
          recipientLines.push(l.trimmed);
          break;
        case 'greeting':
          greetingLines.push(l.trimmed);
          break;
        case 'subject':
          subjectLines.push(l.trimmed);
          break;
        case 'closing':
          closingLines.push(l.trimmed);
          break;
        case 'signature':
          signatureLines.push(l.trimmed);
          break;
        default:
          unassignedInGroup.push(l);
          break;
      }
    });

    if (unassignedInGroup.length > 0) {
      bodyLineGroups.push(unassignedInGroup);
    }
  });

  // Safety sweep: guarantee no non-empty line was skipped
  const missedLines = allNonEmpty.filter((l) => !usedLineIndices.has(l.index));
  if (missedLines.length > 0) {
    missedLines.forEach((l) => usedLineIndices.add(l.index));
    bodyLineGroups.push(missedLines);
  }

  // 4. Reconstruct Body Paragraphs, Subheadings, and Numbered/Bulleted Lists cleanly
  const rawBodyBlocks: FormattedLetterBlock[] = [];
  let blockCounter = 0;

  bodyLineGroups.forEach((grpLines, gIdx) => {
    const isIsolatedSingleLineGroup = grpLines.length === 1;
    const hasMoreBodyGroups = gIdx < bodyLineGroups.length - 1;
    const nextGroup = hasMoreBodyGroups ? bodyLineGroups[gIdx + 1] : null;
    const nextGroupStartsWithListOrFreshParagraph = Boolean(
      nextGroup &&
        (Boolean(splitListMarkerAndText(nextGroup[0].trimmed)) || nextGroup.length >= 2)
    );

    let currentParagraphParts: string[] = [];
    let currentListItemParts: string[] | null = null;

    const flushParagraph = () => {
      if (currentParagraphParts.length > 0) {
        rawBodyBlocks.push({
          id: `body-${blockCounter++}`,
          role: 'body',
          lines: [currentParagraphParts.join(' ')]
        });
        currentParagraphParts = [];
      }
    };

    const flushListItem = () => {
      if (currentListItemParts && currentListItemParts.length > 0) {
        rawBodyBlocks.push({
          id: `list-${blockCounter++}`,
          role: 'listItem',
          lines: [currentListItemParts.join(' ')]
        });
        currentListItemParts = null;
      }
    };

    grpLines.forEach((l, lineIdx) => {
      const prevLine = lineIdx > 0 ? grpLines[lineIdx - 1].trimmed : null;
      const hasFollowingLines = lineIdx < grpLines.length - 1 || hasMoreBodyGroups;
      const listMatch = splitListMarkerAndText(l.trimmed);

      if (listMatch) {
        flushParagraph();
        flushListItem();
        currentListItemParts = [l.trimmed];
        return;
      }

      if (
        !currentListItemParts &&
        isSubheadingLine(
          l.trimmed,
          prevLine,
          hasFollowingLines,
          isIsolatedSingleLineGroup,
          nextGroupStartsWithListOrFreshParagraph
        )
      ) {
        flushParagraph();
        flushListItem();
        rawBodyBlocks.push({
          id: `subheading-${blockCounter++}`,
          role: 'subheading',
          lines: [l.trimmed]
        });
        return;
      }

      // If currently inside a list item within this group, treat wrapped lines as continuation of that list item
      if (currentListItemParts) {
        currentListItemParts.push(l.trimmed);
        return;
      }

      // Otherwise accumulate wrapped lines belonging to the same paragraph
      currentParagraphParts.push(l.trimmed);
    });

    flushParagraph();
    flushListItem();
  });

  // 5. Merge accidental mid-sentence OCR blank-line splits between consecutive body paragraphs
  const bodyBlocks: FormattedLetterBlock[] = [];
  for (const blk of rawBodyBlocks) {
    const prev = bodyBlocks[bodyBlocks.length - 1];
    if (
      prev &&
      prev.role === 'body' &&
      blk.role === 'body' &&
      prev.lines.length === 1 &&
      blk.lines.length === 1 &&
      endsMidSentence(prev.lines[0])
    ) {
      prev.lines[0] = `${prev.lines[0]} ${blk.lines[0]}`;
    } else {
      bodyBlocks.push(blk);
    }
  }

  // 6. Assemble final ordered Official Letter blocks (keeping multi-line Subject together as one heading)
  const blocks: FormattedLetterBlock[] = [];
  if (senderHeaderLines.length > 0) {
    blocks.push({ id: 'sender-header', role: 'senderHeader', lines: senderHeaderLines });
  }
  if (dateLines.length > 0) {
    blocks.push({ id: 'date', role: 'date', lines: dateLines });
  }
  if (recipientLines.length > 0) {
    blocks.push({ id: 'recipient', role: 'recipient', lines: recipientLines });
  }
  if (greetingLines.length > 0) {
    blocks.push({ id: 'greeting', role: 'greeting', lines: greetingLines });
  }
  if (subjectLines.length > 0) {
    blocks.push({
      id: 'subject',
      role: 'subject',
      lines: [subjectLines.join(' ')]
    });
  }
  blocks.push(...bodyBlocks);
  if (closingLines.length > 0) {
    blocks.push({ id: 'closing', role: 'closing', lines: closingLines });
  }
  if (signatureLines.length > 0) {
    blocks.push({ id: 'signature', role: 'signature', lines: signatureLines });
  }

  return {
    blocks,
    sourceTextAtFormat: originalText,
    formattedAt: new Date().toISOString()
  };
}

export function formattedLetterToPlainText(doc: FormattedLetterDocument): string {
  return doc.blocks.map((block) => block.lines.join('\n')).join('\n\n');
}

export function verifyExactTextPreservation(
  originalText: string,
  formatted: FormattedLetterDocument
): TextPreservationCheck {
  const tokenize = (s: string) =>
    s
      .trim()
      .split(/\s+/)
      .filter(Boolean);

  const origTokens = tokenize(originalText);
  const fmtTokens = tokenize(formattedLetterToPlainText(formatted));

  if (origTokens.length !== fmtTokens.length) {
    return {
      preserved: false,
      originalWordCount: origTokens.length,
      formattedWordCount: fmtTokens.length
    };
  }

  const counts = new Map<string, number>();
  for (const t of origTokens) {
    counts.set(t, (counts.get(t) || 0) + 1);
  }
  for (const t of fmtTokens) {
    const prev = counts.get(t) || 0;
    if (prev === 0) {
      return {
        preserved: false,
        originalWordCount: origTokens.length,
        formattedWordCount: fmtTokens.length
      };
    }
    counts.set(t, prev - 1);
  }

  return {
    preserved: true,
    originalWordCount: origTokens.length,
    formattedWordCount: fmtTokens.length
  };
}
