import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MEDITATIONS } from '../data/meditations';
import { SyncedMeditationCard, Timer } from './PracticeStudio';

vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('../hooks/useCollection', () => ({
  useCollection: () => ({ items: [], loading: false, error: '' }),
}));
vi.mock('../lib/db', () => ({ addItem: vi.fn(), updateItem: vi.fn(), deleteItem: vi.fn() }));
vi.mock('./CalmGames', () => ({ default: () => null }));

describe('practice Timer', () => {
  afterEach(() => vi.useRealTimers());
  it('completes again after reset (held PR #95 regression)', () => {
    vi.useFakeTimers();
    const onComplete = vi.fn();
    render(<Timer minutes={1} onComplete={onComplete} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Done ✓' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(onComplete).toHaveBeenCalledTimes(2);
  });
  it('pause freezes remaining time and resume finishes it', () => {
    vi.useFakeTimers();
    const onComplete = vi.fn();
    render(<Timer minutes={1} onComplete={onComplete} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    act(() => { vi.advanceTimersByTime(10_000); });
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(screen.getByText('00:50')).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(600_000); });
    expect(onComplete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
    act(() => { vi.advanceTimersByTime(50_000); });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});

describe('SyncedMeditationCard transcript visibility', () => {
  it('hides the transcript until audio plays or the user toggles Show transcript', () => {
    const m = MEDITATIONS[0];
    const { container } = render(
      <SyncedMeditationCard
        meditation={m}
        todayCount={0}
        totalCount={0}
        history={[]}
        onSavePractice={vi.fn()}
      />,
    );

    expect(screen.queryByText(/Now speaking/)).not.toBeInTheDocument();
    expect(screen.queryByText(m.transcript[0])).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show transcript' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );

    const audio = container.querySelector('audio')!;
    fireEvent.play(audio);
    expect(screen.getByText(/Now speaking · Part 1/)).toBeInTheDocument();
    expect(screen.getAllByText(m.transcript[0]).length).toBeGreaterThanOrEqual(1);

    fireEvent.ended(audio);
    expect(screen.queryByText(/Now speaking/)).not.toBeInTheDocument();
  });
});

import { LanguageProvider } from '../i18n/LanguageContext';
import { MEDITATIONS_BN } from '../data/meditationsBn';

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

describe('SyncedMeditationCard Bangla mode', () => {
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

  function renderBn() {
    localStorage.setItem('psw_language', 'bn');
    const m = MEDITATIONS[0];
    const utils = render(
      <LanguageProvider>
        <SyncedMeditationCard
          meditation={m}
          todayCount={0}
          totalCount={0}
          history={[]}
          onSavePractice={vi.fn()}
        />
      </LanguageProvider>,
    );
    return { m, ...utils };
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('shows Bangla title/description/transcript and plays bn-BD voice, no MP3', () => {
    spoken.length = 0;
    synth.speak.mockReset().mockImplementation((u: FakeUtterance) => spoken.push(u));
    synth.getVoices.mockReset().mockReturnValue([
      { lang: 'bn-BD', name: 'Bangla', default: true, localService: true },
      { lang: 'en-US', name: 'English', default: false, localService: true },
    ]);
    vi.stubGlobal('speechSynthesis', synth);
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
    const { container } = renderBn();
    const bn = MEDITATIONS_BN['calm-breathing'];
    expect(screen.getByText(bn.title)).toBeInTheDocument();
    expect(screen.getByText(bn.description)).toBeInTheDocument();
    expect(container.querySelector('audio')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /চালান/ }));
    expect(spoken.length).toBeGreaterThan(0);
    expect(spoken[0].lang).toBe('bn-BD');
    expect(bn.transcript[0]).toContain(spoken[0].text.replace(/।$/, ''));
    // Bangla transcript visible while playing
    expect(screen.getAllByText(bn.transcript[0]).length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getByRole('button', { name: /থামান/ }));
    expect(synth.pause).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /আবার চালান/ }));
    expect(synth.resume).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /বন্ধ করুন/ }));
    expect(synth.cancel).toHaveBeenCalled();
  });

  it('no Bangla voice: honest notice, Bangla transcript still shown, nothing spoken', () => {
    spoken.length = 0;
    synth.speak.mockReset().mockImplementation((u: FakeUtterance) => spoken.push(u));
    synth.getVoices.mockReset().mockReturnValue([
      { lang: 'en-US', name: 'English', default: true, localService: true },
    ]);
    vi.stubGlobal('speechSynthesis', synth);
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
    renderBn();
    expect(screen.getByText(/বাংলা ভয়েস নেই/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'ট্রান্সক্রিপ্ট দেখান' }));
    expect(
      screen.getAllByText(MEDITATIONS_BN['calm-breathing'].transcript[0]).length,
    ).toBeGreaterThanOrEqual(1);
    expect(spoken).toHaveLength(0);
  });

  it('Bangla scripts match English paragraph counts for every meditation', () => {
    for (const m of MEDITATIONS) {
      const bn = MEDITATIONS_BN[m.id];
      expect(bn, m.id).toBeTruthy();
      expect(bn.transcript.length).toBe(m.transcript.length);
      expect(bn.title).toMatch(/[\u0980-\u09FF]/);
      for (const line of bn.transcript) expect(line).toMatch(/[\u0980-\u09FF]/);
    }
  });
});
