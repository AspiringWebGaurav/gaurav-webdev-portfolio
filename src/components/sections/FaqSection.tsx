"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { FAQ_ENTRIES, FAQ_HEADING } from "@/data/portfolio";

export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section id="faq" data-8b-section="faq" aria-labelledby="faq-title">
      <div className="faq__inner">
        <h2 className="m-text-2" id="faq-title" data-8b-motion="shift">
          <span className="line">{FAQ_HEADING.line1}</span>{" "}
          <span className="line">{FAQ_HEADING.line2}</span>
        </h2>

        <div className="faq__list">
          {FAQ_ENTRIES.map((item) => {
            const isOpen = openId === item.id;
            const triggerId = `faq-trigger-${item.id}`;
            const panelId = `faq-panel-${item.id}`;

            return (
              <div
                key={item.id}
                className={isOpen ? "faq__item is-open" : "faq__item"}
                data-8b-motion="rise"
              >
                <button
                  id={triggerId}
                  type="button"
                  className="faq__q"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleItem(item.id)}
                >
                  <span className="m-text-7">{item.question}</span>
                  <span className="faq__icon" aria-hidden="true">
                    <svg viewBox="0 0 14 14">
                      <path d="M2.5 5 7 9.5 11.5 5" />
                    </svg>
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen ? (
                    <motion.div
                      key="content"
                      id={panelId}
                      role="region"
                      aria-labelledby={triggerId}
                      className="faq__panel"
                      initial={
                        prefersReducedMotion
                          ? { height: "auto", opacity: 1 }
                          : { height: 0, opacity: 0 }
                      }
                      animate={{
                        height: "auto",
                        opacity: 1,
                        transition: prefersReducedMotion
                          ? { duration: 0 }
                          : {
                              height: {
                                duration: 0.95,
                                ease: [0.22, 1, 0.36, 1],
                              },
                              opacity: {
                                duration: 0.72,
                                delay: 0.12,
                                ease: [0.22, 1, 0.36, 1],
                              },
                            },
                      }}
                      exit={
                        prefersReducedMotion
                          ? { height: 0, opacity: 0, transition: { duration: 0 } }
                          : {
                              height: 0,
                              opacity: 0,
                              transition: {
                                height: {
                                  duration: 0.75,
                                  ease: [0.4, 0, 0.2, 1],
                                },
                                opacity: {
                                  duration: 0.42,
                                  ease: [0.4, 0, 0.2, 1],
                                },
                              },
                            }
                      }
                    >
                      <motion.p
                        className="m-text faq__a"
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1, y: 0, filter: "none" }
                            : { opacity: 0, y: -12, filter: "blur(5px)" }
                        }
                        animate={{
                          opacity: 1,
                          y: 0,
                          filter: "blur(0px)",
                          transition: prefersReducedMotion
                            ? { duration: 0 }
                            : {
                                duration: 0.82,
                                delay: 0.1,
                                ease: [0.22, 1, 0.36, 1],
                              },
                        }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0, transition: { duration: 0 } }
                            : {
                                opacity: 0,
                                y: -8,
                                filter: "blur(4px)",
                                transition: {
                                  duration: 0.42,
                                  ease: [0.4, 0, 0.2, 1],
                                },
                              }
                        }
                      >
                        {item.answer}
                      </motion.p>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
