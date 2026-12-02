import Link from 'next/link'
import SiteHeader from '@/components/SiteHeader'

export const metadata = {
  title: 'Terms of Use — TheOpenBrief',
  description: 'Terms governing readership, RSS syndication, content ownership, and editorial conduct on TheOpenBrief.',
}

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#FCFCFD] dark:bg-[#121212] text-neutral-900 dark:text-neutral-100 transition-colors">
      <SiteHeader section={null} />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="font-sans text-[10px] uppercase tracking-widest text-red-600 dark:text-red-400 mb-2 font-bold">
          Legal &amp; Trust
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold mb-3 tracking-tight text-neutral-900 dark:text-neutral-50 leading-tight">
          Terms of Use
        </h1>

        <div className="text-base sm:text-lg text-neutral-600 dark:text-neutral-300 font-serif italic leading-relaxed mb-6 border-l-2 border-red-600 dark:border-red-400 pl-4 space-y-1.5">
          <p className="not-italic font-sans text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
            <strong className="text-neutral-800 dark:text-neutral-200">Last updated:</strong> December 2, 2026 &bull;{' '}
            <strong className="text-neutral-800 dark:text-neutral-200">Website:</strong> https://theopenbrief.app (including subdomains such as admin.theopenbrief.app and editions.theopenbrief.app)
          </p>
          <p>
            Please read these Terms of Use carefully before using{' '}
            <strong className="not-italic font-semibold text-neutral-900 dark:text-neutral-100">TheOpenBrief</strong>.
            By accessing or reading our publication, you agree to be bound by these terms.
          </p>
        </div>

        <div className="divide-y divide-neutral-200 dark:divide-neutral-800 text-neutral-700 dark:text-neutral-300 leading-relaxed text-sm sm:text-base">
          <section className="py-5 first:pt-0 space-y-2">
            <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-neutral-100">
              1. Acceptance of Terms
            </h2>
            <p>
              By accessing, browsing, or subscribing to <strong className="text-neutral-900 dark:text-neutral-100">TheOpenBrief</strong> (<code className="text-xs px-1 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800">theopenbrief.app</code>) and its associated feeds or reader applications, you accept and agree to comply with these Terms of Use and our{' '}
              <Link
                href="/privacy"
                className="font-semibold text-neutral-900 dark:text-neutral-100 underline decoration-red-600/60 dark:decoration-red-400/60 underline-offset-4 hover:text-red-600 dark:hover:text-red-400 transition-colors"
              >
                Privacy Policy
              </Link>
              . If you do not agree, please discontinue use of the site.
            </p>
          </section>

          <section className="py-5 space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-neutral-100">
              2. Intellectual Property &amp; Content Licensing
            </h2>
            <p>
              All articles, explainers, essays, custom graphics, and brand assets published on TheOpenBrief are the intellectual property of their respective authors and TheOpenBrief, unless explicitly credited under an open license (such as Creative Commons).
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-neutral-900 dark:text-neutral-100">Personal Reading &amp; RSS:</strong> You are welcome to read, bookmark, share direct links, and subscribe to our public RSS feed (<code className="text-xs px-1 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800">/rss.xml</code>) in personal feed readers for non-commercial use.
              </li>
              <li>
                <strong className="text-neutral-900 dark:text-neutral-100">Fair Quotation:</strong> Brief excerpts may be quoted for commentary, academic reference, or news reporting provided clear attribution and a direct link back to the original article URL are included.
              </li>
              <li>
                <strong className="text-neutral-900 dark:text-neutral-100">Republishing &amp; Commercial Use:</strong> Full-text republication, automated scraping, AI training dataset harvesting, or commercial redistribution without prior written permission is prohibited. For syndication inquiries, contact{' '}
                <a
                  href="mailto:support1@theopenbrief.app"
                  className="font-semibold text-neutral-900 dark:text-neutral-100 underline decoration-red-600/60 dark:decoration-red-400/60 underline-offset-4 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                >
                  support1@theopenbrief.app
                </a>
                .
              </li>
            </ul>
          </section>

          <section className="py-5 space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-neutral-100">
              3. Acceptable Use &amp; Platform Security
            </h2>
            <p>
              When interacting with TheOpenBrief, you agree not to:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Attempt to gain unauthorized access to <code className="text-xs px-1 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800">admin.theopenbrief.app</code>, underlying databases, or internal APIs;</li>
              <li>Bypass rate-limiting controls, launch denial-of-service traffic, or deploy aggressive automated scrapers against our endpoints;</li>
              <li>Impersonate TheOpenBrief staff, contributors, or editorial leadership; or</li>
              <li>Submit or distribute content that is unlawful, defamatory, infringing, or malicious.</li>
            </ul>
          </section>

          <section className="py-5 space-y-2">
            <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-neutral-100">
              4. Editorial Independence &amp; Standards
            </h2>
            <p>
              TheOpenBrief operates as an independent, ad-free, and paywall-free publication. Our editorial desk retains sole discretion over commissioning, editing, updating, correcting, or removing published content to maintain accuracy and editorial standards. Opinions expressed in individual essays belong to their respective authors.
            </p>
          </section>

          <section className="py-5 space-y-2">
            <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-neutral-100">
              5. Third-Party Links &amp; Reader Contributions
            </h2>
            <p>
              Our articles frequently link to external research, primary documents, and third-party websites for reference. We do not control or endorse external sites and are not responsible for their availability or content. Any voluntary reader contributions processed through third-party providers (such as Google Reader Revenue Manager) are additionally subject to the payment provider&apos;s terms.
            </p>
          </section>

          <section className="py-5 space-y-2">
            <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-neutral-100">
              6. Disclaimer &amp; Limitation of Liability
            </h2>
            <p>
              All content on TheOpenBrief is published for general informational, educational, and commentary purposes only and does not constitute professional legal, financial, or medical advice. The platform is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without warranties of any kind, and TheOpenBrief shall not be liable for any direct, indirect, or incidental damages resulting from your use of or reliance on the site.
            </p>
          </section>

          <section className="py-5 space-y-2">
            <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-neutral-100">
              7. Changes to Terms &amp; Governing Law
            </h2>
            <p>
              We may revise these Terms of Use periodically; continued use of the site after updates are posted constitutes acceptance of the revised terms. These terms are governed by and construed in accordance with the laws of India, with exclusive jurisdiction vested in the competent courts of Kerala, India.
            </p>
          </section>
        </div>

        <div className="mt-8 pt-6 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs font-sans text-neutral-500 dark:text-neutral-400 font-medium">
          <Link
            href="/"
            className="font-semibold text-neutral-900 dark:text-neutral-100 hover:text-red-600 dark:hover:text-red-400 transition-colors"
          >
            ← Back to Home
          </Link>
          <Link
            href="/privacy"
            className="font-semibold text-neutral-900 dark:text-neutral-100 hover:text-red-600 dark:hover:text-red-400 transition-colors"
          >
            Privacy Policy →
          </Link>
        </div>
      </div>
    </main>
  )
}