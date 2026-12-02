"use client";

import * as React from "react";
import { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { VenueBrandingLogo } from "@/components/branding/venue-branding-logo";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCartStore } from "@/store/cart-store";
import { AddedPop } from "@/components/features/qr/added-pop";
import { ALL_CATEGORY_ID, CategoryNav } from "@/components/features/qr/category-nav";
import { GuestLanguageProvider, useGuestLang } from "@/components/features/qr/guest-language";
import { LanguageToggle } from "@/components/features/qr/language-toggle";
import { QrMenuItemRow } from "@/components/features/qr/menu-item-row";
import { MyOrderScreen } from "@/components/features/qr/my-order-screen";
import { CartDrawer } from "@/components/features/qr/cart-drawer";
import { readGuestOrder, saveGuestOrder, type GuestOrderSession } from "@/lib/guest-order";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { qk } from "@/lib/query-keys";
import { EmptyState } from "@/components/shared/empty-state";
import { QueryState, QrMenuSkeleton } from "@/components/shared/query-state";
import { normalizeAdminMenuPayload } from "@/lib/menu-normalize";
import { filterCategoriesForQrMenu, filterItemsForQrMenu } from "@/lib/qr-menu-guest";
import { matchesDietFilter, type DietFilter } from "@/lib/diet-kind";
import { qrThemeFromHex, qrThemeFromLogoUrl, type QrVenueThemeCssVars } from "@/lib/qr-venue-theme";
import { PromoSlider } from "@/components/features/qr/promo-slider";
import { Clock3, MapPin, Ticket } from "lucide-react";

type QrTableOption = {
  id: string;
  label: string;
  tableCode: string;
};

function hindiPlaceLabel(label: string): string {
  return label
    .replace(/\bRooms?\b/gi, "कमरा")
    .replace(/\bTables?\b/gi, "मेज़")
    .replace(/Takeaway\s*\/\s*Non-table/i, "साथ ले जाएँ");
}

function formatTableLabelFromId(id: string): string {
  const t = id.trim();
  if (t.toLowerCase() === "takeaway" || t.toLowerCase() === "non-table") {
    return "Takeaway / Non-table";
  }
  const room = /^room_(\d+)$/i.exec(t);
  if (room) {
    const n = Number.parseInt(room[1], 10);
    return Number.isFinite(n) ? `Room ${n}` : `Room ${t}`;
  }
  const padded = /^table_(\d+)$/i.exec(t);
  if (padded) {
    const n = Number.parseInt(padded[1], 10);
    return Number.isFinite(n) ? `Table ${n}` : `Table ${t}`;
  }
  if (/^[0-9a-f-]{36}$/i.test(t)) {
    return `Location (${t.slice(0, 8)}…)`;
  }
  return t;
}

function parseTableOptions(payload: unknown): QrTableOption[] {
  if (!payload || typeof payload !== "object" || !("tables" in payload)) return [];
  const raw = (payload as { tables?: unknown }).tables;
  if (!Array.isArray(raw)) return [];

  return raw
    .map((t) => {
      if (!t || typeof t !== "object") return null;
      const obj = t as {
        id?: unknown;
        tableId?: unknown;
        code?: unknown;
        number?: unknown;
        label?: unknown;
        name?: unknown;
        title?: unknown;
        displayName?: unknown;
        tableName?: unknown;
      };
      const rawId = [obj.id, obj.tableId].find(
        (v) => typeof v === "string" && String(v).trim(),
      ) as string | undefined;
      const rawCode =
        typeof obj.code === "string" && obj.code.trim() ? obj.code.trim() : undefined;
      const numberCandidate = typeof obj.number === "number" ? obj.number : null;
      if (!rawId && !rawCode && numberCandidate == null) return null;
      const id = rawId ?? rawCode ?? String(numberCandidate);
      const tableCode = rawCode ?? rawId ?? String(numberCandidate);
      const labelText =
        [obj.label, obj.name, obj.title, obj.displayName, obj.tableName].find(
          (v) => typeof v === "string" && String(v).trim(),
        ) ??
        (numberCandidate != null
          ? formatTableLabelFromId(
              typeof obj.code === "string" ? obj.code : `room_${numberCandidate}`,
            )
          : formatTableLabelFromId(id));
      return { id, label: String(labelText), tableCode };
    })
    .filter((v): v is QrTableOption => Boolean(v));
}

function QrMenuTopBar({
  restaurantName,
  venueLogoUrl,
  location,
  extra,
}: {
  restaurantName: string;
  venueLogoUrl?: string | null;
  location?: React.ReactNode;
  extra?: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full min-w-0 max-w-lg items-start gap-3 px-4 pb-2.5 pt-3.5">
      <div className="flex h-8 max-w-[4.25rem] shrink-0 items-center">
        <VenueBrandingLogo
          logoUrl={venueLogoUrl}
          height={32}
          compact
          className="!h-8 !max-h-8 !w-auto !max-w-[4.25rem] object-contain object-left"
          alt={`${restaurantName} logo`}
        />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h1 className="line-clamp-2 min-w-0 pt-0.5 text-[18px] font-bold leading-[1.2] tracking-[-0.02em] text-foreground">
            {restaurantName}
          </h1>
          <LanguageToggle />
        </div>
        <div className="mt-1 flex min-w-0 items-center gap-2">
          <div className="min-w-0 flex-1">{location}</div>
          {extra}
        </div>
      </div>
    </div>
  );
}

function GuestOfferBanner({ title, body }: { title: string; body: string }) {
  return (
    <div className="mb-4 flex min-w-0 items-stretch overflow-hidden rounded-2xl bg-primary/[0.08]">
      <span className="w-1 shrink-0 bg-primary" aria-hidden />
      <span className="flex size-9 shrink-0 items-center justify-center self-center rounded-full bg-primary text-primary-foreground ml-3">
        <Ticket className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 px-3 py-3">
        {title ? (
          <p className="truncate text-[14px] font-bold leading-tight text-foreground">{title}</p>
        ) : null}
        {body ? (
          <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-muted-foreground">{body}</p>
        ) : null}
      </div>
    </div>
  );
}

function pickSlider(data: unknown): string[] {
  if (!data || typeof data !== "object") return [];
  const slider = (data as { slider?: unknown }).slider;
  if (!slider || typeof slider !== "object") return [];
  const images = (slider as { images?: unknown }).images;
  if (!Array.isArray(images)) return [];
  return images
    .filter((value): value is string => typeof value === "string")
    .map((value) => value.trim())
    .filter(Boolean)
    .slice(0, 6);
}

function pickOffer(data: unknown): { title: string; body: string } | null {
  if (!data || typeof data !== "object") return null;
  const offer = (data as { offer?: unknown }).offer;
  if (!offer || typeof offer !== "object") return null;
  const row = offer as { title?: unknown; body?: unknown; published?: unknown };
  if (row.published === false) return null;
  const title = typeof row.title === "string" ? row.title.trim() : "";
  const body = typeof row.body === "string" ? row.body.trim() : "";
  if (!title && !body) return null;
  return { title, body };
}

function isLocalDevHost(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "[::1]" ||
    hostname === "::1"
  );
}

function pickBrandPrimaryHex(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  const raw = d.brandPrimary ?? d.brand_primary;
  if (typeof raw !== "string") return null;
  const t = raw.trim();
  if (/^#[0-9a-f]{6}$/i.test(t)) return t;
  if (/^[0-9a-f]{6}$/i.test(t)) return `#${t}`;
  return null;
}

function QrMenuPageInner() {
  const params = useParams<{ restaurantId: string; tableId: string }>();
  const searchParams = useSearchParams();
  const restaurantId = params.restaurantId;
  const tableId = params.tableId;
  const [localDevTablePicker, setLocalDevTablePicker] = React.useState(false);
  React.useEffect(() => {
    setLocalDevTablePicker(isLocalDevHost(window.location.hostname));
  }, []);
  const allowTablePicker =
    searchParams.get("pickTable") === "1" || localDevTablePicker;

  const [pickerTableId, setPickerTableId] = React.useState(tableId);
  const effectiveTableId = allowTablePicker ? pickerTableId : tableId;

  const setContext = useCartStore((s) => s.setContext);
  const clearCart = useCartStore((s) => s.clear);
  const prevRestaurantRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    setPickerTableId(tableId);
  }, [tableId]);

  React.useLayoutEffect(() => {
    if (prevRestaurantRef.current !== null && prevRestaurantRef.current !== restaurantId) {
      const { lines } = useCartStore.getState();
      if (lines.length > 0) clearCart();
    }
    prevRestaurantRef.current = restaurantId;
    setContext(restaurantId, effectiveTableId);
  }, [restaurantId, effectiveTableId, setContext, clearCart]);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: qk.qrMenu(restaurantId),
    queryFn: () => api.qrMenu(restaurantId),
  });

  const { categories: normalizedCategories, items: normalizedItems } = React.useMemo(
    () => normalizeAdminMenuPayload(data),
    [data],
  );
  const categories = React.useMemo(
    () => filterCategoriesForQrMenu(normalizedCategories),
    [normalizedCategories],
  );
  const items = React.useMemo(
    () => filterItemsForQrMenu(normalizedItems, categories),
    [normalizedItems, categories],
  );
  const restaurantName = data?.name ?? "Menu";
  const venueLogoUrl = data?.logoUrl;
  const acceptingOrders = data?.acceptingOrders !== false;
  const closedMessage =
    data?.closedMessage?.trim() ||
    "We are currently closed. Please check back during our open hours.";
  const brandPrimaryHex = React.useMemo(() => pickBrandPrimaryHex(data), [data]);
  const menuShapeInvalid =
    !!data &&
    (!Array.isArray((data as { categories?: unknown }).categories) ||
      !Array.isArray((data as { items?: unknown }).items));
  const queryError = menuShapeInvalid
    ? new Error("Menu unavailable for this restaurant right now.")
    : error;

  const [venueTheme, setVenueTheme] = React.useState<QrVenueThemeCssVars | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    const apply = (t: QrVenueThemeCssVars | null) => {
      if (!cancelled) setVenueTheme(t);
    };

    const fromHex = brandPrimaryHex ? qrThemeFromHex(brandPrimaryHex) : null;
    if (fromHex) {
      apply(fromHex);
      return () => {
        cancelled = true;
      };
    }

    if (!venueLogoUrl?.trim()) {
      apply(null);
      return () => {
        cancelled = true;
      };
    }

    void (async () => {
      const t = await qrThemeFromLogoUrl(venueLogoUrl);
      apply(t);
    })();
    return () => {
      cancelled = true;
    };
  }, [brandPrimaryHex, venueLogoUrl]);

  const themeStyle = React.useMemo((): React.CSSProperties => {
    if (!venueTheme) return {};
    return {
      "--primary": venueTheme.primary,
      "--primary-foreground": venueTheme.primaryForeground,
      "--ring": venueTheme.ring,
    } as React.CSSProperties;
  }, [venueTheme]);

  const tableOptions = React.useMemo(() => {
    const fromBackend = parseTableOptions(data);
    if (fromBackend.length > 0) {
      const hasSelected = fromBackend.some((t) => t.id === effectiveTableId);
      return hasSelected
        ? fromBackend
        : [
            {
              id: effectiveTableId,
              label: formatTableLabelFromId(effectiveTableId),
              tableCode: effectiveTableId,
            },
            ...fromBackend,
          ];
    }
    return [
      {
        id: effectiveTableId,
        label: formatTableLabelFromId(effectiveTableId),
        tableCode: effectiveTableId,
      },
    ];
  }, [data, effectiveTableId]);

  const tableCodeForOrder = React.useMemo(() => {
    const row = tableOptions.find((t) => t.id === effectiveTableId);
    return row?.tableCode ?? effectiveTableId;
  }, [tableOptions, effectiveTableId]);

  const selectedTableLabel = React.useMemo(() => {
    const found = tableOptions.find((t) => t.id === effectiveTableId);
    return found?.label ?? formatTableLabelFromId(effectiveTableId);
  }, [tableOptions, effectiveTableId]);

  const { t, lang } = useGuestLang();
  const placeLabel = lang === "hi" ? hindiPlaceLabel(selectedTableLabel) : selectedTableLabel;
  const [activeCategoryId, setActiveCategoryId] = React.useState(ALL_CATEGORY_ID);
  const [dietFilter, setDietFilter] = React.useState<DietFilter>(null);
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [guestSession, setGuestSession] = React.useState<GuestOrderSession | null>(null);
  const [showOrder, setShowOrder] = React.useState(false);
  const offer = React.useMemo(() => pickOffer(data), [data]);
  const sliderImages = React.useMemo(() => pickSlider(data), [data]);

  React.useEffect(() => {
    const saved = readGuestOrder();
    if (
      saved &&
      saved.restaurantId === restaurantId &&
      saved.tableCode === tableCodeForOrder
    ) {
      setGuestSession(saved);
      setShowOrder(true);
      return;
    }
    setShowOrder(false);
  }, [restaurantId, tableCodeForOrder]);

  const visibleItems = React.useMemo(
    () => items.filter((item) => matchesDietFilter(item.name, dietFilter)),
    [items, dietFilter],
  );

  const filtered =
    activeCategoryId === ALL_CATEGORY_ID
      ? visibleItems
      : visibleItems.filter((i) => i.categoryId === activeCategoryId);

  const sections = React.useMemo(() => {
    if (activeCategoryId === ALL_CATEGORY_ID) {
      const known = new Set(categories.map((category) => category.id));
      const grouped = categories
        .map((category) => ({
          id: category.id,
          name: category.name,
          rows: visibleItems.filter((item) => item.categoryId === category.id),
        }))
        .filter((section) => section.rows.length > 0);
      const loose = visibleItems.filter((item) => !known.has(item.categoryId));
      if (loose.length > 0) grouped.push({ id: "__more", name: t("more"), rows: loose });
      return grouped;
    }
    const category = categories.find((row) => row.id === activeCategoryId);
    return [
      {
        id: activeCategoryId,
        name: category?.name ?? "",
        rows: visibleItems.filter((item) => item.categoryId === activeCategoryId),
      },
    ];
  }, [activeCategoryId, categories, visibleItems, t]);

  const orderSwitch = guestSession ? (
    <button
      type="button"
      className="shrink-0 text-[12px] font-semibold text-primary"
      onClick={() => setShowOrder((open) => !open)}
    >
      {showOrder ? t("orderMore") : t("myOrder")}
    </button>
  ) : null;

  const locationControl = allowTablePicker ? (
    <Select value={pickerTableId} onValueChange={(value) => setPickerTableId(value ?? "")}>
      <SelectTrigger
        size="sm"
        aria-label="Room or table"
        className="!h-6 !w-auto !min-w-0 !max-w-full !justify-start !gap-1 !overflow-hidden !rounded-none !border-0 !bg-transparent !px-0 !py-0 text-[12px] font-medium text-muted-foreground !shadow-none hover:!bg-transparent"
      >
        <MapPin className="size-3.5 shrink-0 text-primary" aria-hidden />
        <span className="min-w-0 flex-1 truncate text-left font-medium">{placeLabel}</span>
      </SelectTrigger>
      <SelectContent align="end">
        {tableOptions.map((table) => (
          <SelectItem key={table.id} value={table.id}>
            {table.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ) : (
    <p className="inline-flex h-6 min-w-0 max-w-full items-center gap-1 text-[12px] font-medium text-muted-foreground">
      <MapPin className="size-3.5 shrink-0 text-primary" aria-hidden />
      <span className="truncate">{placeLabel}</span>
    </p>
  );

  if (!isLoading && !isError && !menuShapeInvalid && data && !acceptingOrders) {
    return (
      <div
        className="relative mx-auto flex h-[100dvh] max-h-[100dvh] w-full min-w-0 max-w-lg flex-col overflow-hidden bg-white text-foreground dark:bg-background"
        style={themeStyle}
      >
        <header className="w-full min-w-0 shrink-0 overflow-x-clip border-b border-black/[0.06] bg-white pt-[env(safe-area-inset-top)] dark:border-white/[0.09] dark:bg-background">
          <QrMenuTopBar
            restaurantName={restaurantName}
            venueLogoUrl={venueLogoUrl}
            location={locationControl}
          />
        </header>
        <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="w-full rounded-2xl border border-black/[0.06] bg-card p-6 shadow-card dark:border-white/[0.08]">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-primary">
              <Clock3 className="size-6" strokeWidth={2.25} aria-hidden />
            </div>
            <p className="mt-4 text-xs font-bold uppercase tracking-[0.16em] text-primary/90">
              {t("closedTitle")}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{closedMessage}</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div
      className="relative mx-auto flex h-[100dvh] max-h-[100dvh] w-full min-w-0 max-w-lg flex-col overflow-hidden bg-white text-foreground dark:bg-background"
      style={themeStyle}
    >
      <header className="z-30 w-full min-w-0 shrink-0 overflow-x-clip border-b border-black/[0.06] bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-md dark:border-white/[0.09] dark:bg-background/95">
        <QrMenuTopBar
          restaurantName={restaurantName}
          venueLogoUrl={venueLogoUrl}
          location={locationControl}
          extra={orderSwitch}
        />
        {!showOrder && categories.length > 0 ? (
          <CategoryNav
            categories={categories}
            activeId={activeCategoryId}
            diet={dietFilter}
            onSelect={setActiveCategoryId}
            onDiet={setDietFilter}
          />
        ) : null}
      </header>

      {showOrder && guestSession ? (
        <MyOrderScreen
          orderId={guestSession.orderId}
          guestToken={guestSession.guestToken}
          categories={categories}
          items={items}
          onOrderMore={() => setShowOrder(false)}
        />
      ) : (
      <main className="mx-auto flex min-h-0 w-full min-w-0 max-w-lg flex-1 flex-col overflow-hidden pt-3">
        <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain pb-2 [-webkit-overflow-scrolling:touch] [scrollbar-color:rgba(0,0,0,0.28)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-black/25 [&::-webkit-scrollbar-track]:bg-transparent">
          <div className="px-4">
            {offer ? <GuestOfferBanner title={offer.title} body={offer.body} /> : null}
            {sliderImages.length > 0 ? <PromoSlider images={sliderImages} /> : null}
          </div>
          <QueryState
            isLoading={isLoading}
            isError={isError || menuShapeInvalid}
            error={queryError}
            onRetry={() => refetch()}
            empty={!isLoading && !isError && !menuShapeInvalid && filtered.length === 0}
            errorTitle={t("menuUnavailable")}
            errorFallbackMessage={t("menuUnavailableHint")}
            loadingSkeleton={<QrMenuSkeleton />}
            emptyState={
              <EmptyState
                title={t("emptyCategory")}
                description={t("emptyCategoryHint")}
              />
            }
          >
            <div className="min-w-0">
              {sections.map((section) => (
                <section key={section.id} className="pb-2">
                  {section.name ? (
                    <h2 className="sticky top-0 z-10 bg-white/95 px-4 pb-2 pt-5 text-[17px] font-bold tracking-[-0.02em] text-foreground backdrop-blur-md dark:bg-background/95">
                      {section.name}
                      <span className="ml-1.5 text-[12px] font-medium text-muted-foreground">
                        {section.rows.length}
                      </span>
                    </h2>
                  ) : null}
                  <div className="px-4">
                    {section.rows.map((item) => (
                      <QrMenuItemRow
                        key={item.id}
                        item={item}
                        expanded={expandedId === item.id}
                        onToggle={() =>
                          setExpandedId((current) => (current === item.id ? null : item.id))
                        }
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </QueryState>
        </div>
      </main>
      )}

      {!showOrder ? (
          <CartDrawer
            orderingRestaurantId={restaurantId}
            orderingTableCode={tableCodeForOrder}
            onOrderPlaced={({ orderId, guestToken }) => {
              const session = {
                restaurantId,
                tableCode: tableCodeForOrder,
                orderId,
                guestToken,
              };
              saveGuestOrder(session);
              setGuestSession(session);
              setShowOrder(true);
            }}
          />
      ) : null}
      <AddedPop />
    </div>
  );
}

function QrMenuSuspenseFallback() {
  return (
    <div className="flex h-[100dvh] max-h-[100dvh] flex-col overflow-hidden bg-background">
      <div className="h-12 shrink-0 border-b border-black/[0.07] bg-background dark:border-white/[0.09]" />
      <div className="mx-auto min-h-0 w-full max-w-lg flex-1 overflow-hidden px-3 pt-2.5 sm:px-4">
        <QrMenuSkeleton />
      </div>
    </div>
  );
}

export default function QrMenuPage() {
  return (
    <GuestLanguageProvider>
      <Suspense fallback={<QrMenuSuspenseFallback />}>
        <QrMenuPageInner />
      </Suspense>
    </GuestLanguageProvider>
  );
}
