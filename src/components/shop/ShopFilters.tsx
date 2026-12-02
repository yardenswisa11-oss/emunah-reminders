import { Search, RotateCcw, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EMPTY_SHOP_FILTERS, type ShopFilters as FilterValues, type ShopSort } from "@/lib/shopFilters";

type Props = {
  value: FilterValues;
  onChange: (value: FilterValues) => void;
  colors: string[];
  count: number;
  loading?: boolean;
  category?: { value: string; options: { key: string; label: string }[]; onChange: (key: string) => void };
  onReset?: () => void;
};

function FilterSelect({ label, value, options, onChange }: {
  label: string; value: string; options: { key: string; label: string }[]; onChange: (value: string) => void;
}) {
  return <div className="min-w-0 space-y-1.5">
    <span className="text-xs text-muted-foreground">{label}</span>
    <Select dir="rtl" value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="h-11 border-gold/30 text-foreground"><SelectValue /></SelectTrigger>
      <SelectContent>{options.map((o) => <SelectItem key={o.key} value={o.key}>{o.label}</SelectItem>)}</SelectContent>
    </Select>
  </div>;
}

export default function ShopFilters({ value, onChange, colors, count, loading = false, category, onReset }: Props) {
  const active = value.query !== "" || value.color !== "all" || value.maxPrice !== "" || value.sort !== "featured" || (category && category.value !== "all");
  const reset = () => { onChange({ ...EMPTY_SHOP_FILTERS }); onReset?.(); };
  return <section dir="rtl" aria-label="סינון מטפחות" className="border-y border-gold/20 py-4 mb-6">
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 font-shop font-semibold text-gold-light"><SlidersHorizontal className="h-4 w-4" aria-hidden="true" />מצאי את המטפחת שלך</h2>
      <Button variant="ghost" size="sm" disabled={!active} onClick={reset} className="text-muted-foreground"><RotateCcw aria-hidden="true" />איפוס</Button>
    </div>
    <div className={`grid grid-cols-2 gap-3 ${category ? "lg:grid-cols-5" : "lg:grid-cols-4"}`}>
      <label className="col-span-2 lg:col-span-1 min-w-0 space-y-1.5">
        <span className="text-xs text-muted-foreground">חיפוש</span>
        <div className="relative"><Search className="absolute right-3 top-3.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input type="search" aria-label="חיפוש מטפחת" placeholder="שם המטפחת או סגנון" value={value.query} onChange={(e) => onChange({ ...value, query: e.target.value })} className="h-11 pr-9 border-gold/30" />
        </div>
      </label>
      {category && <FilterSelect label="סוג מטפחת" value={category.value} options={category.options} onChange={category.onChange} />}
      <FilterSelect label="צבע" value={value.color} options={[{ key: "all", label: "כל הצבעים" }, ...colors.map((c) => ({ key: c, label: c }))]} onChange={(color) => onChange({ ...value, color })} />
      <label className="min-w-0 space-y-1.5"><span className="text-xs text-muted-foreground">מחיר עד (₪)</span>
        <Input type="number" inputMode="numeric" min="0" aria-label="מחיר עד בשקלים" placeholder="ללא הגבלה" value={value.maxPrice} onChange={(e) => onChange({ ...value, maxPrice: e.target.value })} className="h-11 border-gold/30" />
      </label>
      <FilterSelect label="מיון" value={value.sort} options={[{ key: "featured", label: "מומלצים" }, { key: "price-asc", label: "מחיר: מהנמוך לגבוה" }, { key: "price-desc", label: "מחיר: מהגבוה לנמוך" }, { key: "name", label: "לפי שם" }]} onChange={(sort) => onChange({ ...value, sort: sort as ShopSort })} />
    </div>
    <p role="status" aria-live="polite" aria-atomic="true" className="mt-3 text-sm text-muted-foreground">{loading ? "טוען..." : `${count} ${count === 1 ? "מוצר" : "מוצרים"}`}</p>
  </section>;
}