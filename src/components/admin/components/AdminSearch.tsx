import { Search, X } from "lucide-react";

export function AdminSearch({
  value,
  onChange,
  placeholder,
  label,
  small = false,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  small?: boolean;
}) {
  return (
    <div className={`adm-search ${small ? "adm-search-sm" : ""}`}>
      <Search aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
      />
      {value && (
        <button
          type="button"
          className="adm-search-clear"
          onClick={() => onChange("")}
          aria-label="Clear search"
        >
          <X aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
