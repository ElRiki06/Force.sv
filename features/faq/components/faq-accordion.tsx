"use client";
import * as Accordion from "@radix-ui/react-accordion";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
type Question = {
  id: string;
  question: string;
  answer: string;
  sizeGuide?: boolean;
};
export function FaqAccordion({
  questions,
  sizes,
}: {
  questions: readonly Question[];
  sizes: readonly { value: string; cm: string }[];
}) {
  const [value, setValue] = useState("");
  const reduced = useReducedMotion();
  return (
    <Accordion.Root
      type="single"
      collapsible
      value={value}
      onValueChange={setValue}
    >
      {questions.map((item, i) => {
        const open = value === item.id;
        return (
          <Accordion.Item value={item.id} key={item.id} className="faq-item">
            <Accordion.Header>
              <Accordion.Trigger className="faq-trigger">
                <span aria-hidden="true" className="faq-number">
                  0{i + 1}
                </span>
                <span>{item.question}</span>
                <motion.span
                  aria-hidden="true"
                  className="faq-indicator"
                  animate={{ rotate: open ? 45 : 0 }}
                  transition={{ duration: reduced ? 0 : 0.2 }}
                >
                  +
                </motion.span>
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content forceMount asChild>
              <motion.div
                className="faq-answer"
                inert={!open}
                aria-hidden={!open}
                initial={false}
                animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
                transition={{
                  duration: reduced ? 0 : 0.28,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <div>
                  <p>{item.answer}</p>
                  {item.sizeGuide ? (
                    <dl className="faq-sizes">
                      {sizes.map((size) => (
                        <div key={size.value}>
                          <dt>Talla {size.value}</dt>
                          <dd>{size.cm} cm</dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                </div>
              </motion.div>
            </Accordion.Content>
          </Accordion.Item>
        );
      })}
    </Accordion.Root>
  );
}
