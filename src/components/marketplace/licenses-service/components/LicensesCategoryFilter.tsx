import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";
import { ALL_CATEGORIES, type LicensesCategoryFilterProps } from "../licenses-service.types";
import styles from "../styles/LicensesServicePage.module.css";

/** Scrollable category dropdown with the real count for every option. */
export function LicensesCategoryFilter({
  categories,
  totalCount,
  value,
  onChange,
}: LicensesCategoryFilterProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const listId = useId();

  const options = [
    { id: ALL_CATEGORIES, label: "All categories", count: totalCount },
    ...categories,
  ];
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.id === value),
  );
  const selected = options[selectedIndex] ?? options[0]!;
  const activeId = open ? `${listId}-option-${activeIndex}` : undefined;

  useEffect(() => {
    if (!open) return;
    setActiveIndex(selectedIndex);

    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, selectedIndex]);

  useEffect(() => {
    if (!open) return;
    optionRefs.current[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  function choose(id: string) {
    onChange(id);
    setOpen(false);
  }

  function onTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const lastIndex = options.length - 1;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(Math.min(selectedIndex + 1, lastIndex));
      } else {
        setActiveIndex((current) => (current >= lastIndex ? 0 : current + 1));
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(Math.max(selectedIndex - 1, 0));
      } else {
        setActiveIndex((current) => (current <= 0 ? lastIndex : current - 1));
      }
    } else if (event.key === "Home" && open) {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End" && open) {
      event.preventDefault();
      setActiveIndex(lastIndex);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (open) {
        const option = options[activeIndex];
        if (option) choose(option.id);
      } else {
        setOpen(true);
      }
    } else if (event.key === "Escape") {
      setOpen(false);
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <div className={styles["field"]} ref={rootRef}>
      <span className={styles["fieldLabel"]} id={`${listId}-label`}>
        Category
      </span>
      <div className={styles["selectWrap"]}>
        <button
          type="button"
          className={styles["selectTrigger"]}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-labelledby={`${listId}-label ${listId}-value`}
          aria-activedescendant={activeId}
          onClick={() => setOpen((current) => !current)}
          onKeyDown={onTriggerKeyDown}
        >
          <span id={`${listId}-value`} className={styles["selectValue"]}>
            {selected.label}
          </span>
          <ChevronDown
            className={`${styles["selectChevron"]}${open ? ` ${styles["selectChevronOpen"]}` : ""}`}
            size={17}
            aria-hidden="true"
          />
        </button>

        {open && (
          <div className={styles["menu"]} id={listId} role="listbox" aria-labelledby={`${listId}-label`}>
            {options.map((option, index) => {
              const isSelected = option.id === selected.id;
              const isActive = index === activeIndex;
              return (
                <button
                  key={option.id}
                  id={`${listId}-option-${index}`}
                  ref={(node) => {
                    optionRefs.current[index] = node;
                  }}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  tabIndex={-1}
                  className={`${styles["option"]}${isSelected ? ` ${styles["optionSelected"]}` : ""}${isActive ? ` ${styles["optionActive"]}` : ""}`}
                  onClick={() => choose(option.id)}
                  onMouseEnter={() => setActiveIndex(index)}
                >
                  <span className={styles["optionLabel"]}>
                    {isSelected && (
                      <Check className={styles["optionCheck"]} size={14} aria-hidden="true" />
                    )}
                    <span className={styles["optionText"]}>{option.label}</span>
                  </span>
                  <span className={styles["optionCount"]}>{option.count}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
