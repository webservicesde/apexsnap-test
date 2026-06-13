import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Bot, Sparkles, Calculator, HelpCircle } from 'lucide-react';
import { formatCurrency } from '../../lib/utils';

interface Message {
  sender: 'user' | 'bot';
  text: string;
}

export default function AIChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [activePane, setActivePane] = useState<'chat' | 'estimator'>('chat');
  const [messages, setMessages] = useState<Message[]>([
    { sender: 'bot', text: 'Hello! I am your Apex AI Event Planner. Ask me anything about our luxury photo packages, event options, or pricing structures.' }
  ]);
  const [inputVal, setInputVal] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Quote Estimator States
  const [estPackage, setEstPackage] = useState<'digital-booth' | 'premium-booth' | '360-booth'>('premium-booth');
  const [estHours, setEstHours] = useState(3);
  const [estBackdrop, setEstBackdrop] = useState(false);
  const [estHolo, setEstHolo] = useState(false);
  const [estGuestCount, setEstGuestCount] = useState(150);

  // Scroll Chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    // Append User Message
    const userMsg: Message = { sender: 'user', text: textToSend };
    setMessages(prev => [...prev, userMsg]);
    setInputVal('');
    setIsTyping(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: textToSend })
      });
      const data = await res.json();
      
      setMessages(prev => [...prev, { sender: 'bot', text: data.reply }]);
    } catch (err) {
      console.error("Error communicating with AI endpoint:", err);
      setMessages(prev => [...prev, { sender: 'bot', text: "I apologize, but my core system is currently offline. Please review our packages page." }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSendMessage(inputVal);
    }
  };

  // Live Price Calculator logic
  const getEstimatedTotal = () => {
    let base = 599; // premium-booth / 360-booth
    let hourlyRate = 75;
    
    if (estPackage === 'digital-booth') {
      base = 299;
      hourlyRate = 50;
    }

    // Default package covers 3 hours, calculate extra hours
    const extraHours = Math.max(0, estHours - 3);
    let total = base + (extraHours * hourlyRate);

    if (estBackdrop) total += 50;
    if (estHolo) total += 25;

    return total;
  };

  const handleRequestBookingFromEstimate = () => {
    window.location.href = `/booking?package=${estPackage}`;
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      
      {/* Floating Chat Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="w-14 h-14 rounded-full bg-primary hover:bg-primary-hover text-white flex items-center justify-center shadow-[0_0_30px_rgba(0,82,255,0.5)] cursor-pointer transition-transform hover:scale-105 active:scale-95 duration-300 relative group"
          aria-label="Open AI Assistant"
        >
          <MessageSquare className="w-6 h-6" />
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-accent rounded-full border border-black animate-pulse"></span>
        </button>
      )}

      {/* Chat Dialog Drawer */}
      {isOpen && (
        <div className="w-[360px] sm:w-[400px] h-[550px] glass-card rounded-3xl border-border-glass shadow-2xl flex flex-col overflow-hidden relative">
          
          {/* Header panel */}
          <div className="bg-zinc-950/80 px-6 py-4 border-b border-border-glass flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-primary/20 flex items-center justify-center text-primary border border-primary/25">
                <Sparkles className="w-4 h-4 animate-pulse" />
              </div>
              <div>
                <h4 className="text-white font-black text-sm tracking-tight leading-none mb-1 flex items-center gap-1.5">
                  APEX AI ASSISTANT
                </h4>
                <span className="text-[9px] text-primary uppercase font-black tracking-wider">Online Planner</span>
              </div>
            </div>
            <button 
              onClick={() => setIsOpen(false)}
              className="p-1 text-zinc-500 hover:text-white rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Dual tab switcher */}
          <div className="flex bg-zinc-950/40 border-b border-border-glass">
            <button
              onClick={() => setActivePane('chat')}
              className={`flex-1 py-3 text-center text-[10px] font-bold uppercase tracking-wider border-b-2 cursor-pointer transition-colors ${activePane === 'chat' ? 'border-primary text-white bg-primary/5' : 'border-transparent text-zinc-500 hover:text-white'}`}
            >
              <HelpCircle className="w-3.5 h-3.5 inline mr-1.5" /> Ask a Question
            </button>
            <button
              onClick={() => setActivePane('estimator')}
              className={`flex-1 py-3 text-center text-[10px] font-bold uppercase tracking-wider border-b-2 cursor-pointer transition-colors ${activePane === 'estimator' ? 'border-primary text-white bg-primary/5' : 'border-transparent text-zinc-500 hover:text-white'}`}
            >
              <Calculator className="w-3.5 h-3.5 inline mr-1.5" /> Quote Assistant
            </button>
          </div>

          {/* ACTIVE PANEL 1: FAQ CHATBOT */}
          {activePane === 'chat' && (
            <>
              {/* Messages viewport */}
              <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
                {messages.map((msg, idx) => (
                  <div 
                    key={idx} 
                    className={`flex items-start gap-2.5 max-w-[85%] ${msg.sender === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
                  >
                    {msg.sender === 'bot' && (
                      <div className="w-6 h-6 rounded bg-primary/20 flex items-center justify-center text-primary border border-primary/30 shrink-0 mt-0.5">
                        <Bot className="w-3.5 h-3.5" />
                      </div>
                    )}
                    <div className={`p-3 rounded-2xl text-xs leading-relaxed ${msg.sender === 'user' ? 'bg-primary text-white rounded-tr-none' : 'bg-zinc-900 border border-zinc-800 text-zinc-200 rounded-tl-none'}`}>
                      {msg.text}
                    </div>
                  </div>
                ))}

                {isTyping && (
                  <div className="flex items-start gap-2.5 max-w-[85%]">
                    <div className="w-6 h-6 rounded bg-primary/20 flex items-center justify-center text-primary border border-primary/30 shrink-0 mt-0.5">
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                    <div className="p-3 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-400 text-xs rounded-tl-none flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce"></span>
                      <span className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                      <span className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Chat Prompts chips */}
              <div className="px-4 py-2 border-t border-border-glass bg-zinc-950/20 flex gap-2 overflow-x-auto shrink-0 pb-3">
                {[
                  'What are your rates?',
                  'How does the AI Card work?',
                  'Package for weddings?'
                ].map((chip) => (
                  <button
                    key={chip}
                    onClick={() => handleSendMessage(chip)}
                    className="shrink-0 px-3 py-1.5 rounded-lg border border-zinc-800 hover:border-zinc-700 bg-zinc-950/50 text-[10px] text-zinc-400 hover:text-white cursor-pointer transition-colors"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {/* Message Input box */}
              <div className="p-4 border-t border-border-glass bg-zinc-950/80 flex gap-2 shrink-0">
                <input
                  type="text"
                  value={inputVal}
                  onChange={e => setInputVal(e.target.value)}
                  onKeyDown={handleKeyPress}
                  placeholder="Ask a question..."
                  className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-primary transition-colors"
                />
                <button
                  onClick={() => handleSendMessage(inputVal)}
                  className="p-2.5 bg-primary hover:bg-primary-hover text-white rounded-xl cursor-pointer transition-colors"
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </>
          )}

          {/* ACTIVE PANEL 2: INTERACTIVE QUOTE ESTIMATOR */}
          {activePane === 'estimator' && (
            <div className="flex-1 flex flex-col justify-between overflow-y-auto p-6">
              
              <div className="flex flex-col gap-4">
                {/* Select Package */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[9px] uppercase tracking-wider font-bold text-zinc-500">Event Activation</label>
                  <select 
                    value={estPackage} 
                    onChange={e => setEstPackage(e.target.value as any)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
                  >
                    <option value="digital-booth">Digital Booth ($299)</option>
                    <option value="premium-booth">Premium DSLR Booth ($599)</option>
                    <option value="360-booth">360 Video Booth ($599)</option>
                  </select>
                </div>

                {/* Estimate hours slider */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-[9px] uppercase tracking-wider font-bold text-zinc-500">
                    <span>Duration</span>
                    <span className="text-white">{estHours} Hours</span>
                  </div>
                  <input 
                    type="range" 
                    min={3} 
                    max={12} 
                    value={estHours} 
                    onChange={e => setEstHours(Number(e.target.value))}
                    className="w-full accent-primary h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
                  />
                  <span className="text-[8px] text-zinc-500 uppercase tracking-widest">(Standard packages include 3 hours)</span>
                </div>

                {/* Upgrade checkboxes */}
                <div className="flex flex-col gap-2.5 mt-1">
                  <label className="text-[9px] uppercase tracking-wider font-bold text-zinc-500">Upgrades & Options</label>
                  
                  <label className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-800 bg-zinc-900/40 text-xs text-zinc-300 cursor-pointer">
                    <span className="flex items-center gap-2">
                      <input 
                        type="checkbox" 
                        checked={estBackdrop} 
                        onChange={e => setEstBackdrop(e.target.checked)}
                        className="accent-primary"
                      />
                      Custom fabric Backdrop
                    </span>
                    <span className="text-primary font-bold">+$50</span>
                  </label>

                  <label className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-800 bg-zinc-900/40 text-xs text-zinc-300 cursor-pointer">
                    <span className="flex items-center gap-2">
                      <input 
                        type="checkbox" 
                        checked={estHolo} 
                        onChange={e => setEstHolo(e.target.checked)}
                        className="accent-primary"
                      />
                      Props Package Upgrade
                    </span>
                    <span className="text-primary font-bold">+$25</span>
                  </label>
                </div>
              </div>

              {/* Estimate calculation output */}
              <div className="border-t border-border-glass pt-6 mt-6">
                <div className="glass-card rounded-xl p-4 border-primary/20 bg-primary/5 flex items-center justify-between mb-4">
                  <div>
                    <h5 className="text-[9px] uppercase tracking-wider font-bold text-zinc-500 leading-none mb-1">Estimated Total</h5>
                    <p className="text-xl font-black text-white text-glow-blue leading-none">{formatCurrency(getEstimatedTotal())}</p>
                  </div>
                  <span className="text-[9px] px-2.5 py-1 bg-primary/20 border border-primary/30 rounded font-black text-primary uppercase tracking-wider">
                    Instant Quote
                  </span>
                </div>

                <button
                  onClick={handleRequestBookingFromEstimate}
                  className="w-full bg-primary hover:bg-primary-hover text-white text-xs font-bold uppercase tracking-wider py-3.5 rounded-xl transition-all duration-300 shadow-[0_0_20px_rgba(0,82,255,0.3)] cursor-pointer"
                >
                  Book Estimate In Real-Time
                </button>
              </div>

            </div>
          )}

        </div>
      )}

    </div>
  );
}
