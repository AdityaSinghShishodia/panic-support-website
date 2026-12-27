import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LearningAudio from './LearningAudio';
import { LanguageProvider } from '../i18n/LanguageContext';
import type { ReaderDocument } from '../data/learning';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: null }),
}));

const doc: ReaderDocument = {
  id: 'test',
  kind: 'resource',
  title: 'Test',
  subtitle: '',
  sourceLabel: 'Test',
  sections: [
    {
      id: 's1',
      titleEn: 'First',
      titleBn: 'প্রথম',
      paragraphsEn: ['Breathe in. Breathe out.'],
      paragraphsBn: ['শ্বাস নিন। শ্বাস ছাড়ুন।'],
    },
  ],
  mcqSourceEn: [],
  mcqDistractorEn: [],
  mcqSourceBn: [],
  mcqDistractorBn: [],
  mcqFixed: [],
};

class FakeUtterance {
  text: string;
  rate = 1;
  lang = '';
  voice: unknown = null;
  onend: (() => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  constructor(text: string) {
    this.text = text;
  }
}

describe('LearningAudio', () => {
  const spoken: FakeUtterance[] = [];
  const synth = {
    speak: vi.fn(),
    cancel: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    getVoices: vi.fn(() => [] as unknown[]),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };

  beforeEach(() => {
    spoken.length = 0;
    synth.speak.mockReset().mockImplementation((u: FakeUtterance) => spoken.push(u));
    synth.cancel.mockReset();
    synth.pause.mockReset();
    synth.resume.mockReset();
    synth.getVoices.mockReset().mockReturnValue([
      { lang: 'bn-BD', default: true, localService: true },
      { lang: 'en-US', default: false, localService: true },
    ]);
    vi.stubGlobal('speechSynthesis', synth);
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
    localStorage.clear();
  });
  afterEach(() => vi.unstubAllGlobals());

  function renderAudio(readerLang: 'bn' | 'en', onCurrent = vi.fn()) {
    render(
      <LanguageProvider>
        <LearningAudio doc={doc} readerLang={readerLang} onCurrentChange={onCurrent} />
      </LanguageProvider>,
    );
    return onCurrent;
  }

  it('Bangla mode plays chapter-by-chapter in bn-BD and highlights paragraph', () => {
    const onCurrent = renderAudio('bn');
    fireEvent.click(screen.getByRole('button', { name: /Play|চালান/ }));
    expect(spoken).toHaveLength(1);
    expect(spoken[0].lang).toBe('bn-BD');
    expect(spoken[0].text).toContain('প্রথম');
    act(() => spoken[0].onend?.());
    expect(spoken[1].text).toBe('শ্বাস নিন।');
    expect(onCurrent).toHaveBeenCalledWith('s1:bn:0');
    // Pause / resume / stop
    fireEvent.click(screen.getByRole('button', { name: /Pause|থামান/ }));
    expect(synth.pause).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Resume|আবার চালান/ }));
    expect(synth.resume).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Stop|বন্ধ করুন/ }));
    expect(synth.cancel).toHaveBeenCalled();
  });

  it('no Bangla voice: honest notice, Bangla never read in English voice', () => {
    synth.getVoices.mockReturnValue([
      { lang: 'en-US', default: true, localService: true },
    ]);
    renderAudio('bn');
    expect(screen.getByText(/no Bangla voice|বাংলা ভয়েস নেই/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Play|চালান/ }));
    expect(spoken).toHaveLength(0);
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('English mode uses en-US', () => {
    renderAudio('en');
    fireEvent.click(screen.getByRole('button', { name: /Play/ }));
    expect(spoken[0].lang).toBe('en-US');
    expect(spoken[0].text).toContain('First');
  });
});
