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
  MapPin, Coins, Users, Check, X
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

type Mode = 'idle' | 'voice' | 'wizard' | 'result' | 'processing';
type VoiceStatus = 'idle' | 'recording' | 'preview';

export default function AdGenerator() {
  // Navigation & Mode State
  const [mode, setMode] = useState<Mode>('idle');
  const [status, setStatus] = useState<VoiceStatus>('idle');
  const [wizardStep, setWizardStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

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

  const [generatedAd, setGeneratedAd] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Reset function to clear everything when switching modes
  const resetAll = () => {
    setMode('idle');
    setStatus('idle');
    setWizardStep(1);
    setAudioBlob(null);
    setAudioUrl(null);
    setRecordingTime(0);
    setGeneratedAd('');
    if (timerRef.current) clearInterval(timerRef.current);
  };

  // --- Voice Recording Logic ---
  const startRecording = async () => {
    try {
      setMode('voice');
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
        description: "Please enable microphone permissions to record.",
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
    if (!audioBlob) return;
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
          description: "We couldn't understand the audio. Please try again.",
        });
        setMode('voice');
        setStatus('preview');
      } finally {
        setIsLoading(false);
      }
    };
  };

  // --- Wizard Logic ---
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
    navigator.clipboard.writeText(generatedAd);
    toast({ title: "Copied!", description: "Ad text ready to paste in WhatsApp." });
  };

  const openWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(generatedAd)}`, '_blank');
  };

  // --- Helper UI Components ---
  const StepButton = ({ label, active, onClick, icon: Icon }: any) => (
    <Button 
      variant={active ? 'default' : 'outline'}
      className={cn(
        "h-16 text-lg font-bold rounded-2xl border-2 transition-all",
        active ? "bg-primary text-white scale-105 shadow-md" : "hover:border-primary/50"
      )}
      onClick={onClick}
    >
      {Icon && <Icon className="mr-2 w-5 h-5" />}
      {label}
    </Button>
  );

  return (
    <div className="space-y-6 max-w-lg mx-auto">
      {mode === 'idle' && (
        <div className="space-y-6 animate-in fade-in zoom-in-95">
          <Card className="p-6 border-2 border-primary/20 shadow-lg rounded-3xl space-y-4">
            <div className="flex items-center space-x-3 text-primary mb-2">
              <Mic className="w-6 h-6" />
              <h3 className="text-xl font-bold">Option 1: Say it all with Voice 🎙️</h3>
            </div>
            <p className="text-muted-foreground">The easiest way for seniors. Just hold the button and tell us about your property.</p>
            <Button 
              className="w-full h-20 rounded-2xl bg-primary hover:bg-primary/90 text-xl font-black shadow-xl flex items-center justify-center space-x-3 transition-transform active:scale-95"
              onClick={startRecording}
            >
              <Mic className="w-8 h-8" />
              <span>Tap to Record Details</span>
            </Button>
          </Card>

          <div className="relative flex items-center py-2">
            <div className="flex-grow border-t border-muted"></div>
            <span className="flex-shrink mx-4 text-muted-foreground font-black uppercase text-sm tracking-widest">OR</span>
            <div className="flex-grow border-t border-muted"></div>
          </div>

          <Card className="p-6 border-2 border-accent/20 shadow-lg rounded-3xl space-y-4">
            <div className="flex items-center space-x-3 text-accent mb-2">
              <CheckCircle2 className="w-6 h-6" />
              <h3 className="text-xl font-bold">Option 2: Tap to Answer Questions 📋</h3>
            </div>
            <p className="text-muted-foreground">Follow a simple step-by-step form to build your professional ad.</p>
            <Button 
              variant="outline"
              className="w-full h-20 rounded-2xl border-4 border-accent text-accent hover:bg-accent hover:text-white text-xl font-black shadow-xl flex items-center justify-center space-x-3 transition-transform active:scale-95"
              onClick={() => { resetAll(); setMode('wizard'); }}
            >
              <ChevronRight className="w-8 h-8" />
              <span>Start Question Form</span>
            </Button>
          </Card>
        </div>
      )}

      {mode === 'voice' && (
        <div className="space-y-6 animate-in slide-in-from-bottom-4">
          {status === 'recording' && (
            <div className="flex flex-col items-center space-y-8 py-10">
              <h2 className="text-5xl font-black text-red-600 tabular-nums animate-pulse">{formatTime(recordingTime)}</h2>
              <Button 
                variant="destructive"
                className="w-48 h-48 rounded-full shadow-2xl border-[8px] border-white ring-4 ring-red-200"
                onClick={stopRecording}
              >
                <Square className="w-16 h-16 fill-white" />
              </Button>
              <p className="text-center font-bold text-muted-foreground px-4">Tap red button to finish recording.</p>
            </div>
          )}

          {status === 'preview' && (
            <Card className="p-8 space-y-6 border-2 border-primary/10 shadow-xl rounded-3xl">
              <div className="text-center space-y-2">
                <Mic className="w-10 h-10 text-primary mx-auto" />
                <h3 className="text-2xl font-bold">Voice Note Saved</h3>
                <p className="text-muted-foreground">{formatTime(recordingTime)} Recorded</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Button variant="outline" className="h-16 text-lg font-bold rounded-2xl" onClick={() => audioUrl && new Audio(audioUrl).play()}>
                  <Play className="mr-2" /> Listen
                </Button>
                <Button variant="outline" className="h-16 text-lg font-bold rounded-2xl text-red-600" onClick={() => { resetAll(); startRecording(); }}>
                  <RotateCcw className="mr-2" /> Re-record
                </Button>
              </div>
              <Button className="w-full h-20 text-2xl font-black bg-accent rounded-2xl shadow-lg" onClick={handleProcessAudio}>
                <Sparkles className="mr-3" /> Confirm & Generate
              </Button>
            </Card>
          )}
        </div>
      )}

      {mode === 'wizard' && (
        <Card className="p-8 space-y-6 border-2 border-accent/10 shadow-xl rounded-3xl min-h-[400px] flex flex-col justify-between">
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <Badge variant="secondary" className="px-3 py-1">Step {wizardStep} of 8</Badge>
              <Button variant="ghost" size="sm" onClick={resetAll} className="text-muted-foreground">
                <X className="w-4 h-4 mr-1" /> Exit
              </Button>
            </div>

            {wizardStep === 1 && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold">What is this for?</h2>
                <div className="grid grid-cols-1 gap-4">
                  {['Rent', 'Sale', 'Lease'].map((type) => (
                    <StepButton 
                      key={type} 
                      label={type} 
                      active={formData.dealType === type} 
                      onClick={() => { updateForm('dealType', type); setWizardStep(2); }} 
                    />
                  ))}
                </div>
              </div>
            )}

            {wizardStep === 2 && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold">What type of property?</h2>
                <div className="grid grid-cols-1 gap-4">
                  {['House', 'Room', 'Apartment', 'Shop/Office'].map((type) => (
                    <StepButton 
                      key={type} 
                      label={type} 
                      active={formData.propertyType === type} 
                      onClick={() => { 
                        updateForm('propertyType', type); 
                        setWizardStep(type === 'Room' ? 2.5 : 3); 
                      }} 
                    />
                  ))}
                </div>
              </div>
            )}

            {wizardStep === 2.5 && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold">Is the price per person or flat rate?</h2>
                <div className="grid grid-cols-1 gap-4">
                  {['Single Occupancy', 'Per Person Sharing', '2 Persons Sharing'].map((type) => (
                    <StepButton 
                      key={type} 
                      label={type} 
                      active={formData.occupancyType === type} 
                      onClick={() => { updateForm('occupancyType', type); setWizardStep(3); }} 
                    />
                  ))}
                </div>
              </div>
            )}

            {wizardStep === 3 && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold">Which location?</h2>
                <div className="grid grid-cols-1 gap-4">
                  {['Wellawatte', 'Dehiwala', 'Bambalapitiya', 'Mount Lavinia', 'Ratmalana'].map((loc) => (
                    <StepButton 
                      key={loc} 
                      label={loc} 
                      active={formData.location === loc} 
                      onClick={() => { updateForm('location', loc); setWizardStep(4); }} 
                    />
                  ))}
                </div>
              </div>
            )}

            {wizardStep === 4 && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold">Any specific Road or Landmark?</h2>
                <Input 
                  className="h-16 text-xl rounded-2xl" 
                  placeholder="e.g. Malwatha Road"
                  value={formData.roadName}
                  onChange={(e) => updateForm('roadName', e.target.value)}
                  autoFocus
                />
                <Button className="w-full h-16 text-xl font-bold rounded-2xl bg-accent" onClick={() => setWizardStep(5)}>Next Step</Button>
                <Button variant="ghost" className="w-full h-12 text-muted-foreground underline" onClick={() => { updateForm('roadName', ''); setWizardStep(5); }}>Skip this Question</Button>
              </div>
            )}

            {wizardStep === 5 && (
              <div className="space-y-8">
                <h2 className="text-2xl font-bold">Property Size</h2>
                <div className="space-y-6">
                  <div className="flex items-center justify-between p-4 bg-muted rounded-2xl">
                    <span className="text-xl font-bold">Bedrooms</span>
                    <div className="flex items-center space-x-4">
                      <Button variant="outline" size="icon" className="h-12 w-12 rounded-full border-2" onClick={() => updateForm('rooms', Math.max(0, formData.rooms - 1))}><ChevronLeft /></Button>
                      <span className="text-2xl font-black w-8 text-center">{formData.rooms}</span>
                      <Button variant="outline" size="icon" className="h-12 w-12 rounded-full border-2" onClick={() => updateForm('rooms', formData.rooms + 1)}><ChevronRight /></Button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-muted rounded-2xl">
                    <span className="text-xl font-bold">Washrooms</span>
                    <div className="flex items-center space-x-4">
                      <Button variant="outline" size="icon" className="h-12 w-12 rounded-full border-2" onClick={() => updateForm('washrooms', Math.max(0, formData.washrooms - 1))}><ChevronLeft /></Button>
                      <span className="text-2xl font-black w-8 text-center">{formData.washrooms}</span>
                      <Button variant="outline" size="icon" className="h-12 w-12 rounded-full border-2" onClick={() => updateForm('washrooms', formData.washrooms + 1)}><ChevronRight /></Button>
                    </div>
                  </div>
                </div>
                <Button className="w-full h-16 text-xl font-bold rounded-2xl bg-accent" onClick={() => setWizardStep(6)}>Next Step</Button>
              </div>
            )}

            {wizardStep === 6 && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold">Pricing details</h2>
                <div className="flex gap-2">
                  <Input 
                    type="text"
                    className="h-16 text-xl rounded-l-2xl flex-1" 
                    placeholder="Amount (e.g. 50,000)"
                    value={formData.price}
                    onChange={(e) => updateForm('price', e.target.value)}
                  />
                  <select 
                    className="h-16 bg-muted border-none rounded-r-2xl px-4 font-bold text-lg focus:ring-2 focus:ring-accent"
                    value={formData.priceUnit}
                    onChange={(e) => updateForm('priceUnit', e.target.value)}
                  >
                    <option value="/= Monthly">Monthly</option>
                    <option value="Lakh">Lakh</option>
                    <option value="Million">Million</option>
                  </select>
                </div>
                <Input 
                  className="h-16 text-xl rounded-2xl" 
                  placeholder="Agent Fee (e.g. 1/2 Month)"
                  value={formData.agentFee}
                  onChange={(e) => updateForm('agentFee', e.target.value)}
                />
                <Button className="w-full h-16 text-xl font-bold rounded-2xl bg-accent" onClick={() => setWizardStep(7)}>Next Step</Button>
                <Button variant="ghost" className="w-full h-12 text-muted-foreground underline" onClick={() => setWizardStep(7)}>Skip this Question</Button>
              </div>
            )}

            {wizardStep === 7 && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold">What's included?</h2>
                <div className="grid grid-cols-1 gap-3 max-h-[40vh] overflow-y-auto pr-2">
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
                        "flex items-center space-x-3 p-4 rounded-2xl border-2 transition-all cursor-pointer",
                        formData.amenities.includes(item) ? "bg-primary/10 border-primary" : "border-muted"
                      )}
                    >
                      <div className={cn("w-6 h-6 rounded-md border-2 flex items-center justify-center", formData.amenities.includes(item) ? "bg-primary border-primary" : "border-muted-foreground")}>
                        {formData.amenities.includes(item) && <Check className="text-white w-4 h-4" />}
                      </div>
                      <span className="text-lg font-medium">{item}</span>
                    </div>
                  ))}
                </div>
                <Button className="w-full h-16 text-xl font-bold rounded-2xl bg-accent" onClick={() => setWizardStep(8)}>Next Step</Button>
              </div>
            )}

            {wizardStep === 8 && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold">Who is this ideal for?</h2>
                <div className="grid grid-cols-2 gap-3">
                  {['Boys', 'Girls', 'Families', 'Professionals', 'Commercial', 'Storage'].map((audience) => (
                    <div 
                      key={audience} 
                      onClick={() => toggleAudience(audience)}
                      className={cn(
                        "flex flex-col items-center justify-center p-4 h-24 rounded-2xl border-2 transition-all cursor-pointer text-center",
                        formData.targetAudience.includes(audience) ? "bg-accent/10 border-accent" : "border-muted"
                      )}
                    >
                      <span className="font-bold text-lg">{audience}</span>
                      {formData.targetAudience.includes(audience) && <Badge className="mt-1 bg-accent">Selected</Badge>}
                    </div>
                  ))}
                </div>
                <Button className="w-full h-20 text-2xl font-black bg-primary rounded-2xl shadow-xl mt-4" onClick={handleFinishWizard}>
                  <Sparkles className="mr-2" /> Generate Ad
                </Button>
              </div>
            )}
          </div>

          {wizardStep > 1 && (
            <Button variant="ghost" onClick={() => setWizardStep(prev => prev === 2.5 ? 2 : Math.floor(prev - 1))} className="self-start text-muted-foreground">
              <ChevronLeft className="mr-1" /> Back
            </Button>
          )}
        </Card>
      )}

      {mode === 'processing' && (
        <div className="space-y-6 animate-in zoom-in-95 py-12">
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

      {mode === 'result' && (
        <div className="space-y-6 animate-in zoom-in-95">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 text-green-600 mb-2">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h2 className="text-3xl font-bold text-accent">Your Ad is Ready!</h2>
          </div>
          
          <Card className="bg-white border-2 border-primary/20 shadow-inner rounded-3xl p-8">
            <pre className="whitespace-pre-wrap font-body text-xl leading-relaxed text-slate-800">
              {generatedAd}
            </pre>
          </Card>

          <div className="grid grid-cols-1 gap-4">
            <Button size="lg" onClick={openWhatsApp} className="h-20 text-2xl font-bold bg-[#25D366] hover:bg-[#128C7E] text-white rounded-2xl shadow-xl">
              <Send className="w-8 h-8 mr-3" /> Send to WhatsApp
            </Button>
            <Button variant="outline" size="lg" onClick={copyToClipboard} className="h-16 text-xl font-bold border-primary text-primary rounded-2xl border-2">
              <Copy className="w-6 h-6 mr-3" /> Copy Ad Text
            </Button>
            <Button variant="ghost" onClick={resetAll} className="text-muted-foreground h-12 text-lg font-medium">
              <Trash2 className="w-5 h-5 mr-2" /> Discard & Start Over
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
