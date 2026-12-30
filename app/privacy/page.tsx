import Link from 'next/link';
import { publicPageMetadata } from '@/lib/publicPages';
import type { Metadata } from "next";
import PremiumPageHeader from "@/components/ui/PremiumPageHeader";
import { SUPPORT_EMAIL } from "@/lib/config/site";

export const metadata: Metadata = publicPageMetadata('/privacy');

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <PremiumPageHeader
        title="Privacy Policy"
        subtitle="How FreshPick handles maker profiles, accounts, earlier orders and support."
        eyebrow="Legal · Privacy"
      />

      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="prose prose-neutral max-w-none">
          <h2>Food Passport and sharing</h2>
          <p>Stamps and tasting notes stay in this browser by default. If you choose to sync, FreshPick stores a private account copy. You can delete that copy in Food Passport. Copies on devices are separate. The dish picker uses saved dishes and stamps locally.</p>
          <p>Anyone with a collection link can see its title, public picks and vote totals. FreshPick records a vote against the signed-in account to allow one choice per member. Withdraw your vote on the shared page. Editing the collection or disabling sharing clears the poll.</p>
          <p className="mb-8 font-medium text-muted-foreground">Effective Date: December 2025</p>

          <p className="mb-8 text-lg leading-relaxed text-muted-foreground">
            Published maker profiles display the maker name, town, chosen WhatsApp number and published content. Customers can open WhatsApp to continue a conversation directly with the maker. FreshPick also manages member accounts, earlier orders and support enquiries.
          </p>

          <div className="space-y-12">
            <section>
              <h2 className="mb-4 text-2xl font-normal text-foreground">1. Information We Collect</h2>
              <p className="mb-4 text-muted-foreground">When you register or place an order, information may include:</p>
              <ul className="list-disc space-y-2 pl-6 text-muted-foreground">
                <li><strong>Personal identification:</strong> Name, email address, and phone number.</li>
                <li>Optional food categories and town saved on your account. Clear them from your dashboard at any time.</li>
                <li>Listing views and contact clicks grouped by a browser tab identifier that is hashed separately for each business and UTC day. Businesses see aggregate engagement figures. We also use a random browser identifier in local storage for up to 30 days to estimate unique visitors. We store a hash with the event, a broad traffic category and whether a contact click opened a WhatsApp link. The discovery report does not store full referral URLs. Clearing browser storage resets this identifier. We skip this identifier when your browser signals Do Not Track or Global Privacy Control.</li>
                <li><strong>WhatsApp requests:</strong> When you order, book or ask a question from a business page, FreshPick saves the name, items, date, number of people, message and note you enter, so that business and FreshPick operations can see them. You send the message yourself in WhatsApp.</li>
                <li><strong>Business claims:</strong> The WhatsApp number, corrections and explanation a business sends when claiming or changing its page.</li>
                <li><strong>Delivery details:</strong> Physical address and delivery instructions.</li>
                <li><strong>Order information:</strong> Products, quantities, recurring-order settings, and order history.</li>
              </ul>
            </section>

            <section>
              <h2 className="mb-4 text-2xl font-normal text-foreground">2. How We Use Your Information</h2>
              <ul className="list-disc space-y-2 pl-6 text-muted-foreground">
                <li>Process, manage, and deliver orders.</li>
                <li>Communicate about accounts, orders, delivery, or support requests.</li>
                <li>Operate, secure, and improve Fresh Pick services.</li>
              </ul>
            </section>

            <section>
              <h2 className="mb-4 text-2xl font-normal text-foreground">3. Data Security</h2>
              <p className="text-muted-foreground">
                Fresh Pick uses technical and operational safeguards intended to protect personal information. Access is limited to systems and people that need the information to provide the service.
              </p>
            </section>

            <section>
              <h2 className="mb-4 text-2xl font-normal text-foreground">4. Contact Us</h2>
              <p className="text-muted-foreground">
                To request deletion, open <Link className="underline" href="/profile#account-privacy">your profile</Link> and choose “Request account data deletion”. The support team will review your request.
                For privacy questions or account-data requests, contact <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-primary hover:underline">{SUPPORT_EMAIL}</a>.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
