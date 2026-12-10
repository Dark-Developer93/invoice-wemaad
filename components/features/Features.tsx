import { Lock, MapPin } from "lucide-react";
import { getTranslations } from "next-intl/server";

export default async function Features() {
  const t = await getTranslations("Features");

  const columns = [
    {
      title: t("clarityTitle"),
      body: t("clarityBody"),
      icon: null,
    },
    {
      title: t("cairoTitle"),
      body: t("cairoBody"),
      icon: MapPin,
    },
    {
      title: t("secureTitle"),
      body: t("secureBody"),
      icon: Lock,
    },
  ];

  return (
    <section className="py-16 md:py-24 border-t border-border">
      <h2 className="font-display text-3xl md:text-4xl tracking-tight mb-10 md:mb-14 max-w-xl">
        {t("title")}
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-0 md:divide-x md:divide-border border-y border-border">
        {columns.map((col) => (
          <div key={col.title} className="px-0 md:px-8 py-8 md:py-10 border-b md:border-b-0 border-border last:border-b-0">
            <h3 className="text-xs uppercase tracking-[0.2em] mb-4">{col.title}</h3>
            <p className="text-muted-foreground leading-relaxed max-w-sm">{col.body}</p>
            {col.icon ? (
              <col.icon className="mt-8 size-5 text-foreground/60" strokeWidth={1.5} />
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}
