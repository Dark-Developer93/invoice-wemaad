import { cn } from "@/lib/utils";

type HeroInvoiceCardProps = {
  dir: "ltr" | "rtl";
  brand: string;
  labels: {
    invoice: string;
    billTo: string;
    invoiceNo: string;
    date: string;
    due: string;
    description: string;
    qty: string;
    rate: string;
    amount: string;
    total: string;
    paid: string;
  };
  client: string;
  address: string;
  invoiceNo: string;
  date: string;
  due: string;
  items: Array<{ description: string; qty: string; rate: string; amount: string }>;
  total: string;
  className?: string;
};

export function HeroInvoiceCard({
  dir,
  brand,
  labels,
  client,
  address,
  invoiceNo,
  date,
  due,
  items,
  total,
  className,
}: HeroInvoiceCardProps) {
  return (
    <article
      dir={dir}
      className={cn(
        "relative w-[min(100%,280px)] sm:w-[300px] bg-white text-[#0C0F16] shadow-[0_12px_40px_rgba(12,15,22,0.12)] border border-[#0C0F16]/12 p-5 sm:p-6",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3 mb-5">
        <div className="border border-[#0C0F16] px-2 py-1">
          <p className="font-display text-[10px] sm:text-xs tracking-[0.14em] uppercase leading-tight">
            {brand}
          </p>
        </div>
        <p className="font-display text-lg sm:text-xl tracking-tight">{labels.invoice}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 text-[10px] sm:text-[11px] mb-4">
        <div>
          <p className="uppercase tracking-wider text-[#0C0F16]/55 mb-1">{labels.billTo}</p>
          <p className="font-medium">{client}</p>
          <p className="text-[#0C0F16]/70 leading-snug">{address}</p>
        </div>
        <div className="space-y-1 tabular-nums">
          <p>
            <span className="text-[#0C0F16]/55">{labels.invoiceNo} </span>
            {invoiceNo}
          </p>
          <p>
            <span className="text-[#0C0F16]/55">{labels.date} </span>
            {date}
          </p>
          <p>
            <span className="text-[#0C0F16]/55">{labels.due} </span>
            {due}
          </p>
        </div>
      </div>

      <div className="border-t border-[#0C0F16]/15 pt-2">
        <div className="grid grid-cols-[1.4fr_0.4fr_0.7fr_0.7fr] gap-1 text-[9px] sm:text-[10px] uppercase tracking-wider text-[#0C0F16]/55 pb-2">
          <span>{labels.description}</span>
          <span className="text-end">{labels.qty}</span>
          <span className="text-end">{labels.rate}</span>
          <span className="text-end">{labels.amount}</span>
        </div>
        {items.map((item) => (
          <div
            key={item.description}
            className="grid grid-cols-[1.4fr_0.4fr_0.7fr_0.7fr] gap-1 text-[10px] sm:text-[11px] py-1.5 border-t border-[#0C0F16]/08"
          >
            <span>{item.description}</span>
            <span className="text-end tabular-nums">{item.qty}</span>
            <span className="text-end tabular-nums">{item.rate}</span>
            <span className="text-end tabular-nums">{item.amount}</span>
          </div>
        ))}
        <div className="flex justify-between items-center border-t border-[#0C0F16] mt-2 pt-2 text-xs font-semibold">
          <span className="uppercase tracking-wider">{labels.total}</span>
          <span className="tabular-nums">{total}</span>
        </div>
      </div>

      <div
        className={cn(
          "pointer-events-none absolute bottom-8 select-none rotate-[-12deg] border-2 border-status-paid text-status-paid px-3 py-1 font-display text-sm tracking-[0.2em] uppercase opacity-80",
          dir === "rtl" ? "start-6" : "end-6"
        )}
      >
        {labels.paid}
      </div>
    </article>
  );
}
