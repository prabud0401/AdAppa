"use client";

import React, { useState } from 'react';
import { generateRealEstateAd } from '@/ai/flows/generate-real-estate-ad';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Copy, Send, Sparkles, Trash2, CheckCircle2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

type PropertyType = 'Standard' | 'Commercial' | 'Single Room' | 'Urgent';

export default function AdGenerator() {
  const [details, setDetails] = useState('');
  const [type, setType] = useState<PropertyType>('Standard');
  const [loading, setLoading] = useState(false);
  const [generatedAd, setGeneratedAd] = useState('');
  const { toast } = useToast();

  const handleGenerate = async () => {
    if (!details.trim()) {
      toast({
        variant: 'destructive',
        title: "Text area is empty",
        description: "Please type some property details first.",
      });
      return;
    }

    setLoading(true);
    try {
      const result = await generateRealEstateAd({
        propertyDetails: details,
        propertyType: type,
      });
      
      const signature = "\n\n📞 *Contact Appa* for viewing and more information. We are here to help you find your dream home!";
      setGeneratedAd(result.formattedAd + signature);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: "Something went wrong",
        description: "Please try again later.",
      });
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
    setDetails('');
    setGeneratedAd('');
  };

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <Label htmlFor="details" className="text-xl font-bold text-accent block">
          Step 1: Write Property Details
        </Label>
        <Textarea
          id="details"
          placeholder="e.g., 3 bed flat in Ikeja, 45m, parking available, neat compound..."
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          className="min-h-[200px] text-lg p-4 bg-[#F8FAFC] border-2 focus:border-primary transition-all rounded-xl"
        />
      </div>

      <div className="space-y-4">
        <Label htmlFor="type" className="text-xl font-bold text-accent block">
          Step 2: Ad Style
        </Label>
        <Select value={type} onValueChange={(val) => setType(val as PropertyType)}>
          <SelectTrigger className="w-full h-14 text-lg border-2 rounded-xl">
            <SelectValue placeholder="Select property type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Standard" className="text-lg py-3">🏠 Standard Ad</SelectItem>
            <SelectItem value="Commercial" className="text-lg py-3">🏢 Commercial Shop/Office</SelectItem>
            <SelectItem value="Single Room" className="text-lg py-3">🛌 Single Room/Self-Contain</SelectItem>
            <SelectItem value="Urgent" className="text-lg py-3">⚡ Urgent Listing</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-4">
        <Button 
          size="lg" 
          onClick={handleGenerate} 
          disabled={loading}
          className="h-16 text-xl font-bold rounded-xl bg-primary hover:bg-primary/90 shadow-lg"
        >
          {loading ? (
            <div className="flex items-center space-x-2">
              <Sparkles className="animate-spin w-6 h-6" />
              <span>Formatting Ad...</span>
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <Sparkles className="w-6 h-6 stroke-[2.5]" />
              <span>Make Professional Ad</span>
            </div>
          )}
        </Button>
        
        {details && (
          <Button variant="ghost" onClick={resetForm} className="text-muted-foreground h-12 text-lg font-medium">
            <Trash2 className="w-5 h-5 mr-2" />
            Clear and Start Over
          </Button>
        )}
      </div>

      {(loading || generatedAd) && (
        <div className="pt-8 border-t-2 border-dashed space-y-4">
          <Label className="text-xl font-bold text-accent block flex items-center gap-2">
            {loading ? 'Generating Preview...' : <><CheckCircle2 className="text-green-600 w-6 h-6" /> Your Ready Ad</>}
          </Label>
          
          <Card className="relative overflow-hidden bg-white border-2 border-primary/20 shadow-inner rounded-xl">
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

          {!loading && generatedAd && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
              <Button 
                variant="outline" 
                size="lg" 
                onClick={copyToClipboard}
                className="h-14 text-lg font-bold border-primary text-primary hover:bg-primary/5 rounded-xl border-2"
              >
                <Copy className="w-5 h-5 mr-2 stroke-[2.5]" />
                Copy to Phone
              </Button>
              <Button 
                size="lg" 
                onClick={openWhatsApp}
                className="h-14 text-lg font-bold bg-[#25D366] hover:bg-[#128C7E] text-white rounded-xl shadow-md border-none"
              >
                <Send className="w-5 h-5 mr-2 stroke-[2.5]" />
                Send to WhatsApp
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
