import { publicPageMetadata } from '@/lib/publicPages';
export const metadata = publicPageMetadata('/help-us');
import Link from "next/link";
import { ArrowRight, Lightbulb, MessageCircleWarning } from "lucide-react";
import PremiumPageHeader from "@/components/ui/PremiumPageHeader";

const paths = [
  {
    icon: MessageCircleWarning,
    label: "Client care",
    title: "Something needs attention.",
    copy: "Tell us about a maker page, a listing, your account or a previous FreshPick order.",
    href: "/contact?type=issue",
    action: "Report an issue",
  },
  {
    icon: Lightbulb,
    label: "The next chapter",
    title: "You have an idea for us.",
    copy: "Share a service, product, or experience you would like FreshPick to create. We review suggestions every week.",
    href: "/contact?type=suggestion",
    action: "Share an idea",
  },
];

export default function HelpUsPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <PremiumPageHeader eyebrow="Your perspective" title="Help us make it better." subtitle="The most useful FreshPick improvements begin with the people who use it." />
      <section className="fp26-shell fp-help-paths" aria-label="Ways to help">
        {paths.map(({ icon: Icon, label, title, copy, href, action }) => (
          <Link key={title} href={href} className="fp-help-path">
            <span className="fp26-label">{label}<Icon size={24} aria-hidden="true" /></span>
            <h2>{title}</h2>
            <p>{copy}</p>
            <span className="fp26-textlink">{action} <ArrowRight size={16} aria-hidden="true" /></span>
          </Link>
        ))}
      </section>
    </div>
  );
}
