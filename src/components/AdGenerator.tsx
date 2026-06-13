"use client";

import React, { useState, useEffect, useRef } from 'react';
import { processVoiceAd } from '@/ai/flows/process-voice-ad';
import { generateRealEstateAd } from '@/ai/flows/generate-real-estate-ad';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { 
  Copy, Send, Sparkles, Trash2, CheckCircle2, 
  Mic, Square, Play, RotateCcw, Loader2,
  ChevronRight, ChevronLeft, Building2, Home as HomeIcon, 
  MapPin, Coins, Users, Check, X, ClipboardList,
  MessageSquare
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

type Mode = 'idle' | 'voice' | 'wizard' | 'result' | 'processing';
type VoiceStatus = 'idle' | 'recording' | 'preview';

export default function AdGenerator() {
  const [mode, setMode] = useState<Mode>('idle');
  const [status, setStatus] = useState<VoiceStatus>('idle');
  const [wizardStep, setWizardStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [generatedAd, setGeneratedAd] = useState('');
  const { toast } = useToast();

  // Voice Recording State
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Wizard Data State
  const [formData, setFormData] = useState({
    dealType: 'Rent' as 'Rent' | 'Sale' | 'Lease',
    propertyType: 'House' as 'House' | 'Room' | 'Apartment' | 'Shop/Office',
    occupancyType: 'Single Occupancy' as any,
    location: 'Wellawatte' as any,
    roadName: '',
    rooms: 1,
    washrooms: 1,
    price: '',
    priceUnit: '/= Monthly' as any,
    agentFee: '',
    amenities: [] as string[],
    targetAudience: [] as string[],
    extraDetails: '',
  });

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const resetAll = () => {
    setMode('idle');
    setStatus('idle');
    setWizardStep(1);
    setAudioBlob(null);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setRecordingTime(0);
    setGeneratedAd('');
    if (timerRef.current) clearInterval(timerRef.current);
  };

  const getSupportedMimeType = () => {
    const types = ['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/wav', 'audio/aac'];
    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) return type;
    }
    return '';
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = getSupportedMimeType();
      const mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      mediaRecorderRef.current = mediaRecorder;
      
      const chunks: BlobPart[] = [];
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioUrl(url);
        setStatus('preview');
      };

      mediaRecorder.start();
      setMode('voice');
      setStatus('recording');
      setRecordingTime(0);
      timerRef.current = setInterval(() => {
        setRecordingTime((t) => t + 1);
      }, 1000);
    } catch (err) {
      console.error("Mic error:", err);
      toast({
        variant: 'destructive',
        title: "Mic Not Available",
        description: "Please check your settings and try again.",
      });
      setMode('idle');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && status === 'recording') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const handleProcessAudio = async () => {
    if (!audioBlob || audioBlob.size < 1000) {
      toast({ variant: 'destructive', title: "Recording too short", description: "Please record more details." });
      return;
    }
    
    setMode('processing');
    setIsLoading(true);

    const reader = new FileReader();
    reader.readAsDataURL(audioBlob);
    reader.onloadend = async () => {
      const base64data = reader.result as string;
      try {
        const result = await processVoiceAd({ audioDataUri: base64data });
        setGeneratedAd(result.formattedAd);
        setMode('result');
      } catch (error) {
        toast({
          variant: 'destructive',
          title: "Processing Failed",
          description: "We couldn't hear you clearly. Please try again.",
        });
        setMode('voice');
        setStatus('preview');
      } finally {
        setIsLoading(false);
      }
    };
  };

  const updateForm = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const toggleAmenity = (amenity: string) => {
    setFormData(prev => ({
      ...prev,
      amenities: prev.amenities.includes(amenity) 
        ? prev.amenities.filter(a => a !== amenity)
        : [...prev.amenities, amenity]
    }));
  };

  const toggleAudience = (audience: string) => {
    setFormData(prev => ({
      ...prev,
      targetAudience: prev.targetAudience.includes(audience)
        ? prev.targetAudience.filter(a => a !== audience)
        : [...prev.targetAudience, audience]
    }));
  };

  const handleFinishWizard = async () => {
    setMode('processing');
    setIsLoading(true);
    try {
      const result = await generateRealEstateAd(formData);
      setGeneratedAd(result.formattedAd);
      setMode('result');
    } catch (error) {
      toast({
        variant: 'destructive',
        title: "Generation Failed",
        description: "Something went wrong. Please check your inputs.",
      });
      setMode('wizard');
    } finally {
      setIsLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const copyToClipboard = () => {
    if (!generatedAd) return;
    navigator.clipboard.writeText(generatedAd);
    toast({ title: "Copied!", description: "Ready to paste in WhatsApp." });
  };

  const openWhatsApp = () => {
    if (!generatedAd) return;
    window.open(`https://wa.me/?text=${encodeURIComponent(generatedAd)}`, '_blank');
  };

  const StepButton = ({ label, active, onClick, icon: Icon }: any) => (
    <Button 
      variant={active ? 'default' : 'outline'}
      className={cn(
        "h-20 text-xl font-bold rounded-2xl border-2 transition-all active:scale-95",
        active ? "bg-primary text-white shadow-lg" : "hover:border-primary/50"
      )}
      onClick={onClick}
    >
      {Icon && <Icon className="mr-3 w-6 h-6" />}
      {label}
    </Button>
  );

  return (
    <div className="space-y-4 max-w-lg mx-auto pb-10">
      {mode === 'idle' && (
        <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500">
          <Card className="p-4 border-2 border-primary/20 shadow-xl rounded-[2rem] overflow-hidden">
            <Button 
              className="w-full h-32 rounded-[1.5rem] bg-primary hover:bg-primary/90 text-2xl font-black shadow-xl flex flex-col items-center justify-center space-y-2 transition-transform active:scale-95"
              onClick={startRecording}
            >
              <Mic className="w-12 h-12" />
              <span>Tap to Record Details</span>
            </Button>
          </Card>

          <div className="relative flex items-center py-4">
            <div className="flex-grow border-t-2 border-dashed border-muted"></div>
            <span className="flex-shrink mx-6 text-muted-foreground font-black uppercase text-sm tracking-[0.2em]">OR</span>
            <div className="flex-grow border-t-2 border-dashed border-muted"></div>
          </div>

          <Card className="p-4 border-2 border-accent/20 shadow-xl rounded-[2rem] overflow-hidden">
            <Button 
              variant="outline"
              className="w-full h-32 rounded-[1.5rem] border-4 border-accent text-accent hover:bg-accent hover:text-white text-2xl font-black shadow-xl flex flex-col items-center justify-center space-y-2 transition-transform active:scale-95"
              onClick={() => { resetAll(); setMode('wizard'); }}
            >
              <ClipboardList className="w-12 h-12" />
              <span>Start Question Form</span>
            </Button>
          </Card>
        </div>
      )}

      {mode === 'voice' && (
        <div className="space-y-6 animate-in slide-in-from-bottom-6 duration-300">
          {status === 'recording' && (
            <div className="flex flex-col items-center space-y-10 py-12">
              <div className="relative">
                 <div className="absolute -inset-4 bg-red-100 rounded-full animate-ping opacity-75"></div>
                 <h2 className="relative text-7xl font-black text-red-600 tabular-nums">{formatTime(recordingTime)}</h2>
              </div>
              <Button 
                variant="destructive"
                className="w-56 h-56 rounded-full shadow-2xl border-[12px] border-white ring-8 ring-red-100 active:scale-90 transition-transform"
                onClick={stopRecording}
              >
                <Square className="w-20 h-20 fill-white" />
              </Button>
              <p className="text-xl font-bold text-slate-600 bg-white px-6 py-2 rounded-full shadow-sm">Tap square to stop</p>
            </div>
          )}

          {status === 'preview' && (
            <Card className="p-8 space-y-8 border-2 border-primary/10 shadow-2xl rounded-[2.5rem] bg-white">
              <div className="text-center space-y-4">
                <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                  <Mic className="w-10 h-10 text-primary" />
                </div>
                <div>
                  <h3 className="text-3xl font-black text-primary">Voice Note Saved</h3>
                  <p className="text-xl font-bold text-muted-foreground">{formatTime(recordingTime)} Recorded</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <Button variant="outline" className="h-20 text-xl font-bold rounded-2xl border-2 active:scale-95" onClick={() => audioUrl && new Audio(audioUrl).play()}>
                  <Play className="mr-2 w-6 h-6" /> Listen
                </Button>
                <Button variant="outline" className="h-20 text-xl font-bold rounded-2xl border-2 text-red-600 active:scale-95" onClick={() => { resetAll(); startRecording(); }}>
                  <RotateCcw className="mr-2 w-6 h-6" /> Re-record
                </Button>
              </div>
              
              <Button className="w-full h-24 text-2xl font-black bg-accent rounded-2xl shadow-xl active:scale-95 transition-all" onClick={handleProcessAudio}>
                <Sparkles className="mr-3 w-8 h-8" /> Confirm & Generate
              </Button>
              
              <Button variant="ghost" onClick={resetAll} className="w-full text-muted-foreground font-bold">
                <X className="mr-2" /> Cancel
              </Button>
            </Card>
          )}
        </div>
      )}

      {mode === 'wizard' && (
        <Card className="p-6 md:p-8 space-y-6 border-2 border-accent/10 shadow-2xl rounded-[2.5rem] bg-white min-h-[500px] flex flex-col">
          <div className="space-y-6 flex-1">
            <div className="space-y-2">
              <div className="flex justify-between items-center text-sm font-black text-muted-foreground uppercase tracking-widest">
                <span>Question {Math.floor(wizardStep)} of 8</span>
                <span className="text-accent">{Math.round((wizardStep / 8) * 100)}%</span>
              </div>
              <Progress value={(wizardStep / 8) * 100} className="h-3 rounded-full" />
            </div>

            <div className="py-4">
              {wizardStep === 1 && (
                <div className="space-y-6 animate-in slide-in-from-right-4">
                  <h2 className="text-3xl font-black leading-tight">What is this for?</h2>
                  <div className="grid grid-cols-1 gap-4">
                    {['Rent', 'Sale', 'Lease'].map((type) => (
                      <StepButton key={type} label={type} active={formData.dealType === type} onClick={() => { updateForm('dealType', type); setWizardStep(2); }} />
                    ))}
                  </div>
                </div>
              )}

              {wizardStep === 2 && (
                <div className="space-y-6 animate-in slide-in-from-right-4">
                  <h2 className="text-3xl font-black leading-tight">What type of property?</h2>
                  <div className="grid grid-cols-1 gap-4">
                    {['House', 'Room', 'Apartment', 'Shop/Office'].map((type) => (
                      <StepButton key={type} label={type} active={formData.propertyType === type} onClick={() => { updateForm('propertyType', type); setWizardStep(type === 'Room' ? 2.5 : 3); }} />
                    ))}
                  </div>
                </div>
              )}

              {wizardStep === 2.5 && (
                <div className="space-y-6 animate-in slide-in-from-right-4">
                  <h2 className="text-3xl font-black leading-tight">Occupancy details?</h2>
                  <div className="grid grid-cols-1 gap-4">
                    {['Single Occupancy', 'Per Person Sharing', '2 Persons Sharing'].map((type) => (
                      <StepButton key={type} label={type} active={formData.occupancyType === type} onClick={() => { updateForm('occupancyType', type); setWizardStep(3); }} />
                    ))}
                  </div>
                </div>
              )}

              {wizardStep === 3 && (
                <div className="space-y-6 animate-in slide-in-from-right-4">
                  <h2 className="text-3xl font-black leading-tight">Which location?</h2>
                  <div className="grid grid-cols-1 gap-4">
                    {['Wellawatte', 'Dehiwala', 'Bambalapitiya', 'Mount Lavinia', 'Ratmalana'].map((loc) => (
                      <StepButton key={loc} label={loc} active={formData.location === loc} onClick={() => { updateForm('location', loc); setWizardStep(4); }} />
                    ))}
                  </div>
                </div>
              )}

              {wizardStep === 4 && (
                <div className="space-y-8 animate-in slide-in-from-right-4">
                  <h2 className="text-3xl font-black leading-tight">Specific Road or Landmark?</h2>
                  <Input 
                    className="h-20 text-2xl rounded-2xl border-2 focus:border-accent px-6 font-bold" 
                    placeholder="e.g. Malwatha Road"
                    value={formData.roadName}
                    onChange={(e) => updateForm('roadName', e.target.value)}
                    autoFocus
                  />
                  <div className="space-y-4 pt-4">
                    <Button className="w-full h-20 text-2xl font-black rounded-2xl bg-accent shadow-lg active:scale-95" onClick={() => setWizardStep(5)}>Next Step</Button>
                    <Button variant="ghost" className="w-full h-12 text-lg font-bold text-muted-foreground underline" onClick={() => { updateForm('roadName', ''); setWizardStep(5); }}>Skip Question</Button>
                  </div>
                </div>
              )}

              {wizardStep === 5 && (
                <div className="space-y-10 animate-in slide-in-from-right-4">
                  <h2 className="text-3xl font-black leading-tight">Property Size</h2>
                  <div className="space-y-6">
                    <div className="flex items-center justify-between p-6 bg-slate-50 rounded-[1.5rem] border-2">
                      <span className="text-2xl font-black">Bedrooms</span>
                      <div className="flex items-center space-x-6">
                        <Button variant="outline" size="icon" className="h-16 w-16 rounded-full border-2 bg-white active:scale-90 shadow-sm" onClick={() => updateForm('rooms', Math.max(0, formData.rooms - 1))}><ChevronLeft className="w-8 h-8" /></Button>
                        <span className="text-4xl font-black w-10 text-center">{formData.rooms}</span>
                        <Button variant="outline" size="icon" className="h-16 w-16 rounded-full border-2 bg-white active:scale-90 shadow-sm" onClick={() => updateForm('rooms', formData.rooms + 1)}><ChevronRight className="w-8 h-8" /></Button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-6 bg-slate-50 rounded-[1.5rem] border-2">
                      <span className="text-2xl font-black">Washrooms</span>
                      <div className="flex items-center space-x-6">
                        <Button variant="outline" size="icon" className="h-16 w-16 rounded-full border-2 bg-white active:scale-90 shadow-sm" onClick={() => updateForm('washrooms', Math.max(0, formData.washrooms - 1))}><ChevronLeft className="w-8 h-8" /></Button>
                        <span className="text-4xl font-black w-10 text-center">{formData.washrooms}</span>
                        <Button variant="outline" size="icon" className="h-16 w-16 rounded-full border-2 bg-white active:scale-90 shadow-sm" onClick={() => updateForm('washrooms', formData.washrooms + 1)}><ChevronRight className="w-8 h-8" /></Button>
                      </div>
                    </div>
                  </div>
                  <Button className="w-full h-20 text-2xl font-black rounded-2xl bg-accent shadow-lg active:scale-95" onClick={() => setWizardStep(6)}>Next Step</Button>
                </div>
              )}

              {wizardStep === 6 && (
                <div className="space-y-8 animate-in slide-in-from-right-4">
                  <h2 className="text-3xl font-black leading-tight">Pricing Details</h2>
                  <div className="space-y-6">
                    <div className="flex gap-2">
                      <Input 
                        type="text"
                        className="h-20 text-2xl rounded-l-2xl border-2 flex-1 font-bold px-6" 
                        placeholder="Price (e.g. 50k)"
                        value={formData.price}
                        onChange={(e) => updateForm('price', e.target.value)}
                      />
                      <select 
                        className="h-20 bg-slate-100 border-2 border-l-0 rounded-r-2xl px-6 font-black text-xl appearance-none"
                        value={formData.priceUnit}
                        onChange={(e) => updateForm('priceUnit', e.target.value)}
                      >
                        <option value="/= Monthly">Monthly</option>
                        <option value="Lakh">Lakh</option>
                        <option value="Million">Million</option>
                      </select>
                    </div>
                    <Input 
                      className="h-20 text-2xl rounded-2xl border-2 font-bold px-6" 
                      placeholder="Agent Fee (Optional)"
                      value={formData.agentFee}
                      onChange={(e) => updateForm('agentFee', e.target.value)}
                    />
                  </div>
                  <div className="space-y-4">
                    <Button className="w-full h-20 text-2xl font-black rounded-2xl bg-accent shadow-lg active:scale-95" onClick={() => setWizardStep(7)}>Next Step</Button>
                    <Button variant="ghost" className="w-full h-12 text-lg font-bold text-muted-foreground underline" onClick={() => setWizardStep(7)}>Skip Pricing</Button>
                  </div>
                </div>
              )}

              {wizardStep === 7 && (
                <div className="space-y-6 animate-in slide-in-from-right-4">
                  <h2 className="text-3xl font-black leading-tight">What's included?</h2>
                  <div className="grid grid-cols-1 gap-3 max-h-[45vh] overflow-y-auto pr-2 custom-scrollbar">
                    {[
                      "AC", "Utilities Included", "Parking", "Roller Gate", 
                      "CCTV", "Fully Tiled", "Separate Entrance", "Near Galle Road", 
                      "Marine Drive Side", "Beach Side", "With Lift / Elevator", 
                      "6 Months Advance", "3 Months Advance"
                    ].map((item) => (
                      <div 
                        key={item} 
                        onClick={() => toggleAmenity(item)}
                        className={cn(
                          "flex items-center space-x-4 p-5 rounded-[1.5rem] border-2 transition-all cursor-pointer active:scale-95",
                          formData.amenities.includes(item) ? "bg-primary/10 border-primary" : "border-slate-100 bg-slate-50"
                        )}
                      >
                        <div className={cn("w-8 h-8 rounded-lg border-2 flex items-center justify-center", formData.amenities.includes(item) ? "bg-primary border-primary" : "bg-white border-slate-300")}>
                          {formData.amenities.includes(item) && <Check className="text-white w-5 h-5" />}
                        </div>
                        <span className="text-xl font-bold">{item}</span>
                      </div>
                    ))}
                  </div>
                  <Button className="w-full h-20 text-2xl font-black rounded-2xl bg-accent shadow-lg active:scale-95" onClick={() => setWizardStep(8)}>Next Step</Button>
                </div>
              )}

              {wizardStep === 8 && (
                <div className="space-y-8 animate-in slide-in-from-right-4">
                  <h2 className="text-3xl font-black leading-tight">Who is this for?</h2>
                  <div className="grid grid-cols-2 gap-4">
                    {['Boys', 'Girls', 'Families', 'Professionals', 'Commercial', 'Storage'].map((audience) => (
                      <div 
                        key={audience} 
                        onClick={() => toggleAudience(audience)}
                        className={cn(
                          "flex flex-col items-center justify-center p-6 h-32 rounded-[2rem] border-2 transition-all cursor-pointer text-center active:scale-95",
                          formData.targetAudience.includes(audience) ? "bg-accent/10 border-accent shadow-md" : "border-slate-100 bg-slate-50"
                        )}
                      >
                        <span className="font-black text-2xl">{audience}</span>
                        {formData.targetAudience.includes(audience) && <Badge className="mt-2 bg-accent px-4 py-1">Selected</Badge>}
                      </div>
                    ))}
                  </div>
                  <Button className="w-full h-24 text-3xl font-black bg-primary rounded-[2rem] shadow-2xl mt-4 active:scale-95 transition-all" onClick={handleFinishWizard}>
                    <Sparkles className="mr-3 w-8 h-8" /> Generate Ad
                  </Button>
                </div>
              )}
            </div>
          </div>

          <div className="pt-6 border-t flex justify-between">
            {wizardStep > 1 && (
              <Button variant="ghost" onClick={() => setWizardStep(prev => prev === 2.5 ? 2 : Math.floor(prev - 1))} className="text-xl font-bold text-muted-foreground active:scale-95">
                <ChevronLeft className="mr-2 w-6 h-6" /> Back
              </Button>
            )}
            <Button variant="ghost" onClick={resetAll} className="text-xl font-bold text-red-500 active:scale-95">
              <X className="mr-2 w-6 h-6" /> Cancel
            </Button>
          </div>
        </Card>
      )}

      {mode === 'processing' && (
        <div className="space-y-10 animate-in zoom-in-95 py-16 text-center">
          <div className="relative inline-block">
            <Loader2 className="w-24 h-24 text-accent animate-spin mx-auto" />
            <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-primary w-10 h-10" />
          </div>
          <div className="space-y-2">
            <h2 className="text-3xl font-black text-accent">AI is creating your ad...</h2>
            <p className="text-xl font-bold text-muted-foreground">Just a few more seconds.</p>
          </div>
          <Card className="p-8 space-y-4 bg-white/50 border-dashed border-4 border-accent/20 rounded-[2.5rem]">
            <Skeleton className="h-8 w-3/4 rounded-full" />
            <Skeleton className="h-8 w-full rounded-full" />
            <Skeleton className="h-8 w-2/3 rounded-full" />
            <Skeleton className="h-8 w-5/6 rounded-full" />
          </Card>
        </div>
      )}

      {mode === 'result' && (
        <div className="space-y-8 animate-in zoom-in-95 duration-500 pb-12">
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-green-100 text-green-600 mb-2 shadow-inner ring-8 ring-green-50">
              <CheckCircle2 className="w-16 h-16" />
            </div>
            <h2 className="text-4xl font-black text-slate-800">Your Ad is Ready!</h2>
          </div>
          
          <Card className="bg-white border-2 border-primary/20 shadow-2xl rounded-[3rem] p-8 md:p-12 relative overflow-hidden">
             <div className="absolute top-0 right-0 p-4">
                <Badge className="bg-primary/10 text-primary font-black border-none">Ready for WhatsApp</Badge>
             </div>
            <pre className="whitespace-pre-wrap font-body text-2xl leading-relaxed text-slate-800 tracking-tight">
              {generatedAd}
            </pre>
          </Card>

          <div className="grid grid-cols-1 gap-6 px-2">
            <Button size="lg" onClick={openWhatsApp} className="h-24 text-3xl font-black bg-[#25D366] hover:bg-[#128C7E] text-white rounded-[2rem] shadow-2xl active:scale-95 transition-all">
              <Send className="w-10 h-10 mr-4" /> Send to WhatsApp
            </Button>
            <Button variant="outline" size="lg" onClick={copyToClipboard} className="h-20 text-2xl font-black border-4 border-primary text-primary rounded-[1.5rem] shadow-lg active:scale-95">
              <Copy className="w-8 h-8 mr-4" /> Copy Ad Text
            </Button>
            <Button variant="ghost" onClick={resetAll} className="text-xl font-black text-muted-foreground h-14 active:scale-95">
              <Trash2 className="w-6 h-6 mr-3" /> Discard & Start Over
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
