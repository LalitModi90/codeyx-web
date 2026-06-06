"use client";
import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import AuthVisuals from '@/components/AuthVisuals';
import { SignIn, useAuth } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';

import { useTheme } from '@/components/ThemeProvider';

export default function LoginPage() {
  const { theme } = useTheme();
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();

  React.useEffect(() => {
    if (isLoaded && isSignedIn) {
      router.replace('/dashboard');
    }
  }, [isLoaded, isSignedIn, router]);
  
  return (
    <main className="min-h-screen flex bg-[var(--background)]">
      <AuthVisuals type="login" />
      
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 relative">
        <Link href="/" className="absolute top-8 left-8 flex items-center gap-2 text-[var(--text-muted)] hover:text-primary transition-colors">
          ← Back to Home
        </Link>
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md relative group"
        >
          {/* Border glow in dark mode */}
          <div className="absolute -inset-1 bg-gradient-to-r from-primary/0 via-primary/20 to-primary/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none rounded-3xl blur-md"></div>
          
          <div className="relative z-10 flex justify-center">
            <SignIn 
              routing="hash"
              appearance={{
                layout: {
                  logoImageUrl: theme === 'dark' ? '/assets/logo-dark-them.png' : '/assets/logo-light-Them.png',
                  logoPlacement: 'inside'
                },
                elements: {
                  rootBox: "w-full",
                  card: "bg-[var(--card-bg)]/80 backdrop-blur-xl border border-[var(--border-color)] shadow-2xl rounded-3xl w-full",
                  logoBox: "h-36 w-full flex justify-center items-center mb-0 overflow-hidden",
                  logoImage: "h-36 w-auto object-contain scale-[1.5]",
                  headerTitle: "text-[var(--text-main)]",
                  headerSubtitle: "text-[var(--text-muted)]",
                  socialButtonsBlockButton: "border-[var(--border-color)] hover:bg-[var(--border-color)]/20 !text-[var(--text-main)] transition-colors",
                  socialButtonsBlockButtonText: "!text-[var(--text-main)] font-semibold",
                  dividerLine: "bg-[var(--border-color)]",
                  dividerText: "text-[var(--text-muted)]",
                  formFieldLabel: "text-[var(--text-muted)]",
                  formFieldInput: "!bg-[var(--background)] border-[var(--border-color)] !text-[var(--text-main)] focus:border-primary focus:ring-primary",
                  formButtonPrimary: "bg-gradient-to-r from-orange-500 to-orange-400 hover:opacity-90 shadow-lg shadow-orange-500/25 !text-white font-bold",
                  footerActionText: "text-[var(--text-muted)]",
                  footerActionLink: "text-primary hover:text-orange-400 font-semibold",
                },
                variables: {
                  colorPrimary: "#FF8A00",
                  colorText: theme === 'dark' ? '#ffffff' : '#111827',
                  colorTextSecondary: theme === 'dark' ? '#9CA3AF' : '#4B5563',
                  colorBackground: theme === 'dark' ? '#111827' : '#ffffff',
                  colorInputBackground: theme === 'dark' ? '#0F172A' : '#ffffff',
                  colorInputText: theme === 'dark' ? '#ffffff' : '#111827',
                }
              }}
            />
          </div>
        </motion.div>
      </div>
    </main>
  );
}
