import React, { useLayoutEffect, useRef } from 'react';
import { AbsoluteFill, Audio, Img, Sequence, cancelRender, staticFile } from 'remotion';
import { type buildReelTimeline, type ReelSlide } from '../engine/timeline/reel';
import { optionLetters, type ReelConfig } from '../schemas/reel.schema';
import { Confetti } from '../systems/motion/Confetti';
import './tryout-reel.css';

export interface TryoutReelProps {
  source: ReelConfig;
  segments: ReturnType<typeof buildReelTimeline>;
  still?: 'slide' | 'confetti';
}

const slides = ['hook', 'question', 'options', 'explanation', 'answer', 'cta'] as const;
const ctaCaption =
  'Tryout 110 soal, 100 menit, lengkap TWK, TIU, TKP, plus peta kelemahan. Gratis!';
const Track = Audio as unknown as React.ComponentType<{ src: string }>;
const MascotImg = Img as unknown as React.ComponentType<
  React.ImgHTMLAttributes<HTMLImageElement>
>;

function FitText({
  children,
  max,
  min = 24,
}: {
  children: string;
  max: number;
  min?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current!;
    for (let size = max; size >= min; size -= 1) {
      box.style.fontSize = `${size}px`;
      if (box.scrollHeight <= box.clientHeight && box.scrollWidth <= box.clientWidth)
        return;
    }
    cancelRender(
      new Error(`Teks terlalu panjang untuk layout reel: ${children.slice(0, 80)}`),
    );
  }, [children, max, min]);
  return (
    <div ref={ref} className="tryout-fit">
      <div>{children}</div>
    </div>
  );
}

const Mascot = () => (
  <MascotImg
    className="tryout-mascot"
    src={staticFile('brand/mascot/maskot-bedah.webp')}
  />
);

function Heading({ first, second }: { first: string; second: string }) {
  return (
    <h1>
      {first}
      <span>{second}</span>
    </h1>
  );
}

function TryoutSlide({
  source,
  slide,
  confetti,
}: {
  source: ReelConfig;
  slide: ReelSlide;
  confetti: boolean;
}) {
  const index = slides.indexOf(slide);
  const isAnalogy = source.topik === 'Verbal Analogi';
  const topic = isAnalogy ? 'ANALOGI VERBAL' : source.topik.toUpperCase();
  const optionCaption = source.opsi
    .map((option, optionIndex) => `${optionLetters[optionIndex]} ${option}`)
    .join(' • ');
  const caption =
    source.tampilan?.caption?.[index] ??
    [
      source.narasi[0],
      source.narasi[1],
      optionCaption,
      source.narasi[3],
      source.narasi[4],
      ctaCaption,
    ][index];
  const hookTitle =
    source.tampilan?.judulHook ??
    (isAnalogy ? ['ANALOGI INI KELIHATAN', 'MUDAH…'] : ['BISA JAWAB', 'SOAL INI?']);
  const longOptions = source.opsi.some((option) => option.length > 32);

  return (
    <AbsoluteFill className="tryout-reel">
      <header>
        <b>
          <i /> BEDAH SKD
        </b>
        <b>
          {source.subtes} • {isAnalogy ? 'ANALOGI' : topic}
        </b>
      </header>
      <div className="tryout-progress">
        <div style={{ width: `${index * 18}%` }} />
      </div>
      <div className="tryout-counter">0{index + 1}/06</div>
      <main className={`tryout-${slide}`}>
        {slide === 'hook' && (
          <>
            <div className="tryout-label">{source.label}</div>
            <Heading first={hookTitle[0]} second={hookTitle[1]} />
            {isAnalogy && (
              <div className="tryout-warning">
                TAPI BANYAK YANG <strong>SALAH PILIH!</strong>
              </div>
            )}
            <div className="tryout-action">
              COBA JAWAB
              <br />
              SEBELUM LANJUT!
            </div>
            <Mascot />
          </>
        )}
        {slide === 'question' && (
          <>
            <Heading first={`SOAL ${source.subtes}`} second={topic} />
            <div className="tryout-paper tryout-prompt">
              <FitText max={78} min={32}>
                {source.soal}
              </FitText>
            </div>
            {isAnalogy && (
              <>
                <div className="tryout-pill">PASANGANNYA APA?</div>
                <p>
                  Pikirkan hubungannya.
                  <br />
                  <span>Jangan buru-buru menebak.</span>
                </p>
              </>
            )}
            <Mascot />
          </>
        )}
        {slide === 'options' && (
          <>
            <Heading first="PILIH" second="JAWABANMU" />
            <div
              className={`tryout-options-grid${longOptions ? ' tryout-options-long' : ''}`}
            >
              {source.opsi.map((option, i) => (
                <div key={optionLetters[i]} className="tryout-option">
                  <b>{optionLetters[i]}</b>
                  <FitText max={53}>{option}</FitText>
                </div>
              ))}
            </div>
            <div className="tryout-pill">JAWAB DI KOMEN</div>
            <Mascot />
          </>
        )}
        {slide === 'explanation' && (
          <>
            <Heading first="BEDAH" second={isAnalogy ? 'HUBUNGANNYA' : 'PEMBAHASAN'} />
            <div className="tryout-paper tryout-reason">
              <FitText max={54} min={30}>
                {source.pembahasan}
              </FitText>
            </div>
            <div className="tryout-paper tryout-result">
              <FitText
                max={65}
              >{`${source.kunci} • ${source.kunci_teks.toUpperCase()}`}</FitText>
            </div>
            <Mascot />
          </>
        )}
        {slide === 'answer' && (
          <>
            <Heading first="JAWABAN" second="YANG TEPAT ADALAH…" />
            <div className="tryout-paper tryout-answer-card">
              <b>{source.kunci}</b>
              <FitText max={106} min={30}>
                {source.kunci_teks.toUpperCase()}
              </FitText>
            </div>
            <Mascot />
            {source.tampilan?.catatanJawaban && (
              <div className="tryout-note">
                <b>INGAT!</b>
                <FitText max={42}>{source.tampilan.catatanJawaban}</FitText>
              </div>
            )}
          </>
        )}
        {slide === 'cta' && (
          <>
            <Heading first="SIAP NAIK" second={`SKOR ${source.subtes}?`} />
            <div className="tryout-pill">TRYOUT GRATIS BEDAH SKD</div>
            <div className="tryout-chips">
              {['110 SOAL', '100 MENIT', 'GRATIS', 'TWK', 'TIU', 'TKP'].map((label) => (
                <b key={label}>{label}</b>
              ))}
            </div>
            <Mascot />
            <div className="tryout-cta-note">
              <small>SETELAH SELESAI</small>
              <b>Dapatkan peta kelemahanmu dan kenali bagian yang perlu ditingkatkan.</b>
            </div>
            <div className="tryout-cta-link">KLIK LINK DI BIO • GRATIS</div>
            <aside>
              bedahskd.online
              <br />
              <span>Instagram: @bedahskd.cpns</span>
            </aside>
          </>
        )}
      </main>
      <div className="tryout-caption">
        <FitText max={42} min={23}>
          {caption}
        </FitText>
      </div>
      {confetti && <Confetti count={32} />}
    </AbsoluteFill>
  );
}

export const TryoutReel: React.FC<TryoutReelProps> = ({ source, segments, still }) => (
  <>
    {still === 'confetti' ? (
      <Confetti count={32} />
    ) : (
      segments.map((segment) => (
        <Sequence
          key={segment.from}
          from={segment.from}
          durationInFrames={segment.duration}
        >
          <TryoutSlide
            source={source}
            slide={segment.slide}
            confetti={!still && segment.confetti}
          />
        </Sequence>
      ))
    )}
    {!still && <Track src={staticFile(`audio/${source.id}/narration_mix.m4a`)} />}
  </>
);
