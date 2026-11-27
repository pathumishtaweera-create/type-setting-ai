import React, { useState, useRef, useId } from 'react';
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
  Wifi,
  Clock
} from 'lucide-react';
import { Document, Paragraph, TextRun, Packer, HeadingLevel } from 'docx';
import { SinhalaKeyboard } from './components/SinhalaKeyboard';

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
  date: string;
  author: string;
  isUploaded?: boolean;
}

export interface GeminiTestResult {
  success: boolean;
  apiKeyConfigured: boolean;
  apiKeyValid?: boolean | null;
  googleApiReachable: boolean;
  httpStatus?: number;
  errorCategory?: string;
  model: string;
  message: string;
  durationMs: number;
}

const INITIAL_DOCUMENTS: DocumentItem[] = [
  {
    id: 'doc-6',
    title: 'ජීව විද්‍යාව - ප්‍රවේණිය (ජාන, ඇලීල, දෘශ්‍යරූපය සහ ප්‍රවේණිරූපය)',
    imagePath: '/assets/aistudio/image_b6ad623e.png',
    transcription: `ප්‍රවේණිය
✳ ජානවල වාහක - වර්ණදේහ

[ලක්ෂණ හා ගති ලක්ෂණ වගුව]:
-------------------------------------------------------------------------
ලක්ෂණ                                       | ගති ලක්ෂණ
-------------------------------------------------------------------------
✳ ගහනයක ඒකෛකයන් අතර                         | ✳ ආවේණිගත වියහැකි විවිධාකාර
  දක්නට ලැබෙන විවිධාකාර                        |   ප්‍රභේදන
  ආවේණික අංග ලක්ෂණ                            |
1. හිසකෙස්වල වර්ණය ─────────────────────────>| ──> දුඹුරු හෝ කළු පැහැති හිසකෙස්
2. ඇස්වල වර්ණය ─────────────────────────────>| ──> නිල්, දුඹුරු, කළු ඇස්
-------------------------------------------------------------------------

දෘශ්‍යරූපය - ජීවියෙකුගේ නිරීක්ෂණය කළහැකි ගතිලක්ෂණ

[ආවේණික සාධක - ජාන]:
(නූතන ප්‍රවේණි විද්‍යාවේදී)
ජානය - ජනකයාගෙන් ජනිතයාට ප්‍රවේණික තොරතුරු සම්ප්‍රේෂණය කරන මූලික ඒකකය.
නිරූපණය කරනුයේ නිශ්චිත නියුක්ලියෝටයිඩ අනුපිළිවෙලකි.

✳ ජානවල විකල්ප ස්වරූප - ඇලීල

[සටහන]:
සමජාත වර්ණදේහවල එකම තැන්වල පිහිටා ඇත.

[වර්ණදේහ රූප සටහන]:
- සමජාත වර්ණදේහ යුගලය (F සහ M)
- පීතෘ හා මාතෘ වර්ණදේහවල එකම ස්ථානයේ ඇති ජාන / ඇලීල දැක්වීම.

[ඇලීල සහ ප්‍රවේණිරූප]:
T ඇලීලය  |  t ඇලීලය
• TT } ____
• Tt }
• tt - ____

[ප්‍රමුඛ හා නිලීන ඇලීල]:
• විෂමයුග්මක අවස්ථාවේදී අනෙක් ඇලීලයේ බාහිරට ප්‍රකාශ වීම වලකමින් දෘශ්‍යරූපය තීරණය කරන ඇලීලය - ප්‍රමුඛ ඇලීලය
• දෘශ්‍යරූපයට කිසිදු බලපෑමක් සිදු නොකරන ඇලීලය - නිලීන ඇලීලය

[දෘශ්‍යරූපය තීරණය වීමට බලපාන සාධක]:
දෘශ්‍යරූපය තීරණය වීමට,
1. ප්‍රවේණිරූපය
2. ජීවත්වන පරිසරය අතර අන්තර්ක්‍රියාව`,
    unclearWords: [
      {
        id: 'u-bio-1',
        wordSnippet: 'ක#කෙහි / කවකෙහි',
        context: '• TT } ____ (ප්‍රවේණිරූපය ඉදිරියෙන්)',
        lineNumber: 29,
        pageNumber: 1,
        note: 'TT සහ Tt ඉදිරියෙන් ඇති අත්අකුරු වචනය: "කවකෙහි" හෝ "කළුකෙහි" ලෙස පෙනේ. ප්‍රමුඛ ලක්ෂණය හඟවන පදයක් විය හැක.'
      },
      {
        id: 'u-bio-2',
        wordSnippet: 'ව#කෙහි / වචකෙහි',
        context: '• tt - ____ (ප්‍රවේණිරූපය ඉදිරියෙන්)',
        lineNumber: 31,
        pageNumber: 1,
        note: 'tt ඉදිරියෙන් ඇති අත්අකුරු: "වචකෙහි" හෝ "වර්ණකෙහි" ලෙස පෙනේ. නිලීන ලක්ෂණය හඟවන පදයක් විය හැක.'
      }
    ],
    date: 'A/L Biology Notes',
    author: 'ප්‍රවේණිය සටහන'
  },
  {
    id: 'doc-5',
    title: 'ජීව විද්‍යාව Unit 02 - සෛල චක්‍රය හා සෛල විභාජන ක්‍රියාවලිය',
    imagePath: '/assets/aistudio/image_4f3c83c4.png',
    transcription: `Unit 02
❇ සෛල චක්‍රය හා සෛල විභාජන ක්‍රියාවලිය.

සෛල චක්‍රය යනු,
    එක් සෛල විභාජනයක අවසානයේ සිට ඊළඟ සෛල විභාජනයේ අවසානය තෙක් සෛලයක ජීවිත කාලය තුළ සිදුවන සිදුවීම් අනුපිළිවෙළයි.

අනුනනය

                            සෛල චක්‍රය
                 ┌──────────────┴──────────────┐
            අන්තර් කලාව                 අනුනන කලාව / M කලාව

[රූප සටහන 1]:
අන්තර් කලාව
(G1 , S , G2)

[රූප සටහන 2]:
අන්තර් කලාවට පසු

* G1 කලාව
• සෛල වර්ධනයට මග පාදන ප්‍රෝටීන සංස්ලේෂණය
• සෛල ඉන්ද්‍රයිකා නිපදවීම.
• S කලාව සඳහා අවශ්‍ය ප්‍රෝටීන නිපදවීම.

* S කලාව
• DNA ප්‍රතිවලිත වීම
• හිස්ටෝන ප්‍රෝටීන සංස්ලේෂණය
• හිස්ටෝන ප්‍රෝටීන මත DNA එතී ක්‍රොමැටින් සෑදෙයි.

* G2 කලාව
• අනුනන කලාව සඳහා අවශ්‍ය ප්‍රෝටීන සංස්ලේෂණය

[අතිරේක සටහන]:
G0 අවස්ථා සෛල,
1. ස්නායු සෛල
2. පේශී සෛල

[රූප සටහන]:
ද්විත්ව වර්ණදේහයක ව්‍යුහය (ක්‍රොමැටිඩ සහ කේන්ද්‍රිකාව)`,
    unclearWords: [
      {
        id: 'u-u2-1',
        wordSnippet: 'විභාජනය [කපා හැර ඇත]',
        context: 'සෛල චක්‍රය යනු (මුල් පෙළෙහි කපා හැර ඉහළින් ලියා ඇත)',
        lineNumber: 4,
        pageNumber: 1,
        note: 'සෛල විභාජනය යන වචනය ලියා කපා හැර ඉහළින් "චක්‍රය" ලෙස නිවැරදි කර ඇත.'
      },
      {
        id: 'u-u2-2',
        wordSnippet: 'ඉන්ද්‍රයිකා',
        context: '• සෛල ඉන්ද්‍රයිකා නිපදවීම.',
        lineNumber: 19,
        pageNumber: 1,
        note: 'අත්අකුරින් "ඉන්ද්‍රයිකා" ලෙස ලියා ඇති අතර සම්මත ජීව විද්‍යා යෙදුම "ඉන්ද්‍රියිකා" වේ.'
      },
      {
        id: 'u-u2-3',
        wordSnippet: 'ප්‍රතිවලිත වීම',
        context: '• DNA ප්‍රතිවලිත වීම',
        lineNumber: 23,
        pageNumber: 1,
        note: 'අත්අකුරින් "ප්‍රතිවලිත වීම" ලෙස ලියා ඇති අතර සම්මත විද්‍යාත්මක පදය "ප්‍රතිවලනය වීම" (Replication) වේ.'
      }
    ],
    date: 'A/L Biology Notes',
    author: 'Unit 02 සටහන'
  },
  {
    id: 'doc-4',
    title: 'බැද්දේගම නවකතාව අනුවර්තනය - විමර්ශන සටහන',
    imagePath: '/assets/aistudio/image_9023eec2.png',
    transcription: `බැද්දේගම නවකතාව අනුවර්තනයේදී යොදා ගෙන ඇති ____ සහ දුබලතා පිළිබඳ විමර්ශනයක් යොමු කරන්න.
2020.05.23.

1908 දී දකුණු පළාතේ හම්බන්තොට දිස්ත්‍රික්කයේ ____ වශයෙන් මෙම ____ රචනා වීමට හේතු කළ ____ වූ ලෙනාඩ් වුල්ෆ් විසින් "Village in the jungle" කෘතිය රචනා කර ඇත. එය 1913 දී ප්‍රකාශයට පත් කර ඇති අතර එමගින් බැද්දේගම ගම්පියසේ ____ ජනතාවගේ දරිද්‍රතාවය, ____ බව හා පරිහානියට පත්වීම ආදිය පිළිබිඹු කරයි. එම කෘතිය සිංහලට අනුවර්තනය කළ ඒ. පී. ගුණරත්න මහතා විසින් එය 'බැද්දේගම' නමින් 1949 දී ප්‍රකාශයට පත් කරන ලදී.

බැද්දේගම නවකතාව ඒ. පී. ගුණරත්නයන් විසින් අනුවර්තනය කිරීමේදී යොදා ගෙන ඇති ප්‍රබලතා සහ දුබලතා පිළිබඳ විමර්ශනයක් යොමු කරමු.

" පැරට්ට! පැරට්ට!! කෝ මට පුතෙක්? කෝ මගේ තුවක්කුව උස්සාගෙන කැලේට යන්න පුතෙක්? කෝ මගේ හේන එළිකරව ගන්න පුතෙක්? ගෙදර තියාගෙන කන්ඩ දෙන්නට ගෑනුන්ව කරන්ඩයි දෑවැද්ද ලෑස්ති කරන්ඩයි තෝ මට පැරට්ටෝ බඳිනවද? නොදකින් තෝ..."

අනුවර්තකයා විසින් බැද්දේගම අනුවර්තනයේදී යොදා ගෙන ඇති ____ ශෛලිය. "Village in the jungle" කෘතියේදී ලෙනාඩ් වුල්ෆ් විසින් රචිත ____ හානිකර නොවන ලෙස, ____ හානිකර නොවන ලෙස එහි ඇති භාව අර්ථවලට හා ____ අර්ථවලට හානිකර නොවන ලෙස ඒ. පී. ගුණරත්නයන් විසින් සාර්ථක ____ කර ඇත. ____ ප්‍රතිපද. ඉහත මුල් කෘතියේදී ලෙනාඩ් වුල්ෆ් විසින් මෙම ස්වභාවය දක්වන්නේ මෙසේය.`,
    unclearWords: [
      {
        id: 'u-b-1',
        wordSnippet: 'කාමා / භාෂා ශෛලිය',
        context: 'බැද්දේගම නවකතාව අනුවර්තනයේදී යොදා ගෙන ඇති ____ සහ දුබලතා...',
        lineNumber: 1,
        pageNumber: 1,
        note: 'අත්අකුරු "කාමා" ලෙස පෙනුණද සන්දර්භානුකූල නිවැරදි වචනය "භාෂා ශෛලිය" වේ.'
      },
      {
        id: 'u-b-2',
        wordSnippet: 'උදලිහැත / උපාධිධාරියෙක්',
        context: 'හම්බන්තොට දිස්ත්‍රික්කයේ ____ වශයෙන් පත්ව...',
        lineNumber: 4,
        pageNumber: 1,
        note: 'අක්ෂර බොඳවී ඇත. "උපාධිධාරියෙක්" යන්න වඩාත් ගැළපේ.'
      },
      {
        id: 'u-b-3',
        wordSnippet: 'කිර්ල් නලබාර්ගේකු / සිවිල් නිලධාරියෙක්',
        context: 'සේවය කළ ____ වූ ලෙනාඩ් වුල්ෆ්...',
        lineNumber: 4,
        pageNumber: 1,
        note: 'අත්අකුරු ඇදවී ඇති අතර ඉතිහාස සන්දර්භය අනුව "සිවිල් නිලධාරියෙක්" වේ.'
      },
      {
        id: 'u-b-4',
        wordSnippet: 'ඉසු / දිළිඳු',
        context: 'බැද්දේගම ගම්පියසේ ____ ජනතාවගේ දරිද්‍රතාවය...',
        lineNumber: 4,
        pageNumber: 1,
        note: 'අත්අකුරු "ඉසු" ලෙස පෙනේ. "දිළිඳු / පීඩිත" අර්ථය දැක්වීමට ලියා ඇත.'
      },
      {
        id: 'u-b-5',
        wordSnippet: 'පීඩිත බව / පරිහානියට',
        context: 'දරිද්‍රතාවය, ____ බව හා පරිහානියට පත්වීම...',
        lineNumber: 4,
        pageNumber: 1,
        note: 'අකුරු ගැලපීමේදී "පීඩිත බව" යන්න වඩාත් සුදුසුය.'
      },
      {
        id: 'u-b-6',
        wordSnippet: 'මූලික අදහසට හානියක්',
        context: 'ලෙනාඩ් වුල්ෆ් විසින් රචිත ____ හානිකර නොවන ලෙස...',
        lineNumber: 10,
        pageNumber: 1,
        note: 'වාක්‍යයේ "අදහසට හානියක් නොවන ලෙස" යන්න නියෝජනය වන පරිදි ලියා ඇත.'
      }
    ],
    date: '2020.05.23',
    author: 'විමර්ශන සටහන'
  },
  {
    id: 'doc-3',
    title: 'හිතවත් නගා නන්දිනී වෙත ලියූ ලිපිය (COVID-19 සමය)',
    imagePath: '/assets/aistudio/image_a94e5de1.png',
    transcription: `හිතවත් නගා නන්දිනී ගරු මහත්මයාණෙනි,

කොහෙන් කොහොම පටන් ගන්නද කියා සිතාගන්නට නොහැක. මෙම ලිපිය මගින් ඔබට ස්තුති පුද කරන්න ප්‍රමාණවත් නොවේ මුලින්ම කිව යුත්තේ, වචනයේ පරිසමාප්ත අර්ථයෙන්ම උදව් උපකාර කළ ගරු ඔබ වෙත අපගේ හෘදයාංගම ස්තුතිය දස දහස් වාරයක් පුද කරමු.

2011 වසරේ සිට මෑත කාලය දක්වා මේ රටේ අප මුහුණ දුන් නොයෙක් හැලහැපීම් දුෂ්කරතා අපහසුතා දුක්ඛ දෝමනස්ස බහුල කාල පරිච්ඡේදයක් විය. විටෙක කොරෝනා වසංගත හෝරාවකදී කලු කඩකාරයන් අතින් මුදල් අමාරුවට පත්වෙමින්,

දුක්ඛිත මහත් අභිලාශයෙන් අපගේ අමාරු කාලයේදී අතරමැදියන්ට හසු නොවී, ජීවිතයේ වටිනාකම අහිමි වූ මොහොතක ඔබගේ මූල්‍යමය ආධාරයෙන් හඳුනා ගත් ඔබ කෙරෙහි අප තුළ තැබූ විශ්වාසය අකුරටම ඉටු කරමින් සාර්ථකම ප්‍රතිඵල අපහට ලබා දුන් නියම මහත්මයෙක් බවට නොබියව පවසම් කරමින්, අප දුෂ්කර ගමන මග අවසන් කර ගන්නට අපහට අත්වැලක් වූ ඉමහත් අභිමානයෙන් යුතුව කළගුණ පවසන්නෙමු. ඔබ කෙරෙහි ඔබ තුළ ඇති මහත් අභිමානයෙන් ඔබ අපහට ලබා දුන් නව බලාපොරොත්තු ඇති කරමින් මේ රට තුළ නැවත කොන්ද කෙලින් තබා අනාගතය ගැන සිහින දකින පුද්ගලයෙක් බවට පත් වෙනවා.

Thank you, Thank you very much mr naga.`,
    unclearWords: [
      {
        id: 'u-n-1',
        wordSnippet: 'පවසම් කරමින්',
        context: '...නියම මහත්මයෙක් බවට නොබියව ____ කරමින්...',
        lineNumber: 7,
        pageNumber: 1,
        note: 'අත්අකුරු "ප්‍රකාශ කරමින්" හෝ "පවසමින්" යන්න ලේඛකයා "පවසම් කරමින්" ලෙස ලියා ඇත.'
      }
    ],
    date: '2020-2024',
    author: 'නගා නන්දිනී වෙත'
  },
  {
    id: 'doc-1',
    title: 'එක් දින ප්‍රතිකාර ඒකකයක් ඉදි කිරීම - බිල් සහතික කිරීම',
    imagePath: '/assets/aistudio/image_523c49e0.png',
    transcription: `එක් දින ප්‍රතිකාර ඒකකයක් ඉදි කිරීම.

සම්බන්ධව අධීක්ෂණ කමිටුව
ගම්පහ වික්‍රමආරච්චි ආයුර්වේද ශික්ෂණ රෝහල,
නුවර පාර, යක්කල.
2024.01.18.

බිල් සහතික කිරීම.

ගම්පහ වික්‍රමආරච්චි ආයුර්වේද ශික්ෂණ රෝහලේ එක් දින ප්‍රතිකාර ඒකකයේ මූලික ඉදිකිරීම් සඳහා 2024/03/01 දින ඉදිරිපත් කරන ලද ඉදිකිරීම් ද්‍රව්‍ය අප කමිටුවේ අධීක්ෂණය යටතේ භාරගත් බව මින් සහතික කරමු.

කමිටු සාමාජික - රත්නපාල ප්‍රනාන්දු
කමිටු සාමාජික - ජයලත් ඩී.ඩී.පී. පෙරේරා
කමිටු සභාපති - ප්‍රාදේශීය සංවර්ධන කමිටු මූලිකාධාරක
කමිටු ලේකම් - උදයසිරි ____`,
    unclearWords: [
      {
        id: 'u-d1-1',
        wordSnippet: 'උදයසිරි [වාසගම]',
        context: 'කමිටු ලේකම් - උදයසිරි ____',
        lineNumber: 13,
        pageNumber: 1,
        note: 'ලේකම්වරයාගේ වාසගම අත්සන මත යෙදී ඇති නිසා කියවීමට නොහැක.'
      }
    ],
    date: '2024.01.18',
    author: 'අධීක්ෂණ කමිටුව'
  },
  {
    id: 'doc-2',
    title: 'විශ්‍රාම වැටුප් වවුචර් අංක 211000011 ඉල්ලීම',
    imagePath: '/assets/aistudio/WhatsApp_Image_2026-11-26_at_18.05.43_b5573e21.jpeg',
    transcription: `ආර්. පී. නයනා කොමලී,
රජබිම,
සාලියපුර,
අනුරාධපුර.
2026/11/26

ප්‍රාදේශීය ලේකම් තුමා,
ප්‍රදේශීය ලේකම් කාර්යාලය
____,
අනුරාධපුර.

ගරු ප්‍රාදේශීය ලේකම් තුමනි,

2025, 2026 වර්ෂවල විශ්‍රාමිකයන්ට වැඩිකරන ලද වැටුප් විශ්‍රාම වවුචර් අංක 211000011 ට වැඩි නොවීම සම්බන්ධවයි.

මා විශ්‍රාමික ගුරු මහත්මියකි. මාගේ ස්වාමි පුරුෂයා මියගොස් ඇති බැවින්, මාහට වැන්දඹු අනත්දරු විශ්‍රාම වේතනය ලැබෙන ඇත. 2025 වර්ෂයට වර්ථමාන රජය විසින්, විශ්‍රාමිකයන්ට මුදල් වැඩි කිරීමට සිදුකරන ලදී. එම වැඩි කරන ලද රුපියල් 2500/- මාගේ වැන්දඹු අනත්දරු වවුචර් අංකය වන 211000011 ට නොලැබුණි. එපමණක් නොව මෑතකදී රජය විසින් 2026/07/10 දිනට රජයේ විශ්‍රාමිකයන්ට වැඩි කල රුපියල් 2500/- මුදලද මෙතෙක් වවුචර් අංක 211000011ට නොලැබිණි.

මා විශ්‍රාමික ගුරුවරියක්මි. මාගේ හැඳුනුම්පත් අංකය 655421114V වේ මා මේ පිලිබඳව විශ්‍රාම වවුචර් දෙපාර්තමේන්තුවෙන් විමසන ලදී. එම නිලධාරී මහතා මා හට කියා සිටියේ, (පසුගිය අගෝස්තු) කාර්යාලයෙන්, ප්‍රදේශීය ලේකම් තුමාට එවා ඇති බවත්, නමුත් මෙම අනුරාධපුර ප්‍රාදේශීය ලේකම් කාර්යාලයෙන් නැවත විශ්‍රාම වවුචර් දෙපාර්තමේන්තුවට එවා නොමැති බවත්ය. එබැවින් මාහට වැඩිවිය යුතු එම මුදල ලබාදීමට අවශ්‍ය කටයුතු සම්පාදනය කර දෙන මෙන් ඉතා කාරුණිකව ඉල්ලා සිටිමි.

මීට,
විශ්වාසී,`,
    unclearWords: [
      {
        id: 'u-d2-1',
        wordSnippet: 'පස්චිමපළාත',
        context: 'ප්‍රදේශීය ලේකම් කාර්යාලය, ____, අනුරාධපුර.',
        lineNumber: 9,
        pageNumber: 1,
        note: 'අත්අකුරින් "පස්චිමපළාත" ලෙස ලියා ඇති නමුදු අනුරාධපුරය අයත් වන්නේ උතුරු මැද පළාතටයි.'
      }
    ],
    date: '2026/11/26',
    author: 'ආර්. පී. නයනා කොමලී'
  }
];

export default function App() {
  const [documents, setDocuments] = useState<DocumentItem[]>(INITIAL_DOCUMENTS);
  const [selectedDocId, setSelectedDocId] = useState<string>('doc-6');
  const [copied, setCopied] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [showKeyboard, setShowKeyboard] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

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

  // Current document (safe if list is emptied)
  const currentDoc: DocumentItem | undefined =
    documents.find((d) => d.id === selectedDocId) || documents[0];
  const [editableText, setEditableText] = useState(currentDoc?.transcription || '');
  const [unclearList, setUnclearList] = useState<UnclearWordItem[]>(currentDoc?.unclearWords || []);
  const [correctionInputs, setCorrectionInputs] = useState<Record<string, string>>({});
  const [focusedUnclearId, setFocusedUnclearId] = useState<string | null>(null);

  // Gemini API Connection Test state
  const [isTestingGemini, setIsTestingGemini] = useState(false);
  const [geminiTestResult, setGeminiTestResult] = useState<GeminiTestResult | null>(null);

  // Sync state on document switch
  React.useEffect(() => {
    setEditableText(currentDoc?.transcription || '');
    setUnclearList(currentDoc?.unclearWords || []);
    setIsEditing(false);
    setFocusedUnclearId(null);
    setCorrectionInputs({});
  }, [selectedDocId, documents, currentDoc]);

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

  const handleRestoreSamples = () => {
    setDocuments((prev) => {
      const existingIds = new Set(prev.map((d) => d.id));
      const missingSamples = INITIAL_DOCUMENTS.filter((d) => !existingIds.has(d.id));
      const next = [...prev, ...missingSamples];
      if (!selectedDocId && next[0]) {
        setSelectedDocId(next[0].id);
      }
      return next;
    });
  };

  // Virtual keyboard typing helpers (with strict scroll prevention)
  const handleInsertCharAtCursor = (char: string) => {
    if (!isEditing) setIsEditing(true);
    const textarea = textareaRef.current;
    if (!textarea) {
      setEditableText((prev) => prev + char);
      return;
    }

    const start = textarea.selectionStart ?? editableText.length;
    const end = textarea.selectionEnd ?? editableText.length;
    const scrollTop = textarea.scrollTop;
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;

    const newText = editableText.substring(0, start) + char + editableText.substring(end);
    setEditableText(newText);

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
    if (!isEditing) setIsEditing(true);
    const textarea = textareaRef.current;
    if (!textarea) {
      setEditableText((prev) => prev.slice(0, -1));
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

  // Independent Gemini API Connection Test
  const handleTestGeminiConnection = async () => {
    setIsTestingGemini(true);
    setGeminiTestResult(null);
    const startedAt = performance.now();

    try {
      const response = await fetch('/api/gemini-test', {
        method: 'GET',
        headers: { Accept: 'application/json' }
      });

      const elapsedMs = Math.round(performance.now() - startedAt);
      const rawText = await response.text();
      let data: Partial<GeminiTestResult> = {};

      if (rawText) {
        try {
          data = JSON.parse(rawText);
        } catch {
          data = { message: rawText };
        }
      }

      setGeminiTestResult({
        success: Boolean(data.success && response.ok),
        apiKeyConfigured: data.apiKeyConfigured ?? response.status !== 503,
        apiKeyValid: data.apiKeyValid ?? null,
        googleApiReachable: data.googleApiReachable ?? false,
        httpStatus: data.httpStatus ?? response.status,
        errorCategory: data.errorCategory,
        model: data.model || 'gemini-3.1-flash-lite',
        message:
          data.message ||
          (response.ok
            ? 'Gemini API connection successful.'
            : `Connection test failed with HTTP ${response.status}.`),
        durationMs: typeof data.durationMs === 'number' ? data.durationMs : elapsedMs
      });
    } catch (err: unknown) {
      const elapsedMs = Math.round(performance.now() - startedAt);
      setGeminiTestResult({
        success: false,
        apiKeyConfigured: false,
        apiKeyValid: null,
        googleApiReachable: false,
        errorCategory: 'CLIENT_NETWORK_ERROR',
        model: 'gemini-3.1-flash-lite',
        message:
          err instanceof Error
            ? `Failed to reach backend endpoint (/api/gemini-test): ${err.message}`
            : 'Failed to reach backend endpoint (/api/gemini-test).',
        durationMs: elapsedMs
      });
    } finally {
      setIsTestingGemini(false);
    }
  };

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
    if (!selectedFile) return;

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
            'Gemini API යතුර සොයාගත නොහැකි විය. කරුණාකර Vercel Environment Variables (හෝ .env) තුළ GEMINI_API_KEY සකසන්න.'
          );
        } else if (response.status === 413) {
          setApiError(
            'රූප ගොනුව ඉතා විශාලය. කරුණාකර කුඩා ප්‍රමාණයේ ඡායාරූපයක් උඩුගත කරන්න. (Image too large for server limit)'
          );
        } else if (response.status === 504) {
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

  // Copy Clean Transcription to clipboard
  const handleCopy = () => {
    navigator.clipboard.writeText(editableText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  // Download Plain Text (.txt)
  const handleDownloadTxt = () => {
    if (!currentDoc) return;
    const blob = new Blob([editableText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${currentDoc.author}-transcription.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  /**
   * MS Word (.docx) Document Generator
   * STRICT REQUIREMENT:
   * 1. Export transcription ONLY.
   * 2. Do NOT insert labels like [අපැහැදිලි] or the Unclear Words report into the Word document.
   * 3. Clean placeholders cleanly.
   */
  const handleDownloadDocx = async () => {
    if (!currentDoc) return;
    try {
      // Clean transcription text: remove any stray [අපැහැදිලි] labels, comments, or report blocks
      const cleanedLines = editableText
        .split('\n')
        .filter((line) => {
          // Exclude any appended report headers or dividers
          const trimmed = line.trim();
          if (trimmed.startsWith('---') || trimmed.includes('[අපැහැදිලි / විශේෂ සටහන්') || trimmed.includes('[අපැහැදිලි වචන ලැයිස්තුව')) {
            return false;
          }
          return true;
        })
        .map((line) => {
          // Cleanly replace any inline [අපැහැදිලි / ...] or [අපැහැදිලි] labels with clean text
          return line.replace(/\[අපැහැදිලි[^\]]*\]/g, '').replace(/_{3,}/g, '_____');
        });

      const paragraphs = cleanedLines.map((line) => {
        return new Paragraph({
          children: [
            new TextRun({
              text: line || '',
              font: 'Iskoola Pota',
              size: 24 // 12pt
            })
          ],
          spacing: { after: 120 }
        });
      });

      const doc = new Document({
        title: currentDoc.title,
        description: 'Transcribed Sinhala Handwritten Document',
        creator: 'Sinhala Handwriting-to-Word System',
        sections: [
          {
            properties: {},
            children: [
              new Paragraph({
                text: currentDoc.title.replace(/^📄\s*/, ''),
                heading: HeadingLevel.HEADING_1,
                spacing: { after: 240 }
              }),
              ...paragraphs
            ]
          }
        ]
      });

      const blob = await Packer.toBlob(doc);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${currentDoc.author.replace(/\s+/g, '_')}-Transcription.docx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error generating docx:', err);
      alert('Error generating Word document.');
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

    // Mark unclear word as resolved
    setUnclearList((prev) =>
      prev.map((w) => (w.id === item.id ? { ...w, resolved: true, correction: correctionText } : w))
    );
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
              onClick={handleDownloadDocx}
              disabled={!currentDoc}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white transition-all shadow-sm hover:shadow"
              title="Download clean Microsoft Word document (.docx) without unclear labels"
            >
              <FileCheck className="w-4 h-4" />
              <span>MS Word බාගත කරන්න (.docx)</span>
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
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-lg p-5 text-center cursor-pointer transition-all ${
                    isDragOver
                      ? 'border-blue-500 bg-blue-50/50'
                      : 'border-stone-300 hover:border-blue-400 hover:bg-stone-50'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    id={uploadInputId}
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <div className="flex flex-col items-center justify-center gap-2">
                    <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-xs sm:text-sm font-semibold text-blue-600 hover:underline">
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
                      disabled={isProcessing}
                      className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-sm disabled:opacity-50"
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
                      disabled={isProcessing}
                      className="px-3 py-2 rounded-lg text-xs font-medium bg-white hover:bg-stone-100 text-stone-700 border border-stone-300 transition-colors"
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
                    <p className="mt-0.5 text-[11px] text-stone-600">
                      ඔබට පහත පවතින නියැදි ලේඛන තෝරා පරීක්ෂා කර බැලිය හැක.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Document Selector Bar */}
      <div className="bg-white border-b border-stone-200 px-4 sm:px-6 py-2.5">
        <div className="max-w-7xl mx-auto flex items-center gap-2 overflow-x-auto">
          <span className="text-xs font-bold text-stone-500 uppercase tracking-wider whitespace-nowrap shrink-0">
            පවතින ලේඛන (Available Documents):
          </span>
          {documents.map((doc) => (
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
          ))}
          {INITIAL_DOCUMENTS.some((sample) => !documents.some((d) => d.id === sample.id)) && (
            <button
              type="button"
              onClick={handleRestoreSamples}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 flex items-center gap-1 shrink-0 transition-colors"
              title="මකා දැමූ නියැදි ලේඛන නැවත ලබාගන්න"
            >
              <RefreshCw className="w-3 h-3" />
              <span>නියැදි නැවත ගන්න (Restore)</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Workspace: 3-column Layout or Empty State */}
      {!currentDoc ? (
        <main className="flex-1 max-w-3xl w-full mx-auto p-6 flex flex-col items-center justify-center text-center">
          <div className="bg-white border border-stone-200 rounded-2xl p-8 shadow-xs w-full">
            <FileText className="w-12 h-12 mx-auto text-stone-300 mb-3" />
            <h2 className="text-base font-bold text-stone-800 mb-1">
              දැනට ලේඛන කිසිවක් තෝරා නොමැත (No Documents Available)
            </h2>
            <p className="text-xs text-stone-500 mb-5">
              ඉහත ඇති Upload කොටසෙන් නව අත්අකුරු ලේඛනයක් උඩුගත කරන්න හෝ පෙර නියැදි ලේඛන නැවත පූරණය කරන්න.
            </p>
            <div className="flex items-center justify-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 transition-colors"
              >
                <Upload className="w-4 h-4" />
                <span>මුල් ලේඛනය උඩුගත කරන්න</span>
              </button>
              <button
                type="button"
                onClick={handleRestoreSamples}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-300 flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>නියැදි ලේඛන ප්‍රතිස්ථාපනය (Restore Samples)</span>
              </button>
            </div>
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

        {/* Center Column: Editable Clean Transcription (5 Cols) */}
        <section className="lg:col-span-5 flex flex-col bg-white rounded-xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-stone-200 bg-stone-50/70 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-600" />
              <span className="text-xs font-semibold uppercase tracking-wider text-stone-700">
                ප්‍රධාන පිටපත (Main Transcription)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = !showKeyboard;
                  setShowKeyboard(next);
                  if (next && !isEditing) setIsEditing(true);
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors border shadow-2xs ${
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
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors border ${
                  isEditing
                    ? 'bg-amber-100 text-amber-900 border-amber-300'
                    : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-100'
                }`}
              >
                {isEditing ? 'දසුන (View)' : 'සංස්කරණය (Edit)'}
              </button>
            </div>
          </div>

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
                onChange={(e) => setEditableText(e.target.value)}
                className="w-full flex-1 p-3.5 font-normal text-stone-900 text-sm sm:text-base leading-relaxed bg-stone-50/50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none font-sans min-h-[220px]"
                placeholder="මෙතැනින් පිටපත සංස්කරණය කරන්න හෝ පහත සිංහල යතුරුපුවරුවෙන් ටයිප් කරන්න..."
              />
            ) : (
              <article className="bg-stone-50/60 p-5 rounded-lg border border-stone-200 font-normal text-stone-900 text-sm sm:text-base leading-relaxed whitespace-pre-wrap select-text font-sans">
                {highlightMatches(editableText)}
              </article>
            )}
          </div>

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

      {/* Separate Diagnostic Section: Gemini API Connection Test */}
      <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 pb-6">
        <div className="bg-white rounded-xl border border-stone-200 shadow-xs p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center shrink-0">
                <Wifi className="w-4 h-4 text-stone-700" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-stone-900">Gemini API Connection</h2>
                <p className="text-xs text-stone-500">
                  Independently verify that your server API key is valid and Google Gemini servers are reachable.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleTestGeminiConnection}
              disabled={isTestingGemini}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-stone-900 hover:bg-stone-800 text-white transition-colors shadow-xs disabled:opacity-50 shrink-0"
            >
              {isTestingGemini ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Testing Connection...</span>
                </>
              ) : (
                <>
                  <Wifi className="w-3.5 h-3.5" />
                  <span>Test Gemini Connection</span>
                </>
              )}
            </button>
          </div>

          {geminiTestResult && (
            <div
              className={`mt-4 p-3.5 rounded-lg border text-xs ${
                geminiTestResult.success
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              <div className="flex items-start gap-2">
                {geminiTestResult.success ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 space-y-1.5">
                  <p className="font-semibold">{geminiTestResult.message}</p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] opacity-90">
                    <span>
                      <strong>Model:</strong> {geminiTestResult.model}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <strong>Time taken:</strong> {geminiTestResult.durationMs} ms
                    </span>
                    <span>
                      <strong>API Key Configured:</strong> {geminiTestResult.apiKeyConfigured ? 'Yes' : 'No'}
                    </span>
                    <span>
                      <strong>Google API Reachable:</strong> {geminiTestResult.googleApiReachable ? 'Yes' : 'No'}
                    </span>
                    {!geminiTestResult.success && geminiTestResult.errorCategory && (
                      <span>
                        <strong>Error Category:</strong> {geminiTestResult.errorCategory}
                        {geminiTestResult.httpStatus ? ` (HTTP ${geminiTestResult.httpStatus})` : ''}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
