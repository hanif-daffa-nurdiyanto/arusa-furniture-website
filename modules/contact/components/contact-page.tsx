import { SiteText } from "@/shared/site/site-text";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { getContactSettings } from "../server/contact-service";
import { ContactForm } from "./contact-form";
import { ContactMap } from "./contact-map";

const ContactPage = async () => {
  const contact = await getContactSettings();
  return (
    <div className="space-y-8">
      <header className="arusa-page-header"><p className="arusa-page-eyebrow">Arusa / Contact</p><h1 className="arusa-page-title">Let’s talk<br /><em>about your space.</em></h1><p className="arusa-page-description"><SiteText text="Punya pertanyaan atau ingin berdiskusi tentang kebutuhan Anda? Kami siap mendengarkan." /></p></header>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-20">
        <ContactForm />
        <aside className="min-w-0 space-y-6" aria-label="Informasi kontak">
          <section className="space-y-8 border-t border-border pt-8">
            <h2 className="font-arusa-display text-3xl"><SiteText text={"Informasi kontak"} /></h2>
            {contact.email && <div className="flex items-start gap-3"><Mail size={20} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" /><div className="min-w-0"><h3 className="text-sm font-medium"><SiteText text={"Email"} /></h3><a href={`mailto:${contact.email}`} className="mt-1 block text-sm break-all text-muted hover:text-primary hover:underline">{contact.email}</a></div></div>}
            {contact.phone && <div className="flex items-start gap-3"><Phone size={20} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" /><div><h3 className="text-sm font-medium"><SiteText text={"Telepon"} /></h3><a href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`} className="mt-1 block text-sm text-muted hover:text-primary hover:underline">{contact.phone}</a></div></div>}
            {contact.address && <div className="flex items-start gap-3"><MapPin size={20} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" /><div className="min-w-0"><h3 className="text-sm font-medium"><SiteText text={"Alamat"} /></h3><p className="mt-1 text-sm leading-7 whitespace-pre-wrap text-muted [overflow-wrap:anywhere]">{contact.address}</p><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.address)}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary"><SiteText text={"Buka Google Maps"} /><ArrowUpRight size={15} aria-hidden="true" /></a></div></div>}
            {contact.mapEmbedUrl && <div className="overflow-hidden border border-border"><ContactMap url={contact.mapEmbedUrl} /></div>}
            {!contact.email && !contact.phone && !contact.address && !contact.mapEmbedUrl && <p className="text-sm text-muted"><SiteText text={"Informasi kontak akan segera tersedia."} /></p>}
          </section>
        </aside>
      </div>
    </div>
  );
};

export { ContactPage };
