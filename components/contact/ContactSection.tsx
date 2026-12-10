"use client";

import { Mail, MapPin } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { submitContactForm } from "@/app/actions/contact";
import { ContactFormSubmit } from "./ContactFormSubmit";

export default function ContactSection() {
  const t = useTranslations("Contact");

  return (
    <section className="py-16 md:py-24 border-t border-border" aria-labelledby="contact-heading">
      <div className="max-w-2xl mb-10">
        <h2
          id="contact-heading"
          className="font-display text-3xl md:text-4xl tracking-tight"
        >
          {t("title")}
        </h2>
        <p className="mt-4 text-muted-foreground leading-relaxed">{t("subtitle")}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 max-w-6xl">
        <div className="lg:col-span-2 border border-border p-6 md:p-8 bg-card">
          <form
            action={async (formData: FormData) => {
              try {
                const firstName = formData.get("firstName")?.toString();
                const lastName = formData.get("lastName")?.toString();
                const email = formData.get("email")?.toString();
                const message = formData.get("message")?.toString();

                if (!firstName || !lastName || !email || !message) {
                  toast.error("Please fill in all required fields");
                  return;
                }

                const result = await submitContactForm(formData);
                if (result?.error) {
                  toast.error(result.error);
                  return;
                }
                toast.success("Message sent");
              } catch {
                toast.error("Something went wrong");
              }
            }}
            className="space-y-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First name</Label>
                <Input id="firstName" name="firstName" required className="rounded-none" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last name</Label>
                <Input id="lastName" name="lastName" required className="rounded-none" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                required
                className="rounded-none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="message">Message</Label>
              <Textarea
                id="message"
                name="message"
                rows={5}
                required
                className="rounded-none"
              />
            </div>
            <ContactFormSubmit />
          </form>
        </div>

        <div className="space-y-8 border border-border p-6 md:p-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Mail className="size-4" strokeWidth={1.5} />
              <h3 className="text-xs uppercase tracking-[0.18em]">Email</h3>
            </div>
            <a
              href="mailto:hello@invoicewemaad.com"
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              hello@invoicewemaad.com
            </a>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-2">
              <MapPin className="size-4" strokeWidth={1.5} />
              <h3 className="text-xs uppercase tracking-[0.18em]">Cairo</h3>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Built in Cairo for freelancers and studios billing across borders.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
