import { useEffect, useRef, useState } from "react";
import { useNavigate, Link } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Plus,
  Trash2,
  Pencil,
  X,
  ArrowRight,
  Save,
  ImagePlus,
  GripVertical,
  ShoppingBag,
  Package,
  Truck,
  PackageCheck,
  Search,
  Sparkles,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Trash, RotateCcw, Gift, Crown } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { remapVariantImages, orderMoveToFront, orderRemove, orderSwap } from "@/lib/imageRemap";
import { MAIN_PRODUCT_CATEGORIES, hasMainProductCategory } from "@/lib/shopCategories";
import { removeUnusedShopPhotos } from "@/lib/shopPhotoCleanup";
import { cardPhotoPath, makeCardPhoto } from "@/lib/shopPhotoThumb";
import { lightenShopPhotos } from "@/lib/cardPhotoBackfill";

type Variant = {
  id?: string;
  title: string;
  price: string;
  stock: string;
  options: Array<{ name: string; value: string }>;
  position: number;
};

type Image = {
  id?: string;
  url: string;
  thumb_url?: string | null;
  alt_text?: string | null;
  position: number;
  _file?: File;
  _objectUrl?: string;
};

const CATEGORY_OPTIONS = [
  "מטפחות פרימיום",
  "מטפחות משולבות",
  "מטפחות בעיצוב מיוחד",
  "מטפחות שבת",
  "מטפחות יומיומיות",
  "לונגים",
  "מטפחות מרובעות",
  "נפחים",
  "תחרה",
  "משי",
  "פייטים",
  "סייל",
  "אחר",
];

type FormState = {
  id?: string;
  slug: string;
  title: string;
  description: string;
  product_type: string[];
  tags: string;
  price: string;
  active: boolean;
  images: Image[];
  variants: Variant[];
};

const empty: FormState = {
  slug: "",
  title: "",
  description: "",
  product_type: [],
  tags: "",
  price: "",
  active: true,
  images: [],
  variants: [{ title: "ברירת מחדל", price: "", stock: "0", options: [], position: 0 }],
};

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^\w\u0590-\u05FFא-ת\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

const SIGNED_URL_EXPIRY = 60 * 60 * 24 * 365 * 50; // 50 years

// Phone photos are often 2–3MB; shoppers only need ~1600px. Shrinks large
// JPEG/PNG/WebP uploads in the browser before they reach storage.
const MAX_PHOTO_SIDE = 1600;
async function shrinkPhoto(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 400 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#ffffff"; // canvas pixel fill for transparent PNGs, not a UI color
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close?.();
    const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, "image/jpeg", 0.85));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

const AdminProducts = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [photoWork, setPhotoWork] = useState<{ done: number; total: number } | null>(null);

  // Older photos get their light shop copy once, quietly, while the admin works.
  useEffect(() => {
    if (isAdmin !== true) return;
    let live = true;
    void lightenShopPhotos(supabase, shrinkPhoto, (done, total) => { if (live) setPhotoWork({ done, total }); })
      .catch(() => undefined)
      .finally(() => { if (live) setPhotoWork(null); });
    return () => { live = false; };
  }, [isAdmin]);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<any[]>([]);
  const [form, setForm] = useState<FormState>(empty);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [quickEdit, setQuickEdit] = useState(false);
  const [quickDraft, setQuickDraft] = useState<Record<string, { price: string; active: boolean; description: string; variants: Record<string, string>; product_type: string[] }>>({});
  const [quickSavingId, setQuickSavingId] = useState<string | null>(null);
  const [previewImgIdx, setPreviewImgIdx] = useState<number | null>(null);
  const [colorPick, setColorPick] = useState<{ variantIdx: number; imgIdx: number } | null>(null);
  const colorCanvasRef = useRef<HTMLCanvasElement>(null);
  const colorImgRef = useRef<HTMLImageElement | null>(null);
  const [pickedColor, setPickedColor] = useState<string>("");
  const [loupe, setLoupe] = useState<{ x: number; y: number; color: string } | null>(null);
  const colorSrc =
    colorPick !== null && form.images[colorPick.imgIdx]
      ? form.images[colorPick.imgIdx]._objectUrl || form.images[colorPick.imgIdx].url
      : "";

  // Paint the selected image into the canvas whenever the picker opens (works for cached images too)
  useEffect(() => {
    if (!colorSrc) return;
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      const canvas = colorCanvasRef.current;
      if (!canvas) return;
      const maxW = 1200;
      const scale = Math.min(1, maxW / img.naturalWidth);
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      colorImgRef.current = img;
    };
    img.src = colorSrc;
    // retry paint on next frame in case canvas mounts after image decode
    const t = setTimeout(() => {
      if (!cancelled && img.complete && img.naturalWidth) img.onload?.(new Event("load") as any);
    }, 60);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [colorSrc]);

  // Average a small square of pixels around the click for an accurate sample
  const sampleAt = (clientX: number, clientY: number) => {
    const canvas = colorCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = Math.round(((clientX - rect.left) / rect.width) * canvas.width);
    const y = Math.round(((clientY - rect.top) / rect.height) * canvas.height);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    const r = 2;
    const sx = Math.max(0, Math.min(canvas.width - 1, x - r));
    const sy = Math.max(0, Math.min(canvas.height - 1, y - r));
    const sw = Math.min(canvas.width - sx, r * 2 + 1);
    const sh = Math.min(canvas.height - sy, r * 2 + 1);
    try {
      const d = ctx.getImageData(sx, sy, sw, sh).data;
      let R = 0, G = 0, B = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 200) continue;
        R += d[i]; G += d[i + 1]; B += d[i + 2]; n++;
      }
      if (!n) return null;
      const hex =
        "#" +
        [R / n, G / n, B / n]
          .map((v) => Math.round(v).toString(16).padStart(2, "0"))
          .join("");
      return { hex, px: clientX - rect.left, py: clientY - rect.top };
    } catch {
      return null;
    }
  };
  const [toDeleteId, setToDeleteId] = useState<string | null>(null);
  const [trashOpen, setTrashOpen] = useState(false);
  const [trashed, setTrashed] = useState<any[]>([]);
  const [trashLoading, setTrashLoading] = useState(false);
  const [toPurgeId, setToPurgeId] = useState<string | null>(null);

  const getDraft = (p: any) => {
    return (
      quickDraft[p.id] || {
        price: String(p.price ?? ""),
        active: !!p.active,
        description: String(p.description ?? ""),
        variants: Object.fromEntries((p.product_variants || []).map((v: any) => [v.id, String(v.stock ?? 0)])),
        product_type: Array.isArray(p.product_type) ? [...p.product_type] : [],
      }
    );
  };

  const updateDraft = (
    pid: string,
    p: any,
    patch: Partial<{ price: string; active: boolean; description: string; variants: Record<string, string>; product_type: string[] }>
  ) => {
    setQuickDraft((d) => {
      const cur = d[pid] || getDraft(p);
      return { ...d, [pid]: { ...cur, ...patch, variants: patch.variants ?? cur.variants, product_type: patch.product_type ?? cur.product_type } };
    });
  };

  const saveQuick = async (p: any) => {
    const draft = getDraft(p);
    setQuickSavingId(p.id);
    try {
      const price = Number(draft.price);
      if (!Number.isFinite(price) || price < 0) throw new Error("מחיר לא תקין");
      const hasMain = hasMainProductCategory(draft.product_type);
      if (!hasMain) throw new Error("יש לבחור לפחות קטגוריה ראשית אחת (פרימיום/משולבות/עיצוב מיוחד/יומיום/מרובעות/נפחים/סייל)");
      const { error: pErr } = await supabase
        .from("products")
        .update({ price, active: draft.active, description: draft.description || null, product_type: draft.product_type })
        .eq("id", p.id);
      if (pErr) throw pErr;
      for (const [vid, val] of Object.entries(draft.variants)) {
        const stock = parseInt(val, 10);
        if (!Number.isFinite(stock) || stock < 0) throw new Error("מלאי לא תקין");
        const { error: vErr } = await supabase
          .from("product_variants")
          .update({ stock })
          .eq("id", vid);
        if (vErr) throw vErr;
      }
      toast({ title: "נשמר ✨" });
      setQuickDraft((d) => {
        const { [p.id]: _omit, ...rest } = d;
        return rest;
      });
      await refresh();
    } catch (err) {
      toast({ title: "שגיאה בשמירה", description: (err as Error).message, variant: "destructive" });
    } finally {
      setQuickSavingId(null);
    }
  };

  const handleReorderDrop = async (toIndex: number) => {
    if (dragIndex === null || dragIndex === toIndex) return;
    const reordered = [...products];
    const [moved] = reordered.splice(dragIndex, 1);
    reordered.splice(toIndex, 0, moved);
    setProducts(reordered);
    setDragIndex(null);
    setDragOverIndex(null);
    try {
      await Promise.all(
        reordered.map((p, i) =>
          supabase.from("products").update({ sort_order: i }).eq("id", p.id)
        )
      );
      toast({ title: "הסדר נשמר ✨" });
    } catch (err) {
      toast({
        title: "שגיאה בשמירת הסדר",
        description: (err as Error).message,
        variant: "destructive",
      });
      await refresh();
    }
  };

  const formatDate = (d: string | null) => {
    if (!d) return "";
    const date = new Date(d);
    return date.toLocaleDateString("he-IL", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const refresh = async () => {
    const { data, error } = await supabase
      .from("products")
      .select("id, slug, title, description, price, active, product_type, updated_at, product_images(url, position), product_variants(id, title, stock, options, position)")
      .is("deleted_at", null)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (error) {
      toast({ title: "שגיאה בטעינת מוצרים", description: error.message, variant: "destructive" });
      return;
    }
    setProducts(data || []);
  };

  const loadTrash = async () => {
    setTrashLoading(true);
    const { data, error } = await supabase
      .from("products")
      .select("id, title, price, deleted_at, product_images(url, position)")
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false });
    setTrashLoading(false);
    if (error) {
      toast({ title: "שגיאה בטעינת סל המחזור", description: error.message, variant: "destructive" });
      return;
    }
    setTrashed(data || []);
  };

  const openTrash = async () => {
    setTrashOpen(true);
    await loadTrash();
  };

  const restoreProduct = async (id: string) => {
    const { error } = await supabase.from("products").update({ deleted_at: null }).eq("id", id);
    if (error) {
      toast({ title: "שגיאה בשחזור", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "המוצר שוחזר ✨" });
    await Promise.all([refresh(), loadTrash()]);
  };

  const purgeProduct = async (id: string) => {
    const { data: photos } = await supabase.from("product_images").select("url").eq("product_id", id);
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) {
      toast({ title: "שגיאה במחיקה", description: error.message, variant: "destructive" });
      return;
    }
    await removeUnusedShopPhotos(supabase, (photos ?? []).map((row) => row.url));
    toast({ title: "המוצר נמחק לצמיתות" });
    setToPurgeId(null);
    await loadTrash();
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/admin/login");
      return;
    }
    (async () => {
      const { data: roleRow } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();
      if (!roleRow) {
        setIsAdmin(false);
        setLoading(false);
        return;
      }
      setIsAdmin(true);
      await refresh();
      setLoading(false);
    })();
  }, [authLoading, user, navigate]);

  // -------- image helpers --------
  const onAddImages = (files: FileList | null) => {
    if (!files) return;
    const newImgs: Image[] = Array.from(files).map((f, i) => ({
      url: "",
      _file: f,
      _objectUrl: URL.createObjectURL(f),
      alt_text: f.name,
      position: form.images.length + i,
    }));
    setForm((f) => ({ ...f, images: [...f.images, ...newImgs] }));
  };

  // Reorder photos and keep each colour linked to the same photo.
  const applyImageOrder = (order: number[]) => {
    setForm((f) => ({
      ...f,
      images: order.map((oldIdx, i) => ({ ...f.images[oldIdx], position: i })),
      variants: remapVariantImages(f.variants, order),
    }));
  };

  const removeImage = (idx: number) => applyImageOrder(orderRemove(form.images.length, idx));

  const moveImage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= form.images.length) return;
    applyImageOrder(orderSwap(form.images.length, idx, target));
  };

  const setMainImage = (idx: number) => applyImageOrder(orderMoveToFront(form.images.length, idx));

  // -------- variant helpers --------
  const addVariant = () =>
    setForm((f) => ({
      ...f,
      variants: [
        ...f.variants,
        { title: "", price: f.price || "", stock: "0", options: [], position: f.variants.length },
      ],
    }));

  const updateVariant = (idx: number, patch: Partial<Variant>) =>
    setForm((f) => ({
      ...f,
      variants: f.variants.map((v, i) => (i === idx ? { ...v, ...patch } : v)),
    }));

  const removeVariant = (idx: number) =>
    setForm((f) => ({
      ...f,
      variants: f.variants.filter((_, i) => i !== idx).map((v, i) => ({ ...v, position: i })),
    }));

  // -------- upload + save --------
  const uploadFile = async (original: File): Promise<{ url: string; thumb_url: string | null }> => {
    const file = await shrinkPhoto(original);
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await supabase.storage
      .from("product-images")
      .upload(path, file, { cacheControl: "31536000", upsert: false });
    if (upErr) throw upErr;
    const { data, error } = await supabase.storage
      .from("product-images")
      .createSignedUrl(path, SIGNED_URL_EXPIRY);
    if (error || !data?.signedUrl) throw error || new Error("שגיאה ביצירת URL");
    return { url: data.signedUrl, thumb_url: await uploadCardPhoto(file, path) };
  };

  // Light copy for the shop cards; any failure just leaves the full photo in use.
  const uploadCardPhoto = async (file: File, path: string): Promise<string | null> => {
    const small = await makeCardPhoto(file);
    if (!small) return null;
    const thumbPath = cardPhotoPath(path);
    const { error: upErr } = await supabase.storage
      .from("product-images")
      .upload(thumbPath, small, { cacheControl: "31536000", upsert: true, contentType: "image/webp" });
    if (upErr) return null;
    const { data } = await supabase.storage.from("product-images").createSignedUrl(thumbPath, SIGNED_URL_EXPIRY);
    return data?.signedUrl ?? null;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast({ title: "שם מוצר חסר", variant: "destructive" });
      return;
    }
    const hasMainCategory = hasMainProductCategory(form.product_type);
    if (!hasMainCategory) {
      toast({
        title: "חובה לבחור קטגוריה ראשית",
        description: "יש לסמן 'מטפחות פרימיום', 'מטפחות משולבות', 'מטפחות בעיצוב מיוחד', 'יומיום', 'מרובעות', 'נפחים' או 'סייל'.",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const slug = form.slug.trim() || slugify(form.title);

      // 1) upload any new image files
      const finalImages: { url: string; thumb_url: string | null; alt_text: string | null; position: number }[] = [];
      for (let i = 0; i < form.images.length; i++) {
        const img = form.images[i];
        const saved = img._file ? await uploadFile(img._file) : { url: img.url, thumb_url: img.thumb_url ?? null };
        finalImages.push({ ...saved, alt_text: img.alt_text || form.title, position: i });
      }

      const productPayload = {
        slug,
        title: form.title,
        description: form.description || null,
        product_type: form.product_type || null,
        tags: form.tags
          ? form.tags.split(",").map((t) => t.trim()).filter(Boolean)
          : [],
        price: Number(form.price || 0),
        active: form.active,
      };

      let productId = form.id;
      let replacedPhotos: string[] = [];
      if (editing && productId) {
        const { data: before } = await supabase.from("product_images").select("url").eq("product_id", productId);
        replacedPhotos = (before ?? []).map((row) => row.url);
        const { error } = await supabase.from("products").update(productPayload).eq("id", productId);
        if (error) throw error;
        // replace images & variants
        await supabase.from("product_images").delete().eq("product_id", productId);
        await supabase.from("product_variants").delete().eq("product_id", productId);
      } else {
        const { data, error } = await supabase
          .from("products")
          .insert(productPayload)
          .select("id")
          .single();
        if (error) throw error;
        productId = data.id;
      }

      if (finalImages.length > 0) {
        const { error } = await supabase
          .from("product_images")
          .insert(finalImages.map((im) => ({ ...im, product_id: productId })));
        if (error) throw error;
      }

      const variantRows = form.variants.map((v, i) => ({
        product_id: productId,
        title: v.title || "ברירת מחדל",
        price: Number(v.price || form.price || 0),
        stock: parseInt(v.stock || "0", 10) || 0,
        options: v.options,
        position: i,
      }));
      if (variantRows.length > 0) {
        const { error } = await supabase.from("product_variants").insert(variantRows);
        if (error) throw error;
      }

      // Photos taken off the product are deleted from storage once nothing else shows them.
      await removeUnusedShopPhotos(supabase, replacedPhotos);

      toast({ title: editing ? "המוצר עודכן ✨" : "המוצר נוסף ✨" });
      setForm(empty);
      setEditing(false);
      setShowForm(false);
      await refresh();
    } catch (err) {
      toast({
        title: "שגיאה בשמירה",
        description: (err as Error).message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const startEdit = async (id: string) => {
    const { data, error } = await supabase
      .from("products")
      .select(
        "id, slug, title, description, product_type, tags, price, active, product_images(id, url, thumb_url, alt_text, position), product_variants(id, title, price, stock, options, position)"
      )
      .eq("id", id)
      .single();
    if (error || !data) {
      toast({ title: "שגיאה בטעינת מוצר", variant: "destructive" });
      return;
    }
    const imgs = [...(data.product_images || [])].sort((a: any, b: any) => a.position - b.position);
    const vars = [...(data.product_variants || [])].sort((a: any, b: any) => a.position - b.position);
    setForm({
      id: data.id,
      slug: data.slug,
      title: data.title,
      description: data.description || "",
      product_type: data.product_type || [],
      tags: (data.tags || []).join(", "),
      price: String(data.price),
      active: data.active,
      images: imgs.map((im: any) => ({
        id: im.id,
        url: im.url,
        thumb_url: im.thumb_url ?? null,
        alt_text: im.alt_text,
        position: im.position,
      })),
      variants:
        vars.length > 0
          ? vars.map((v: any) => ({
              id: v.id,
              title: v.title,
              price: String(v.price),
              stock: String(v.stock),
              options: v.options || [],
              position: v.position,
            }))
          : empty.variants,
    });
    setEditing(true);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const confirmDelete = async () => {
    if (!toDeleteId) return;
    const { error } = await supabase
      .from("products")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", toDeleteId);
    if (error) {
      toast({ title: "שגיאה במחיקה", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "המוצר הועבר לסל המחזור", description: "ניתן לשחזר אותו מהסל" });
    setToDeleteId(null);
    await refresh();
  };

  const cancelEdit = () => {
    setForm(empty);
    setEditing(false);
    setShowForm(false);
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4 gap-4">
        <h1 className="text-2xl font-bold text-foreground">אין הרשאת גישה</h1>
        <Button onClick={() => navigate("/")}>חזרה לעמוד הבית</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-6 px-4" dir="rtl">
      <div className="container max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <h1 className="text-3xl font-heading font-bold text-gradient-gold">ניהול חנות</h1>
          {photoWork && (
            <p role="status" className="w-full text-sm text-muted-foreground">
              מכינה תמונות קלות לחנות… {photoWork.done} מתוך {photoWork.total}. אפשר להמשיך לעבוד, רק לא לסגור את העמוד.
            </p>
          )}
          <div className="flex gap-2 flex-wrap">
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/orders">
                <PackageCheck className="h-4 w-4 ml-1" /> הזמנות
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/gift-cards">
                <Gift className="h-4 w-4 ml-1" /> גיפטקארדים
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/shipping">
                <Truck className="h-4 w-4 ml-1" /> משלוחים
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/club">
                <Sparkles className="h-4 w-4 ml-1" /> חברות מועדון
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/giving">
                <Crown className="h-4 w-4 ml-1" /> מיזם החסד
              </Link>
            </Button>
            <Button variant="outline" size="sm" onClick={openTrash}>
              <Trash className="h-4 w-4 ml-1" /> סל מחזור
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/admin")}>
              דשבורד
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/")}>
              <ArrowRight className="h-4 w-4 ml-1" />
              לאתר
            </Button>
          </div>
        </div>

        {!showForm && (
          <Button
            className="mb-6 bg-gradient-gold text-black font-bold"
            onClick={() => {
              setForm(empty);
              setEditing(false);
              setShowForm(true);
            }}
          >
            <Plus className="h-4 w-4 ml-1" />
            הוסיפי מוצר חדש
          </Button>
        )}

        {showForm && (
          <Card className="p-5 mb-6 border-gold/30">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-heading font-bold text-foreground">
                {editing ? "עריכת מוצר" : "מוצר חדש"}
              </h2>
              <Button type="button" variant="ghost" size="sm" onClick={cancelEdit}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <form onSubmit={submit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label>שם המוצר *</Label>
                  <Input
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="לדוגמה: מטפחת משי פרחונית"
                    required
                  />
                </div>
                <div>
                  <Label>מזהה URL (slug)</Label>
                  <Input
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="יחושב אוטומטית מהשם"
                    dir="ltr"
                  />
                </div>
              </div>

              <div>
                <Label>תיאור</Label>
                <Textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="תיאור המוצר, חומר, מידות..."
                  rows={4}
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <Label>מחיר (₪) *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="129.00"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label>קטגוריות * (חובה לבחור 'פרימיום', 'משולבות', 'עיצוב מיוחד', 'יומיום', 'מרובעות', 'נפחים' או 'סייל')</Label>
                  <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                    {CATEGORY_OPTIONS.map((cat) => {
                      const isRequired = MAIN_PRODUCT_CATEGORIES.includes(cat);
                      return (
                        <label
                          key={cat}
                          className={`flex items-center gap-2 rounded-md border px-3 py-2 cursor-pointer transition-colors ${
                            isRequired
                              ? "border-gold/60 bg-gold/10 hover:border-gold"
                              : "border-gold/20 bg-black/40 hover:border-gold/50"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={form.product_type.includes(cat)}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setForm((f) => ({
                                ...f,
                                product_type: checked
                                  ? [...f.product_type, cat]
                                  : f.product_type.filter((c) => c !== cat),
                              }));
                            }}
                            className="h-4 w-4 accent-gold shrink-0"
                          />
                          <span className="text-xs text-warm-white/90 font-shop-body">
                            {cat}{isRequired ? " *" : ""}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <Label>תגיות (מופרדות בפסיק)</Label>
                  <Input
                    value={form.tags}
                    onChange={(e) => setForm({ ...form, tags: e.target.value })}
                    placeholder="חדש, מבצע"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <Switch
                  checked={form.active}
                  onCheckedChange={(v) => setForm({ ...form, active: v })}
                />
                <Label>מוצג בחנות</Label>
              </div>

              {/* IMAGES */}
              <div>
                <Label>תמונות</Label>
                <div className="border border-dashed border-gold/40 rounded-lg p-3 mt-1">
                  <label className="cursor-pointer block">
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        onAddImages(e.target.files);
                        e.currentTarget.value = "";
                      }}
                    />
                    <div className="flex items-center justify-center gap-2 py-4 text-gold hover:bg-gold/5 rounded-md transition">
                      <ImagePlus className="h-5 w-5" />
                      <span className="text-sm font-semibold">הוסיפי תמונות</span>
                    </div>
                  </label>
                  {form.images.length > 0 && (
                    <>
                      <Dialog open={previewImgIdx !== null} onOpenChange={(open) => !open && setPreviewImgIdx(null)}>
                        <DialogContent className="max-w-3xl p-0 bg-black border-gold/30">
                          <DialogTitle className="sr-only">תצוגת תמונת מוצר</DialogTitle>
                          <DialogDescription className="sr-only">תצוגה מוגדלת של תמונת המוצר</DialogDescription>
                          {previewImgIdx !== null && (
                            <img
                              src={form.images[previewImgIdx]._objectUrl || form.images[previewImgIdx].url}
                              alt={form.images[previewImgIdx].alt_text || form.title || ""}
                              className="w-full h-auto max-h-[80vh] object-contain"
                            />
                          )}
                        </DialogContent>
                      </Dialog>
                      {/* Color eyedropper dialog — enlarge chosen variant image and sample color */}
                      <Dialog open={colorPick !== null} onOpenChange={(open) => !open && setColorPick(null)}>
                        <DialogContent className="max-w-4xl p-0 bg-black border-gold/40">
                          <DialogHeader className="p-3 pb-2">
                            <DialogTitle className="text-gold text-sm">
                              דגימת צבע מהתמונה · לחצי על נקודה בתמונה
                            </DialogTitle>
                            <DialogDescription className="sr-only">Color picker</DialogDescription>
                          </DialogHeader>
                          {colorPick !== null && form.images[colorPick.imgIdx] && (
                            <div className="px-3 pb-3 space-y-3">
                              <div className="relative bg-black rounded-md overflow-hidden">
                                <canvas
                                  ref={colorCanvasRef}
                                  className="block w-full h-auto max-h-[75vh] cursor-crosshair mx-auto touch-none"
                                  onMouseMove={(e) => {
                                    const s = sampleAt(e.clientX, e.clientY);
                                    if (s) setLoupe({ x: s.px, y: s.py, color: s.hex });
                                  }}
                                  onMouseLeave={() => setLoupe(null)}
                                  onClick={(e) => {
                                    const s = sampleAt(e.clientX, e.clientY);
                                    if (s) setPickedColor(s.hex);
                                    else toast({ title: "לא ניתן לדגום צבע מתמונה זו" });
                                  }}
                                  onTouchMove={(e) => {
                                    const t = e.touches[0];
                                    if (!t) return;
                                    const s = sampleAt(t.clientX, t.clientY);
                                    if (s) {
                                      setLoupe({ x: s.px, y: s.py, color: s.hex });
                                      setPickedColor(s.hex);
                                    }
                                  }}
                                  onTouchEnd={() => setLoupe(null)}
                                />
                                {loupe && (
                                  <div
                                    className="pointer-events-none absolute z-10 rounded-full border-2 border-white shadow-lg"
                                    style={{
                                      width: 56,
                                      height: 56,
                                      left: loupe.x - 28,
                                      top: loupe.y - 70,
                                      background: loupe.color,
                                    }}
                                  />
                                )}
                                {loupe && (
                                  <div
                                    className="pointer-events-none absolute z-10 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white mix-blend-difference"
                                    style={{ left: loupe.x, top: loupe.y }}
                                  />
                                )}
                              </div>

                              <div className="flex items-center gap-3 flex-wrap">
                                <div
                                  className="h-12 w-12 rounded-md border border-gold/40 shadow-gold"
                                  style={{ background: pickedColor || "transparent" }}
                                />
                                <Input
                                  className="h-10 max-w-[180px]"
                                  value={pickedColor}
                                  onChange={(e) => setPickedColor(e.target.value)}
                                  placeholder="#hex"
                                  dir="ltr"
                                />
                                <div className="flex-1" />
                                <Button variant="outline" onClick={() => setColorPick(null)}>ביטול</Button>
                                <Button
                                  className="bg-gradient-gold text-black font-bold"
                                  disabled={!pickedColor}
                                  onClick={() => {
                                    if (colorPick === null) return;
                                    const v = form.variants[colorPick.variantIdx];
                                    if (!v) return;
                                    const others = v.options.filter((o) => o.name !== "צבע");
                                    updateVariant(colorPick.variantIdx, {
                                      options: [...others, { name: "צבע", value: pickedColor }],
                                    });
                                    setColorPick(null);
                                  }}
                                >
                                  שמרי צבע
                                </Button>
                              </div>
                            </div>
                          )}
                        </DialogContent>
                      </Dialog>
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mt-3">
                        {form.images.map((img, i) => (
                          <div
                            key={i}
                            className={`relative group rounded-lg overflow-hidden border ${i === 0 ? "border-gold shadow-gold" : "border-gold/30"}`}
                          >
                            <button
                              type="button"
                              onClick={() => setPreviewImgIdx(i)}
                              className="w-full block cursor-zoom-in"
                              aria-label="הגדלת תמונה"
                            >
                              <img
                                src={img._objectUrl || img.url}
                                alt={img.alt_text || ""}
                                className="w-full aspect-square object-cover"
                              />
                            </button>
                            <Badge className={`absolute top-1 right-1 text-[10px] ${i === 0 ? "bg-gold text-black" : "bg-black/70 text-gold"}`}>
                              {i === 0 ? "★ ראשית" : `#${i + 1}`}
                            </Badge>
                            <div className="absolute inset-x-0 bottom-0 bg-black/80 backdrop-blur-xs p-1 flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition">
                              {i !== 0 && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  className="h-6 px-1.5 text-[10px] text-gold hover:bg-gold hover:text-black"
                                  onClick={() => setMainImage(i)}
                                  title="הגדירי כתמונה ראשית"
                                >
                                  ★ ראשית
                                </Button>
                              )}
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                className="h-6 w-6 text-white"
                                onClick={() => moveImage(i, -1)}
                                title="הזז ימינה"
                              >
                                →
                              </Button>
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                className="h-6 w-6 text-white"
                                onClick={() => moveImage(i, 1)}
                                title="הזז שמאלה"
                              >
                                ←
                              </Button>
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                className="h-6 w-6 text-red-400"
                                onClick={() => removeImage(i)}
                                title="מחקי"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <p className="text-[11px] text-warm-white/60 mt-2 flex items-center gap-1">
                        <ImagePlus className="h-3 w-3 text-gold" />
                        לחצי על תמונה לתצוגה מקדימה · ריחוף מציג פעולות · "★ ראשית" מגדיר תמונה ראשית
                      </p>
                    </>
                  )}
                </div>
              </div>


              {/* VARIANTS */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>וריאציות ומלאי</Label>
                  <Button type="button" size="sm" variant="outline" onClick={addVariant}>
                    <Plus className="h-3 w-3 ml-1" /> וריאציה
                  </Button>
                </div>
                <div className="space-y-2">
                  {form.variants.map((v, i) => {
                    const colorOpt = v.options.find((o) => o.name === "צבע");
                    const colorVal = colorOpt?.value || "";
                    const imgOpt = v.options.find((o) => o.name === "_image");
                    const imgIdx = imgOpt?.value ?? "";
                    const setColor = (val: string) => {
                      const others = v.options.filter((o) => o.name !== "צבע");
                      const next = val ? [...others, { name: "צבע", value: val }] : others;
                      updateVariant(i, { options: next });
                    };
                    const setImageIdx = (val: string) => {
                      const others = v.options.filter((o) => o.name !== "_image");
                      const next = val !== "" ? [...others, { name: "_image", value: val }] : others;
                      updateVariant(i, { options: next });
                    };
                    return (
                      <div
                        key={i}
                        className="grid grid-cols-12 gap-2 items-center p-2 rounded-md border border-gold/20"
                      >
                        <GripVertical className="col-span-1 h-4 w-4 text-muted-foreground mx-auto" />
                        <Input
                          className="col-span-3"
                          value={v.title}
                          onChange={(e) => updateVariant(i, { title: e.target.value })}
                          placeholder="שם וריאציה (M / שחור)"
                        />
                        <div className="col-span-2 flex items-center gap-1">
                          <input
                            type="color"
                            value={colorVal || "#000000"}
                            onChange={(e) => setColor(e.target.value)}
                            className="h-9 w-9 rounded-sm border border-gold/30 bg-transparent cursor-pointer shrink-0"
                            title="בחרי צבע"
                          />
                          <Input
                            className="h-9 text-xs"
                            value={colorVal}
                            onChange={(e) => setColor(e.target.value)}
                            placeholder="#צבע"
                            dir="ltr"
                          />
                        </div>
                        <div className="col-span-3 flex items-center gap-2">
                          {form.images.length > 0 && imgIdx !== "" && form.images[parseInt(imgIdx)] && (
                            <button
                              type="button"
                              onClick={() => {
                                setPickedColor(colorVal || "");
                                setColorPick({ variantIdx: i, imgIdx: parseInt(imgIdx) });
                              }}
                              className="relative group h-24 w-24 shrink-0 rounded-md overflow-hidden border-2 border-gold shadow-gold"
                              title="לחצי לדגימת צבע מהתמונה"
                            >
                              <img
                                src={form.images[parseInt(imgIdx)]._objectUrl || form.images[parseInt(imgIdx)].url}
                                alt=""
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-150"
                              />
                              <span className="absolute bottom-1 left-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-gold border border-gold/50 opacity-90 group-hover:opacity-100">
                                <Search className="h-3.5 w-3.5" />
                              </span>
                            </button>
                          )}
                          <select
                            className="h-9 rounded-md border border-gold/30 bg-background text-xs px-1 flex-1 min-w-0"
                            value={imgIdx}
                            onChange={(e) => setImageIdx(e.target.value)}
                            title="תמונה לוריאציה"
                          >
                            <option value="">— תמונה —</option>
                            {form.images.map((_, ii) => (
                              <option key={ii} value={String(ii)}>תמונה {ii + 1}</option>
                            ))}
                          </select>
                        </div>
                        <Input
                          type="number"
                          className="col-span-2"
                          value={v.stock}
                          onChange={(e) => updateVariant(i, { stock: e.target.value })}
                          placeholder="מלאי"
                        />
                        {form.variants.length > 1 && (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="col-span-1 h-8 w-8"
                            onClick={() => removeVariant(i)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-red-400" />
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  המחיר נקבע ברמת המוצר בלבד. וריאציות נבדלות רק בצבע/מידה ובמלאי.
                </p>
              </div>


              <div className="flex gap-2 pt-2">
                <Button type="submit" disabled={saving} className="bg-gradient-gold text-black font-bold">
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin ml-1" />
                  ) : (
                    <Save className="h-4 w-4 ml-1" />
                  )}
                  {editing ? "שמרי שינויים" : "צרי מוצר"}
                </Button>
                <Button type="button" variant="outline" onClick={cancelEdit}>
                  ביטול
                </Button>
              </div>
            </form>
          </Card>
        )}

        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h2 className="text-xl font-heading font-bold text-foreground">
            מוצרים בחנות ({products.length})
          </h2>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Switch checked={quickEdit} onCheckedChange={setQuickEdit} />
              <span className="text-xs text-foreground">עריכה מהירה (מחיר/מלאי)</span>
            </div>
            {products.length > 1 && !quickEdit && (
              <p className="text-xs text-muted-foreground inline-flex items-center gap-1">
                <GripVertical className="h-3 w-3 text-gold" />
                גררי מוצרים כדי לסדר אותם בחנות
              </p>
            )}
          </div>
        </div>
        {products.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground border-gold/30">
            עדיין אין מוצרים. לחצי "הוסיפי מוצר חדש" כדי להתחיל.
          </Card>
        ) : (
          <div className={quickEdit ? "flex flex-col gap-2" : "grid sm:grid-cols-2 gap-3"}>
            {products.map((p, index) => {
              const img = [...(p.product_images || [])].sort(
                (a: any, b: any) => a.position - b.position
              )[0];
              const totalStock = (p.product_variants || []).reduce(
                (s: number, v: any) => s + (v.stock || 0),
                0
              );
              const isDragging = dragIndex === index;
              const isOver = dragOverIndex === index && dragIndex !== null && dragIndex !== index;
              const variants = [...(p.product_variants || [])].sort(
                (a: any, b: any) => a.position - b.position
              );
              const draft = getDraft(p);
              const isDirty = !!quickDraft[p.id];

              if (quickEdit) {
                const allImgs = [...(p.product_images || [])].sort((a: any, b: any) => a.position - b.position);
                const colors: string[] = Array.from(
                  new Set<string>(
                    (p.product_variants || [])
                      .flatMap((v: any) => v.options || [])
                      .filter((o: any) => o?.name === "צבע" && o?.value)
                      .map((o: any) => o.value as string)
                  )
                );
                return (
                  <Card key={p.id} className={`p-3 border-gold/30 ${isDirty ? "ring-1 ring-gold/60" : ""}`}>
                    <div className="flex items-center gap-3 flex-wrap">
                      {img?.url ? (
                        <Popover>
                          <PopoverTrigger asChild>
                            <button
                              type="button"
                              className="relative shrink-0 rounded-sm overflow-hidden border border-gold/30 hover:border-gold transition"
                              aria-label="הציגי תמונה"
                            >
                              <img src={img.url} alt={p.title} className="w-20 h-20 object-cover" />
                              {allImgs.length > 1 && (
                                <span className="absolute bottom-0 right-0 bg-black/70 text-gold text-[10px] px-1 rounded-tl">
                                  +{allImgs.length - 1}
                                </span>
                              )}
                            </button>
                          </PopoverTrigger>
                          <PopoverContent side="left" className="w-72 p-2 bg-card border-gold/40">
                            <img
                              src={img.url}
                              alt={p.title}
                              className="w-full h-64 object-cover rounded-md"
                            />
                            {allImgs.length > 1 && (
                              <div className="grid grid-cols-4 gap-1 mt-2">
                                {allImgs.slice(0, 8).map((im: any, idx: number) => (
                                  <img
                                    key={idx}
                                    src={im.url}
                                    alt=""
                                    className="w-full aspect-square object-cover rounded-sm border border-gold/20"
                                  />
                                ))}
                              </div>
                            )}
                          </PopoverContent>
                        </Popover>
                      ) : (
                        <div className="w-20 h-20 rounded-sm bg-secondary/30 flex items-center justify-center">
                          <ShoppingBag className="h-5 w-5 text-muted-foreground" />
                        </div>
                      )}
                      <div className="flex-1 min-w-[140px]">
                        <h3 className="font-bold text-foreground text-sm truncate">{p.title}</h3>
                        {p.updated_at && (
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            נערך: {formatDate(p.updated_at)}
                          </p>
                        )}
                        {colors.length > 0 && (
                          <div className="flex items-center gap-1 mt-1.5">
                            <span className="text-[10px] text-muted-foreground">צבעים:</span>
                            {colors.slice(0, 8).map((c: string) => (
                              <span
                                key={c}
                                title={c}
                                className="inline-block h-4 w-4 rounded-full border border-gold/40"
                                style={{ background: c }}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <Label className="text-xs">מחיר ₪</Label>
                        <Input
                          type="number"
                          step="0.01"
                          inputMode="decimal"
                          className="w-24 h-9"
                          value={draft.price}
                          onChange={(e) => updateDraft(p.id, p, { price: e.target.value })}
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={draft.active}
                          onCheckedChange={(v) => updateDraft(p.id, p, { active: v })}
                        />
                        <span className="text-xs">{draft.active ? "פעיל" : "מוסתר"}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {variants.map((v: any) => (
                          <div key={v.id} className="flex items-center gap-1">
                            <Label className="text-xs text-muted-foreground">
                              {variants.length > 1 ? v.title : "מלאי"}
                            </Label>
                            <Input
                              type="number"
                              inputMode="numeric"
                              className="w-20 h-9"
                              value={draft.variants[v.id] ?? "0"}
                              onChange={(e) =>
                                updateDraft(p.id, p, {
                                  variants: { ...draft.variants, [v.id]: e.target.value },
                                })
                              }
                            />
                          </div>
                        ))}
                        {(() => {
                          const sum = Object.values(draft.variants).reduce(
                            (s: number, val) => s + (parseInt(String(val), 10) || 0),
                            0
                          );
                          return (
                            <span className="inline-flex items-center gap-1 rounded-md border border-gold/40 bg-gold/10 px-2 py-1 text-xs font-semibold text-gold">
                              <Package className="h-3 w-3" /> סה״כ: {sum}
                            </span>
                          );
                        })()}
                      </div>
                      <Button
                        size="sm"
                        className="bg-gradient-gold text-black font-bold"
                        disabled={!isDirty || quickSavingId === p.id}
                        onClick={() => saveQuick(p)}
                      >
                        {quickSavingId === p.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <>
                            <Save className="h-3 w-3 ml-1" /> שמרי
                          </>
                        )}
                      </Button>
                    </div>
                    <div className="mt-2 w-full">
                      <Label className="text-xs text-muted-foreground">תיאור</Label>
                      <Textarea
                        className="mt-1 min-h-[60px] text-sm"
                        rows={2}
                        value={draft.description}
                        onChange={(e) => updateDraft(p.id, p, { description: e.target.value })}
                        placeholder="תיאור המוצר..."
                      />
                    </div>
                    <div className="mt-2 w-full">
                      <Label className="text-xs text-muted-foreground">קטגוריות</Label>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {CATEGORY_OPTIONS.map((cat) => {
                          const checked = draft.product_type.includes(cat);
                          const isMain = MAIN_PRODUCT_CATEGORIES.includes(cat);
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() =>
                                updateDraft(p.id, p, {
                                  product_type: checked
                                    ? draft.product_type.filter((c) => c !== cat)
                                    : [...draft.product_type, cat],
                                })
                              }
                              className={`text-[11px] px-2 py-1 rounded-md border transition ${
                                checked
                                  ? "bg-gold/20 border-gold text-foreground"
                                  : "bg-transparent border-gold/25 text-muted-foreground hover:border-gold/60"
                              } ${isMain ? "font-semibold" : ""}`}
                            >
                              {isMain && !checked ? "★ " : ""}{cat}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </Card>
                );
              }

              return (
                <Card
                  key={p.id}
                  draggable
                  onDragStart={(e) => {
                    setDragIndex(index);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    if (dragOverIndex !== index) setDragOverIndex(index);
                  }}
                  onDragLeave={() => {
                    if (dragOverIndex === index) setDragOverIndex(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleReorderDrop(index);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  className={`p-4 border-gold/30 flex gap-3 cursor-move transition-all ${
                    isDragging ? "opacity-40" : ""
                  } ${isOver ? "border-gold ring-2 ring-gold/50" : ""}`}
                >
                  <div className="flex items-center text-gold/60 -ml-1">
                    <GripVertical className="h-5 w-5" />
                  </div>
                  {img?.url ? (
                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          onClick={(e) => e.stopPropagation()}
                          onPointerDown={(e) => e.stopPropagation()}
                          className="relative shrink-0 rounded-sm overflow-hidden border border-gold/30 hover:border-gold transition cursor-zoom-in"
                          aria-label="הציגי תמונה"
                        >
                          <img src={img.url} alt={p.title} className="w-20 h-20 object-cover" />
                          {(p.product_images || []).length > 1 && (
                            <span className="absolute bottom-0 right-0 bg-black/70 text-gold text-[10px] px-1 rounded-tl">
                              +{(p.product_images || []).length - 1}
                            </span>
                          )}
                        </button>
                      </PopoverTrigger>
                      <PopoverContent side="left" className="w-72 p-2 bg-card border-gold/40">
                        <img
                          src={img.url}
                          alt={p.title}
                          className="w-full h-64 object-cover rounded-md"
                        />
                        {(p.product_images || []).length > 1 && (
                          <div className="grid grid-cols-4 gap-1 mt-2">
                            {[...(p.product_images || [])]
                              .sort((a: any, b: any) => a.position - b.position)
                              .slice(0, 8)
                              .map((im: any, idx: number) => (
                                <img
                                  key={idx}
                                  src={im.url}
                                  alt=""
                                  className="w-full aspect-square object-cover rounded-sm border border-gold/20"
                                />
                              ))}
                          </div>
                        )}
                      </PopoverContent>
                    </Popover>
                  ) : (
                    <div className="w-20 h-20 rounded-sm bg-secondary/30 flex items-center justify-center">
                      <ShoppingBag className="h-7 w-7 text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-foreground truncate">{p.title}</h3>
                    <p className="text-sm text-gold font-semibold">₪{Number(p.price).toFixed(0)}</p>
                    {p.updated_at && (
                      <p className="text-[10px] text-muted-foreground">
                        נערך: {formatDate(p.updated_at)}
                      </p>
                    )}
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant={p.active ? "default" : "secondary"} className="text-[10px]">
                        {p.active ? "פעיל" : "מוסתר"}
                      </Badge>
                      <span className="text-xs text-muted-foreground inline-flex items-center gap-1">
                        <Package className="h-3 w-3" /> מלאי: {totalStock}
                      </span>
                    </div>
                    <div className="flex gap-2 mt-2">
                      <Button size="sm" variant="outline" onClick={() => startEdit(p.id)}>
                        <Pencil className="h-3 w-3 ml-1" /> ערכי
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => setToDeleteId(p.id)}>
                        <Trash2 className="h-3 w-3 ml-1" /> מחקי
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <AlertDialog open={!!toDeleteId} onOpenChange={(o) => !o && setToDeleteId(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>למחוק את המוצר?</AlertDialogTitle>
            <AlertDialogDescription>
              המוצר יועבר לסל המחזור וניתן יהיה לשחזר אותו משם. הוא לא יופיע יותר בחנות.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ביטול</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive hover:bg-destructive/90">
              מחקי
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!toPurgeId} onOpenChange={(o) => !o && setToPurgeId(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>למחוק לצמיתות?</AlertDialogTitle>
            <AlertDialogDescription>
              פעולה זו תמחק את המוצר לצמיתות ולא ניתן יהיה לשחזרו.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ביטול</AlertDialogCancel>
            <AlertDialogAction onClick={() => toPurgeId && purgeProduct(toPurgeId)} className="bg-destructive hover:bg-destructive/90">
              מחקי לצמיתות
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={trashOpen} onOpenChange={setTrashOpen}>
        <DialogContent dir="rtl" className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trash className="h-5 w-5 text-gold" /> סל מחזור
            </DialogTitle>
            <DialogDescription>
              מוצרים שנמחקו. ניתן לשחזר אותם או למחוק לצמיתות.
            </DialogDescription>
          </DialogHeader>
          {trashLoading ? (
            <div className="py-8 flex justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-gold" />
            </div>
          ) : trashed.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">סל המחזור ריק</div>
          ) : (
            <div className="space-y-2">
              {trashed.map((p) => {
                const img = (p.product_images || []).sort((a: any, b: any) => a.position - b.position)[0]?.url;
                return (
                  <Card key={p.id} className="p-3 flex items-center gap-3">
                    {img ? (
                      <img src={img} alt={p.title} className="w-14 h-14 rounded-sm object-cover" />
                    ) : (
                      <div className="w-14 h-14 rounded-sm bg-muted flex items-center justify-center">
                        <Package className="h-5 w-5 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{p.title}</div>
                      <div className="text-xs text-muted-foreground">
                        נמחק ב־{formatDate(p.deleted_at)}
                      </div>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => restoreProduct(p.id)}>
                      <RotateCcw className="h-3 w-3 ml-1" /> שחזרי
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => setToPurgeId(p.id)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </Card>
                );
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminProducts;
