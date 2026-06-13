import AdGenerator from '@/components/AdGenerator';
import { Home, Phone, Share2 } from 'lucide-react';

export default function Page() {
  return (
    <div className="flex-1 flex flex-col max-w-2xl mx-auto w-full px-4 py-8 md:py-12 space-y-8">
      <header className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary mb-4">
          <Share2 className="w-8 h-8 text-white stroke-[2.5]" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight text-primary font-headline">AdAppa</h1>
        <p className="text-xl text-muted-foreground font-medium">Professional ads, made simple.</p>
      </header>

      <div className="bg-white rounded-2xl shadow-xl border border-border p-6 md:p-8">
        <AdGenerator />
      </div>

      <footer className="text-center pt-8 pb-4">
        <div className="inline-flex items-center space-x-2 text-muted-foreground">
          <Phone className="w-5 h-5" />
          <span className="text-sm font-medium">Powered by Gemini AI</span>
        </div>
      </footer>
    </div>
  );
}
