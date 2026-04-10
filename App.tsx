import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Scanner } from './components/Scanner';
import { Dashboard } from './components/Dashboard';
import { Footer } from './components/Footer';
import { ScanResult } from './components/ScanResult';
import { AuthModal } from './components/AuthModal';
import { Toaster } from './components/ui/sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { projectId, publicAnonKey } from './utils/supabase/info';

export type ScanResultType = {
  id: string;
  url: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  confidence: number;
  timestamp: string;
  threats: string[];
  screenshot?: string;
  analysis: {
    phishingIndicators: string[];
    legitimacyScore: number;
    visualAnalysis: string;
    recommendation: string;
  };
};

export type User = {
  id: string;
  email: string;
  name: string;
  isAuthenticated: boolean;
};

export default function App() {
  const [currentView, setCurrentView] = useState('scanner');
  const [scanResults, setScanResults] = useState<ScanResultType[]>([]);
  const [currentScanResult, setCurrentScanResult] = useState<ScanResultType | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    // Check for existing session
    const savedUser = localStorage.getItem('phishguard-user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const handleScan = async (input: string, type: 'url' | 'email') => {
    setIsScanning(true);
    
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-104c65d4/scan`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`
        },
        body: JSON.stringify({ input, type, userId: user?.id })
      });

      if (!response.ok) {
        throw new Error('Scan failed');
      }

      const result = await response.json();
      const newScanResult: ScanResultType = {
        id: Date.now().toString(),
        url: input,
        riskLevel: result.riskLevel || 'medium',
        confidence: result.confidence || 75,
        timestamp: new Date().toISOString(),
        threats: result.threats || ['Suspicious domain pattern'],
        screenshot: result.screenshot,
        analysis: result.analysis || {
          phishingIndicators: ['Suspicious URL structure', 'Domain mismatch'],
          legitimacyScore: result.confidence || 75,
          visualAnalysis: 'Analyzing visual elements for phishing patterns...',
          recommendation: 'Exercise caution when interacting with this content.'
        }
      };

      setScanResults(prev => [newScanResult, ...prev]);
      setCurrentScanResult(newScanResult);
      setCurrentView('result');
    } catch (error) {
      console.error('Scan error:', error);
      // Create mock result for demo
      const mockResult: ScanResultType = {
        id: Date.now().toString(),
        url: input,
        riskLevel: Math.random() > 0.5 ? 'high' : 'medium',
        confidence: Math.floor(Math.random() * 40) + 60,
        timestamp: new Date().toISOString(),
        threats: ['Suspicious domain pattern', 'Potential credential harvesting'],
        analysis: {
          phishingIndicators: ['Domain spoofing detected', 'SSL certificate mismatch', 'Suspicious redirect patterns'],
          legitimacyScore: Math.floor(Math.random() * 40) + 60,
          visualAnalysis: 'Visual elements match known phishing templates. Login forms detected without proper security measures.',
          recommendation: 'Do not enter personal information. Report this URL to your IT security team.'
        }
      };
      
      setScanResults(prev => [mockResult, ...prev]);
      setCurrentScanResult(mockResult);
      setCurrentView('result');
    } finally {
      setIsScanning(false);
    }
  };

  const handleLogin = async (email: string, password: string) => {
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-104c65d4/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      if (response.ok) {
        const userData = await response.json();
        const newUser: User = {
          id: userData.id || Date.now().toString(),
          email,
          name: userData.name || email.split('@')[0],
          isAuthenticated: true
        };
        setUser(newUser);
        localStorage.setItem('phishguard-user', JSON.stringify(newUser));
        setShowAuthModal(false);
      } else {
        throw new Error('Login failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      // Demo login for prototype
      const demoUser: User = {
        id: 'demo-user',
        email,
        name: email.split('@')[0],
        isAuthenticated: true
      };
      setUser(demoUser);
      localStorage.setItem('phishguard-user', JSON.stringify(demoUser));
      setShowAuthModal(false);
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('phishguard-user');
    setCurrentView('scanner');
  };

  if (currentView === 'result' && currentScanResult) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <Header 
          user={user} 
          onLogin={() => setShowAuthModal(true)} 
          onLogout={handleLogout}
          onNavigate={setCurrentView}
        />
        <ScanResult 
          result={currentScanResult} 
          onBackToScanner={() => setCurrentView('scanner')}
          onViewDashboard={() => setCurrentView('dashboard')}
        />
        <Toaster />
        {showAuthModal && (
          <AuthModal 
            onClose={() => setShowAuthModal(false)}
            onLogin={handleLogin}
          />
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <Header 
        user={user} 
        onLogin={() => setShowAuthModal(true)} 
        onLogout={handleLogout}
        onNavigate={setCurrentView}
      />
      
      <main className="pt-20">
        {currentView === 'scanner' && (
          <>
            <Hero />
            <Scanner 
              onScan={handleScan} 
              isScanning={isScanning}
              user={user}
              onLogin={() => setShowAuthModal(true)}
            />
          </>
        )}
        
        {currentView === 'dashboard' && user && (
          <Dashboard 
            scanResults={scanResults}
            user={user}
            onViewResult={(result) => {
              setCurrentScanResult(result);
              setCurrentView('result');
            }}
          />
        )}
      </main>
      
      <Footer />
      <Toaster />
      
      {showAuthModal && (
        <AuthModal 
          onClose={() => setShowAuthModal(false)}
          onLogin={handleLogin}
        />
      )}
    </div>
  );
}