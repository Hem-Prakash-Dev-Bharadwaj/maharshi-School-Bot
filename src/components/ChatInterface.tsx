"use client";

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Mic, MicOff, Paperclip, MoreVertical } from 'lucide-react';
import { useStore } from '@/store/useStore';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface Message {
  id: string;
  role: string;
  content: string;
  time: string;
  isStreaming?: boolean;
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', role: 'assistant', content: 'Hello! I am the MS School AI Assistant. How can I help you today? \n(आपको किस भाषा में जानकारी चाहिए? Hindi, English, Hinglish, या Gujarati?)', time: '10:00 AM' }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  
  const setIsSpeaking = useStore((state) => state.setIsSpeaking);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = false;
        recognitionRef.current.interimResults = false;
        recognitionRef.current.lang = 'en-IN';

        recognitionRef.current.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          setInputValue(transcript);
          setTimeout(() => {
             handleSendVoice(transcript);
          }, 500);
        };

        recognitionRef.current.onerror = (event: any) => {
          if (event.error !== 'no-speech') {
              console.error("Speech recognition error", event.error);
          }
          setIsListening(false);
        };

        recognitionRef.current.onend = () => {
          setIsListening(false);
        };
      }
    }

    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakText = (text: string) => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const cleanText = text.replace(/[*#_]/g, ''); 
      const utterance = new SpeechSynthesisUtterance(cleanText);
      
      const playWithVoice = () => {
        const voices = window.speechSynthesis.getVoices();
        
        const getFemaleVoice = (langPrefix: string) => {
            return voices.find(v => v.lang.startsWith(langPrefix) && (v.name.includes('Kalpana') || v.name.includes('Female') || v.name.includes('Google') || v.name.includes('Zira'))) 
                || voices.find(v => v.lang.startsWith(langPrefix) && !v.name.includes('Hemant') && !v.name.includes('Male'))
                || voices.find(v => v.lang.startsWith(langPrefix));
        };

        utterance.lang = 'hi-IN';
        const preferredVoice = getFemaleVoice('hi') || getFemaleVoice('en-IN') || voices[0];
        
        if (preferredVoice) utterance.voice = preferredVoice;
        
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = (e: any) => {
            setIsSpeaking(false);
        };
        
        window.speechSynthesis.speak(utterance);
      };

      if (window.speechSynthesis.getVoices().length === 0) {
        window.speechSynthesis.onvoiceschanged = () => {
          playWithVoice();
          window.speechSynthesis.onvoiceschanged = null;
        };
      } else {
        playWithVoice();
      }
    }
  };

  const toggleListen = () => {
    if (isListening) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          console.error("Error stopping recognition:", e);
        }
      }
      setIsListening(false);
    } else {
      setIsListening(true);
      if (typeof window !== 'undefined' && window.speechSynthesis) {
         window.speechSynthesis.cancel();
      }
      setIsSpeaking(false);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch (e) {
          console.error("Error starting recognition:", e);
          setIsListening(false);
        }
      } else {
        setIsListening(false);
      }
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSendVoice = async (text: string) => {
    if (!text.trim()) return;
    
    const userMsg = { id: Date.now().toString(), role: 'user', content: text, time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) };
    setMessages(prev => [...prev, userMsg]);
    setIsTyping(true);
    setInputValue('');
    
    if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel(); 
    }
    setIsSpeaking(false);
    
    try {
      const historyToSend = messages.slice(-10).map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: text, history: historyToSend })
      });
      
      if (!response.ok) {
         let errMsg = 'API Error';
         try {
           const errData = await response.json();
           errMsg = errData.error || errMsg;
         } catch(e) {}
         throw new Error(errMsg);
      }
      if (!response.body) throw new Error('No body');
      
      setIsTyping(false);
      
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let assistantMsg = '';
      let isFirstChunk = true;
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
            setMessages(prev => {
              const updated = [...prev];
              if (updated.length > 0 && updated[updated.length - 1].role === 'assistant') {
                const finalMsg = updated[updated.length - 1];
                finalMsg.isStreaming = false;
                finalMsg.content = finalMsg.content.replace("[UNANSWERED]", "");
                speakText(finalMsg.content);
              }
              return updated;
            });
            break;
        }
        
        const chunk = decoder.decode(value, { stream: true });
        assistantMsg += chunk;
        
        setMessages(prev => {
          if (isFirstChunk) {
            isFirstChunk = false;
            return [...prev, {
              id: Date.now().toString(),
              role: 'assistant',
              content: assistantMsg.replace("[UNANSWERED]", ""),
              time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
              isStreaming: true
            }];
          } else {
             const updated = [...prev];
             const lastMsg = updated[updated.length - 1];
             if (lastMsg.role === 'assistant' && lastMsg.isStreaming) {
                updated[updated.length - 1] = {
                  ...lastMsg,
                  content: assistantMsg.replace("[UNANSWERED]", "")
                };
             }
             return updated;
          }
        });
      }
    } catch (error: any) {
      console.error(error);
      setIsTyping(false);
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'assistant', content: `Sorry, I encountered an error connecting to the server. Details: ${error.message}`, time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) }]);
    }
  };

  const handleSend = () => {
    handleSendVoice(inputValue);
  };

  return (
    <div className="flex flex-col h-full bg-white/50 dark:bg-black/40 backdrop-blur-md rounded-3xl">
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-white/10">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-gradient-premium flex items-center justify-center text-white font-bold shadow-lg ring-2 ring-white/20 overflow-hidden">
            <img src="/logo.jpg" alt="MS School" className="w-full h-full object-cover bg-white" />
          </div>
          <div>
            <h2 className="font-semibold text-gray-800 dark:text-white">MS Assistant</h2>
            <p className="text-xs text-green-500 flex items-center font-medium">
              <span className="w-2 h-2 rounded-full bg-green-500 mr-1.5 animate-pulse"></span> Online
            </p>
          </div>
        </div>
        <button className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition">
          <MoreVertical size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
        <AnimatePresence>
          {messages.map((msg: any) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[85%] md:max-w-[75%] rounded-2xl p-4 shadow-sm ${msg.role === 'user' ? 'bg-gradient-premium text-white rounded-tr-sm' : 'glass rounded-tl-sm'}`}>
                <div className="text-sm md:text-base leading-relaxed">
                  {msg.role === 'user' ? (
                    <p>{msg.content}</p>
                  ) : (
                    <ReactMarkdown 
                      remarkPlugins={[remarkGfm]}
                      components={{
                        p: ({node, ...props}) => <p className="mb-2 last:mb-0" {...props} />,
                        ul: ({node, ...props}) => <ul className="list-disc pl-5 mb-2 space-y-1" {...props} />,
                        ol: ({node, ...props}) => <ol className="list-decimal pl-5 mb-2 space-y-1" {...props} />,
                        li: ({node, ...props}) => <li className="leading-snug" {...props} />,
                        strong: ({node, ...props}) => <strong className="font-bold text-gray-900 dark:text-white" {...props} />
                      }}
                    >
                      {msg.content}
                    </ReactMarkdown>
                  )}
                </div>
                <p className={`text-[10px] mt-2 text-right ${msg.role === 'user' ? 'text-blue-100' : 'text-gray-500 dark:text-gray-400'}`}>{msg.time}</p>
              </div>
            </motion.div>
          ))}
          {isTyping && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex justify-start"
            >
              <div className="glass rounded-2xl rounded-tl-sm p-4 flex items-center space-x-2 w-20 justify-center">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 md:p-6 border-t border-gray-200 dark:border-white/10 bg-white/30 dark:bg-black/20 rounded-b-3xl">
        <div className="flex items-center space-x-2 bg-white dark:bg-slate-800 rounded-full p-1.5 shadow-sm border border-gray-200 dark:border-slate-700 relative">
          <button className="p-2.5 text-gray-400 hover:text-blue-500 transition rounded-full hover:bg-blue-50 dark:hover:bg-slate-700">
            <Paperclip size={20} />
          </button>
          
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder={isListening ? "Listening..." : "Ask about MS School..."}
            className={`flex-1 bg-transparent border-none outline-none text-sm md:text-base px-2 text-gray-800 dark:text-gray-100 placeholder-gray-400 ${isListening ? 'animate-pulse text-blue-500' : ''}`}
          />
          
          <button 
            onClick={toggleListen}
            title="Click to speak"
            className={`p-2.5 transition rounded-full ${
              isListening 
                ? 'text-green-600 bg-green-100 dark:bg-green-500/30 shadow-[0_0_15px_rgba(34,197,94,0.4)]' 
                : 'text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-slate-700'
            }`}
          >
            {isListening ? <Mic size={20} className="animate-pulse" /> : <Mic size={20} />}
          </button>
          
          <button 
            onClick={handleSend}
            disabled={!inputValue.trim()}
            className={`p-3 rounded-full flex items-center justify-center transition-all duration-300 ${
              inputValue.trim() 
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30 hover:bg-blue-700 hover:scale-105' 
                : 'bg-gray-100 text-gray-400 dark:bg-slate-700 dark:text-gray-500'
            }`}
          >
            <Send size={18} className={inputValue.trim() ? 'ml-0.5' : ''} />
          </button>
        </div>
      </div>
    </div>
  );
}
