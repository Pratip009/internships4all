"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Briefcase, Building2, Hash, Search, Shapes } from "lucide-react";
import { cn } from "@/lib/utils";

type Item = { type: "role" | "skill" | "field" | "company"; label: string; href?: string };
const ICON = { role: Briefcase, skill: Hash, field: Shapes, company: Building2 };
const KIND = { role: "Role", skill: "Skill", field: "Field", company: "Company" };

/** Search box with live suggestions. Lives inside a GET <form>; picking a suggestion submits it. */
export function SearchSuggest({ name = "q", defaultValue = "", placeholder, className, inputClassName, icon = true }: { name?: string; defaultValue?: string; placeholder: string; className?: string; inputClassName?: string; icon?: boolean }) {
  const [value, setValue] = useState(defaultValue);
  const [items, setItems] = useState<Item[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const listId = useId();

  useEffect(() => {
    const q = value.trim();
    if (q.length < 2) return setItems([]);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search/suggest?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        const j = await r.json();
        setItems(j.items ?? []);
        setActive(-1);
      } catch {
        /* aborted */
      }
    }, 160);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [value]);

  const pick = (it: Item) => {
    setOpen(false);
    if (it.href) return router.push(it.href);
    setValue(it.label);
    requestAnimationFrame(() => input.current?.form?.requestSubmit());
  };

  const show = open && items.length > 0;
  return (
    <div className={cn("relative flex flex-1 items-center gap-2.5", className)}>
      {icon && <Search size={20} className="shrink-0 text-ink-muted" />}
      <input
        ref={input}
        name={name}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (!show) return;
          if (e.key === "ArrowDown") (e.preventDefault(), setActive((a) => (a + 1) % items.length));
          else if (e.key === "ArrowUp") (e.preventDefault(), setActive((a) => (a <= 0 ? items.length - 1 : a - 1)));
          else if (e.key === "Enter" && active >= 0) (e.preventDefault(), pick(items[active]!));
          else if (e.key === "Escape") setOpen(false);
        }}
        placeholder={placeholder}
        aria-label={placeholder}
        role="combobox"
        aria-expanded={show}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        className={cn("h-12 w-full bg-transparent text-[16px] outline-none placeholder:text-ink-muted/80", inputClassName)}
      />
      {show && (
        <ul id={listId} role="listbox" className="absolute left-0 right-0 top-full z-50 mt-2 animate-pop overflow-hidden rounded-panel border border-line bg-paper-raised py-1.5 shadow-lift">
          {items.map((it, i) => {
            const Icon = ICON[it.type];
            return (
              <li
                key={it.type + it.label}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => (e.preventDefault(), pick(it))}
                onMouseEnter={() => setActive(i)}
                className={cn("flex cursor-pointer items-center gap-3 px-4 py-2.5 text-[15px]", i === active && "bg-paper")}
              >
                <Icon size={16} className="shrink-0 text-ink-muted" />
                <span className="flex-1 truncate">{it.label}</span>
                <span className="text-xs text-ink-muted">{KIND[it.type]}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
