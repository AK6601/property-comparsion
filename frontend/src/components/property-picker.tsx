"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Property } from "@/lib/api";
import { eur } from "@/lib/format";

interface PropertyPickerProps {
  properties: Property[];
  value: number | null;
  onChange: (id: number) => void;
  label: string;
}

export function PropertyPicker({
  properties,
  value,
  onChange,
  label,
}: PropertyPickerProps) {
  const grouped = properties.reduce<Record<string, Property[]>>((acc, p) => {
    (acc[p.folder] ??= []).push(p);
    return acc;
  }, {});

  return (
    <Select
      value={value?.toString() ?? ""}
      onValueChange={(v) => v && onChange(Number(v))}
    >
      <SelectTrigger className="w-full">
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        {Object.entries(grouped).flatMap(([folder, props]) => [
          <SelectItem key={`header-${folder}`} value={`__header_${folder}`} disabled>
            <span className="text-xs font-semibold text-muted-foreground uppercase">
              {folder}
            </span>
          </SelectItem>,
          ...props.map((p) => (
            <SelectItem key={p.id} value={p.id.toString()}>
              {p.title} — {eur(p.price_eur)} · {p.size_sqm}m²
            </SelectItem>
          )),
        ])}
      </SelectContent>
    </Select>
  );
}
