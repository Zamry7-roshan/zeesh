import { PRODUCT } from "@/lib/product";

/** What comes in the set, on the second light ground. */
export default function TheSet() {
  return (
    <section id="the-set" className="bg-paper-2 text-navy" data-nav-tone="light">
      <div className="mx-auto grid max-w-[1440px] gap-14 px-5 py-24 md:grid-cols-12 md:px-10 md:py-36">
        <div className="md:col-span-5">
          <p className="meta mb-5 text-slate">The set</p>
          <h2 className="font-display text-[clamp(2.25rem,4.6vw,4rem)] leading-[1.05]">
            One trunk.
            <br />
            Everything inside it.
          </h2>
          <p className="mt-8 max-w-[26rem] text-slate">{PRODUCT.description}</p>
        </div>

        <ul className="border-t border-rule md:col-span-6 md:col-start-7 md:self-end">
          {PRODUCT.contents.map((c) => (
            <li key={c.item} className="grid gap-1 border-b border-rule py-6 sm:grid-cols-[1fr_auto] sm:items-baseline sm:gap-8">
              <span className="font-display text-[1.5rem] leading-tight">{c.item}</span>
              <span className="meta text-slate sm:text-right">{c.detail}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
