import React, { useEffect, useRef, useState } from 'react';
import { Mic, Sparkles, X, Check, Volume2, Info } from 'lucide-react';
import { Language, VoiceParsedIntent } from '../types';
import { parseVoiceTranscript } from '../utils/voiceParser';

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  onApplyIntent: (intent: VoiceParsedIntent) => void;
}

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  isOpen,
  onClose,
  lang,
  onApplyIntent,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [parsed, setParsed] = useState<VoiceParsedIntent | null>(null);
  const [notice, setNotice] = useState<{ tone: 'amber' | 'rose'; text: string } | null>(null);
  const recognitionRef = useRef<any>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const isHi = lang === 'hi';
  const isIframeContext =
    typeof window !== 'undefined' && (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

  const iframeCalmMessage = isHi
    ? 'प्रीव्यू लाइव माइक को ब्लॉक करता है — यह लाइव HTTPS पर काम करता है, या नीचे टाइप करें / कीबोर्ड माइक उपयोग करें।'
    : 'Preview blocks live mic — works live on HTTPS, or type / use keyboard mic below.';

  const quickSamples = [
    'Rahul ko 500 udhaar diye',
    'Pooja se 300 mile',
    'Bill 1200 cash',
    'Bill 450 UPI to Amit',
  ];

  useEffect(() => {
    if (!isOpen) {
      try {
        recognitionRef.current?.stop?.();
      } catch {
        // ignore stop errors
      }
      recognitionRef.current = null;
      setIsListening(false);
      setTranscript('');
      setParsed(null);
      setNotice(null);
    } else if (isIframeContext) {
      setNotice({ tone: 'amber', text: iframeCalmMessage });
      // Focus editable box immediately inside restricted iframes so keyboard / phone mic works right away
      setTimeout(() => {
        inputRef.current?.focus();
      }, 30);
    }
  }, [isOpen, isIframeContext, iframeCalmMessage]);

  const handleStartListening = async () => {
    if (isIframeContext) {
      setNotice({ tone: 'amber', text: iframeCalmMessage });
      inputRef.current?.focus();
      return;
    }

    setNotice(null);

    // Stop active session if user taps while listening
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }

    // Step 1: Request microphone access via getUserMedia first when available in top-level HTTPS context
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
      } catch (err: any) {
        const errName = String(err?.name || '');
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError' || errName === 'SecurityError') {
          setNotice({
            tone: 'rose',
            text: isHi
              ? 'ब्राउज़र सेटिंग्स में माइक्रोफ़ोन अनुमति अस्वीकृत है। कृपया अनुमति दें या नीचे टाइप करें / कीबोर्ड माइक का उपयोग करें।'
              : 'Microphone permission denied in browser settings. Allow mic permission on HTTPS or type / use keyboard mic below.',
          });
          setIsListening(false);
          inputRef.current?.focus();
          return;
        }
      }
    }

    // Step 2: Start Web Speech API recognition
    // @ts-expect-error browser compatibility for Web Speech API
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setNotice({
        tone: 'amber',
        text: isHi
          ? 'इस ब्राउज़र में लाइव स्पीच रिकग्निशन उपलब्ध नहीं है। नीचे टाइप करें या फ़ोन कीबोर्ड का माइक उपयोग करें।'
          : 'Live Speech Recognition is unavailable in this browser. Type below or use your phone keyboard mic.',
      });
      inputRef.current?.focus();
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.lang = isHi ? 'hi-IN' : 'en-IN';
      recognition.continuous = false;
      recognition.interimResults = true;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        const parts: string[] = [];
        for (let i = 0; i < event.results.length; i += 1) {
          parts.push(event.results[i][0].transcript);
        }
        const current = parts.join(' ').trim();
        setTranscript(current);
        setParsed(parseVoiceTranscript(current));
      };

      recognition.onerror = (event: any) => {
        setIsListening(false);
        const code = String(event?.error || '');
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setNotice({
            tone: 'rose',
            text: isHi
              ? 'ब्राउज़र सेटिंग्स में माइक्रोफ़ोन अनुमति दें, या नीचे टाइप करें / कीबोर्ड माइक उपयोग करें।'
              : 'Microphone access blocked. Allow mic permission in browser settings, or type / use keyboard mic below.',
          });
        } else if (code !== 'aborted') {
          setNotice({
            tone: 'amber',
            text: isHi
              ? 'आवाज़ स्पष्ट नहीं मिली — कृपया फिर बोलें या नीचे लिखें।'
              : 'Could not hear clearly — tap mic again or type / use keyboard mic below.',
          });
        }
        inputRef.current?.focus();
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch {
      setIsListening(false);
      setNotice({
        tone: 'amber',
        text: isHi
          ? 'माइक शुरू नहीं हो सका — कृपया नीचे टाइप करें या कीबोर्ड माइक उपयोग करें।'
          : 'Could not start mic — please type or use your keyboard mic below.',
      });
      inputRef.current?.focus();
    }
  };

  const handleTranscriptChange = (val: string) => {
    setTranscript(val);
    setParsed(parseVoiceTranscript(val));
  };

  const handleSelectSample = (sample: string) => {
    setTranscript(sample);
    setParsed(parseVoiceTranscript(sample));
  };

  const handleConfirm = () => {
    const activeParsed = parsed || parseVoiceTranscript(transcript);
    if (activeParsed && activeParsed.intent !== 'UNKNOWN' && (activeParsed.amount || 0) > 0) {
      onApplyIntent(activeParsed);
      onClose();
    }
  };

  if (!isOpen) return null;

  const isConfirmEnabled = Boolean(
    parsed && parsed.intent !== 'UNKNOWN' && typeof parsed.amount === 'number' && parsed.amount > 0
  );

  const activeNotice =
    notice || (isIframeContext ? { tone: 'amber' as const, text: iframeCalmMessage } : null);

  const entryTypeLabel = parsed
    ? parsed.intent === 'KHATA_YOU_GAVE'
      ? isHi
        ? 'उधार दिया (You Gave)'
        : 'You Gave / Udhaar'
      : parsed.intent === 'KHATA_YOU_GOT'
      ? isHi
        ? 'जमा मिला (You Got)'
        : 'You Got / Jama'
      : parsed.intent === 'NEW_BILL'
      ? isHi
        ? 'त्वरित बिल (Quick Bill)'
        : 'Quick Bill'
      : '—'
    : '—';

  const partyLabel = parsed
    ? parsed.customerName || (parsed.intent === 'NEW_BILL' ? (isHi ? 'वॉक-इन' : 'Walk-in') : isHi ? 'ग्राहक' : 'Customer')
    : '—';

  const modeLabel = parsed?.paymentStatus || (parsed?.intent === 'KHATA_YOU_GAVE' ? 'Credit' : 'Cash');

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div
        className="w-full sm:max-w-md glass-panel border border-amber-500/30 sm:rounded-2xl rounded-t-2xl p-3.5 shadow-2xl text-zinc-100 flex flex-col"
        role="dialog"
        aria-label="Voice Quick Entry"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center flex-shrink-0">
              <Mic width={16} height={16} className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-[18px] font-bold text-white flex items-center gap-1.5 leading-tight">
                {isHi ? 'वॉयस त्वरित एंट्री' : 'Voice Quick Entry'}
                <Sparkles width={16} height={16} className="w-4 h-4 text-amber-400" />
              </h3>
              <p className="text-[10px] text-zinc-400">
                {isHi ? 'हिंग्लिश या इंग्लिश में बोलें / लिखें' : 'Speak live or type in Hinglish / English'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300"
          >
            <X width={16} height={16} className="w-4 h-4" />
          </button>
        </div>

        {/* Mic Activation + Smooth Equalizer Area */}
        <div className="py-3 flex flex-col items-center justify-center">
          <button
            type="button"
            onClick={handleStartListening}
            className={`relative w-14 h-14 rounded-full flex items-center justify-center transition-all ${
              isListening
                ? 'bg-rose-500 text-white shadow-[0_0_24px_rgba(244,63,94,0.55)] animate-pulse'
                : 'voice-orb-3d text-zinc-950 hover:scale-105 active:scale-95 border border-amber-200/60'
            }`}
            aria-label={isListening ? 'Listening...' : 'Tap to Speak'}
          >
            <Mic width={16} height={16} className={`w-4 h-4 ${isListening ? 'animate-bounce' : ''}`} />
            {isListening && (
              <span className="absolute -inset-2 rounded-full border-2 border-rose-400/50 animate-ping" />
            )}
          </button>

          {/* Animated Live Equalizer Bar */}
          {isListening && (
            <div className="mt-2 flex items-end justify-center gap-1 h-4" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((bar) => (
                <span
                  key={bar}
                  className="w-1 rounded-full bg-gradient-to-t from-amber-400 to-rose-400 animate-pulse"
                  style={{
                    height: `${bar % 2 === 0 ? 14 : 9}px`,
                    animationDelay: `${bar * 110}ms`,
                  }}
                />
              ))}
            </div>
          )}

          <span className="mt-2 text-xs font-semibold text-zinc-300">
            {isListening
              ? isHi
                ? 'सुन रहा हूँ... बोलें'
                : 'Listening... speak now'
              : isHi
              ? 'लाइव माइक दबाएं या नीचे टाइप करें'
              : 'Tap mic to speak live or type below'}
          </span>

          {activeNotice && (
            <div
              className={`mt-2 w-full px-2.5 py-1.5 rounded-xl border text-[11px] flex items-start gap-1.5 leading-snug ${
                activeNotice.tone === 'amber'
                  ? 'bg-amber-950/35 border-amber-500/35 text-amber-200'
                  : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
              }`}
            >
              <Info width={16} height={16} className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{activeNotice.text}</span>
            </div>
          )}
        </div>

        {/* Always-Editable Recognized Speech Input (Works with Phone Keyboard Mic & Typing) */}
        <div className="p-2.5 rounded-xl bg-zinc-950/80 border border-zinc-700/80 focus-within:border-amber-400 transition">
          <div className="flex items-center justify-between text-[10px] text-zinc-400 mb-1">
            <label htmlFor="voice-transcript-input" className="font-semibold">
              {isHi ? 'पहचाने गए / टाइप किए गए शब्द:' : 'Recognized Speech (Editable):'}
            </label>
            <Volume2 width={16} height={16} className="w-4 h-4 text-amber-400" />
          </div>
          <textarea
            ref={inputRef}
            id="voice-transcript-input"
            rows={2}
            value={transcript}
            onChange={(e) => handleTranscriptChange(e.target.value)}
            enterKeyHint="done"
            placeholder={
              isHi
                ? 'उदा: "Rahul ko 500 udhaar diye" या कीबोर्ड माइक दबाएं...'
                : 'Type or tap keyboard mic: "Rahul ko 500 udhaar diye"'
            }
            aria-label="Recognized Speech Input"
            className="w-full bg-transparent text-zinc-100 placeholder-zinc-500 focus:outline-none text-xs resize-none leading-relaxed"
          />
        </div>

        {/* Real-Time Parsed Action Preview Box (Directly Between Editable Speech Input & Sample Chips) */}
        <div
          className={`mt-2.5 p-2.5 rounded-xl border text-xs transition-all ${
            isConfirmEnabled
              ? 'bg-emerald-950/35 border-emerald-500/40'
              : 'bg-zinc-900/70 border-zinc-800'
          }`}
          aria-label="Real-Time Parsed Action Preview"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className={`text-[11px] font-bold ${isConfirmEnabled ? 'text-emerald-400' : 'text-zinc-400'}`}>
              {isHi ? 'रियल-टाइम पार्स्ड प्रीव्यू' : 'Real-Time Parsed Action Preview'}
            </span>
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                isConfirmEnabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-zinc-800 text-zinc-500'
              }`}
            >
              {isConfirmEnabled ? parsed?.intent : isHi ? 'प्रतीक्षारत' : 'WAITING'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            <div className="px-2 py-1 rounded-lg bg-zinc-950/75 border border-zinc-800/90 flex items-center justify-between gap-1">
              <span className="text-zinc-400 text-[10px]">{isHi ? 'एंट्री प्रकार' : 'Entry Type'}</span>
              <span className="font-bold text-cyan-300 truncate">{entryTypeLabel}</span>
            </div>
            <div className="px-2 py-1 rounded-lg bg-zinc-950/75 border border-zinc-800/90 flex items-center justify-between gap-1">
              <span className="text-zinc-400 text-[10px]">{isHi ? 'पार्टी' : 'Party'}</span>
              <span className="font-bold text-white truncate">{partyLabel}</span>
            </div>
            <div className="px-2 py-1 rounded-lg bg-zinc-950/75 border border-zinc-800/90 flex items-center justify-between gap-1">
              <span className="text-zinc-400 text-[10px]">{isHi ? 'राशि ₹' : 'Amount ₹'}</span>
              <span className="font-black font-mono text-emerald-400">
                {parsed?.amount && parsed.amount > 0 ? `₹${parsed.amount}` : '—'}
              </span>
            </div>
            <div className="px-2 py-1 rounded-lg bg-zinc-950/75 border border-zinc-800/90 flex items-center justify-between gap-1">
              <span className="text-zinc-400 text-[10px]">{isHi ? 'मोड' : 'Mode'}</span>
              <span className="font-bold text-amber-300">{isConfirmEnabled ? modeLabel : '—'}</span>
            </div>
          </div>
        </div>

        {/* Quick Sample Chips */}
        <div className="mt-2.5">
          <div className="text-[10px] text-zinc-400 mb-1.5 font-medium">
            {isHi ? 'त्वरित उदाहरण (टैप करके आज़माएं):' : 'Try Quick Voice Examples:'}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {quickSamples.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => handleSelectSample(sample)}
                className="text-[10px] px-2.5 py-1 rounded-full bg-zinc-800/85 hover:bg-zinc-700 text-zinc-200 border border-zinc-700/70 transition active:scale-95"
              >
                "{sample}"
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-3 pt-2.5 border-t border-zinc-800 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium"
          >
            {isHi ? 'रद्द करें' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!isConfirmEnabled}
            className="btn-3d-pill h-9 flex items-center gap-1.5 px-4 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:pointer-events-none text-zinc-950 text-xs font-bold"
          >
            <Check width={16} height={16} className="w-4 h-4" />
            {isHi ? 'पुष्टि व लागू करें' : 'Confirm & Apply'}
          </button>
        </div>
      </div>
    </div>
  );
};
