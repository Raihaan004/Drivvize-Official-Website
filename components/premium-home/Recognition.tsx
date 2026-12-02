'use client';

import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { RECOGNITION } from './data';
import { CountUp, Photo, Reveal } from './hooks';

export default function Recognition() {
  return (
    <section id="recognition" className="py-20 sm:py-28 lg:py-44">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-6 lg:px-10">
        <Reveal className="mb-10 sm:mb-16 lg:mb-24">
          <p className="eyebrow mb-4 text-brand sm:mb-6">Industry recognition</p>
          <h2 className="title text-[clamp(2rem,5.4vw,4.8rem)]">
            A voice the industry <b>listens to.</b>
          </h2>
        </Reveal>

        <div className="grid gap-10 sm:gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="relative min-w-0 lg:col-span-5">
            <Photo
              src="/images/home_img/home_sec7.jpg"
              alt="Speaker addressing a large conference audience"
              className="aspect-[4/3] sm:aspect-[4/5]"
              speed={0.06}
            />
          </div>

          <div className="min-w-0 lg:col-span-7">
            <Reveal className="mb-8 flex flex-wrap items-baseline gap-x-4 gap-y-2 sm:mb-10 sm:flex-nowrap sm:items-end sm:gap-6">
              <div className="title shrink-0 text-[clamp(3.25rem,11vw,7.5rem)] !font-extralight leading-none text-deep">
                <CountUp to={560} suffix="K+" />
              </div>
              <p className="min-w-0 pb-1 text-xs font-semibold uppercase leading-snug tracking-[0.12em] text-ink/55 sm:pb-3 sm:text-sm">
                viewers on{' '}
                <br className="hidden sm:inline" />
                <a
                  href="https://www.functionalsafetyfirst.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="break-all text-ink underline decoration-signal decoration-2 underline-offset-4 sm:break-normal"
                >
                  functionalsafetyfirst.com
                </a>
              </p>
            </Reveal>

            <ul>
              {RECOGNITION.map((r, i) => {
                const inner = (
                  <>
                    <div className="flex items-center justify-between gap-2 sm:w-32 sm:shrink-0">
                      <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand">
                        {r.kind}
                      </span>
                      {r.note && (
                        <span className="text-[11px] font-semibold text-ink/50 sm:hidden">
                          {r.note}
                        </span>
                      )}
                    </div>
                    <span className="min-w-0 flex-1 break-words text-[clamp(1.05rem,1.6vw,1.4rem)] font-medium leading-snug tracking-tight transition-transform duration-300 sm:group-hover:translate-x-2">
                      {r.title}
                    </span>
                    <span className="hidden shrink-0 items-center gap-2 text-xs font-semibold text-ink/50 sm:flex">
                      {r.note}
                      {r.href && (
                        <ArrowUpRight className="h-3.5 w-3.5 text-ink/40 transition-colors group-hover:text-ink" />
                      )}
                    </span>
                  </>
                );
                const cls =
                  'group flex min-h-[44px] flex-col gap-1.5 border-t border-ink/10 py-4 sm:flex-row sm:items-center sm:gap-6 sm:py-5';
                return (
                  <Reveal as="li" key={r.title} delay={i * 50}>
                    {r.href ? (
                      <a href={r.href} target="_blank" rel="noreferrer" className={cls}>
                        {inner}
                      </a>
                    ) : (
                      <div className={cls}>{inner}</div>
                    )}
                  </Reveal>
                );
              })}
              <li className="border-t border-ink/10" />
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
