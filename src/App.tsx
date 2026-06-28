/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import {
  Wrench,
  AlertTriangle,
  Volume2,
  VolumeX,
  Camera,
  Mic,
  Play,
  Square,
  Upload,
  Send,
  RefreshCw,
  FileText,
  User,
  Cpu,
  CheckCircle2,
  ChevronRight,
  Shield,
  Loader2,
  Trash2,
  Eye,
  Info,
  Layers,
  Sparkles,
} from "lucide-react";
import { MACHINERY_MANUALS, MachineManual, ErrorCodeInfo } from "./data/manuals";

interface ChatMessage {
  role: "user" | "model";
  text: string;
  mediaUrl?: string;
  mediaType?: string;
}

export default function App() {
  // Application State
  const [manuals, setManuals] = useState<MachineManual[]>(MACHINERY_MANUALS);
  const [selectedMachine, setSelectedMachine] = useState<MachineManual>(MACHINERY_MANUALS[0]);
  const [activeTab, setActiveTab] = useState<"diagnose" | "manual">("diagnose");

  // Initial Form Submission State (The Recright Model)
  const [description, setDescription] = useState("");
  const [errorCodeInput, setErrorCodeInput] = useState("");
  const [selectedErrorCode, setSelectedErrorCode] = useState("");
  const [attachedMedia, setAttachedMedia] = useState<{
    data: string; // Base64
    mimeType: string;
    previewUrl: string;
    fileName: string;
  } | null>(null);

  // Active Diagnosis & Chat State
  const [isInitiating, setIsInitiating] = useState(false);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [backendHistory, setBackendHistory] = useState<any[]>([]); // To send back/forth with API
  const [isChatting, setIsChatting] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [newChatMedia, setNewChatMedia] = useState<{
    data: string;
    mimeType: string;
    previewUrl: string;
  } | null>(null);

  // Audio Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordIntervalRef = useRef<any>(null);

  // TTS Speech State
  const [isSpeaking, setIsSpeaking] = useState<number | null>(null); // Index of chat message being read
  const [isTtsLoading, setIsTtsLoading] = useState(false);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Speech to Text & Auto-Playback States
  const [isListeningDescription, setIsListeningDescription] = useState(false);
  const [isListeningChat, setIsListeningChat] = useState(false);
  const [autoPlayTts, setAutoPlayTts] = useState(true);

  // File drag & drop
  const [dragActive, setDragActive] = useState(false);

  // Auto-scroll chat
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatHistory]);

  // Web Speech API - Swedish Speech to Text dictation
  const startSpeechToText = (target: "description" | "chat") => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Denna webbläsare stöder tyvärr inte inbyggd röst-till-text. Prova gärna i Google Chrome eller Safari.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "sv-SE";
    recognition.continuous = false;
    recognition.interimResults = false;

    if (target === "description") {
      setIsListeningDescription(true);
    } else {
      setIsListeningChat(true);
    }

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      if (target === "description") {
        setDescription((prev) => (prev ? prev + " " + transcript : transcript));
      } else {
        setChatInput((prev) => (prev ? prev + " " + transcript : transcript));
      }
    };

    recognition.onend = () => {
      setIsListeningDescription(false);
      setIsListeningChat(false);
    };

    recognition.onerror = (err: any) => {
      console.error("Speech Recognition error:", err);
      setIsListeningDescription(false);
      setIsListeningChat(false);
    };

    recognition.start();
  };

  // Handle Recording Audio
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/mp3" });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64data = reader.result as string;
          // Extract exact base64 data without prefix
          const base64Content = base64data.split(",")[1];
          setAttachedMedia({
            data: base64Content,
            mimeType: "audio/mp3",
            previewUrl: URL.createObjectURL(audioBlob),
            fileName: `Inspelning_röst_${new Date().toLocaleTimeString()}.mp3`,
          });
        };
        // Stop all tracks to release mic
        stream.getTracks().forEach((track) => track.stop());
      };

      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
      setRecordingSeconds(0);

      recordIntervalRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error("Kunde inte starta röstinspelning:", err);
      alert("Kunde inte starta mikrofonen. Kontrollera dina behörigheter.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop();
      setIsRecording(false);
      if (recordIntervalRef.current) {
        clearInterval(recordIntervalRef.current);
      }
    }
  };

  // Convert File to Base64
  const handleFileChange = (file: File) => {
    if (!file) return;

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onloadend = () => {
      const base64data = reader.result as string;
      const base64Content = base64data.split(",")[1];
      
      setAttachedMedia({
        data: base64Content,
        mimeType: file.type || "application/octet-stream",
        previewUrl: URL.createObjectURL(file),
        fileName: file.name,
      });
    };
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  // Select Error Code preset
  const handleErrorCodeSelect = (code: string) => {
    setSelectedErrorCode(code);
    setErrorCodeInput(code);
  };

  // Initiate troubleshooting case
  const handleInitiateTroubleshoot = async () => {
    if (!description.trim() && !errorCodeInput.trim() && !attachedMedia) {
      alert("Vänligen ange en beskrivning, välj en felkod eller bifoga röst/bild/video.");
      return;
    }

    setIsInitiating(true);

    try {
      const payload = {
        machineId: selectedMachine.id,
        description: description,
        errorCode: errorCodeInput,
        media: attachedMedia
          ? {
              data: attachedMedia.data,
              mimeType: attachedMedia.mimeType,
            }
          : null,
      };

      const response = await fetch("/api/troubleshoot/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error("Kunde inte starta felsökningen på servern.");
      }

      const data = await response.json();

      // Setup initial chat message list from server response
      const initialMsgs: ChatMessage[] = [
        {
          role: "user",
          text: `[SYSTEM] Startat felsökningssession för ${selectedMachine.name}.
Beskrivning: ${description || "Ingen skriven beskrivning."}
Felkod: ${errorCodeInput || "Ingen."}`,
          mediaUrl: attachedMedia?.previewUrl,
          mediaType: attachedMedia?.mimeType,
        },
        {
          role: "model",
          text: data.initialGuidance,
        },
      ];

      setChatHistory(initialMsgs);
      setBackendHistory(data.chatHistory);

      // Auto-read response out loud if enabled
      if (autoPlayTts) {
        playSpeech(data.initialGuidance, 1);
      }
    } catch (err: any) {
      console.error(err);
      alert(`Kunde inte påbörja felsökning: ${err.message || "Okänt fel"}`);
    } finally {
      setIsInitiating(false);
    }
  };

  // Send a continuing chat dialogue message (with optional webcam image / upload)
  const handleSendChatMessage = async () => {
    if (!chatInput.trim() && !newChatMedia) return;

    const userText = chatInput;
    const mediaToAttach = newChatMedia;

    // Clear inputs immediately for fluid UI feel
    setChatInput("");
    setNewChatMedia(null);
    setIsChatting(true);

    // Update frontend state with User message
    const updatedMsgs = [
      ...chatHistory,
      {
        role: "user" as const,
        text: userText,
        mediaUrl: mediaToAttach?.previewUrl,
        mediaType: mediaToAttach?.mimeType,
      },
    ];
    setChatHistory(updatedMsgs);

    try {
      const payload = {
        machineId: selectedMachine.id,
        message: userText,
        history: backendHistory,
        media: mediaToAttach
          ? {
              data: mediaToAttach.data,
              mimeType: mediaToAttach.mimeType,
            }
          : null,
      };

      const response = await fetch("/api/troubleshoot/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error("Problem med anslutningen till AI-tjänsten.");
      }

      const data = await response.json();

      const nextIndex = updatedMsgs.length;
      setChatHistory((prev) => [
        ...prev,
        {
          role: "model",
          text: data.text,
        },
      ]);
      setBackendHistory(data.updatedHistory);

      // Auto-read response out loud if enabled
      if (autoPlayTts) {
        playSpeech(data.text, nextIndex);
      }
    } catch (err: any) {
      console.error(err);
      setChatHistory((prev) => [
        ...prev,
        {
          role: "model",
          text: `❌ Fel: Kunde inte skicka meddelande. Kontrollera din anslutning. (${err.message})`,
        },
      ]);
    } finally {
      setIsChatting(false);
    }
  };

  // Handle Text to Speech playback (using Swedish TTS model via API)
  const playSpeech = async (text: string, messageIndex: number) => {
    // If already playing this message, stop it
    if (isSpeaking === messageIndex) {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
      setIsSpeaking(null);
      return;
    }

    setIsTtsLoading(true);
    setIsSpeaking(messageIndex);

    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      if (!response.ok) {
        throw new Error("Kunde inte hämta ljuduppspelning.");
      }

      const data = await response.json();
      const audioUrl = `data:audio/mp3;base64,${data.audio}`;

      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }

      const audio = new Audio(audioUrl);
      audioPlayerRef.current = audio;

      audio.onended = () => {
        setIsSpeaking(null);
      };

      audio.onerror = () => {
        console.error("Kunde inte spela upp genererad ljudfil.");
        setIsSpeaking(null);
      };

      await audio.play();
    } catch (err) {
      console.error(err);
      alert("Röstuppspelningen misslyckades.");
      setIsSpeaking(null);
    } finally {
      setIsTtsLoading(false);
    }
  };

  // Reset the active diagnosis
  const handleResetDiagnosis = () => {
    if (confirm("Är du säker på att du vill nollställa felsökningen och starta ett nytt ärende?")) {
      setChatHistory([]);
      setBackendHistory([]);
      setDescription("");
      setErrorCodeInput("");
      setSelectedErrorCode("");
      setAttachedMedia(null);
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
      setIsSpeaking(null);
    }
  };

  // Snap a quick photo with standard Web Camera (Client side) for interactive dialogue
  const handleWebcamSnap = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      const video = document.createElement("video");
      video.srcObject = stream;
      await video.play();

      // Wait 1 second to focus camera
      await new Promise((r) => setTimeout(r, 1000));

      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = 480;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg");
        const base64Content = dataUrl.split(",")[1];

        setNewChatMedia({
          data: base64Content,
          mimeType: "image/jpeg",
          previewUrl: dataUrl,
        });
      }

      // Stop camera stream
      stream.getTracks().forEach((track) => track.stop());
    } catch (err) {
      console.error("Kunde inte öppna kameran för snabbfoto:", err);
      alert("Kunde inte starta kameran. Kontrollera dina behörigheter eller använd bifoga-knappen.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500 selection:text-slate-950">
      
      {/* HEADER SECTION: Industrial amber-slate branding */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-50 px-4 py-3 shadow-lg">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500 text-slate-950 rounded-xl font-bold flex items-center justify-center shadow-md shadow-amber-500/10 border border-amber-400">
              <Wrench className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs tracking-wider text-amber-500 font-bold uppercase">MECHANIC CO-PILOT</span>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] bg-slate-800 text-slate-300 font-mono border border-slate-700">v2.1 PRO</span>
              </div>
              <h1 className="text-xl font-extrabold tracking-tight text-white flex items-center gap-2">
                MechRight <span className="text-amber-500">Diagnostics</span>
              </h1>
            </div>
          </div>

          {/* Machinery Selector */}
          <div className="flex items-center gap-3 w-full md:w-auto">
            <span className="text-xs font-mono text-slate-400 whitespace-nowrap">VALT OBJEKT:</span>
            <select
              value={selectedMachine.id}
              onChange={(e) => {
                const found = manuals.find((m) => m.id === e.target.value);
                if (found) {
                  setSelectedMachine(found);
                  // Auto reset or alert if inside a session
                  if (chatHistory.length > 0) {
                    if (confirm(`Vill du byta till ${found.name}? Detta återställer nuvarande felsökning.`)) {
                      setChatHistory([]);
                      setBackendHistory([]);
                      setAttachedMedia(null);
                    }
                  }
                }
              }}
              className="bg-slate-800 border border-slate-700 rounded-lg py-1.5 px-3 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent cursor-pointer font-medium w-full md:w-64 shadow-inner"
            >
              {manuals.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      {/* WORKSPACE CONTAINER */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: Machine Information and Zefort Grounded Manual (4/12 width) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Selected Machine card */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
            <div className="h-32 w-full relative">
              <img
                src={selectedMachine.image}
                alt={selectedMachine.name}
                className="w-full h-full object-cover brightness-75"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent"></div>
              <div className="absolute bottom-3 left-4 right-4">
                <span className="text-[10px] font-mono uppercase bg-amber-500/90 text-slate-950 font-bold px-1.5 py-0.5 rounded border border-amber-400">
                  {selectedMachine.type}
                </span>
                <h3 className="text-lg font-bold text-white mt-1 leading-tight">{selectedMachine.name}</h3>
              </div>
            </div>

            <div className="p-4 space-y-4">
              <p className="text-xs text-slate-400 leading-relaxed font-sans">
                {selectedMachine.description}
              </p>

              <div className="flex gap-2 border-t border-slate-800 pt-3">
                <button
                  onClick={() => setActiveTab("diagnose")}
                  className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all duration-200 flex items-center justify-center gap-1.5 ${
                    activeTab === "diagnose"
                      ? "bg-amber-500 text-slate-950 font-bold"
                      : "bg-slate-800 hover:bg-slate-700 text-slate-300"
                  }`}
                >
                  <Cpu className="w-3.5 h-3.5" /> Felsökare
                </button>
                <button
                  onClick={() => setActiveTab("manual")}
                  className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all duration-200 flex items-center justify-center gap-1.5 ${
                    activeTab === "manual"
                      ? "bg-amber-500 text-slate-950 font-bold"
                      : "bg-slate-800 hover:bg-slate-700 text-slate-300"
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" /> Teknisk manual
                </button>
              </div>
            </div>
          </div>

          {/* Security & Tools Banner - always present to keep safety first */}
          <div className="bg-slate-900/60 border border-amber-500/20 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-amber-500 font-bold text-xs uppercase font-mono">
              <Shield className="w-4 h-4" /> Säkerhetsföreskrifter (Manual)
            </div>
            <ul className="space-y-2 text-xs text-slate-300 font-sans">
              {selectedMachine.safetyInstructions.map((instruction, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="text-amber-500 font-mono select-none">⚠️</span>
                  <span className="leading-relaxed">{instruction}</span>
                </li>
              ))}
            </ul>

            <div className="border-t border-slate-800 my-2 pt-3">
              <div className="text-slate-400 font-mono text-[10px] uppercase mb-1.5">
                REKOMMENDERADE VERKTYG ENLIGT SECURE-SYSTEM:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectedMachine.recommendedTools.map((tool, idx) => (
                  <span
                    key={idx}
                    className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Quick info about Recright and Zefort concepts */}
          <div className="bg-slate-900/30 border border-slate-800/80 rounded-xl p-4 text-xs space-y-2">
            <h4 className="font-mono text-[10px] text-slate-500 uppercase tracking-widest">OM SYSTEMET MECHRIGHT</h4>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400">
              <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                <span className="text-amber-500 font-bold">Recright-modellen</span>
                <p className="mt-0.5 leading-tight">Asynkron multimedia med röst, bild och symtomupptagning.</p>
              </div>
              <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                <span className="text-amber-500 font-bold">Zefort-modellen</span>
                <p className="mt-0.5 leading-tight">Garanterad sluten koppling till gällande teknisk manual.</p>
              </div>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: Troubleshooting workspace (8/12 width) */}
        <div className="lg:col-span-8 flex flex-col min-h-[600px] bg-slate-900 border border-slate-800 rounded-xl shadow-xl overflow-hidden">
          
          {/* TAB 1: DIAGNOSTICS WORKBENCH */}
          {activeTab === "diagnose" && (
            <div className="flex-1 flex flex-col h-full">
              
              {/* No current active session - Show "Initiering" (The Recright Model) */}
              {chatHistory.length === 0 ? (
                <div className="p-6 flex-1 flex flex-col justify-between space-y-6 overflow-y-auto">
                  
                  {/* Title & Introduction */}
                  <div className="space-y-2 border-b border-slate-800 pb-4">
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                      <Cpu className="w-5 h-5 text-amber-500" /> Starta asynkron felsökning
                    </h2>
                    <p className="text-xs text-slate-400">
                      Bifoga video, bild eller ljud där du förklarar symtomen, eller ange felkoder. Vår AI analyserar din inmatning direkt mot gällande tekniska manualer.
                    </p>
                  </div>

                  {/* Manual Presets / Code Quick Picks */}
                  <div className="space-y-2">
                    <label className="block text-xs font-mono uppercase tracking-wider text-slate-400">
                      VÄLJ FELKOD FRÅN MANUALEN (VALFRITT)
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {selectedMachine.errorCodes.map((err) => (
                        <button
                          key={err.code}
                          onClick={() => handleErrorCodeSelect(err.code)}
                          className={`text-left p-2.5 rounded-lg border transition-all text-xs flex flex-col justify-between ${
                            errorCodeInput === err.code
                              ? "bg-amber-500/10 border-amber-500 text-amber-400"
                              : "bg-slate-950/40 border-slate-800 hover:border-slate-700 text-slate-300"
                          }`}
                        >
                          <span className="font-mono font-bold text-amber-500 block text-[11px]">{err.code}</span>
                          <span className="text-slate-400 text-[10px] line-clamp-1 mt-1">{err.description}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Form input: Error code input & Description text */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    
                    <div className="md:col-span-1 space-y-1.5">
                      <label className="block text-xs font-mono uppercase tracking-wider text-slate-400">
                        EGEN FELKOD (OM FINNES)
                      </label>
                      <input
                        type="text"
                        placeholder="t.ex. MID 128 PID 94"
                        value={errorCodeInput}
                        onChange={(e) => setErrorCodeInput(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                      {errorCodeInput && (
                        <button
                          onClick={() => setErrorCodeInput("")}
                          className="text-[10px] text-red-400 hover:underline flex items-center gap-1 font-mono"
                        >
                          <Trash2 className="w-3 h-3" /> rensa felkod
                        </button>
                      )}
                    </div>

                    <div className="md:col-span-2 space-y-1.5">
                      <div className="flex justify-between items-center">
                        <label className="block text-xs font-mono uppercase tracking-wider text-slate-400">
                          BESKRIV SYMTOM / PROBLEM
                        </label>
                        <button
                          type="button"
                          onClick={() => startSpeechToText("description")}
                          className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold border transition duration-150 ${
                            isListeningDescription
                              ? "bg-red-500/20 border-red-500 text-red-400 animate-pulse"
                              : "bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300"
                          }`}
                        >
                          <Mic className={`w-3.5 h-3.5 ${isListeningDescription ? "text-red-400 animate-pulse" : "text-amber-500"}`} />
                          {isListeningDescription ? "Lyssnar (tala)..." : "Tala (Röst-till-text)"}
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        placeholder="Beskriv vad du ser, hör eller misstänker. T.ex: Motorn hackar under start, eller 'Adblue-lampan tändes efter kallstart'."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                    </div>

                  </div>

                  {/* Async upload area (Recright video/audio/photo recording & dropzone) */}
                  <div className="space-y-3">
                    <label className="block text-xs font-mono uppercase tracking-wider text-slate-400 flex justify-between items-center">
                      <span>BIFOGA BILD, LJUD ELLER VIDEO (MOCK / LIVE RECRIGHT-UPPTAGNING)</span>
                      {attachedMedia && (
                        <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20">
                          Bifogad fil klar
                        </span>
                      )}
                    </label>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      
                      {/* Audio voice recording recorder */}
                      <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between h-40">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                            <Mic className="w-4 h-4 text-amber-500" /> Röstförklaring (Recright)
                          </span>
                          {isRecording && (
                            <span className="flex items-center gap-1 text-[11px] text-red-500 animate-pulse font-mono">
                              <span className="w-2 h-2 rounded-full bg-red-500 inline-block"></span>
                              INSPELNING {recordingSeconds}s
                            </span>
                          )}
                        </div>

                        <p className="text-[11px] text-slate-500">
                          Klicka på Starta för att direkt förklara symptomen med din röst. Användbart vid mekaniskt knackljud eller slirande missljud.
                        </p>

                        <div className="flex gap-2">
                          {!isRecording ? (
                            <button
                              onClick={startRecording}
                              className="flex-1 py-2 px-4 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 font-semibold text-xs transition duration-200 flex items-center justify-center gap-2"
                            >
                              <Play className="w-3.5 h-3.5" /> Starta mikrofon
                            </button>
                          ) : (
                            <button
                              onClick={stopRecording}
                              className="flex-1 py-2 px-4 rounded-lg bg-red-600 text-white font-semibold text-xs transition duration-200 flex items-center justify-center gap-2 animate-bounce"
                            >
                              <Square className="w-3.5 h-3.5" /> Stoppa & spara
                            </button>
                          )}
                        </div>
                      </div>

                      {/* File Drag and Drop zone */}
                      <div
                        onDragEnter={handleDrag}
                        onDragOver={handleDrag}
                        onDragLeave={handleDrag}
                        onDrop={handleDrop}
                        className={`border-2 border-dashed rounded-xl p-4 flex flex-col justify-between h-40 transition duration-200 text-center ${
                          dragActive
                            ? "border-amber-500 bg-amber-500/5"
                            : "border-slate-800 bg-slate-950 hover:border-slate-700"
                        }`}
                      >
                        <div className="flex flex-col items-center justify-center pt-2">
                          <Upload className="w-6 h-6 text-slate-400 mb-1" />
                          <p className="text-xs text-slate-300 font-semibold">Släpp fil här eller välj fil</p>
                          <p className="text-[10px] text-slate-500 mt-0.5">Stödjer video, bild och ljudfiler (max 50MB)</p>
                        </div>

                        <label className="block w-full">
                          <input
                            type="file"
                            accept="image/*,video/*,audio/*"
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                handleFileChange(e.target.files[0]);
                              }
                            }}
                            className="hidden"
                          />
                          <span className="w-full py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold cursor-pointer block transition duration-200">
                            Välj från disk
                          </span>
                        </label>
                      </div>

                    </div>

                    {/* Preview of attached file */}
                    {attachedMedia && (
                      <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2 min-w-0">
                          {attachedMedia.mimeType.startsWith("image/") ? (
                            <img
                              src={attachedMedia.previewUrl}
                              alt="Media preview"
                              className="w-12 h-12 object-cover rounded border border-slate-800"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded bg-slate-900 border border-slate-800 flex items-center justify-center text-amber-500 font-bold text-xs">
                              {attachedMedia.mimeType.split("/")[0].toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-xs text-slate-200 font-mono truncate">{attachedMedia.fileName}</p>
                            <p className="text-[10px] text-slate-500">{attachedMedia.mimeType}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {attachedMedia.mimeType.startsWith("audio/") && (
                            <audio src={attachedMedia.previewUrl} controls className="h-6 max-w-40" />
                          )}
                          <button
                            onClick={() => setAttachedMedia(null)}
                            className="p-1.5 rounded-lg bg-red-950/40 hover:bg-red-900 text-red-400 border border-red-900/30 transition duration-150"
                            title="Ta bort fil"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}

                  </div>

                  {/* START ACTION BUTTON */}
                  <div className="pt-4 border-t border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400 font-sans">
                        Föredrar du röstsvar vid diagnos?
                      </span>
                      <label className="flex items-center gap-1.5 cursor-pointer bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800 select-none">
                        <input
                          type="checkbox"
                          checked={autoPlayTts}
                          onChange={(e) => setAutoPlayTts(e.target.checked)}
                          className="w-3.5 h-3.5 accent-amber-500 cursor-pointer rounded bg-slate-900 border-slate-700"
                        />
                        <span className="text-[10px] font-mono text-slate-300 flex items-center gap-1">
                          <Volume2 className="w-3 h-3 text-amber-500" /> Auto-uppläsning
                        </span>
                      </label>
                    </div>

                    <button
                      onClick={handleInitiateTroubleshoot}
                      disabled={isInitiating}
                      className="w-full py-3 px-6 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-sm shadow-lg shadow-amber-500/10 hover:shadow-amber-500/20 transition duration-300 flex items-center justify-center gap-2.5 disabled:opacity-50"
                    >
                      {isInitiating ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                          Analyserar manualer & genererar instruktioner...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4.5 h-4.5 text-slate-950" />
                          PÅBÖRJA EXPERTFELSÖKNING
                        </>
                      )}
                    </button>
                    <div className="text-center mt-2">
                      <span className="text-[10px] font-mono text-slate-500">
                        AI stängd manualförankring (Zefort-modellen) säkerställer helt faktabaserade svar.
                      </span>
                    </div>
                  </div>

                </div>
              ) : (
                
                /* Troubleshooting Interactive Conversation Session */
                <div className="flex-1 flex flex-col h-full overflow-hidden">
                  
                  {/* Active diagnosis bar */}
                  <div className="bg-slate-900 px-4 py-3 border-b border-slate-800 flex justify-between items-center">
                    <div className="flex items-center gap-2.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
                      <div>
                        <p className="text-xs font-bold text-white leading-none">AKTIV SESSION</p>
                        <p className="text-[10px] font-mono text-slate-400 mt-0.5">{selectedMachine.name}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {/* Auto Playback Toggle */}
                      <label className="flex items-center gap-1.5 cursor-pointer bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800 select-none">
                        <input
                          type="checkbox"
                          checked={autoPlayTts}
                          onChange={(e) => setAutoPlayTts(e.target.checked)}
                          className="w-3.5 h-3.5 accent-amber-500 cursor-pointer rounded bg-slate-900 border-slate-700"
                        />
                        <span className="text-[10px] font-mono text-slate-300 flex items-center gap-1">
                          <Volume2 className="w-3 h-3 text-amber-500" /> Auto-uppläsning
                        </span>
                      </label>

                      <button
                        onClick={handleResetDiagnosis}
                        className="py-1 px-2.5 text-[11px] font-mono font-semibold bg-slate-950 hover:bg-red-950 hover:text-red-400 border border-slate-800 rounded-lg transition duration-200"
                      >
                        Nollställ & Starta om
                      </button>
                    </div>
                  </div>

                  {/* Dialogue logs viewport */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-950/40">
                    
                    {chatHistory.map((msg, idx) => {
                      const isModel = msg.role === "model";
                      return (
                        <div
                          key={idx}
                          className={`flex gap-3 max-w-3xl ${isModel ? "mr-auto" : "ml-auto flex-row-reverse"}`}
                        >
                          {/* Avatar */}
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border shadow-sm ${
                              isModel
                                ? "bg-amber-500 border-amber-400 text-slate-950"
                                : "bg-slate-800 border-slate-700 text-slate-300"
                            }`}
                          >
                            {isModel ? <Cpu className="w-4 h-4" /> : <User className="w-4 h-4" />}
                          </div>

                          {/* Message Content Bubble */}
                          <div className="space-y-2">
                            <div
                              className={`rounded-xl p-4 text-xs leading-relaxed border shadow-md ${
                                isModel
                                  ? "bg-slate-900 border-slate-800 text-slate-100"
                                  : "bg-slate-800/80 border-slate-700 text-slate-200"
                              }`}
                            >
                              {/* Display attached media if any */}
                              {msg.mediaUrl && (
                                <div className="mb-3 max-w-xs overflow-hidden rounded border border-slate-700 bg-slate-900 p-1.5">
                                  {msg.mediaType?.startsWith("image/") ? (
                                    <img
                                      src={msg.mediaUrl}
                                      alt="Mekanikerbild"
                                      className="w-full h-auto max-h-40 object-contain rounded"
                                    />
                                  ) : msg.mediaType?.startsWith("audio/") ? (
                                    <audio src={msg.mediaUrl} controls className="w-full h-8" />
                                  ) : (
                                    <span className="text-[10px] font-mono text-slate-400">
                                      Bifogat media ({msg.mediaType})
                                    </span>
                                  )}
                                </div>
                              )}

                              {/* Formatted body text */}
                              <div className="whitespace-pre-line font-sans prose prose-invert prose-xs">
                                {msg.text}
                              </div>

                              {/* TTS Read Aloud Control (Zefort vocal readout) */}
                              {isModel && (
                                <div className="mt-3 pt-2.5 border-t border-slate-800/60 flex items-center justify-between">
                                  <span className="text-[9px] font-mono text-slate-500 uppercase">
                                    VÄGLEDNINGSRÖST (SWEDISH SPEECH)
                                  </span>
                                  <button
                                    onClick={() => playSpeech(msg.text, idx)}
                                    disabled={isTtsLoading && isSpeaking !== idx}
                                    className={`py-1 px-2.5 rounded text-[10px] font-semibold flex items-center gap-1.5 transition duration-150 ${
                                      isSpeaking === idx
                                        ? "bg-amber-500 text-slate-950 font-bold"
                                        : "bg-slate-850 hover:bg-slate-800 text-slate-300 border border-slate-800"
                                    }`}
                                  >
                                    {isSpeaking === idx ? (
                                      <>
                                        <VolumeX className="w-3 h-3 text-slate-950" /> Stoppa röst
                                      </>
                                    ) : (
                                      <>
                                        {isTtsLoading && isSpeaking === idx ? (
                                          <Loader2 className="w-3 h-3 animate-spin text-amber-500" />
                                        ) : (
                                          <Volume2 className="w-3 h-3 text-amber-500" />
                                        )}
                                        Läs upp svar (Svenska)
                                      </>
                                    )}
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    <div ref={chatEndRef} />
                  </div>

                  {/* Continuation input container with webcam & picture snapping */}
                  <div className="p-3 border-t border-slate-800 bg-slate-900 space-y-2">
                    
                    {/* New media preview in chat input */}
                    {newChatMedia && (
                      <div className="flex items-center justify-between p-2 rounded bg-slate-950 border border-slate-800 text-xs">
                        <div className="flex items-center gap-2">
                          <img
                            src={newChatMedia.previewUrl}
                            alt="Fotonpreview"
                            className="w-10 h-10 object-cover rounded border border-slate-700"
                          />
                          <span className="text-xs text-slate-300 font-mono">Bifogat foto inför svar</span>
                        </div>
                        <button
                          onClick={() => setNewChatMedia(null)}
                          className="text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      {/* Web Camera Snapshot button */}
                      <button
                        onClick={handleWebcamSnap}
                        className="p-2.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 transition duration-150 shrink-0"
                        title="Ta bild med kamera"
                      >
                        <Camera className="w-4 h-4 text-amber-500" />
                      </button>

                      {/* Web Speech API - Swedish Speech-to-text mic trigger */}
                      <button
                        onClick={() => startSpeechToText("chat")}
                        className={`p-2.5 rounded-lg border transition duration-150 shrink-0 ${
                          isListeningChat
                            ? "bg-red-500/20 border-red-500 text-red-400 animate-pulse"
                            : "bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800"
                        }`}
                        title={isListeningChat ? "Lyssnar på din röst..." : "Tala in ditt meddelande"}
                      >
                        <Mic className={`w-4 h-4 ${isListeningChat ? "text-red-400" : "text-amber-500"}`} />
                      </button>

                      {/* Manual file select as fallback */}
                      <label className="p-2.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 transition duration-150 shrink-0 cursor-pointer">
                        <Upload className="w-4 h-4 text-slate-400" />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              const file = e.target.files[0];
                              const reader = new FileReader();
                              reader.readAsDataURL(file);
                              reader.onloadend = () => {
                                const base64data = reader.result as string;
                                const base64Content = base64data.split(",")[1];
                                setNewChatMedia({
                                  data: base64Content,
                                  mimeType: file.type || "image/jpeg",
                                  previewUrl: URL.createObjectURL(file),
                                });
                              };
                            }
                          }}
                        />
                      </label>

                      {/* Main chat input */}
                      <input
                        type="text"
                        placeholder="Fråga om toleranser, mätmetoder, nästa steg..."
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleSendChatMessage();
                        }}
                        className="flex-1 bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />

                      {/* Send button */}
                      <button
                        onClick={handleSendChatMessage}
                        disabled={isChatting || (!chatInput.trim() && !newChatMedia)}
                        className="py-2 px-3.5 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs transition duration-200 flex items-center justify-center gap-1 hover:bg-amber-400 disabled:opacity-40"
                      >
                        {isChatting ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5" /> Skicka
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex justify-between items-center px-1 text-[10px] text-slate-500 font-mono">
                      <span>Anslut till fordonet för CAN-buss loggar</span>
                      <span>Hårdvarubaserat krypterad manual-åtkomst</span>
                    </div>

                  </div>

                </div>
              )}

            </div>
          )}

          {/* TAB 2: MANUAL BROWSER (Zefort-style secure specifications display) */}
          {activeTab === "manual" && (
            <div className="p-6 space-y-6 overflow-y-auto max-h-[700px]">
              
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-800 pb-4 gap-2">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <FileText className="w-5 h-5 text-amber-500" /> Teknisk Dokumentation
                  </h2>
                  <p className="text-xs text-slate-400">
                    Säkrad, digitaliserad originalmanual läst direkt från det skyddade Zefort-arkivet.
                  </p>
                </div>
                <div className="font-mono text-xs text-amber-500 bg-amber-500/10 px-2.5 py-1 rounded border border-amber-500/30">
                  REF: {selectedMachine.modelCode}
                </div>
              </div>

              {/* Specs & Sections */}
              <div className="space-y-6">
                
                {selectedMachine.sections.map((section, idx) => (
                  <div key={idx} className="bg-slate-950 rounded-xl p-4 border border-slate-800 space-y-2">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <ChevronRight className="w-4 h-4 text-amber-500" /> {section.title}
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed font-sans pl-6">
                      {section.content}
                    </p>
                  </div>
                ))}

                {/* Safety / High Voltage warning banner if relevant (e.g. Tesla Model 3) */}
                {selectedMachine.id === "tesla-model3" && (
                  <div className="bg-red-950/40 border border-red-500/30 rounded-xl p-4 flex gap-3">
                    <AlertTriangle className="w-6 h-6 text-red-500 shrink-0" />
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">HÖGSPÄNNINGSVARNING (400V)</h4>
                      <p className="text-[11px] text-red-200/80 leading-relaxed">
                        Denna bils högspänningsbatteri och elmotor arbetar med extremt farliga spänningsnivåer. Slutför alltid isolationsproceduren noggrant före fysisk kontakt.
                      </p>
                    </div>
                  </div>
                )}

              </div>

              {/* Troubleshooting Reference codes */}
              <div className="space-y-3 pt-4 border-t border-slate-800">
                <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400">
                  OFFICIELLA FELKODER OCH ÅTGÄRDSPATHS
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedMachine.errorCodes.map((err) => (
                    <div key={err.code} className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-2">
                      <span className="text-xs font-mono font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                        {err.code}
                      </span>
                      <p className="text-xs font-bold text-white mt-1">{err.description}</p>
                      
                      <ol className="space-y-1.5 pl-4 list-decimal text-[11px] text-slate-400">
                        {err.steps.map((st, sidx) => (
                          <li key={sidx} className="leading-relaxed">
                            {st}
                          </li>
                        ))}
                      </ol>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

        </div>

      </main>

      {/* FOOTER */}
      <footer className="border-t border-slate-900 bg-slate-950 py-4 px-4 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center text-[10px] font-mono text-slate-600 gap-2">
          <span>MECHRIGHT DIAGNOSTICS © 2026 — SÄKRAD KOBLING TILL EXPERTMANUALER</span>
          <div className="flex gap-4">
            <span>RECRIGHT AUDIO-INTEGRATION: AKTIV</span>
            <span>ZEFORT REVISIONSSKÄRM: ONLINE</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
