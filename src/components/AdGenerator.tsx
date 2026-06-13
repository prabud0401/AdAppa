"use client";

import React, { useState } from 'react';
import { generateRealEstateAd, type GenerateRealEstateAdInput } from '@/ai/flows/generate-real-estate-ad';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Copy, Send, Sparkles, Trash2, CheckCircle2, ChevronLeft, ChevronRight, Plus, Minus } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { Checkbox } from '@/components/ui/checkbox';

const DEAL_TYPES = ['Rent', 'Sale', 'Lease'] as const;
const PROPERTY_TYPES = ['House', 'Room', 'Apartment', 'Shop/Office'] as const;
const LOCATIONS = ['Wellawatte', 'Dehiwala', 'Bambalapitiya', 'Mount Lavinia', 'Ratmalana'] as const;
const AMENITIES_LIST = ['AC', 'Utilities Included', 'Parking', 'Roller Gate', 'CCTV', 'Fully Tiled'];

type Step = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export default function AdGenerator() {
  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [generatedAd, setGeneratedAd] = useState('');
  const { toast } = useToast();

  const [formData, setFormData] = useState<GenerateRealEstateAdInput>({
    dealType: 'Rent',
    propertyType: 'House',
    location: 'Wellawatte',
    roadName: '',
    rooms: 1,
    washrooms: 1,
    price: '',
    agentFee: '',
    amenities: [],
    extraDetails: '',
  });

  const nextStep = () => setStep((s) => (s + 1) as Step);
  const prevStep = () => setStep((s) => (s - 1) as Step);

  const handleGenerate = async () => {
    setLoading(true);
    setStep(9);
    try {
      const result = await generateRealEstateAd(formData);
      setGeneratedAd(result.formattedAd);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: "Something went wrong",
        description: "Please try again later.",
      });
      setStep(8);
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
    setStep(1);
    setGeneratedAd('');
    setFormData({
      dealType: 'Rent',
      propertyType: 'House',
      location: 'Wellawatte',
      roadName: '',
      rooms: 1,
      washrooms: 1,
      price: '',
      agentFee: '',
      amenities: [],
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

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
            <h2 className="text-2xl font-bold text-accent text-center">Is this for Rent or Sale?</h2>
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
            <Input
              value={formData.roadName}
              onChange={(e) => updateField('roadName', e.target.value)}
              placeholder="e.g. Malwatha Road, Near Temple..."
              className="h-16 text-xl rounded-xl border-2 px-6"
              autoFocus
            />
            <Button size="lg" className="w-full h-16 text-xl font-bold rounded-xl" onClick={nextStep} disabled={!formData.roadName}>
              Next Step <ChevronRight className="ml-2" />
            </Button>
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
                <Label className="text-lg font-bold mb-2 block">Price (e.g. 50,000rs or 45 Lakh)</Label>
                <Input
                  value={formData.price}
                  onChange={(e) => updateField('price', e.target.value)}
                  placeholder="Enter price..."
                  className="h-16 text-xl rounded-xl border-2 px-6"
                />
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
            <Button size="lg" className="w-full h-16 text-xl font-bold rounded-xl" onClick={nextStep} disabled={!formData.price || !formData.agentFee}>
              Next Step <ChevronRight className="ml-2" />
            </Button>
          </div>
        );
      case 7:
        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
            <h2 className="text-2xl font-bold text-accent text-center">What's included?</h2>
            <div className="grid grid-cols-1 gap-3">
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
                  <span className="text-xl font-medium">{amenity}</span>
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
            <h2 className="text-2xl font-bold text-accent text-center">Any Extra Details? (Optional)</h2>
            <Textarea
              value={formData.extraDetails}
              onChange={(e) => updateField('extraDetails', e.target.value)}
              placeholder="e.g. Suitable for boys, 6 months advance required..."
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
      case 9:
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
    }
  };

  return (
    <div className="relative">
      {step > 1 && step < 9 && (
        <Button
          variant="ghost"
          size="sm"
          onClick={prevStep}
          className="absolute -top-12 left-0 text-muted-foreground font-bold hover:bg-transparent px-0"
        >
          <ChevronLeft className="mr-1" /> Back
        </Button>
      )}
      
      {step < 9 && (
        <div className="mb-8 flex justify-between items-center bg-slate-100 h-2 rounded-full overflow-hidden">
          <div 
            className="h-full bg-primary transition-all duration-300" 
            style={{ width: `${(step / 8) * 100}%` }}
          />
        </div>
      )}

      {renderStep()}
    </div>
  );
}
