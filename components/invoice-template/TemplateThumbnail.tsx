import { cn } from "@/lib/utils";
import type { InvoiceTemplateId } from "@/lib/invoiceTemplates";

export function TemplateThumbnail({
  template,
  className,
}: {
  template: InvoiceTemplateId;
  className?: string;
}) {
  switch (template) {
    case "CLASSIC":
      return (
        <div
          className={cn(
            "relative aspect-[3/4] overflow-hidden rounded-sm border border-[#C9C2B4] bg-[#FBF8F2] p-2 text-[5px] leading-tight text-[#0C0F16]",
            className
          )}
          aria-hidden
        >
          <div className="mb-1.5 h-0.5 w-full bg-[#1BD8EB]" />
          <div className="mb-2 flex justify-between gap-1">
            <div className="border border-[#0C0F16] px-1 py-0.5 uppercase tracking-wider">
              Brand
            </div>
            <div className="text-end font-medium tracking-wide">INVOICE</div>
          </div>
          <div className="mb-2 grid grid-cols-2 gap-1">
            <div className="border border-[#C9C2B4] bg-white p-1">From</div>
            <div className="border border-[#C9C2B4] bg-white p-1">To</div>
          </div>
          <div className="space-y-1 border-t border-[#0C0F16] pt-1">
            <div className="h-1 w-full bg-[#D6CFC2]" />
            <div className="h-1 w-4/5 bg-[#E8E2D6]" />
            <div className="ms-auto mt-2 h-2 w-1/3 bg-[#0C0F16]" />
          </div>
        </div>
      );
    case "MODERN":
      return (
        <div
          className={cn(
            "relative aspect-[3/4] overflow-hidden rounded-sm border border-slate-200 bg-white text-[5px] leading-tight text-slate-900",
            className
          )}
          aria-hidden
        >
          <div className="mb-2 flex items-center justify-between bg-slate-900 px-2 py-2 text-slate-50">
            <span className="uppercase tracking-wider">Brand</span>
            <span className="text-sky-400">INV</span>
          </div>
          <div className="space-y-1.5 px-2">
            <div className="grid grid-cols-3 gap-1">
              <div className="rounded-sm bg-slate-50 p-1">#</div>
              <div className="rounded-sm bg-slate-50 p-1">Date</div>
              <div className="rounded-sm bg-slate-50 p-1">Due</div>
            </div>
            <div className="h-3 rounded-sm bg-slate-900" />
            <div className="h-1.5 bg-slate-100" />
            <div className="h-1.5 bg-slate-50" />
            <div className="ms-auto h-4 w-2/5 rounded-sm border border-slate-200 bg-slate-50" />
          </div>
        </div>
      );
    case "MINIMAL":
      return (
        <div
          className={cn(
            "relative aspect-[3/4] overflow-hidden rounded-sm border border-neutral-200 bg-white p-2.5 text-[5px] leading-tight text-neutral-900",
            className
          )}
          aria-hidden
        >
          <div className="mb-3 flex justify-between">
            <span className="text-[7px] tracking-tight">Brand</span>
            <div className="text-end">
              <div className="tracking-[0.2em] text-neutral-400 uppercase">
                Invoice
              </div>
              <div className="text-[8px]">#1042</div>
            </div>
          </div>
          <div className="mb-3 h-px bg-neutral-900" />
          <div className="mb-3 grid grid-cols-2 gap-2 text-neutral-500">
            <div>
              <div className="mb-1 tracking-widest uppercase">From</div>
              <div className="h-1 w-3/4 bg-neutral-200" />
            </div>
            <div>
              <div className="mb-1 tracking-widest uppercase">To</div>
              <div className="h-1 w-2/3 bg-neutral-200" />
            </div>
          </div>
          <div className="space-y-1 border-t border-neutral-900 pt-1">
            <div className="h-px bg-neutral-200" />
            <div className="h-px bg-neutral-200" />
            <div className="ms-auto mt-2 h-px w-1/3 bg-neutral-900" />
          </div>
        </div>
      );
    default: {
      const _exhaustive: never = template;
      return _exhaustive;
    }
  }
}
