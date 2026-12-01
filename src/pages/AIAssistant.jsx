import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  Send,
  Mic,
  MicOff,
  Bot,
  User,
  Globe,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { aiApi } from '../api/client';
import { LANGUAGE_OPTIONS, getLanguageCode, setAppLanguage } from '../i18n';
import { getAiPack, getLocalizedAiReply } from '../utils/aiLanguages';

let nextMsgId = 1;
const getNextMsgId = (prefix) => {
  nextMsgId += 1;
  return `${prefix}-${nextMsgId}`;
};

const SCRIPT_FALLBACK_LOCALES = {
  mr: ['mr-IN', 'mr', 'hi-IN', 'hi'],
  kok: ['kok-IN', 'mr-IN', 'hi-IN', 'hi'],
  mai: ['mai-IN', 'hi-IN', 'hi'],
  sa: ['sa-IN', 'hi-IN', 'hi'],
  ne: ['ne-NP', 'ne-IN', 'ne', 'hi-IN', 'hi'],
  doi: ['doi-IN', 'hi-IN', 'hi'],
  brx: ['brx-IN', 'as-IN', 'bn-IN', 'hi-IN', 'hi'],
  as: ['as-IN', 'as', 'bn-IN', 'bn', 'hi-IN'],
  mni: ['mni-IN', 'bn-IN', 'bn', 'hi-IN'],
  ur: ['ur-IN', 'ur-PK', 'ur', 'hi-IN'],
  sd: ['sd-IN', 'sd-PK', 'ur-IN', 'ur-PK', 'hi-IN'],
  ks: ['ks-IN', 'ur-IN', 'ur-PK', 'hi-IN'],
  sat: ['sat-IN', 'hi-IN', 'bn-IN', 'en-IN'],
};

const normalizeLocale = (loc) => String(loc || '').trim().toLowerCase().replace(/_/g, '-');

function pickSpeechVoice(voices, langCode, targetLocale) {
  if (!voices || voices.length === 0) return null;
  const target = normalizeLocale(targetLocale);
  const primary = target.split('-')[0];
  const candidates = [
    target,
    primary,
    ...(SCRIPT_FALLBACK_LOCALES[langCode] || []).map(normalizeLocale),
    'hi-in',
    'en-in',
    'en-gb',
    'en-us',
  ];

  for (const cand of candidates) {
    if (!cand) continue;
    const exact = voices.filter((v) => normalizeLocale(v.lang) === cand);
    if (exact.length > 0) {
      return exact.find((v) => /google|natural|enhanced|premium/i.test(v.name)) || exact[0];
    }
    const base = cand.split('-')[0];
    const prefix = voices.filter((v) => {
      const vl = normalizeLocale(v.lang);
      return vl === base || vl.startsWith(`${base}-`);
    });
    if (prefix.length > 0) {
      return prefix.find((v) => /google|natural|enhanced|premium/i.test(v.name)) || prefix[0];
    }
  }
  return voices[0];
}

function sanitizeTextForSpeech(raw) {
  return String(raw || '')
    .replace(/[*_`#•]/g, ' ')
    .replace(/₹\s?/g, '₹ ')
    .replace(/\s+/g, ' ')
    .trim();
}

export default function AIAssistant() {
  const { t, i18n } = useTranslation();
  const [searchParams] = useSearchParams();
  const selectedLang = getLanguageCode(i18n.resolvedLanguage || i18n.language);
  const [showAllLanguages, setShowAllLanguages] = useState(false);

  const langPack = getAiPack(selectedLang);

  const [messages, setMessages] = useState(() => {
    const initLang = getLanguageCode(localStorage.getItem('agri_lang') || 'en');
    return [
      {
        id: 'init-1',
        sender: 'bot',
        lang: initLang,
        text: getAiPack(initLang).greeting,
        time: 'Just now',
      },
    ];
  });
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [speakingId, setSpeakingId] = useState(null);
  const [autoSpeak, setAutoSpeak] = useState(() => localStorage.getItem('agri_ai_autospeak') !== 'false');
  const [voices, setVoices] = useState(() =>
    typeof window !== 'undefined' && window.speechSynthesis
      ? window.speechSynthesis.getVoices()
      : []
  );

  const recognitionRef = useRef(null);
  const chatBottomRef = useRef(null);
  const utteranceRef = useRef(null);
  const speakTimerRef = useRef(null);
  const prevLangRef = useRef(selectedLang);

  const selectedLangObj = LANGUAGE_OPTIONS.find((l) => l.code === selectedLang) || LANGUAGE_OPTIONS[0];
  const matchedVoice = pickSpeechVoice(voices, selectedLang, selectedLangObj.speechLocale);
  const suggestedQuestions = langPack.suggestions;

  const stopSpeaking = () => {
    if (speakTimerRef.current) {
      clearTimeout(speakTimerRef.current);
      speakTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    utteranceRef.current = null;
    setSpeakingId(null);
  };

  const speakMessage = (id, text, langCode = selectedLang, forceRestart = false) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      return;
    }
    if (!forceRestart && speakingId === id) {
      stopSpeaking();
      return;
    }

    const hadSpeech = Boolean(speakingId) || window.speechSynthesis.speaking;
    stopSpeaking();

    const targetLangObj = LANGUAGE_OPTIONS.find((l) => l.code === langCode) || selectedLangObj;
    const availableVoices = window.speechSynthesis.getVoices();
    const voicePool = availableVoices.length > 0 ? availableVoices : voices;
    const voice = pickSpeechVoice(voicePool, langCode, targetLangObj.speechLocale);
    const spokenText = sanitizeTextForSpeech(text);
    if (!spokenText) return;

    const triggerSpeak = () => {
      const utterance = new SpeechSynthesisUtterance(spokenText);
      utterance.lang = voice?.lang || targetLangObj.speechLocale || 'hi-IN';
      if (voice) utterance.voice = voice;
      utterance.rate = 0.96;
      utterance.pitch = 1.0;
      utterance.onend = () => {
        utteranceRef.current = null;
        setSpeakingId(null);
      };
      utterance.onerror = () => {
        utteranceRef.current = null;
        setSpeakingId(null);
      };
      utteranceRef.current = utterance;
      setSpeakingId(id);
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      window.speechSynthesis.speak(utterance);
    };

    if (hadSpeech) {
      speakTimerRef.current = setTimeout(triggerSpeak, 45);
    } else {
      triggerSpeak();
    }
  };

  const toggleAutoSpeak = () => {
    setAutoSpeak((prev) => {
      const next = !prev;
      localStorage.setItem('agri_ai_autospeak', String(next));
      if (!next) stopSpeaking();
      return next;
    });
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return undefined;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      if (list.length > 0) setVoices(list);
    };
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    const tId = setTimeout(loadVoices, 120);
    return () => {
      clearTimeout(tId);
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
      if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
      window.speechSynthesis.cancel();
    };
  }, []);

  const announceLanguageGreeting = (newLang) => {
    const nextPack = getAiPack(newLang);
    const msgId = getNextMsgId('lang');
    setMessages((prev) => [
      ...prev,
      {
        id: msgId,
        sender: 'bot',
        lang: newLang,
        text: nextPack.greeting,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    if (autoSpeak) {
      speakMessage(msgId, nextPack.greeting, newLang, true);
    }
  };

  const handleLanguageChange = (newLang) => {
    prevLangRef.current = newLang;
    setAppLanguage(newLang);
    announceLanguageGreeting(newLang);
  };

  useEffect(() => {
    if (prevLangRef.current !== selectedLang) {
      prevLangRef.current = selectedLang;
      const tId = setTimeout(() => announceLanguageGreeting(selectedLang), 0);
      return () => clearTimeout(tId);
    }
    return undefined;
  }, [selectedLang]);

  useEffect(() => {
    const queryQ = searchParams.get('q');
    if (queryQ) {
      sendMessage(queryQ);
    }
  }, [searchParams]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (textToSend) => {
    const text = textToSend || input;
    if (!text.trim() || loading) return;

    const activeLang = selectedLang;
    const activeLangObj = selectedLangObj;
    const userMsg = {
      id: getNextMsgId('usr'),
      sender: 'user',
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const promptWithLang =
        activeLang === 'en'
          ? text
          : `[Please answer concisely in ${activeLangObj.label} (${activeLangObj.nativeName}) language] ${text}`;
      const res = await aiApi.chat(promptWithLang, null, activeLangObj.label);

      const apiReply = res?.reply || res?.message;
      const isGemini = String(res?.source || '').toLowerCase().includes('gemini');
      // Use backend reply for English or when Gemini generated directly in the selected language;
      // otherwise use our native 22-language agricultural knowledge engine.
      const reply =
        apiReply && (activeLang === 'en' || isGemini)
          ? apiReply
          : getLocalizedAiReply(activeLang, text);

      const botId = getNextMsgId('bot');
      setMessages((prev) => [
        ...prev,
        {
          id: botId,
          sender: 'bot',
          lang: activeLang,
          text: reply,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      if (autoSpeak) {
        speakMessage(botId, reply, activeLang, true);
      }
    } catch {
      const fallbackAnswer = getLocalizedAiReply(activeLang, text);
      const botId = getNextMsgId('bot');

      setMessages((prev) => [
        ...prev,
        {
          id: botId,
          sender: 'bot',
          lang: activeLang,
          text: fallbackAnswer,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      if (autoSpeak) {
        speakMessage(botId, fallbackAnswer, activeLang, true);
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleVoiceRecording = () => {
    if (isRecording) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          /* ignore */
        }
      }
      setIsRecording(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      try {
        const recognition = new SpeechRecognition();
        recognitionRef.current = recognition;
        recognition.lang = selectedLangObj?.speechLocale || 'hi-IN';
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onstart = () => setIsRecording(true);
        recognition.onresult = (event) => {
          const transcript = event.results[0][0].transcript;
          if (transcript) {
            setInput(transcript);
            sendMessage(transcript);
          }
        };
        recognition.onerror = () => {
          setIsRecording(false);
          // Graceful fallback simulation in the selected language
          const fallbackPrompt = langPack.suggestions[0] || 'What are today’s Wheat and Basmati Rice Mandi prices?';
          setInput(fallbackPrompt);
        };
        recognition.onend = () => setIsRecording(false);

        recognition.start();
        return;
      } catch {
        /* fallback to demo */
      }
    }

    // Demo simulation fallback when browser microphone is unpermitted in sandbox
    setIsRecording(true);
    setTimeout(() => {
      setIsRecording(false);
      const demoPrompts = langPack.suggestions?.length
        ? langPack.suggestions
        : [
            'What are the best market prices for wheat and basmati rice in Punjab mandis today?',
            'How does competitive bidding ensure better prices than commission agents?',
          ];
      const chosen = demoPrompts[Math.floor(Math.random() * demoPrompts.length)];
      setInput(chosen);
      sendMessage(chosen);
    }, 2200);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-green-50 border border-green-200 text-xs font-bold text-[#166534] mb-1">
            <Sparkles className="w-3.5 h-3.5 text-[#22C55E]" />
            <span>{t('ai.badge')}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">
            {t('ai.title')}
          </h1>
          <p className="text-xs text-gray-500">
            {t('ai.subtitle')}
          </p>
        </div>

        {/* Language & Text-to-Speech Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <Globe className="w-4 h-4 text-[#166534]" />
          <select
            value={selectedLang}
            onChange={(e) => handleLanguageChange(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-[#166534]"
          >
            {LANGUAGE_OPTIONS.map((l) => (
              <option key={l.code} value={l.code}>
                {l.nativeName || l.label} — {l.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={toggleAutoSpeak}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-all shrink-0 ${
              autoSpeak
                ? 'bg-[#166534] text-white border-[#166534] shadow-2xs'
                : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
            }`}
            title="Automatically read AI replies aloud (Text-to-Speech)"
          >
            {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>TTS: {autoSpeak ? 'ON' : 'OFF'}</span>
          </button>
          {speakingId && (
            <button
              type="button"
              onClick={stopSpeaking}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold hover:bg-rose-100 animate-pulse shrink-0"
            >
              <VolumeX className="w-3.5 h-3.5" />
              <span>{langPack.stopLabel}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowAllLanguages(!showAllLanguages)}
            className="px-2.5 py-1.5 rounded-xl border border-green-200 bg-green-50 text-[#166534] text-xs font-bold hover:bg-green-100 shrink-0"
          >
            {showAllLanguages ? t('ai.hideLanguages') : t('ai.allLanguages')}
          </button>
        </div>
      </div>

      {/* Interactive 22 Scheduled Indian Languages Bar */}
      <div className="bg-white rounded-2xl p-3 border border-gray-100 shadow-2xs space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="font-bold text-gray-600">
            {t('ai.activeLanguage')} <strong className="text-[#166534]">{selectedLangObj.nativeName} ({selectedLangObj.label})</strong>
          </span>
          <span className="text-gray-500 flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5 text-[#166534]" />
            <span>
              {matchedVoice
                ? `${matchedVoice.name} (${matchedVoice.lang})`
                : selectedLangObj.speechLocale}
            </span>
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(showAllLanguages ? LANGUAGE_OPTIONS : LANGUAGE_OPTIONS.slice(0, 9)).map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => handleLanguageChange(l.code)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                selectedLang === l.code
                  ? 'bg-[#166534] text-white shadow-2xs'
                  : 'bg-gray-50 text-gray-700 hover:bg-green-50 hover:text-[#166534] border border-gray-200/70'
              }`}
            >
              {l.nativeName} <span className="opacity-75 text-[10px]">({l.label})</span>
            </button>
          ))}
          {!showAllLanguages && (
            <button
              type="button"
              onClick={() => setShowAllLanguages(true)}
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-[#166534] bg-green-50 hover:bg-green-100"
            >
              +{LANGUAGE_OPTIONS.length - 9} {t('ai.moreLanguages')}
            </button>
          )}
        </div>
      </div>

      {/* Suggested Quick Questions */}
      <div className="space-y-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
          {t('ai.suggestedTitle')}
        </span>
        <div className="flex flex-wrap gap-2">
          {suggestedQuestions.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendMessage(q)}
              className="text-left px-3 py-1.5 rounded-xl bg-white border border-gray-200 text-[11px] font-medium text-gray-700 hover:border-[#166534] hover:text-[#166534] hover:bg-green-50/50 transition-all shadow-2xs"
            >
              💬 {q}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Window */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm flex flex-col h-[520px] overflow-hidden">
        {/* Messages List */}
        <div className="flex-1 p-6 overflow-y-auto space-y-4">
          {messages.map((m) => {
            const isBot = m.sender === 'bot';
            const msgLang = m.lang || selectedLang;
            const msgPack = getAiPack(msgLang);

            return (
              <div
                key={m.id}
                className={`flex gap-3 max-w-[85%] ${isBot ? 'mr-auto' : 'ml-auto flex-row-reverse'}`}
              >
                <div
                  className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 text-white font-bold text-sm shadow-xs ${
                    isBot ? 'bg-[#166534]' : 'bg-emerald-600'
                  }`}
                >
                  {isBot ? <Bot className="w-5 h-5 text-[#86efac]" /> : <User className="w-5 h-5" />}
                </div>

                <div className="space-y-1">
                  <div
                    className={`p-4 rounded-2xl text-xs leading-relaxed ${
                      isBot
                        ? 'bg-gray-50 text-gray-800 border border-gray-100 rounded-tl-sm'
                        : 'bg-[#166534] text-white rounded-tr-sm'
                    }`}
                  >
                    {m.text}
                  </div>
                  <div className={`flex items-center gap-2 px-1 ${isBot ? 'justify-start' : 'justify-end'}`}>
                    <span className="text-[10px] text-gray-400">
                      {m.time}
                    </span>
                    {isBot && (
                      <>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-green-50 text-[#166534] font-semibold">
                          {msgPack.native}
                        </span>
                        <button
                          type="button"
                          onClick={() => speakMessage(m.id, m.text, msgLang)}
                          className={`text-[10px] font-semibold flex items-center gap-1 transition-colors ${
                            speakingId === m.id
                              ? 'text-rose-600 font-bold animate-pulse'
                              : 'text-[#166534] hover:underline'
                          }`}
                          title="Voice Readout (TTS)"
                        >
                          {speakingId === m.id ? (
                            <>
                              <VolumeX className="w-3 h-3" />
                              <span>{msgPack.stopLabel}</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3 h-3" />
                              <span>{msgPack.listenLabel}</span>
                            </>
                          )}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex gap-3 max-w-[80%] mr-auto">
              <div className="w-9 h-9 rounded-2xl bg-[#166534] text-white flex items-center justify-center shrink-0 shadow-xs">
                <Bot className="w-5 h-5 text-[#86efac]" />
              </div>
              <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 text-xs text-gray-500 rounded-tl-sm flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce [animation-delay:0.2s]" />
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce [animation-delay:0.4s]" />
                <span className="text-[11px] text-gray-400 ml-1">{t('ai.analyzing')}</span>
              </div>
            </div>
          )}
          <div ref={chatBottomRef} />
        </div>

        {/* Voice Recording Banner Indicator */}
        {isRecording && (
          <div className="p-2.5 bg-red-50 text-red-700 text-xs font-bold text-center flex items-center justify-center gap-2 border-t border-red-100 animate-pulse">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping" />
            <span>{t('ai.listening')}</span>
          </div>
        )}

        {/* Input Bar */}
        <div className="p-4 border-t border-gray-100 bg-gray-50/50">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2"
          >
            {/* Voice Input Button */}
            <button
              type="button"
              onClick={toggleVoiceRecording}
              className={`p-3 rounded-2xl transition-all shadow-xs ${
                isRecording
                  ? 'bg-red-600 text-white animate-pulse'
                  : 'bg-white border border-gray-200 text-gray-600 hover:text-[#166534] hover:bg-green-50'
              }`}
              title="Speak Question (Voice Input Placeholder)"
            >
              {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              type="text"
              placeholder={langPack.placeholder}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 px-4 py-3 rounded-2xl border border-gray-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#166534]"
            />

            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="p-3 rounded-2xl bg-[#166534] hover:bg-[#14532d] text-white shadow-sm transition-all disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
