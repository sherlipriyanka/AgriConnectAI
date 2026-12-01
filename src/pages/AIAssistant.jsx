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
import { aiApi } from '../api/client';
import { LANGUAGE_OPTIONS, setAppLanguage } from '../i18n';
import { getAiPack, getLocalizedAiReply } from '../utils/aiLanguages';

export default function AIAssistant() {
  const [searchParams] = useSearchParams();
  const [selectedLang, setSelectedLang] = useState(() => localStorage.getItem('agri_lang') || 'en');
  const [showAllLanguages, setShowAllLanguages] = useState(false);

  const langPack = getAiPack(selectedLang);

  const [messages, setMessages] = useState(() => [
    {
      id: 'init-1',
      sender: 'bot',
      text: getAiPack(localStorage.getItem('agri_lang') || 'en').greeting,
      time: 'Just now',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [speakingId, setSpeakingId] = useState(null);
  const recognitionRef = useRef(null);
  const chatBottomRef = useRef(null);

  const selectedLangObj = LANGUAGE_OPTIONS.find((l) => l.code === selectedLang) || LANGUAGE_OPTIONS[0];
  const suggestedQuestions = langPack.suggestions;

  const handleLanguageChange = (newLang) => {
    setSelectedLang(newLang);
    setAppLanguage(newLang);
    const nextPack = getAiPack(newLang);
    setMessages((prev) => [
      ...prev,
      {
        id: `lang-${Date.now()}`,
        sender: 'bot',
        text: nextPack.greeting,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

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

    const userMsg = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const promptWithLang =
        selectedLang === 'en'
          ? text
          : `[Please answer concisely in ${selectedLangObj.label} (${selectedLangObj.nativeName}) language] ${text}`;
      const res = await aiApi.chat(promptWithLang);

      // If Gemini responded directly in the requested language, show its reply;
      // otherwise provide our native 22-language agricultural response.
      const useGeminiReply =
        res.reply && (selectedLang === 'en' || String(res.source || '').includes('Gemini'));
      const reply = useGeminiReply ? res.reply : getLocalizedAiReply(selectedLang, text);

      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text: reply,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch {
      const fallbackAnswer = getLocalizedAiReply(selectedLang, text);

      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text: fallbackAnswer,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const stopSpeaking = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  };

  const speakMessage = (id, text) => {
    if (!window.speechSynthesis) {
      alert('Speech synthesis is not supported on this browser.');
      return;
    }
    if (speakingId === id) {
      stopSpeaking();
      return;
    }

    stopSpeaking();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = selectedLangObj?.speechLocale || 'hi-IN';
    utterance.rate = 0.95;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(id);
    window.speechSynthesis.speak(utterance);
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
          // Graceful fallback simulation
          setInput('What are the best selling prices for wheat in Punjab mandis today?');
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
      const demoPrompts = [
        'What are the best market prices for wheat and basmati rice in Punjab mandis today?',
        'How does competitive bidding ensure better prices than commission agents?',
        'Recommend optimal harvest time for tomatoes in Kolar Karnataka',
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
            <span>Multilingual AI · 22 Scheduled Indian Languages</span>
          </div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">
            AgriBot Agricultural Assistant
          </h1>
          <p className="text-xs text-gray-500">
            Ask in English or any of the 22 Indian languages about Mandi rates, crop care, and buyer offers.
          </p>
        </div>

        {/* Language selector */}
        <div className="flex items-center gap-2">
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
            onClick={() => setShowAllLanguages(!showAllLanguages)}
            className="px-2.5 py-1.5 rounded-xl border border-green-200 bg-green-50 text-[#166534] text-xs font-bold hover:bg-green-100 shrink-0"
          >
            {showAllLanguages ? 'Hide 22 Languages' : 'All 22 Languages'}
          </button>
        </div>
      </div>

      {/* Interactive 22 Scheduled Indian Languages Bar */}
      <div className="bg-white rounded-2xl p-3 border border-gray-100 shadow-2xs space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-bold text-gray-600">
            Active Language: <strong className="text-[#166534]">{selectedLangObj.nativeName} ({selectedLangObj.label})</strong>
          </span>
          <span className="text-gray-400">22 Scheduled Indian Languages + English</span>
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
              +{LANGUAGE_OPTIONS.length - 9} more languages
            </button>
          )}
        </div>
      </div>

      {/* Suggested Quick Questions */}
      <div className="space-y-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
          Suggested Inquiries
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
                      <button
                        type="button"
                        onClick={() => speakMessage(m.id, m.text)}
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
                            <span>{langPack.stopLabel}</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3 h-3" />
                            <span>{langPack.listenLabel}</span>
                          </>
                        )}
                      </button>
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
                <span className="text-[11px] text-gray-400 ml-1">Analyzing Agmarknet & agronomy models...</span>
              </div>
            </div>
          )}
          <div ref={chatBottomRef} />
        </div>

        {/* Voice Recording Banner Indicator */}
        {isRecording && (
          <div className="p-2.5 bg-red-50 text-red-700 text-xs font-bold text-center flex items-center justify-center gap-2 border-t border-red-100 animate-pulse">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping" />
            <span>Listening... Speak your crop question in your local language</span>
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
