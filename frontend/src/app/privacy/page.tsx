import React from 'react';
import TopNavbar from '../../components/shared/TopNavbar';
import Footer from '../../components/Footer';

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen flex flex-col bg-[#0B0C10] text-[#FAFAFA]">
      <TopNavbar />
      <div className="flex-1 max-w-4xl mx-auto px-4 py-24 w-full">
        <h1 className="text-4xl font-bold mb-4 text-white">Privacy Policy</h1>
        <p className="text-[var(--text-muted)] mb-8">Last updated: June 8, 2026</p>
        
        <div className="prose prose-invert max-w-none space-y-6 text-gray-300 text-sm leading-relaxed">
          <p>
            At Codeyx, accessible from codeyx-web.vercel.app, one of our main priorities is the privacy of our visitors. This Privacy Policy document contains types of information that is collected and recorded by Codeyx and how we use it. If you have additional questions or require more information about our Privacy Policy, do not hesitate to contact us.
          </p>

          <h2 className="text-2xl font-bold text-white mt-8">Information We Collect</h2>
          <p>
            The personal information that you are asked to provide, and the reasons why you are asked to provide it, will be made clear to you at the point we ask you to provide it.
          </p>
          <ul className="list-disc pl-6 space-y-2">
            <li>
              <strong>Account Information:</strong> When you register for an account, we collect authentication data such as your name, email address, and profile picture. This authentication flow is securely managed by our third-party provider, <strong>Clerk</strong>.
            </li>
            <li>
              <strong>Developer Profile Data:</strong> We collect details about your education and career, such as your college/university, degree, branch, graduation year, skills, and optional bio.
            </li>
            <li>
              <strong>Coding Integrations:</strong> If you connect your public developer profiles (including GitHub, LeetCode, Codeforces, CodeChef, and GeeksforGeeks), we sync and store your public solving activity, submission statistics, and repository metrics to populate your unified analytics dashboard.
            </li>
          </ul>

          <h2 className="text-2xl font-bold text-white mt-8">How We Use Your Information</h2>
          <p>We use the collected data to provide, operate, and optimize Codeyx services, specifically to:</p>
          <ul className="list-disc pl-6 space-y-2">
            <li>Generate personalized coding progress insights and algorithmic study roadmaps using AI models.</li>
            <li>Enable peer interaction, following features, and public portfolio page discovery.</li>
            <li>Monitor and prevent abuse, ensuring the stability and performance of our services.</li>
            <li>Maintain, personalize, and improve our website experience.</li>
          </ul>

          <h2 className="text-2xl font-bold text-white mt-8">Cookies and Tracking Technologies</h2>
          <p>
            Codeyx utilizes cookies and local storage to keep you authenticated, store your UI preferences (like theme state), and cache profile data locally on your device to improve performance. For shared or public devices, our system is configured to clear these local caches automatically upon signing out.
          </p>

          <h2 className="text-2xl font-bold text-white mt-8">Google AdSense & Third-Party Advertising</h2>
          <p>
            We may display advertisements served by Google AdSense on our platform. Google, as a third-party vendor, uses cookies to serve ads on Codeyx. Google's use of advertising cookies enables it and its partners to serve ads to our users based on their visit to Codeyx and other sites on the Internet.
          </p>
          <p>
            Users may opt out of personalized advertising by visiting Google's <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer" className="text-[#FF8A00] hover:underline">Ad Settings</a>. Alternatively, you can opt out of a third-party vendor's use of cookies for personalized advertising by visiting <a href="https://www.aboutads.info" target="_blank" rel="noopener noreferrer" className="text-[#FF8A00] hover:underline">www.aboutads.info</a>.
          </p>

          <h2 className="text-2xl font-bold text-white mt-8">Data Retention & Deletion (GDPR & CCPA Rights)</h2>
          <p>
            We respect your data rights under international regulations such as GDPR and CCPA. You have the right to request access to, rectification of, or erasure of your personal data stored by us.
          </p>
          <p>
            <strong>Self-Service Account Deletion:</strong> You can delete your account at any time through your Profile Settings. Deleting your account will immediately trigger an automated database cleanup cascade that permanently removes your identity, profile details, linked developer handles, and project data from our database servers and Redis caches.
          </p>

          <h2 className="text-2xl font-bold text-white mt-8">Security of Your Data</h2>
          <p>
            We employ industry-standard security measures, including HTTPS security headers, Strict-Transport-Security (HSTS), Content-Security-Policy (CSP), and automated rate-limiting, to protect your data from unauthorized access or leakage.
          </p>
        </div>
      </div>
      <Footer />
    </main>
  );
}
