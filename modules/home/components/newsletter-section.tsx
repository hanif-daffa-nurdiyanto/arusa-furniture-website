"use client";

import { ContentImage } from "@/shared/ui/content-image";
import type { SectionProps } from "../types";
import { ContentHeading } from "./content-heading";
import { useState, type FormEvent } from "react";
import { ArusaButton, ArusaHeading, ArusaParagraph } from "@/shared/ui";

const NewsletterSection = ({ section }: SectionProps<"newsletter">) => {
  const [submitted, setSubmitted] = useState(false);
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
  };

  return (
    <section id={section.id} aria-labelledby="newsletter:title" className="relative isolate flex min-h-169.25 items-center justify-center overflow-hidden px-4 py-16 text-arusa-white md:mx-[4.1%]">
      <ContentImage image={section.data.background} sizes="100vw" className="-z-20 object-cover" />
      <div className="absolute inset-0 -z-10 bg-arusa-stormy/55" />
      <div className="w-full max-w-137 space-y-9 text-center">
        <ArusaHeading id="newsletter:title"><ContentHeading parts={section.data.heading} /></ArusaHeading>
        <ArusaParagraph>{section.data.description}</ArusaParagraph>
        <form onSubmit={handleSubmit} className="space-y-4 text-left">
          <label htmlFor="newsletter:email" className="block text-arusa-label uppercase">{section.data.label}</label>
          <div className="flex flex-col gap-4 sm:flex-row">
            <input id="newsletter:email" name="email" type="email" required maxLength={254} autoComplete="email" placeholder={section.data.placeholder} aria-describedby="newsletter:demo newsletter:status" onChange={() => setSubmitted(false)} className="min-h-11 min-w-0 flex-1 rounded-arusa-button border border-arusa-white bg-arusa-white px-4 py-2 text-arusa-body text-arusa-stormy placeholder:text-arusa-stormy/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-arusa-white" />
            <ArusaButton type="submit">{section.data.buttonLabel}</ArusaButton>
          </div>
          <p id="newsletter:demo" className="text-arusa-label">Demo newsletter: your email is not saved or sent.</p>
          <p id="newsletter:status" role="status" className="min-h-5 text-arusa-body">{submitted && "Demo complete. No subscription was created."}</p>
        </form>
      </div>
    </section>
  );
};

export { NewsletterSection };
