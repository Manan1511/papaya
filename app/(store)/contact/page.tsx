import type { Metadata } from "next";
import { ContactForm } from "../../../components/store/contact-form";
import { Container } from "../../../components/ui/container";
import { getFormsSettings } from "../../../lib/cms/forms";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getFormsSettings();
  return {
    title: settings.contactTitle,
    description: "Contact Papaya Jewellery about an order, a size or a piece.",
    alternates: { canonical: "/contact" },
  };
}

export default async function ContactPage() {
  const settings = await getFormsSettings();

  return (
    <Container className="grid gap-10 py-lg md:grid-cols-2">
      <div className="space-y-4">
        <h1 className="font-headline text-headline-xl text-on-surface">{settings.contactTitle}</h1>
        <p className="font-body text-body-lg text-on-surface-variant">{settings.contactIntro}</p>
        <ul className="space-y-1 font-body text-body-md text-on-surface">
          {settings.contactEmail && (
            <li>
              <a href={`mailto:${settings.contactEmail}`} className="link-underline text-secondary">
                {settings.contactEmail}
              </a>
            </li>
          )}
          {settings.contactPhone && (
            <li>
              <a href={`tel:${settings.contactPhone.replace(/[^+\d]/g, "")}`} className="link-underline text-secondary">
                {settings.contactPhone}
              </a>
            </li>
          )}
        </ul>
      </div>
      {settings.contactOpen && <ContactForm topics={settings.contactTopics} thanks={settings.contactThanks} />}
    </Container>
  );
}
