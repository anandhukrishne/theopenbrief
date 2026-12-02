import Link from 'next/link'
import SiteHeader from '@/components/SiteHeader'

export const metadata = {
  title: 'Privacy Policy — TheOpenBrief',
  description: 'How TheOpenBrief handles reader privacy, newsletter subscriptions, and author data.',
}

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#FCFCFD] dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 transition-colors">
      <SiteHeader section={null} />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="font-sans text-[10px] uppercase tracking-widest text-red-600 dark:text-red-400 mb-2 font-bold">
          Legal &amp; Trust
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold mb-3 tracking-tight text-neutral-900 dark:text-neutral-50 leading-tight">
          Privacy Policy
        </h1>

        <div className="text-base sm:text-lg text-neutral-600 dark:text-neutral-300 font-serif italic leading-relaxed mb-6 border-l-2 border-red-600 dark:border-red-400 pl-4 space-y-1.5">
          <p className="not-italic font-sans text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
            <strong className="text-neutral-800 dark:text-neutral-200">Last updated:</strong> December 2, 2026 &bull;{' '}
            <strong className="text-neutral-800 dark:text-neutral-200">Website:</strong> https://theopenbrief.app (including subdomains such as admin.theopenbrief.app and editions.theopenbrief.app)
          </p>
          <p>
            Your privacy is important to us. This Privacy Policy explains how{' '}
            <strong className="not-italic font-semibold text-neutral-900 dark:text-neutral-100">TheOpenBrief</strong>{' '}
            (“we,” “us,” or “our”) collects, uses, stores, and protects information when you visit and interact with theopenbrief.app and its associated services.
          </p>
        </div>

        <div className="divide-y divide-neutral-200 dark:divide-neutral-800 text-neutral-700 dark:text-neutral-300 leading-relaxed text-sm sm:text-base">
          <section className="py-5 first:pt-0 space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-neutral-100">
              1. Information We Collect
            </h2>

            <div>
              <h3 className="font-bold text-neutral-900 dark:text-neutral-100 mb-1">
                Log Data
              </h3>
              <p>
                When you visit our website or subscribe to our RSS feed (<code className="text-xs px-1 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800">/rss.xml</code>), our hosting and edge providers (Vercel and Cloudflare) may automatically log standard technical data provided by your web browser or feed reader. This may include your Internet Protocol (IP) address, browser type and version, referring URL, pages visited, date and time of access, and time spent on each page.
              </p>
            </div>

            <div>
              <h3 className="font-bold text-neutral-900 dark:text-neutral-100 mb-1">
                Tracking
              </h3>
              <p>
                We do not collect, fingerprint, or store device metadata, operating system profiles, screen dimensions, or geolocation data from readers. Your light/dark theme selection is stored locally on your device and is never transmitted to our servers.
              </p>
            </div>

            <div>
              <h3 className="font-bold text-neutral-900 dark:text-neutral-100 mb-1">
                Personal Information
              </h3>
              <p>
                You can read all articles on our platform completely anonymously without creating an account. We collect personal information only when you voluntarily submit it:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 mt-2">
                <li>
                  <strong className="text-neutral-900 dark:text-neutral-100">Email Address:</strong> When you opt into our Weekly Digest newsletter or email our editorial desk.
                </li>
                <li>
                  <strong className="text-neutral-900 dark:text-neutral-100">Authorized Staff Credentials:</strong> Name, email address, and authentication records solely for authorized editors and administrators signing into <code className="text-xs px-1 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800">admin.theopenbrief.app</code>. We also record login attempt counts from specific IP addresses to block automated brute-force attempts.
                </li>
              </ul>
            </div>
          </section>

          <section className="py-5 space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-neutral-100">
              2. Legal Bases &amp; Data Retention
            </h2>
            <p>
              We process personal data lawfully, fairly, and transparently in accordance with applicable data protection laws, including India&apos;s Digital Personal Data Protection Act, 2023 (DPDP Act). We collect and process your information only where:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-neutral-900 dark:text-neutral-100">You have given explicit consent:</strong> For example, when you enter your email address to subscribe to our newsletter.
              </li>
              <li>
                <strong className="text-neutral-900 dark:text-neutral-100">It is necessary to perform a requested service:</strong> Such as authenticating editorial staff, publishing articles, or responding to an email inquiry you send us.
              </li>
              <li>
                <strong className="text-neutral-900 dark:text-neutral-100">It serves a legitimate operational interest:</strong> Such as maintaining edge network security, preventing automated abuse, and diagnosing application errors.
              </li>
              <li>
                <strong className="text-neutral-900 dark:text-neutral-100">It is required to comply with a legal obligation.</strong>
              </li>
            </ul>
            <p>
              We retain personal information only for as long as necessary to fulfill the purpose for which it was collected. While retained, we protect it using commercially reasonable technical and administrative safeguards (including encrypted HTTPS/TLS transit and role-based database access controls). However, no method of electronic transmission or storage is 100% secure, and we cannot guarantee absolute security.
            </p>
          </section>

          <section className="py-5 space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-neutral-100">
              3. Collection and Use of Information
            </h2>
            <p>
              We collect, hold, and use information strictly for the following purposes and will not process it in a manner incompatible with these purposes:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>To deliver, render, and maintain theopenbrief.app, our RSS feeds, and associated reader clients;</li>
              <li>To send our Weekly Digest newsletter and editorial updates to subscribers who have opted in;</li>
              <li>To manage authorized editorial accounts, drafts, and publishing workflows on admin.theopenbrief.app;</li>
              <li>To respond to your emails, article pitches, inquiries, or support requests;</li>
              <li>To maintain infrastructure reliability and prevent spam or automated scraping abuse; and</li>
              <li>To comply with applicable legal obligations and resolve disputes.</li>
            </ul>
            <p>
              <strong className="text-neutral-900 dark:text-neutral-100">No Advertising Profiling:</strong> We do not sell, rent, or trade your personal data, nor do we build behavioral advertising profiles.
            </p>
          </section>

          <section className="py-5 space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-neutral-100">
              4. Disclosure of Personal Information to Third Parties
            </h2>
            <p>
              We share information only with essential infrastructure and service providers strictly necessary to operate our publication:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-neutral-900 dark:text-neutral-100">Hosting and Edge Delivery (Vercel Inc. &amp; Cloudflare Inc.):</strong> For serving web pages, static assets, DNS, and edge routing;
              </li>
              <li>
                <strong className="text-neutral-900 dark:text-neutral-100">Database, Authentication, and Media Storage (Supabase Inc.):</strong> For storing published articles, authorized staff credentials, media assets, and newsletter subscriber records;
              </li>
              <li>
                <strong className="text-neutral-900 dark:text-neutral-100">Email Delivery Providers:</strong> For transmitting authentication emails and our Weekly Digest newsletter;
              </li>
              <li>
                <strong className="text-neutral-900 dark:text-neutral-100">Authorized Editorial Team &amp; Contributors:</strong> Strictly on a need-to-know basis to manage editorial operations; and
              </li>
              <li>
                <strong className="text-neutral-900 dark:text-neutral-100">Courts, Tribunals, Regulatory Authorities, and Law Enforcement:</strong> Only where strictly required by applicable Indian law or valid legal process.
              </li>
            </ul>
          </section>

          <section className="py-5 space-y-2">
            <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-neutral-100">
              5. International Transfers of Personal Information
            </h2>
            <p>
              Because we rely on third-party cloud infrastructure providers (Vercel, Cloudflare, and Supabase), data processed through theopenbrief.app may be stored or routed across servers located in India, Singapore, the United States, the European Economic Area (EEA), or other jurisdictions where our infrastructure providers maintain data centers.
            </p>
            <p>
              By using our website and submitting your information, you acknowledge and consent to these cross-border infrastructure transfers.
            </p>
          </section>

          <section className="py-5">
            <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-neutral-100 mb-1.5">
              6. Contact
            </h2>
            <p>
              For privacy inquiries, data deletion requests, or questions, contact our editorial desk at{' '}
              <a
                href="mailto:support1@theopenbrief.app"
                className="font-semibold text-neutral-900 dark:text-neutral-100 underline decoration-red-600/60 dark:decoration-red-400/60 underline-offset-4 hover:text-red-600 dark:hover:text-red-400 transition-colors"
              >
                support1@theopenbrief.app
              </a>
              .
            </p>
          </section>
        </div>

        <div className="mt-8 pt-6 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs font-sans text-neutral-500 dark:text-neutral-400 font-medium">
          <span>Last updated: December 2, 2026</span>
          <Link
            href="/terms"
            className="font-semibold text-neutral-900 dark:text-neutral-100 hover:text-red-600 dark:hover:text-red-400 transition-colors"
          >
            Terms of Service →
          </Link>
        </div>
      </div>
    </main>
  )
}