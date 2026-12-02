"use client";

import * as React from "react";
import { ImageIcon, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { resolveMediaUrl } from "@/lib/media-url";

const ACCEPT = "image/jpeg,image/png,image/webp,image/gif";
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_IMAGES = 6;

type OfferBannerSave = {
  offerTitle: string;
  offerBody: string;
  offerPublished: boolean;
  sliderEnabled: boolean;
  sliderImages: string[];
};

type OfferBannerCardProps = {
  restaurantId: string;
  title: string;
  body: string;
  published: boolean;
  sliderEnabled: boolean;
  sliderImages: string[];
  saving: boolean;
  onSave: (next: OfferBannerSave) => void;
};

function messageOf(error: unknown): string {
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return "Could not upload image";
}

export function OfferBannerCard({
  restaurantId,
  title,
  body,
  published,
  sliderEnabled,
  sliderImages,
  saving,
  onSave,
}: OfferBannerCardProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [draftTitle, setDraftTitle] = React.useState(title);
  const [draftBody, setDraftBody] = React.useState(body);
  const [draftPublished, setDraftPublished] = React.useState(published);
  const [draftSlider, setDraftSlider] = React.useState(sliderEnabled);
  const [draftImages, setDraftImages] = React.useState(sliderImages);
  const [uploading, setUploading] = React.useState(false);
  const imageKey = sliderImages.join("\n");
  const imagesRef = React.useRef(sliderImages);
  imagesRef.current = sliderImages;

  React.useEffect(() => {
    setDraftTitle(title);
    setDraftBody(body);
    setDraftPublished(published);
    setDraftSlider(sliderEnabled);
    setDraftImages(imagesRef.current);
  }, [title, body, published, sliderEnabled, imageKey]);

  async function onPick(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || saving || uploading) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error("Image must be 5 MB or smaller");
      return;
    }
    if (draftImages.length >= MAX_IMAGES) {
      toast.error(`You can add up to ${MAX_IMAGES} images`);
      return;
    }
    setUploading(true);
    try {
      const uploaded = await api.uploads.image(file, restaurantId);
      const url = uploaded.url?.trim();
      if (!url) throw new Error("Upload did not return an image URL");
      setDraftImages((current) => [...current, url].slice(0, MAX_IMAGES));
      setDraftSlider(true);
    } catch (error) {
      toast.error(messageOf(error));
    } finally {
      setUploading(false);
    }
  }

  const busy = saving || uploading;

  return (
    <Card className="min-w-0 overflow-hidden rounded-2xl border border-black/[0.04] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:border-white/[0.06] dark:bg-white/[0.03] lg:col-span-2">
      <CardHeader>
        <CardTitle className="text-lg">Guest offer banner</CardTitle>
        <CardDescription>
          A short note at the top of the QR menu, plus an optional row of images guests can swipe.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-2">
          <Label htmlFor="offer-title">Headline</Label>
          <Input
            id="offer-title"
            value={draftTitle}
            maxLength={120}
            onChange={(e) => setDraftTitle(e.target.value)}
            placeholder="Today: 20% off desserts"
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="offer-body">Details</Label>
          <Textarea
            id="offer-body"
            value={draftBody}
            maxLength={500}
            rows={3}
            onChange={(e) => setDraftBody(e.target.value)}
            placeholder="Valid on dine-in orders until 10 pm."
          />
        </div>
        <div className="flex items-center justify-between gap-4 rounded-xl border border-border/60 bg-muted/30 p-4">
          <div className="min-w-0">
            <p className="text-sm font-medium">Published</p>
            <p className="text-xs text-muted-foreground">Guests see the text after you save with this on.</p>
          </div>
          <Switch
            checked={draftPublished}
            onCheckedChange={setDraftPublished}
            aria-label="Publish offer"
          />
        </div>

        {(draftTitle.trim() || draftBody.trim()) && draftPublished ? (
          <div className="min-w-0 rounded-xl border border-primary/20 bg-primary/10 px-3 py-2">
            {draftTitle.trim() ? (
              <p className="truncate text-sm font-semibold text-foreground">{draftTitle.trim()}</p>
            ) : null}
            {draftBody.trim() ? (
              <p className="mt-0.5 line-clamp-2 break-words text-xs text-foreground/80">{draftBody.trim()}</p>
            ) : null}
          </div>
        ) : null}

        <div className="space-y-3 rounded-xl border border-border/60 bg-muted/20 p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium">Show image slider</p>
              <p className="text-xs text-muted-foreground">
                Guests swipe these photos under the banner. Up to {MAX_IMAGES} images.
              </p>
            </div>
            <Switch
              checked={draftSlider}
              onCheckedChange={setDraftSlider}
              aria-label="Show image slider"
            />
          </div>

          {draftImages.length > 0 ? (
            <ul className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
              {draftImages.map((src, index) => {
                const preview = resolveMediaUrl(src) ?? src;
                return (
                  <li key={`${src}-${index}`} className="relative h-20 w-32 shrink-0 overflow-hidden rounded-lg bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={preview} alt="" className="h-full w-full object-cover" />
                    <Button
                      type="button"
                      size="icon"
                      variant="secondary"
                      className="absolute right-1 top-1 size-7 rounded-full shadow-sm"
                      aria-label={`Remove image ${index + 1}`}
                      disabled={busy}
                      onClick={() =>
                        setDraftImages((current) => {
                          const next = current.filter((_, imageIndex) => imageIndex !== index);
                          if (next.length === 0) setDraftSlider(false);
                          return next;
                        })
                      }
                    >
                      <X className="size-3.5" />
                    </Button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-dashed border-border px-3 py-4 text-xs text-muted-foreground">
              <ImageIcon className="size-4 shrink-0 opacity-60" />
              No slider images yet.
            </div>
          )}

          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            onChange={onPick}
          />
          <Button
            type="button"
            variant="secondary"
            className="gap-2"
            disabled={busy || draftImages.length >= MAX_IMAGES}
            onClick={() => inputRef.current?.click()}
          >
            <Upload className="size-4 shrink-0" />
            {uploading ? "Uploading…" : "Add slider image"}
          </Button>
        </div>

        <Button
          type="button"
          disabled={busy}
          onClick={() => {
            const hasText = Boolean(draftTitle.trim() || draftBody.trim());
            if (draftPublished && !hasText) {
              toast.error("Add a headline or details before publishing the banner");
              return;
            }
            if (draftSlider && draftImages.length === 0) {
              toast.error("Add a slider image, or turn the slider off");
              return;
            }
            onSave({
              offerTitle: draftTitle,
              offerBody: draftBody,
              offerPublished: draftPublished,
              sliderEnabled: draftSlider && draftImages.length > 0,
              sliderImages: draftImages,
            });
          }}
        >
          {saving ? "Saving…" : "Save offer"}
        </Button>
      </CardContent>
    </Card>
  );
}
