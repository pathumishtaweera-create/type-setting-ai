import {
  AlignmentType,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TabStopType,
  TextRun,
  UnderlineType,
  convertMillimetersToTwip
} from 'docx';
import {
  splitListMarkerAndText,
  type FormattedLetterDocument
} from './officialLetterFormatter';

const SINHALA_FONT = {
  name: 'Iskoola Pota',
  cs: 'Iskoola Pota',
  ascii: 'Iskoola Pota',
  hAnsi: 'Iskoola Pota'
} as const;

const A4_PAGE_PROPERTIES = {
  page: {
    size: {
      width: convertMillimetersToTwip(210),
      height: convertMillimetersToTwip(297)
    },
    margin: {
      top: convertMillimetersToTwip(25.4),
      bottom: convertMillimetersToTwip(25.4),
      left: convertMillimetersToTwip(25.4),
      right: convertMillimetersToTwip(25.4)
    }
  }
};

function cleanLineForWord(line: string): string {
  return line.replace(/\[අපැහැදිලි[^\]]*\]/g, '').replace(/_{3,}/g, '_____');
}

export async function buildOriginalTranscriptionDocxBlob(params: {
  title: string;
  transcription: string;
}): Promise<Blob> {
  const { title, transcription } = params;

  const cleanedLines = transcription
    .split('\n')
    .filter((line) => {
      const trimmed = line.trim();
      if (
        trimmed.startsWith('---') ||
        trimmed.includes('[අපැහැදිලි / විශේෂ සටහන්') ||
        trimmed.includes('[අපැහැදිලි වචන ලැයිස්තුව')
      ) {
        return false;
      }
      return true;
    })
    .map(cleanLineForWord);

  const paragraphs = cleanedLines.map(
    (line) =>
      new Paragraph({
        children: [
          new TextRun({
            text: line || '',
            font: SINHALA_FONT,
            size: 24 // 12pt
          })
        ],
        spacing: { after: 120, line: 300 }
      })
  );

  const doc = new Document({
    title,
    description: 'Transcribed Sinhala Handwritten Document (Original)',
    creator: 'Sinhala Handwriting-to-Word System',
    sections: [
      {
        properties: A4_PAGE_PROPERTIES,
        children: [
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            spacing: { after: 240 },
            children: [
              new TextRun({
                text: title.replace(/^📄\s*/, ''),
                font: SINHALA_FONT,
                bold: true,
                size: 28
              })
            ]
          }),
          ...paragraphs
        ]
      }
    ]
  });

  return await Packer.toBlob(doc);
}

export async function buildFormattedLetterDocxBlob(params: {
  title: string;
  formattedLetter: FormattedLetterDocument;
}): Promise<Blob> {
  const { title, formattedLetter } = params;
  const paragraphs: Paragraph[] = [];
  const rightColumnIndent = convertMillimetersToTwip(92);
  const listLeftIndent = convertMillimetersToTwip(12);
  const listHangingIndent = convertMillimetersToTwip(6);

  formattedLetter.blocks.forEach((block) => {
    const cleanLines = block.lines
      .map(cleanLineForWord)
      .filter((line, _idx, arr) => line.trim().length > 0 || arr.length === 1);

    if (cleanLines.length === 0) return;

    // Keep multi-line subject heading strictly unified into a single bold+underlined paragraph
    if (block.role === 'subject') {
      const unifiedSubject = cleanLines.map((l) => l.trim()).filter(Boolean).join(' ');
      if (!unifiedSubject) return;
      paragraphs.push(
        new Paragraph({
          alignment: AlignmentType.LEFT,
          keepLines: true,
          keepNext: true,
          spacing: {
            before: 120,
            after: 200,
            line: 288
          },
          children: [
            new TextRun({
              text: unifiedSubject,
              font: SINHALA_FONT,
              bold: true,
              underline: {
                type: UnderlineType.SINGLE
              },
              size: 24
            })
          ]
        })
      );
      return;
    }

    cleanLines.forEach((line, lineIdx) => {
      const isFirst = lineIdx === 0;
      const isLast = lineIdx === cleanLines.length - 1;

      switch (block.role) {
        case 'senderHeader':
          paragraphs.push(
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              keepLines: true,
              keepNext: true,
              spacing: {
                after: isLast ? 100 : 40,
                line: 276
              },
              children: [
                new TextRun({
                  text: line,
                  font: SINHALA_FONT,
                  size: 24
                })
              ]
            })
          );
          break;

        case 'date':
          paragraphs.push(
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              keepLines: true,
              keepNext: !isLast,
              spacing: {
                before: isFirst ? 20 : 0,
                after: isLast ? 200 : 40,
                line: 276
              },
              children: [
                new TextRun({
                  text: line,
                  font: SINHALA_FONT,
                  size: 24
                })
              ]
            })
          );
          break;

        case 'recipient':
          paragraphs.push(
            new Paragraph({
              alignment: AlignmentType.LEFT,
              keepLines: true,
              keepNext: !isLast,
              spacing: {
                after: isLast ? 200 : 40,
                line: 276
              },
              children: [
                new TextRun({
                  text: line,
                  font: SINHALA_FONT,
                  size: 24
                })
              ]
            })
          );
          break;

        case 'greeting':
          paragraphs.push(
            new Paragraph({
              alignment: AlignmentType.LEFT,
              keepLines: true,
              keepNext: true,
              spacing: {
                before: isFirst ? 60 : 0,
                after: isLast ? 160 : 40,
                line: 288
              },
              children: [
                new TextRun({
                  text: line,
                  font: SINHALA_FONT,
                  size: 24
                })
              ]
            })
          );
          break;

        case 'subheading':
          paragraphs.push(
            new Paragraph({
              alignment: AlignmentType.LEFT,
              keepLines: true,
              keepNext: true,
              spacing: {
                before: isFirst ? 180 : 0,
                after: isLast ? 80 : 40,
                line: 288
              },
              children: [
                new TextRun({
                  text: line,
                  font: SINHALA_FONT,
                  bold: true,
                  size: 24
                })
              ]
            })
          );
          break;

        case 'listItem': {
          const parsed = splitListMarkerAndText(line);
          if (parsed) {
            paragraphs.push(
              new Paragraph({
                alignment: AlignmentType.LEFT,
                keepLines: true,
                indent: {
                  left: listLeftIndent,
                  hanging: listHangingIndent
                },
                tabStops: [
                  {
                    type: TabStopType.LEFT,
                    position: listLeftIndent
                  }
                ],
                spacing: {
                  after: isLast ? 100 : 60,
                  line: 300
                },
                children: [
                  new TextRun({
                    text: `${parsed.marker}\t`,
                    font: SINHALA_FONT,
                    size: 24
                  }),
                  new TextRun({
                    text: parsed.content,
                    font: SINHALA_FONT,
                    size: 24
                  })
                ]
              })
            );
          } else {
            paragraphs.push(
              new Paragraph({
                alignment: AlignmentType.LEFT,
                keepLines: true,
                indent: {
                  left: listLeftIndent
                },
                spacing: {
                  after: isLast ? 100 : 60,
                  line: 300
                },
                children: [
                  new TextRun({
                    text: line,
                    font: SINHALA_FONT,
                    size: 24
                  })
                ]
              })
            );
          }
          break;
        }

        case 'closing':
          paragraphs.push(
            new Paragraph({
              alignment: AlignmentType.LEFT,
              keepLines: true,
              keepNext: true,
              indent: {
                left: rightColumnIndent
              },
              spacing: {
                before: isFirst ? 220 : 0,
                after: isLast ? 60 : 40,
                line: 276
              },
              children: [
                new TextRun({
                  text: line,
                  font: SINHALA_FONT,
                  size: 24
                })
              ]
            })
          );
          break;

        case 'signature':
          paragraphs.push(
            new Paragraph({
              alignment: AlignmentType.LEFT,
              keepLines: true,
              keepNext: !isLast,
              indent: {
                left: rightColumnIndent
              },
              spacing: {
                before: isFirst ? 240 : 0,
                after: isLast ? 120 : 40,
                line: 276
              },
              children: [
                new TextRun({
                  text: line,
                  font: SINHALA_FONT,
                  size: 24
                })
              ]
            })
          );
          break;

        case 'body':
        default:
          paragraphs.push(
            new Paragraph({
              alignment: AlignmentType.LEFT,
              keepLines: true,
              spacing: {
                after: isLast ? 180 : 120,
                line: 320
              },
              children: [
                new TextRun({
                  text: line,
                  font: SINHALA_FONT,
                  size: 24
                })
              ]
            })
          );
          break;
      }
    });
  });

  const doc = new Document({
    title: `${title.replace(/^📄\s*/, '')} - Official Letter`,
    description: 'Formatted Sinhala Official Letter',
    creator: 'Sinhala Handwriting-to-Word System',
    sections: [
      {
        properties: A4_PAGE_PROPERTIES,
        children: paragraphs.length > 0 ? paragraphs : [new Paragraph({ text: '' })]
      }
    ]
  });

  return await Packer.toBlob(doc);
}
