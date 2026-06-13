"use client";

import React, { useState, useEffect, useRef } from 'react';
import { processVoiceAd } from '@/ai/flows/process-voice-ad';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { 
  Copy, Send, Sparkles, Trash2, CheckCircle2, 
  Mic, Square, Play, RotateCcw, Loader2
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export default function AdGenerator() {
  const [status, setStatus] = useState<'idle' | 'recording' | 'preview' | 'processing' | 'result'>('idle');
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [generatedAd, setGeneratedAd] = useState('');
  const [loading, setLoading] = useState(false);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      
      const chunks: BlobPart[] = [];
      mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioUrl(url);
        setStatus('preview');
      };

      mediaRecorder.start();
      setStatus('recording');
      setRecordingTime(0);
      timerRef.current = setInterval(() => {
        setRecordingTime((t) => t + 1);
      }, 1000);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: "Microphone Access Denied",
        description: "Please enable microphone permissions in your browser settings.",
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && status === 'recording') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const playAudio = () => {
    if (audioUrl) {
      const audio = new Audio(audioUrl);
      audio.play();
    }
  };

  const resetRecording = () => {
    setAudioUrl(null);
    setAudioBlob(null);
    setRecordingTime(0);
    setStatus('idle');
    setGeneratedAd('');
  };

  const handleProcessAudio = async () => {
    if (!audioBlob) return;

    setStatus('processing');
    setLoading(true);

    try {
      // Convert blob to base64 data URI
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      reader.onloadend = async () => {
        const base64data = reader.result as string;
        try {
          const result = await processVoiceAd({ audioDataUri: base64data });
          setGeneratedAd(result.formattedAd);
          setStatus('result');
        } catch (error) {
          toast({
            variant: 'destructive',
            title: "AI Processing Failed",
            description: "We couldn't understand the audio. Please try again.",
          });
          setStatus('preview');
        } finally {
          setLoading(false);
        }
      };
    } catch (error) {
      setLoading(false);
      setStatus('preview');
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedAd);
    toast({
      title: "Copied!",
      description: "Ad text ready to paste in WhatsApp.",
    });
  };

  const openWhatsApp = () => {
    const encodedText = encodeURIComponent(generatedAd);
    window.open(`https://wa.me/?text=${encodedText}`, '_blank');
  };

  return (
    <div className="space-y-8 max-w-md mx-auto">
      {status === 'idle' && (
        <div className="flex flex-col items-center space-y-8 animate-in fade-in zoom-in-95">
          <div className="text-center space-y-4">
            <h2 className="text-3xl font-bold text-primary">Ready to record?</h2>
            <p className="text-lg text-muted-foreground">Describe your property out loud, and we'll do the rest.</p>
          </div>
          <Button 
            className="w-48 h-48 rounded-full bg-primary hover:bg-primary/90 shadow-2xl flex flex-col items-center justify-center space-y-4 border-[8px] border-white ring-4 ring-primary/20 transition-all hover:scale-105 active:scale-95"
            onClick={startRecording}
          >
            <Mic className="w-16 h-16 text-white" />
            <span className="text-xl font-bold text-white uppercase tracking-wider">Tap to Record</span>
          </Button>
        </div>
      )}

      {status === 'recording' && (
        <div className="flex flex-col items-center space-y-8 animate-in pulse duration-1000 iteration-infinite">
          <div className="text-center space-y-4">
            <h2 className="text-4xl font-black text-red-600 tabular-nums">{formatTime(recordingTime)}</h2>
            <p className="text-xl font-medium text-muted-foreground animate-pulse">Recording details...</p>
          </div>
          <Button 
            variant="destructive"
            className="w-48 h-48 rounded-full shadow-2xl flex flex-col items-center justify-center space-y-4 border-[8px] border-white ring-4 ring-red-200"
            onClick={stopRecording}
          >
            <Square className="w-16 h-16 fill-white text-white" />
            <span className="text-xl font-bold uppercase tracking-wider">Tap to Stop</span>
          </Button>
          <p className="text-center text-sm text-muted-foreground px-4">
            Talk about deal type, property type, location, street, price, and amenities.
          </p>
        </div>
      )}

      {status === 'preview' && (
        <div className="space-y-6 animate-in slide-in-from-bottom-4">
          <Card className="p-8 space-y-6 border-2 border-primary/10 shadow-xl rounded-3xl">
            <div className="flex items-center justify-center space-x-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Mic className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="text-xl font-bold">Voice Note Saved</h3>
                <p className="text-muted-foreground">{formatTime(recordingTime)} Recorded</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Button 
                variant="outline" 
                className="h-16 text-lg font-bold rounded-2xl border-2"
                onClick={playAudio}
              >
                <Play className="mr-2 w-6 h-6" /> Listen
              </Button>
              <Button 
                variant="outline" 
                className="h-16 text-lg font-bold rounded-2xl border-2 text-red-600 hover:text-red-700"
                onClick={resetRecording}
              >
                <RotateCcw className="mr-2 w-6 h-6" /> Re-record
              </Button>
            </div>

            <Button 
              className="w-full h-20 text-2xl font-black bg-accent hover:bg-accent/90 shadow-lg rounded-2xl"
              onClick={handleProcessAudio}
            >
              <Sparkles className="mr-3 w-8 h-8" /> Confirm & Generate
            </Button>
          </Card>
        </div>
      )}

      {status === 'processing' && (
        <div className="space-y-6 animate-in zoom-in-95">
          <div className="text-center space-y-4">
            <Loader2 className="w-16 h-16 text-accent animate-spin mx-auto" />
            <h2 className="text-2xl font-bold text-accent">AI is listening & formatting...</h2>
            <p className="text-muted-foreground">This usually takes about 10 seconds.</p>
          </div>
          <Card className="p-6 space-y-3 bg-white/50 border-dashed border-2">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-6 w-5/6" />
          </Card>
        </div>
      )}

      {status === 'result' && (
        <div className="space-y-6 animate-in zoom-in-95">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 text-green-600 mb-2">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h2 className="text-3xl font-bold text-accent">Your Ad is Ready!</h2>
          </div>
          
          <Card className="relative overflow-hidden bg-white border-2 border-primary/20 shadow-inner rounded-3xl">
            <div className="p-8">
              <pre className="whitespace-pre-wrap font-body text-xl leading-relaxed text-slate-800">
                {generatedAd}
              </pre>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-4">
            <Button 
              size="lg" 
              onClick={openWhatsApp}
              className="h-20 text-2xl font-bold bg-[#25D366] hover:bg-[#128C7E] text-white rounded-2xl shadow-xl border-none"
            >
              <Send className="w-8 h-8 mr-3" />
              Send to WhatsApp
            </Button>
            <Button 
              variant="outline" 
              size="lg" 
              onClick={copyToClipboard}
              className="h-16 text-xl font-bold border-primary text-primary rounded-2xl border-2"
            >
              <Copy className="w-6 h-6 mr-3" />
              Copy Ad Text
            </Button>
            <Button variant="ghost" onClick={resetRecording} className="text-muted-foreground h-12 text-lg font-medium">
              <Trash2 className="w-5 h-5 mr-2" />
              Discard & New Ad
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
