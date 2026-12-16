import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import {
  AsYouType,
  getExampleNumber,
  parsePhoneNumberFromString,
  type CountryCode,
  type Examples,
} from 'libphonenumber-js';
import mobileExamples from 'libphonenumber-js/examples.mobile.json';
import { COUNTRY_CODES, FlagIcon } from '../utils/countries';

export interface PhoneChangePayload {
  /** Texte national formaté affiché dans le champ */
  national: string;
  /** Numéro international normalisé E.164 (ex: +2290197000000) si exploitable */
  e164: string;
  /** Code ISO pays sélectionné (ex: BJ, TG, CI, FR) */
  country: CountryCode;
  /** Indicatif téléphonique (ex: +229) */
  dialCode: string;
}

interface InternationalPhoneInputProps {
  id: string;
  value: string;
  country: CountryCode;
  onChange: (payload: PhoneChangePayload) => void;
  allowedCountries?: CountryCode[];
  disabled?: boolean;
  required?: boolean;
  autoComplete?: string;
}

const examplesMap = mobileExamples as Examples;

function buildNormalizedE164(nationalDigits: string, country: CountryCode, dialCode: string): string {
  const digits = nationalDigits.replace(/\D/g, '');
  if (!digits) return '';

  // Parse via libphonenumber-js
  const parsed = parsePhoneNumberFromString(`${dialCode}${digits}`, country);
  if (parsed && parsed.isValid()) {
    return parsed.number;
  }

  // Fallback Bénin 8 anciens chiffres -> préfixe 01
  if (country === 'BJ' && digits.length === 8 && !digits.startsWith('01')) {
    return `${dialCode}01${digits}`;
  }

  return `${dialCode}${digits}`;
}

export default function InternationalPhoneInput({
  id,
  value,
  country,
  onChange,
  allowedCountries,
  disabled = false,
  required = false,
  autoComplete = 'tel-national',
}: InternationalPhoneInputProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  const countryList = useMemo(() => {
    if (!allowedCountries || allowedCountries.length === 0) return COUNTRY_CODES;
    const allowedSet = new Set(allowedCountries);
    return COUNTRY_CODES.filter((c) => allowedSet.has(c.abbr as CountryCode));
  }, [allowedCountries]);

  const selected = useMemo(
    () => countryList.find((c) => c.abbr === country) || countryList[0] || COUNTRY_CODES[0],
    [countryList, country],
  );

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return countryList;
    return countryList.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.includes(q) ||
        c.abbr.toLowerCase().includes(q),
    );
  }, [countryList, query]);

  const placeholder = useMemo(() => {
    try {
      const example = getExampleNumber(selected.abbr as CountryCode, examplesMap);
      if (example) return example.formatNational();
    } catch {
      // fall through
    }
    return selected.placeholder;
  }, [selected]);

  useEffect(() => {
    const onOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const handleInputChange = (raw: string) => {
    const trimmed = raw.trim();

    // Si l'utilisateur colle un numéro international (+228..., 00225...)
    if (trimmed.startsWith('+') || trimmed.startsWith('00')) {
      const candidate = trimmed.startsWith('00') ? `+${trimmed.slice(2).replace(/\D/g, '')}` : trimmed;
      const parsed = parsePhoneNumberFromString(candidate);
      if (parsed?.country) {
        const matched = countryList.find((c) => c.abbr === parsed.country);
        if (matched) {
          const nextCountry = matched.abbr as CountryCode;
          const national = new AsYouType(nextCountry).input(parsed.nationalNumber);
          onChange({
            national,
            e164: parsed.number,
            country: nextCountry,
            dialCode: matched.code,
          });
          return;
        }
      }
    }

    const digitsOnly = raw.replace(/\D/g, '');
    if (!digitsOnly) {
      onChange({
        national: '',
        e164: '',
        country: selected.abbr as CountryCode,
        dialCode: selected.code,
      });
      return;
    }

    // Évite de doubler l'indicatif si l'utilisateur colle "2290197..."
    const dialDigits = selected.code.slice(1);
    const localDigits =
      digitsOnly.startsWith(dialDigits) && digitsOnly.length >= dialDigits.length + 8
        ? digitsOnly.slice(dialDigits.length)
        : digitsOnly;

    const formatter = new AsYouType(selected.abbr as CountryCode);
    const formatted = formatter.input(localDigits);

    onChange({
      national: formatted,
      e164: buildNormalizedE164(localDigits, selected.abbr as CountryCode, selected.code),
      country: selected.abbr as CountryCode,
      dialCode: selected.code,
    });
  };

  const handleSelectCountry = (abbr: string) => {
    const target = countryList.find((c) => c.abbr === abbr);
    if (!target) return;
    const nextCountry = target.abbr as CountryCode;
    const digitsOnly = value.replace(/\D/g, '');
    const formatted = digitsOnly ? new AsYouType(nextCountry).input(digitsOnly) : '';
    onChange({
      national: formatted,
      e164: digitsOnly ? buildNormalizedE164(digitsOnly, nextCountry, target.code) : '',
      country: nextCountry,
      dialCode: target.code,
    });
    setOpen(false);
    setQuery('');
  };

  return (
    <div
      ref={wrapperRef}
      className="relative flex w-full items-stretch rounded-xl border border-[#CBD5E1] bg-white focus-within:border-[#191970] focus-within:ring-2 focus-within:ring-[#191970]/15 transition-all"
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex shrink-0 items-center gap-1.5 rounded-l-xl border-r border-[#E2E8F0] px-3 py-3 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC] transition-colors disabled:opacity-60"
      >
        <FlagIcon abbr={selected.abbr} className="w-5 h-auto rounded-[2px] shadow-sm shrink-0" />
        <span className="text-xs font-semibold text-[#334155]">{selected.code}</span>
        <ChevronDown
          size={13}
          className={`text-[#64748B] transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete={autoComplete}
        required={required}
        disabled={disabled}
        value={value}
        onChange={(e) => handleInputChange(e.target.value)}
        placeholder={placeholder}
        className="min-w-0 flex-1 rounded-r-xl bg-transparent px-3.5 py-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] outline-none"
      />

      {open && (
        <div
          role="listbox"
          className="absolute left-0 top-[calc(100%+6px)] z-50 w-full max-w-[320px] overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_18px_40px_rgba(15,23,42,0.14)]"
        >
          {countryList.length > 6 && (
            <div className="border-b border-[#F1F5F9] p-2">
              <div className="flex items-center gap-2 rounded-lg bg-[#F8FAFC] px-2.5 py-1.5">
                <Search size={14} className="shrink-0 text-[#94A3B8]" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Rechercher un pays…"
                  className="w-full bg-transparent text-xs text-[#0F172A] placeholder:text-[#94A3B8] outline-none"
                />
              </div>
            </div>
          )}
          <div className="max-h-56 overflow-y-auto py-1">
            {filteredCountries.map((c) => (
              <button
                key={c.abbr}
                type="button"
                role="option"
                aria-selected={c.abbr === selected.abbr}
                onClick={() => handleSelectCountry(c.abbr)}
                className={`flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs transition-colors hover:bg-[#F8FAFC] ${
                  c.abbr === selected.abbr ? 'bg-[#191970]/[0.05] font-semibold text-[#191970]' : 'text-[#334155]'
                }`}
              >
                <FlagIcon abbr={c.abbr} className="w-5 h-auto rounded-[2px] shadow-sm shrink-0" />
                <span className="min-w-0 flex-1 truncate">{c.name}</span>
                <span className="shrink-0 font-medium text-[#64748B]">{c.code}</span>
              </button>
            ))}
            {filteredCountries.length === 0 && (
              <p className="py-4 text-center text-xs text-[#94A3B8]">Aucun pays trouvé</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
