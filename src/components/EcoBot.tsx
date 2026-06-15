import { useState, useRef, useEffect, startTransition } from 'react';
import { ChatMessage, UserProfile } from '../types';
import { Send, Leaf, Sparkles, Volume2, VolumeX, Flame } from 'lucide-react';

interface EcoBotProps {
  profile: UserProfile;
  getIdToken?: () => Promise<string | null>;
}

export default function EcoBot({ profile, getIdToken }: EcoBotProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      sender: 'bot',
      text: `Hello ${profile.name}! I am EcoBot AI. 🌿 I have analyzed your carbon logs. How can I help you reduce your carbon standings today?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to latest chats
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSpeech = (text: string) => {
    if (!voiceActive) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text.replace(/[*#]/g, ''));
      utterance.rate = 1.0;
      window.speechSynthesis.speak(utterance);
    } catch (_) {
      // ignore SpeechSynthesis exceptions
    }
  };

  const handleSendMessage = async (customText?: string) => {
    const textToSend = customText || inputValue;
    if (!textToSend.trim()) return;

    if (!customText) {
      setInputValue('');
    }

    const userMsg: ChatMessage = {
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages(prev => [...prev, userMsg]);
    setIsTyping(true);

    try {
      let token = '';
      if (getIdToken) {
        token = await getIdToken() || '';
      }
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          message: textToSend,
          history: messages.slice(-5), // Send recent context history
        }),
      });

      const data = await response.json();
      
      setIsTyping(false);
      const botMsg: ChatMessage = {
        sender: 'bot',
        text: data.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages(prev => [...prev, botMsg]);
      handleSpeech(data.text);
    } catch (err) {
      setIsTyping(false);
      const errorMsg: ChatMessage = {
        sender: 'bot',
        text: 'I am experiencing mild connection congestion. Try these steps: Unplug standby devices & bicycle local routes!',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages(prev => [...prev, errorMsg]);
    }
  };

  const starterQuestions = [
    { title: '💡 Electricity Saving', query: 'How can I reduce my electricity bill sustainably?' },
    { title: '🚲 Green Travel', query: 'Suggest eco-friendly travel methods.' },
    { title: '🥗 Food Footprints', query: 'What food creates less carbon emission?' },
    { title: '🌿 7-Day Challenge', query: 'Create a 7-day eco challenge for me.' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8" id="ecobot-chat-panel">
      
      {/* Sidebar helpful recommendations */}
      <div className="lg:col-span-1 space-y-4">
        <div className="bg-white p-6 rounded-[32px] border border-artistic-border shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-artistic-green hover:animate-spin" />
            <h3 className="text-sm font-extrabold uppercase tracking-widest text-artistic-darkgreen font-serif">Eco Assistant</h3>
          </div>
          <p className="text-xs text-artistic-muted leading-relaxed font-semibold">
            EcoBot AI is loaded with scientific climate metrics corresponding to your footprint calculation. Ask specific questions or choose standard query templates.
          </p>

          <div className="pt-3 border-t border-artistic-border/40 space-y-3">
            <span className="text-[10px] uppercase font-bold text-artistic-muted tracking-widest">Assistant Status</span>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-artistic-green flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-artistic-green inline-block animate-ping" />
                Gemini Active State
              </span>
              <button
                onClick={() => {
                  setVoiceActive(!voiceActive);
                  if (!voiceActive) {
                    handleSpeech('Voice response activated!');
                  } else {
                    window.speechSynthesis.cancel();
                  }
                }}
                className={`p-2 rounded-full border transition-all cursor-pointer ${
                  voiceActive 
                    ? 'bg-amber-50 border-amber-200 text-amber-600' 
                    : 'bg-artistic-cardbg border-artistic-border text-artistic-muted hover:bg-white'
                }`}
                title="Toggle Text-To-Speech Voice"
              >
                {voiceActive ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Starter Prompts Box */}
        <div className="bg-white p-6 rounded-[32px] border border-artistic-border shadow-sm space-y-3">
          <h4 className="text-xs font-extrabold text-artistic-darkgreen uppercase tracking-widest font-serif">Quick Suggestions</h4>
          <div className="space-y-2">
            {starterQuestions.map((item, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(item.query)}
                className="w-full text-left p-3 bg-artistic-cardbg hover:bg-white hover:text-artistic-green border border-artistic-border hover:border-artistic-green rounded-xl text-[11px] font-bold text-artistic-muted transition-all flex items-center gap-2 cursor-pointer"
              >
                <span>🌱</span>
                <span>{item.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Primary chat window container */}
      <div className="lg:col-span-3 bg-white rounded-[32px] border border-artistic-border shadow-sm h-[580px] flex flex-col justify-between overflow-hidden">
        
        {/* Header bar */}
        <div className="bg-artistic-cardbg border-b border-artistic-border px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-artistic-green rounded-full flex items-center justify-center text-white">
              <Leaf className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-black text-artistic-darkgreen font-serif">EcoBot AI</p>
              <span className="text-[10px] text-artistic-green font-bold tracking-widest uppercase">Climate Specialist</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] bg-white border border-artistic-border text-artistic-green font-extrabold px-3 py-1 rounded-full flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 text-orange-600 fill-orange-600 animate-bounce" />
              Memory Coupled
            </span>
          </div>
        </div>

        {/* Messages space */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} transition-all`}
            >
              <div
                className={`max-w-[78%] rounded-[20px] p-4 text-xs leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-artistic-green text-white rounded-tr-none'
                    : 'bg-artistic-cardbg text-artistic-text border border-artistic-border rounded-tl-none'
                }`}
              >
                <div className={`font-semibold text-[9px] mb-1 opacity-75 uppercase tracking-wider ${msg.sender === 'user' ? 'text-white' : 'text-artistic-muted'}`}>
                  {msg.sender === 'user' ? 'You' : 'EcoBot AI'} • {msg.timestamp}
                </div>
                <div className="prose prose-xs whitespace-pre-wrap font-medium">
                  {msg.text}
                </div>
                {msg.sender === 'bot' && voiceActive && (
                  <button
                    onClick={() => handleSpeech(msg.text)}
                    className="mt-2 text-[10px] font-black tracking-widest text-artistic-green border border-artistic-border bg-white px-2 py-0.5 rounded-full uppercase hover:bg-artistic-green hover:text-white transition-all cursor-pointer"
                  >
                    🔊 Hear again
                  </button>
                )}
              </div>
            </div>
          ))}

          {/* Typing indicators */}
          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-artistic-cardbg border border-artistic-border rounded-2xl rounded-tl-none p-3 max-w-[200px]">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-artistic-green rounded-full animate-bounce" />
                  <span className="w-1.5 h-1.5 bg-artistic-green rounded-full animate-bounce [animation-delay:0.2s]" />
                  <span className="w-1.5 h-1.5 bg-artistic-green rounded-full animate-bounce [animation-delay:0.4s]" />
                  <span className="text-[10px] text-artistic-muted font-extrabold ml-1 uppercase">EcoBot typing...</span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Interface input tray */}
        <div className="p-4 border-t border-artistic-border bg-artistic-cardbg/50 flex gap-3">
          <input
            type="text"
            placeholder="Type your climate footprint question here (e.g. Can paper be composted?)..."
            value={inputValue}
            onChange={(e) => startTransition(() => setInputValue(e.target.value))}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            className="flex-1 bg-white border border-artistic-border focus:border-artistic-green rounded-full px-5 py-3 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-artistic-green text-artistic-text placeholder-artistic-text/40"
          />
          <button
            onClick={() => handleSendMessage()}
            disabled={!inputValue.trim()}
            className="w-12 h-12 bg-artistic-green hover:bg-artistic-darkgreen disabled:opacity-50 text-white rounded-full transition-all flex items-center justify-center cursor-pointer shrink-0"
          >
            <Send className="h-4.5 w-4.5" />
          </button>
        </div>

      </div>
    </div>
  );
}
