"use client";

import React, { useState, useEffect, useRef } from 'react';
import { generateRealEstateAd, type GenerateRealEstateAdInput } from '@/ai/flows/generate-real-estate-ad';
import { chatListing, type ChatListingOutput } from '@/ai/flows/chat-listing-flow';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { 
  Copy, Send, Sparkles, Trash2, CheckCircle2, 
  ChevronLeft, ChevronRight, Plus, Minus, 
  MessageSquare, ClipboardList, SendHorizonal, Bot, User 
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';

const DEAL_TYPES = ['Rent', 'Sale', 'Lease'] as const;
const PROPERTY_TYPES = ['House', 'Room', 'Apartment', 'Shop/Office'] as const;
const OCCUPANCY_TYPES = ['Single Occupancy', 'Per Person Sharing', '2 Persons Sharing'] as const;
const LOCATIONS = ['Wellawatte', 'Dehiwala', 'Bambalapitiya', 'Mount Lavinia', 'Ratmalana'] as const;
const PRICE_UNITS = ['/= Monthly', 'Lakh', 'Million'] as const;
const AMENITIES_LIST = [
  'AC', 'Utilities Included', 'Parking', 'Roller Gate', 'CCTV', 'Fully Tiled',
  'Separate Entrance', 'Near Galle Road', 'Marine Drive Side', 'Beach Side',
  'With Lift / Elevator', '6 Months Advance', '3 Months Advance'
];
const TARGET_AUDIENCES = ['Boys', 'Girls', 'Families', 'Working Professionals', 'Office / Commercial Use', 'Stockroom / Storage'];

type Message = {
  role: 'user' | 'model';
  text: string;
};

export default function AdGenerator() {
  const [mode, setMode] = useState<'selection' | 'form' | 'chat'>('selection');
  const [step, setStep] = useState<number>(1);
  const [loading, setLoading] = useState(false);
  const [generatedAd, setGeneratedAd] = useState('');
  const { toast } = useToast();

  // Chat specific state
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isChatReady, setIsChatReady] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState<GenerateRealEstateAdInput>({
    dealType: 'Rent',
    propertyType: 'House',
    occupancyType: undefined,
    location: 'Wellawatte',
    roadName: '',
    rooms: 1,
    washrooms: 1,
    price: '',
    priceUnit: '/= Monthly',
    agentFee: '',
    amenities: [],
    targetAudience: [],
    extraDetails: '',
  });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const startChatMode = async () => {
    setMode('chat');
    setLoading(true);
    try {
      const result = await chatListing({
        history: [],
        currentData: formData,
      });
      setMessages([{ role: 'model', text: result.reply }]);
    } catch (error) {
      toast({ variant: 'destructive', title: "Chat failed to start" });
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || loading) return;

    const newMessages = [...messages, { role: 'user', text: inputMessage } as Message];
    setMessages(newMessages);
    setInputMessage('');
    setLoading(true);

    try {
      const result = await chatListing({
        history: newMessages,
        currentData: formData,
      });
      setMessages([...newMessages, { role: 'model', text: result.reply }]);
      setFormData(result.extractedData);
      setIsChatReady(result.isReady);
    } catch (error) {
      toast({ variant: 'destructive', title: "AI failed to respond" });
    } finally {
      setLoading(false);
    }
  };

  const nextStep = () => {
    if (step === 2 && formData.propertyType === 'Room') {
      setStep(2.5);
    } else if (step === 2.5) {
      setStep(3);
    } else {
      setStep((s) => s + 1);
    }
  };

  const prevStep = () => {
    if (step === 3 && formData.propertyType === 'Room') {
      setStep(2.5);
    } else if (step === 2.5) {
      setStep(2);
    } else {
      setStep((s) => s - 1);
    }
  };

  const skipStep = (fields: (keyof GenerateRealEstateAdInput)[]) => {
    const updatedData = { ...formData };
    fields.forEach(field => {
      if (Array.isArray(updatedData[field])) {
        (updatedData[field] as any) = [];
      } else {
        (updatedData[field] as any) = '';
      }
    });
    setFormData(updatedData);
    nextStep();
  };

  const handleGenerate = async () => {
    setLoading(true);
    setStep(10);
    try {
      const result = await generateRealEstateAd(formData);
      setGeneratedAd(result.formattedAd);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: "Something went wrong",
        description: "Please try again later.",
      });
      setStep(9);
    } finally {
      setLoading(false);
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

  const resetForm = () => {
    setMode('selection');
    setStep(1);
    setGeneratedAd('');
    setMessages([]);
    setIsChatReady(false);
    setFormData({
      dealType: 'Rent',
      propertyType: 'House',
      occupancyType: undefined,
      location: 'Wellawatte',
      roadName: '',
      rooms: 1,
      washrooms: 1,
      price: '',
      priceUnit: '/= Monthly',
      agentFee: '',
      amenities: [],
      targetAudience: [],
      extraDetails: '',
    });
  };

  const updateField = (field: keyof GenerateRealEstateAdInput, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const toggleAmenity = (amenity: string) => {
    const current = formData.amenities;
    if (current.includes(amenity)) {
      updateField('amenities', current.filter(a => a !== amenity));
    } else {
      updateField('amenities', [...current, amenity]);
    }
  };

  const toggleAudience = (audience: string) => {
    const current = formData.targetAudience;
    if (current.includes(audience)) {
      updateField('targetAudience', current.filter(a => a !== audience));
    } else {
      updateField('targetAudience', [...current, audience]);
    }
  };

  const renderSelection = () => (
    <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500">
      <div className="text-center space-y-4">
        <h2 className="text-3xl font-bold text-primary">Welcome to AdAppa</h2>
        <p className="text-lg text-muted-foreground">How would you like to create your ad today?</p>
      </div>
      <div className="grid grid-cols-1 gap-6">
        <Button
          variant="outline"
          className="h-32 flex flex-col items-center justify-center space-y-3 rounded-2xl border-2 border-primary/20 hover:border-primary hover:bg-primary/5 transition-all group"
          onClick={() => setMode('form')}
        >
          <ClipboardList className="w-10 h-10 text-primary group-hover:scale-110 transition-transform" />
          <div className="text-center">
            <span className="block text-xl font-bold text-primary">📋 Step-by-Step Form</span>
            <span className="text-sm text-muted-foreground">Simple guided questions</span>
          </div>
        </Button>
        <Button
          variant="outline"
          className="h-32 flex flex-col items-center justify-center space-y-3 rounded-2xl border-2 border-accent/20 hover:border-accent hover:bg-accent/5 transition-all group"
          onClick={startChatMode}
        >
          <MessageSquare className="w-10 h-10 text-accent group-hover:scale-110 transition-transform" />
          <div className="text-center">
            <span className="block text-xl font-bold text-accent">💬 Conversational AI Mode</span>
            <span className="text-sm text-muted-foreground">Just chat like you do on WhatsApp</span>
          </div>
        </Button>
      </div>
    </div>
  );

  const renderChat = () => (
    <div className="flex flex-col h-[600px] animate-in slide-in-from-right-4 duration-500">
      <div className="flex items-center space-x-3 mb-4 p-4 bg-accent/5 rounded-xl border border-accent/10">
        <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center">
          <Bot className="text-white w-6 h-6" />
        </div>
        <div>
          <h3 className="font-bold text-accent">AdAppa AI Assistant</h3>
          <p className="text-xs text-muted-foreground">Ask me anything about your property</p>
        </div>
      </div>

      <ScrollArea className="flex-1 pr-4 mb-4">
        <div className="space-y-4">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={cn(
                "flex w-full",
                msg.role === 'user' ? "justify-end" : "justify-start"
              )}
            >
              <div
                className={cn(
                  "max-w-[85%] p-4 rounded-2xl text-lg shadow-sm",
                  msg.role === 'user'
                    ? "bg-primary text-white rounded-tr-none"
                    : "bg-white border-2 border-slate-100 text-slate-800 rounded-tl-none"
                )}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-white border-2 border-slate-100 p-4 rounded-2xl rounded-tl-none shadow-sm">
                <div className="flex space-x-2">
                  <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce [animation-delay:-.3s]" />
                  <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce [animation-delay:-.5s]" />
                </div>
              </div>
            </div>
          )}
          <div ref={scrollRef} />
        </div>
      </ScrollArea>

      <div className="space-y-4">
        {isChatReady && !loading && (
          <Button 
            className="w-full h-16 text-xl font-bold bg-accent hover:bg-accent/90 shadow-lg animate-in fade-in slide-in-from-bottom-2"
            onClick={handleGenerate}
          >
            <Sparkles className="mr-2" /> Compile & Format WhatsApp Ad
          </Button>
        )}

        <div className="flex space-x-2">
          <Input
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            placeholder="Type your answer here..."
            className="h-16 text-xl rounded-2xl border-2 px-6 flex-1 shadow-sm"
          />
          <Button 
            size="icon" 
            className="h-16 w-16 rounded-2xl bg-primary shadow-lg"
            onClick={handleSendMessage}
            disabled={loading || !inputMessage.trim()}
          >
            <SendHorizonal className="w-8 h-8" />
          </Button>
        </div>
      </div>
      
      <Button 
        variant="ghost" 
        onClick={() => setMode('selection')} 
        className="mt-4 text-muted-foreground hover:bg-transparent"
      >
        <ChevronLeft className="mr-1" /> Back to Selection
      </Button>
    </div>
  );

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
            <h2 className="text-2xl font-bold text-accent text-center">Is this for Rent, Sale or Lease?</h2>
            <div className="grid grid-cols-1 gap-4">
              {DEAL_TYPES.map((type) => (
                <Button
                  key={type}
                  variant={formData.dealType === type ? 'default' : 'outline'}
                  className={cn("h-20 text-xl font-bold rounded-2xl border-2 transition-all", formData.dealType === type && "scale-105 shadow-md")}
                  onClick={() => { updateField('dealType', type); nextStep(); }}
                >
                  {type}
                </Button>
              ))}
            </div>
          </div>
        );
      case 2:
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
            <h2 className="text-2xl font-bold text-accent text-center">What kind of property?</h2>
            <div className="grid grid-cols-1 gap-4">
              {PROPERTY_TYPES.map((type) => (
                <Button
                  key={type}
                  variant={formData.propertyType === type ? 'default' : 'outline'}
                  className={cn("h-20 text-xl font-bold rounded-2xl border-2 transition-all", formData.propertyType === type && "scale-105 shadow-md")}
                  onClick={() => { updateField('propertyType', type); nextStep(); }}
                >
                  {type}
                </Button>
              ))}
            </div>
          </div>
        );
      case 2.5:
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
            <h2 className="text-2xl font-bold text-accent text-center">Occupancy Type</h2>
            <div className="grid grid-cols-1 gap-4">
              {OCCUPANCY_TYPES.map((type) => (
                <Button
                  key={type}
                  variant={formData.occupancyType === type ? 'default' : 'outline'}
                  className={cn("h-20 text-xl font-bold rounded-2xl border-2 transition-all", formData.occupancyType === type && "scale-105 shadow-md")}
                  onClick={() => { updateField('occupancyType', type); nextStep(); }}
                >
                  {type}
                </Button>
              ))}
            </div>
          </div>
        );
      case 3:
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
            <h2 className="text-2xl font-bold text-accent text-center">Where is it located?</h2>
            <div className="grid grid-cols-1 gap-4">
              {LOCATIONS.map((loc) => (
                <Button
                  key={loc}
                  variant={formData.location === loc ? 'default' : 'outline'}
                  className={cn("h-16 text-xl font-bold rounded-2xl border-2 transition-all", formData.location === loc && "scale-105 shadow-md")}
                  onClick={() => { updateField('location', loc); nextStep(); }}
                >
                  {loc}
                </Button>
              ))}
            </div>
          </div>
        );
      case 4:
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
            <h2 className="text-2xl font-bold text-accent text-center">Road Name or Landmark?</h2>
            <p className="text-center text-muted-foreground -mt-4">Specify the street or a nearby building.</p>
            <Input
              value={formData.roadName}
              onChange={(e) => updateField('roadName', e.target.value)}
              placeholder="e.g. Malwatha Road, Near Nithyakalyani Jewellery..."
              className="h-16 text-xl rounded-xl border-2 px-6"
              autoFocus
            />
            <div className="space-y-3">
              <Button size="lg" className="w-full h-16 text-xl font-bold rounded-xl" onClick={nextStep} disabled={!formData.roadName}>
                Next Step <ChevronRight className="ml-2" />
              </Button>
              <Button variant="outline" size="lg" className="w-full h-14 text-lg font-bold rounded-xl border-2 text-primary" onClick={() => skipStep(['roadName'])}>
                Skip this Question
              </Button>
            </div>
          </div>
        );
      case 5:
        return (
          <div className="space-y-8 animate-in fade-in slide-in-from-right-4">
            <h2 className="text-2xl font-bold text-accent text-center">Rooms and Washrooms</h2>
            <div className="space-y-8">
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border-2">
                <span className="text-xl font-bold">Bedrooms</span>
                <div className="flex items-center space-x-6">
                  <Button variant="outline" size="icon" className="h-12 w-12 rounded-full border-2" onClick={() => updateField('rooms', Math.max(0, formData.rooms - 1))}><Minus /></Button>
                  <span className="text-3xl font-bold w-8 text-center">{formData.rooms}</span>
                  <Button variant="outline" size="icon" className="h-12 w-12 rounded-full border-2" onClick={() => updateField('rooms', formData.rooms + 1)}><Plus /></Button>
                </div>
              </div>
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border-2">
                <span className="text-xl font-bold">Washrooms</span>
                <div className="flex items-center space-x-6">
                  <Button variant="outline" size="icon" className="h-12 w-12 rounded-full border-2" onClick={() => updateField('washrooms', Math.max(0, formData.washrooms - 1))}><Minus /></Button>
                  <span className="text-3xl font-bold w-8 text-center">{formData.washrooms}</span>
                  <Button variant="outline" size="icon" className="h-12 w-12 rounded-full border-2" onClick={() => updateField('washrooms', formData.washrooms + 1)}><Plus /></Button>
                </div>
              </div>
            </div>
            <Button size="lg" className="w-full h-16 text-xl font-bold rounded-xl" onClick={nextStep}>
              Next Step <ChevronRight className="ml-2" />
            </Button>
          </div>
        );
      case 6:
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
            <h2 className="text-2xl font-bold text-accent text-center">Price & Agent Fees</h2>
            <div className="space-y-4">
              <div>
                <Label className="text-lg font-bold mb-2 block">Price</Label>
                <div className="flex space-x-2">
                  <Input
                    value={formData.price}
                    onChange={(e) => updateField('price', e.target.value)}
                    placeholder="Enter amount..."
                    className="h-16 text-xl rounded-xl border-2 px-6 flex-1"
                  />
                  <div className="flex flex-col space-y-1">
                    {PRICE_UNITS.map(unit => (
                      <Button
                        key={unit}
                        variant={formData.priceUnit === unit ? 'default' : 'outline'}
                        size="sm"
                        className="h-8 text-xs px-2"
                        onClick={() => updateField('priceUnit', unit)}
                      >
                        {unit}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <Label className="text-lg font-bold mb-2 block">Agent Fee (e.g. 1/2 Month or 3%)</Label>
                <Input
                  value={formData.agentFee}
                  onChange={(e) => updateField('agentFee', e.target.value)}
                  placeholder="Enter fee..."
                  className="h-16 text-xl rounded-xl border-2 px-6"
                />
              </div>
            </div>
            <div className="space-y-3">
              <Button size="lg" className="w-full h-16 text-xl font-bold rounded-xl" onClick={nextStep} disabled={!formData.price && !formData.agentFee}>
                Next Step <ChevronRight className="ml-2" />
              </Button>
              <Button variant="outline" size="lg" className="w-full h-14 text-lg font-bold rounded-xl border-2 text-primary" onClick={() => skipStep(['price', 'agentFee'])}>
                Skip this Question
              </Button>
            </div>
          </div>
        );
      case 7:
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
            <h2 className="text-2xl font-bold text-accent text-center">What's included?</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {AMENITIES_LIST.map((amenity) => (
                <div
                  key={amenity}
                  onClick={() => toggleAmenity(amenity)}
                  className={cn(
                    "flex items-center space-x-3 p-4 rounded-xl border-2 cursor-pointer transition-all",
                    formData.amenities.includes(amenity) ? "bg-primary/10 border-primary" : "bg-white border-slate-200"
                  )}
                >
                  <Checkbox checked={formData.amenities.includes(amenity)} />
                  <span className="text-lg font-medium">{amenity}</span>
                </div>
              ))}
            </div>
            <Button size="lg" className="w-full h-16 text-xl font-bold rounded-xl" onClick={nextStep}>
              Next Step <ChevronRight className="ml-2" />
            </Button>
          </div>
        );
      case 8:
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
            <h2 className="text-2xl font-bold text-accent text-center">Who is this ideal for?</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {TARGET_AUDIENCES.map((audience) => (
                <div
                  key={audience}
                  onClick={() => toggleAudience(audience)}
                  className={cn(
                    "flex items-center space-x-3 p-4 rounded-xl border-2 cursor-pointer transition-all",
                    formData.targetAudience.includes(audience) ? "bg-primary/10 border-primary" : "bg-white border-slate-200"
                  )}
                >
                  <Checkbox checked={formData.targetAudience.includes(audience)} />
                  <span className="text-lg font-medium">{audience}</span>
                </div>
              ))}
            </div>
            <Button size="lg" className="w-full h-16 text-xl font-bold rounded-xl" onClick={nextStep}>
              Next Step <ChevronRight className="ml-2" />
            </Button>
          </div>
        );
      case 9:
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
            <h2 className="text-2xl font-bold text-accent text-center">Any Extra Details? (Optional)</h2>
            <Textarea
              value={formData.extraDetails}
              onChange={(e) => updateField('extraDetails', e.target.value)}
              placeholder="e.g. High security, 24/7 water, 5 mins to station..."
              className="min-h-[150px] text-xl p-4 rounded-xl border-2"
            />
            <Button 
              size="lg" 
              className="w-full h-16 text-xl font-bold rounded-xl bg-primary shadow-lg" 
              onClick={handleGenerate}
            >
              <Sparkles className="mr-2" /> Generate Professional Ad
            </Button>
          </div>
        );
      case 10:
        return (
          <div className="space-y-6 animate-in zoom-in-95">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-green-100 text-green-600 mb-2">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-bold text-accent">Your Ad is Ready!</h2>
            </div>
            
            <Card className="relative overflow-hidden bg-white border-2 border-primary/20 shadow-inner rounded-xl min-h-[200px]">
              {loading ? (
                <div className="p-6 space-y-3">
                  <Skeleton className="h-6 w-3/4 bg-slate-100" />
                  <Skeleton className="h-6 w-full bg-slate-100" />
                  <Skeleton className="h-6 w-2/3 bg-slate-100" />
                  <Skeleton className="h-6 w-5/6 bg-slate-100" />
                  <div className="animate-shimmer absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent bg-[length:200%_100%]" />
                </div>
              ) : (
                <div className="p-6">
                  <pre className="whitespace-pre-wrap font-body text-lg leading-relaxed text-slate-800">
                    {generatedAd}
                  </pre>
                </div>
              )}
            </Card>

            {!loading && (
              <div className="grid grid-cols-1 gap-4">
                <Button 
                  size="lg" 
                  onClick={openWhatsApp}
                  className="h-16 text-xl font-bold bg-[#25D366] hover:bg-[#128C7E] text-white rounded-xl shadow-md border-none"
                >
                  <Send className="w-6 h-6 mr-2" />
                  Send to WhatsApp
                </Button>
                <Button 
                  variant="outline" 
                  size="lg" 
                  onClick={copyToClipboard}
                  className="h-14 text-lg font-bold border-primary text-primary rounded-xl border-2"
                >
                  <Copy className="w-5 h-5 mr-2" />
                  Copy Text
                </Button>
                <Button variant="ghost" onClick={resetForm} className="text-muted-foreground h-12 text-lg font-medium">
                  <Trash2 className="w-5 h-5 mr-2" />
                  Start Over
                </Button>
              </div>
            )}
          </div>
        );
      default:
        return null;
    }
  };

  if (mode === 'selection') return renderSelection();
  if (mode === 'chat') return renderChat();

  return (
    <div className="relative">
      {step > 1 && step < 10 && (
        <Button
          variant="ghost"
          size="sm"
          onClick={prevStep}
          className="absolute -top-12 left-0 text-muted-foreground font-bold hover:bg-transparent px-0"
        >
          <ChevronLeft className="mr-1" /> Back
        </Button>
      )}

      {step < 10 && (
        <div className="mb-8 flex justify-between items-center bg-slate-100 h-2 rounded-full overflow-hidden">
          <div 
            className="h-full bg-primary transition-all duration-300" 
            style={{ width: `${(step / 9) * 100}%` }}
          />
        </div>
      )}

      {renderStep()}
    </div>
  );
}
