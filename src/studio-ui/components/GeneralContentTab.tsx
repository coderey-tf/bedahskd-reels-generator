import React from 'react';
import type {VideoConfig} from '../../schemas/video.schema';
import {issuesForPrefix, type StudioFieldIssue} from '../types';

interface GeneralContentTabProps {
  config: VideoConfig;
  issues: StudioFieldIssue[];
  onChange: (next: VideoConfig) => void;
}

const FieldErrors: React.FC<{issues: StudioFieldIssue[]}> = ({issues}) =>
  issues.length ? (
    <div style={{display: 'flex', flexDirection: 'column', gap: 2}}>
      {issues.map((item, idx) => (
        <div key={idx} className="field-error-text">
          {item.message}
        </div>
      ))}
    </div>
  ) : null;

export const GeneralContentTab: React.FC<GeneralContentTabProps> = ({config, issues, onChange}) => {
  const isQuestion = config.template === 'question-breakdown';

  const switchTemplate = (nextTemplate: 'question-breakdown' | 'concept-explainer') => {
    if (nextTemplate === config.template) return;
    if (nextTemplate === 'concept-explainer') {
      const scenes = [
        {
          id: 'hook',
          type: 'hook' as const,
          durationInFrames: 150,
          transitionToNextFrames: 12,
          transitionType: 'fade' as const,
          props: {headline: `PAHAMI ${config.category}`, highlight: config.topic.toUpperCase(), supportingText: 'Pahami konsep intinya.'},
        },
        {
          id: 'concept',
          type: 'concept' as const,
          durationInFrames: 210,
          transitionToNextFrames: 12,
          transitionType: 'fade' as const,
          props: {showDefinition: true, showKeyPoints: true},
        },
        {
          id: 'example',
          type: 'example' as const,
          durationInFrames: 240,
          transitionToNextFrames: 12,
          transitionType: 'fade' as const,
          props: {showExample: true},
        },
        {
          id: 'takeaway',
          type: 'key-takeaway' as const,
          durationInFrames: 150,
          transitionToNextFrames: 12,
          transitionType: 'fade' as const,
          props: {showKeyPoints: true},
        },
        {
          id: 'cta',
          type: 'cta' as const,
          durationInFrames: 180,
          transitionToNextFrames: 0,
          transitionType: 'fade' as const,
          props: {
            headline: 'Mau latihan?',
            offer: '110 soal Tryout Gratis BedahSKD',
            categories: ['TWK', 'TIU', 'TKP'],
            durationText: '100 menit',
            benefit: 'Dapatkan peta kelemahanmu.',
            ctaLabel: 'Link di bio, gratis!',
            website: config.social.website ?? 'bedahskd.online',
            instagram: config.social.instagram ?? '@bedahskd.cpns',
          },
        },
      ];
      onChange({
        ...config,
        template: 'concept-explainer',
        concept: config.concept ?? {
          title: `Apa itu ${config.topic}?`,
          definition: `Definisi konsep ${config.topic}.`,
          keyPoints: ['Poin kunci pertama.', 'Poin kunci kedua.'],
          example: {title: 'Contoh penerapan', body: 'Contoh penerapan singkat.'},
        },
        scenes,
        video: {...config.video, expectedDurationInFrames: 882},
      });
    } else {
      const scenes = [
        {id: 'hook', type: 'hook' as const, durationInFrames: 150, transitionToNextFrames: 8, transitionType: 'fade' as const, props: {headline: 'SOAL INI TERLIHAT MUDAH', highlight: 'TAPI BANYAK YANG KELIRU', supportingText: 'Coba jawab sebelum pembahasan!'}},
        {id: 'question', type: 'question' as const, durationInFrames: 180, transitionToNextFrames: 8, transitionType: 'fade' as const, props: {prompt: 'Berikutnya berapa?', visualizer: 'number-sequence'}},
        {id: 'options', type: 'options' as const, durationInFrames: 180, transitionToNextFrames: 8, transitionType: 'fade' as const, props: {instruction: 'Pilih sekarang!', stagger: true}},
        {id: 'explanation', type: 'explanation' as const, durationInFrames: 300, transitionToNextFrames: 8, transitionType: 'fade' as const, props: {visualizer: 'number-sequence', showDifferences: true, showStepByStep: true}},
        {id: 'answer', type: 'answer-reveal' as const, durationInFrames: 150, transitionToNextFrames: 9, transitionType: 'fade' as const, props: {showConfetti: true, showKeyTakeaway: true}},
        {id: 'cta', type: 'cta' as const, durationInFrames: 180, transitionToNextFrames: 0, transitionType: 'fade' as const, props: {headline: 'Mau latihan?', ctaLabel: 'Link di bio, gratis!', website: config.social.website ?? 'bedahskd.online', instagram: config.social.instagram ?? '@bedahskd.cpns'}},
      ];
      onChange({
        ...config,
        template: 'question-breakdown',
        question: config.question ?? {
          type: 'number-sequence',
          text: 'Berapa angka berikutnya?',
          numbers: [2, 5, 10, 17, 26],
          options: [
            {label: 'A', value: 33},
            {label: 'B', value: 35},
            {label: 'C', value: 37},
            {label: 'D', value: 39},
            {label: 'E', value: 41},
          ],
          correctAnswer: 'C',
        },
        explanation: config.explanation ?? {
          type: 'number-sequence',
          differences: [3, 5, 7, 9],
          nextDifference: 11,
          result: 37,
          steps: ['Identifikasi selisih setiap angka.', 'Selisih bertambah +2.', 'Tambahkan 11 pada 26 = 37.'],
          keyTakeaway: 'Pola harus konsisten untuk semua angka.',
        },
        scenes,
        video: {...config.video, expectedDurationInFrames: 1099},
      });
    }
  };

  const switchQuestionType = (nextType: 'number-sequence' | 'arithmetic' | 'analogy') => {
    if (config.question?.type === nextType) return;
    if (nextType === 'arithmetic') {
      onChange({
        ...config,
        question: {
          type: 'arithmetic',
          text: 'Berapakah 25% dari 240?',
          expression: '25% × 240',
          options: [
            {label: 'A', value: 40},
            {label: 'B', value: 50},
            {label: 'C', value: 60},
            {label: 'D', value: 70},
            {label: 'E', value: 80},
          ],
          correctAnswer: 'C',
          expectedResult: 60,
        },
        explanation: {
          type: 'arithmetic',
          result: 60,
          steps: ['Ubah 25% menjadi 1/4.', 'Hitung 240 / 4 = 60.'],
          keyTakeaway: 'Sederhanakan persentase ke pecahan umum.',
        },
      });
    } else if (nextType === 'analogy') {
      onChange({
        ...config,
        question: {
          type: 'analogy',
          text: config.question?.text || 'PAGI : FAJAR = SENJA : ...',
          options: [
            {label: 'A', value: 'Siang'},
            {label: 'B', value: 'Malam'},
            {label: 'C', value: 'Magrib'},
            {label: 'D', value: 'Terang'},
            {label: 'E', value: 'Gelap'},
          ],
          correctAnswer: 'C',
        },
        explanation: {
          type: 'analogy',
          steps: [
            'Identifikasi hubungan utama pada soal terlebih dahulu.',
            'Eliminasi opsi pengecoh yang cakupannya tidak setara.',
          ],
          keyTakeaway: config.explanation?.keyTakeaway || 'Pastikan hubungan konsep antara soal dan jawaban benar-benar setara.',
        },
      });
    } else {
      onChange({
        ...config,
        question: {
          type: 'number-sequence',
          text: 'Berapa angka berikutnya?',
          numbers: [2, 5, 10, 17, 26],
          options: [
            {label: 'A', value: 33},
            {label: 'B', value: 35},
            {label: 'C', value: 37},
            {label: 'D', value: 39},
            {label: 'E', value: 41},
          ],
          correctAnswer: 'C',
        },
        explanation: {
          type: 'number-sequence',
          differences: [3, 5, 7, 9],
          nextDifference: 11,
          result: 37,
          steps: ['Identifikasi selisih setiap angka.', 'Tambahkan selisih berikutnya +11: 26 + 11 = 37.'],
          keyTakeaway: 'Pola harus konsisten untuk semua angka.',
        },
      });
    }
  };

  const autoComputeSequenceDiffs = () => {
    if (config.question?.type !== 'number-sequence' || config.explanation?.type !== 'number-sequence') return;
    const nums = config.question.numbers;
    if (nums.length < 2) return;
    const diffs = nums.slice(1).map((val, idx) => val - nums[idx]);
    const stepDelta = diffs.length >= 2 ? diffs[diffs.length - 1] - diffs[diffs.length - 2] : 0;
    const nextDiff = diffs[diffs.length - 1] + stepDelta;
    const result = nums[nums.length - 1] + nextDiff;
    onChange({
      ...config,
      explanation: {
        ...config.explanation,
        differences: diffs,
        nextDifference: nextDiff,
        result,
      },
    });
  };

  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
      {/* Metadata */}
      <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10}}>
        <div className="field-group" style={{gridColumn: '1 / -1'}}>
          <label className="field-label">Judul Proyek</label>
          <input
            className={`input ${issuesForPrefix(issues, 'title').length ? 'input-error' : ''}`}
            value={config.title}
            onChange={(e) => onChange({...config, title: e.target.value})}
          />
          <FieldErrors issues={issuesForPrefix(issues, 'title')} />
        </div>

        <div className="field-group">
          <label className="field-label">Kategori SKD</label>
          <select
            className="select"
            value={config.category}
            onChange={(e) => onChange({...config, category: e.target.value as 'TIU' | 'TWK' | 'TKP'})}
          >
            <option value="TIU">TIU</option>
            <option value="TWK">TWK</option>
            <option value="TKP">TKP</option>
          </select>
        </div>

        <div className="field-group">
          <label className="field-label">Topik</label>
          <input
            className={`input ${issuesForPrefix(issues, 'topic').length ? 'input-error' : ''}`}
            value={config.topic}
            onChange={(e) => onChange({...config, topic: e.target.value})}
          />
          <FieldErrors issues={issuesForPrefix(issues, 'topic')} />
        </div>

        <div className="field-group">
          <label className="field-label">Template Video</label>
          <select
            className="select"
            value={config.template}
            onChange={(e) => switchTemplate(e.target.value as 'question-breakdown' | 'concept-explainer')}
          >
            <option value="question-breakdown">Question Breakdown</option>
            <option value="concept-explainer">Concept Explainer</option>
          </select>
        </div>

        {isQuestion ? (
          <div className="field-group">
            <label className="field-label">Tipe Soal</label>
            <select
              className="select"
              value={config.question?.type ?? 'number-sequence'}
              onChange={(e) => switchQuestionType(e.target.value as 'number-sequence' | 'arithmetic' | 'analogy')}
            >
              <option value="number-sequence">Number Sequence (Deret)</option>
              <option value="arithmetic">Arithmetic (Aritmetika)</option>
              <option value="analogy">Verbal / Pilihan Ganda Teks (Analogi, TWK, TKP)</option>
            </select>
          </div>
        ) : null}
      </div>

      {/* Brand Toggles */}
      <div style={{display: 'flex', gap: 16, flexWrap: 'wrap'}}>
        <label style={{display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13}}>
          <input
            type="checkbox"
            checked={config.brand.mascot}
            onChange={(e) => onChange({...config, brand: {...config.brand, mascot: e.target.checked}})}
          />
          <span>Tampilkan Maskot BedahSKD</span>
        </label>
        <label style={{display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13}}>
          <input
            type="checkbox"
            checked={config.brand.progressBar}
            onChange={(e) => onChange({...config, brand: {...config.brand, progressBar: e.target.checked}})}
          />
          <span>Tampilkan Progress Bar</span>
        </label>
      </div>

      {/* Question Breakdown Fields */}
      {isQuestion && config.question && config.explanation ? (
        <div
          style={{
            padding: 12,
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-subtle)',
            background: 'rgba(255,255,255,0.03)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{fontWeight: 700, color: 'var(--accent-cyan)'}}>Data Soal &amp; Pembahasan</div>
          <div className="field-group">
            <label className="field-label">Pertanyaan</label>
            <input
              className="input"
              value={config.question.text}
              onChange={(e) => onChange({...config, question: {...config.question!, text: e.target.value}})}
            />
            <FieldErrors issues={issuesForPrefix(issues, 'question.text')} />
          </div>

          {config.question.type === 'number-sequence' && config.explanation.type === 'number-sequence' ? (
            <>
              <div className="field-group">
                <label className="field-label">Deret Angka (pisahkan dengan koma)</label>
                <input
                  className="input mono"
                  value={config.question.numbers.join(', ')}
                  onChange={(e) => {
                    const nums = e.target.value
                      .split(',')
                      .map((part) => Number(part.trim()))
                      .filter((n) => Number.isFinite(n));
                    if (config.question?.type === 'number-sequence') {
                      onChange({...config, question: {...config.question, numbers: nums}});
                    }
                  }}
                />
                <FieldErrors issues={issuesForPrefix(issues, 'question.numbers')} />
              </div>

              <div style={{display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 8, alignItems: 'end'}}>
                <div className="field-group">
                  <label className="field-label">Selisih (koma)</label>
                  <input
                    className="input mono"
                    value={config.explanation.differences.join(', ')}
                    onChange={(e) => {
                      const diffs = e.target.value
                        .split(',')
                        .map((part) => Number(part.trim()))
                        .filter((n) => Number.isFinite(n));
                      if (config.explanation?.type === 'number-sequence') {
                        onChange({...config, explanation: {...config.explanation, differences: diffs}});
                      }
                    }}
                  />
                  <FieldErrors issues={issuesForPrefix(issues, 'explanation.differences')} />
                </div>
                <div className="field-group">
                  <label className="field-label">Selisih Berikutnya</label>
                  <input
                    type="number"
                    className="input mono"
                    value={config.explanation.nextDifference}
                    onChange={(e) => {
                      if (config.explanation?.type === 'number-sequence') {
                        onChange({
                          ...config,
                          explanation: {...config.explanation, nextDifference: Number(e.target.value)},
                        });
                      }
                    }}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Hasil Akhir</label>
                  <input
                    type="number"
                    className="input mono"
                    value={config.explanation.result}
                    onChange={(e) => {
                      if (config.explanation?.type === 'number-sequence') {
                        onChange({...config, explanation: {...config.explanation, result: Number(e.target.value)}});
                      }
                    }}
                  />
                </div>
              </div>
              <FieldErrors issues={issuesForPrefix(issues, 'explanation.result')} />
              <button type="button" className="btn btn-sm" style={{alignSelf: 'flex-start'}} onClick={autoComputeSequenceDiffs}>
                Hitung Selisih &amp; Hasil Otomatis
              </button>
            </>
          ) : null}

          {config.question.type === 'arithmetic' && config.explanation.type === 'arithmetic' ? (
            <div style={{display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 8}}>
              <div className="field-group">
                <label className="field-label">Ekspresi Matematika</label>
                <input
                  className="input mono"
                  value={config.question.expression}
                  onChange={(e) => {
                    if (config.question?.type === 'arithmetic') {
                      onChange({...config, question: {...config.question, expression: e.target.value}});
                    }
                  }}
                />
                <FieldErrors issues={issuesForPrefix(issues, 'question.expression')} />
              </div>
              <div className="field-group">
                <label className="field-label">Expected Result</label>
                <input
                  type="number"
                  className="input mono"
                  value={config.question.expectedResult}
                  onChange={(e) => {
                    if (config.question?.type === 'arithmetic') {
                      onChange({...config, question: {...config.question, expectedResult: Number(e.target.value)}});
                    }
                  }}
                />
              </div>
              <div className="field-group">
                <label className="field-label">Hasil Penjelasan</label>
                <input
                  type="number"
                  className="input mono"
                  value={config.explanation.result}
                  onChange={(e) => {
                    if (config.explanation?.type === 'arithmetic') {
                      onChange({...config, explanation: {...config.explanation, result: Number(e.target.value)}});
                    }
                  }}
                />
              </div>
              <div style={{gridColumn: '1 / -1'}}>
                <FieldErrors issues={issuesForPrefix(issues, 'explanation.result')} />
              </div>
            </div>
          ) : null}

          {/* Options & Correct Answer */}
          <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
              <label className="field-label">Opsi Jawaban &amp; Jawaban Benar</label>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  const nextLabel = String.fromCharCode(65 + config.question!.options.length);
                  onChange({
                    ...config,
                    question: {
                      ...config.question!,
                      options: [...config.question!.options, {label: nextLabel, value: ''}],
                    },
                  });
                }}
              >
                + Tambah Opsi
              </button>
            </div>
            {config.question.options.map((opt, idx) => (
              <div key={idx} style={{display: 'grid', gridTemplateColumns: '72px 1fr auto auto', gap: 6, alignItems: 'center'}}>
                <input
                  className="input mono"
                  value={opt.label}
                  onChange={(e) => {
                    const nextOpts = config.question!.options.map((item, i) =>
                      i === idx ? {...item, label: e.target.value} : item,
                    );
                    onChange({...config, question: {...config.question!, options: nextOpts}});
                  }}
                />
                <input
                  className="input mono"
                  value={String(opt.value)}
                  onChange={(e) => {
                    const rawVal = e.target.value;
                    const parsedVal = rawVal.trim() !== '' && Number.isFinite(Number(rawVal)) ? Number(rawVal) : rawVal;
                    const nextOpts = config.question!.options.map((item, i) =>
                      i === idx ? {...item, value: parsedVal} : item,
                    );
                    onChange({...config, question: {...config.question!, options: nextOpts}});
                  }}
                />
                <label style={{display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12}}>
                  <input
                    type="radio"
                    name="correctAnswer"
                    checked={config.question!.correctAnswer === opt.label}
                    onChange={() => onChange({...config, question: {...config.question!, correctAnswer: opt.label}})}
                  />
                  <span>Benar</span>
                </label>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={config.question!.options.length <= 2}
                  onClick={() => {
                    const nextOpts = config.question!.options.filter((_, i) => i !== idx);
                    onChange({...config, question: {...config.question!, options: nextOpts}});
                  }}
                >
                  Hapus
                </button>
              </div>
            ))}
            <FieldErrors issues={issuesForPrefix(issues, 'question.options')} />
            <FieldErrors issues={issuesForPrefix(issues, 'question.correctAnswer')} />
          </div>

          {/* Steps & Key Takeaway */}
          <div className="field-group">
            <label className="field-label">Langkah Penjelasan (1 baris per langkah)</label>
            <textarea
              className="textarea"
              rows={4}
              value={config.explanation.steps.join('\n')}
              onChange={(e) =>
                onChange({
                  ...config,
                  explanation: {
                    ...config.explanation!,
                    steps: e.target.value.split('\n').filter((line) => line.trim().length > 0),
                  },
                })
              }
            />
            <FieldErrors issues={issuesForPrefix(issues, 'explanation.steps')} />
          </div>

          <div className="field-group">
            <label className="field-label">Poin Kunci (Key Takeaway)</label>
            <input
              className="input"
              value={config.explanation.keyTakeaway}
              onChange={(e) =>
                onChange({...config, explanation: {...config.explanation!, keyTakeaway: e.target.value}})
              }
            />
            <FieldErrors issues={issuesForPrefix(issues, 'explanation.keyTakeaway')} />
          </div>
        </div>
      ) : null}

      {/* Concept Explainer Fields */}
      {!isQuestion && config.concept ? (
        <div
          style={{
            padding: 12,
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-subtle)',
            background: 'rgba(255,255,255,0.03)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{fontWeight: 700, color: 'var(--accent-cyan)'}}>Data Concept Explainer</div>
          <div className="field-group">
            <label className="field-label">Judul Konsep</label>
            <input
              className="input"
              value={config.concept.title}
              onChange={(e) => onChange({...config, concept: {...config.concept!, title: e.target.value}})}
            />
            <FieldErrors issues={issuesForPrefix(issues, 'concept.title')} />
          </div>
          <div className="field-group">
            <label className="field-label">Definisi</label>
            <textarea
              className="textarea"
              rows={3}
              value={config.concept.definition}
              onChange={(e) => onChange({...config, concept: {...config.concept!, definition: e.target.value}})}
            />
            <FieldErrors issues={issuesForPrefix(issues, 'concept.definition')} />
          </div>
          <div className="field-group">
            <label className="field-label">Poin Kunci &amp; Takeaway (1 baris per poin)</label>
            <textarea
              className="textarea"
              rows={4}
              value={config.concept.keyPoints.join('\n')}
              onChange={(e) =>
                onChange({
                  ...config,
                  concept: {
                    ...config.concept!,
                    keyPoints: e.target.value.split('\n').filter((line) => line.trim().length > 0),
                  },
                })
              }
            />
            <FieldErrors issues={issuesForPrefix(issues, 'concept.keyPoints')} />
          </div>
          <label style={{display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13}}>
            <input
              type="checkbox"
              checked={Boolean(config.concept.example)}
              onChange={(e) =>
                onChange({
                  ...config,
                  concept: {
                    ...config.concept!,
                    example: e.target.checked
                      ? {title: 'Contoh penerapan', body: 'Tambahkan contoh penerapan di sini.'}
                      : undefined,
                  },
                })
              }
            />
            <span>Sertakan Contoh Penerapan (Opsional)</span>
          </label>
          {config.concept.example ? (
            <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
              <input
                className="input"
                placeholder="Judul Contoh"
                value={config.concept.example.title}
                onChange={(e) =>
                  onChange({
                    ...config,
                    concept: {
                      ...config.concept!,
                      example: {...config.concept!.example!, title: e.target.value},
                    },
                  })
                }
              />
              <textarea
                className="textarea"
                rows={3}
                placeholder="Isi Contoh"
                value={config.concept.example.body}
                onChange={(e) =>
                  onChange({
                    ...config,
                    concept: {
                      ...config.concept!,
                      example: {...config.concept!.example!, body: e.target.value},
                    },
                  })
                }
              />
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Editorial Notes */}
      <div className="field-group">
        <label className="field-label">Catatan Editorial (1 baris per catatan)</label>
        <textarea
          className="textarea"
          rows={3}
          value={config.editorialNotes.join('\n')}
          onChange={(e) =>
            onChange({
              ...config,
              editorialNotes: e.target.value.split('\n').filter((line) => line.trim().length > 0),
            })
          }
        />
      </div>
    </div>
  );
};
