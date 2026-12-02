"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

type OfferBannerCardProps = {
  title: string;
  body: string;
  published: boolean;
  saving: boolean;
  onSave: (next: { offerTitle: string; offerBody: string; offerPublished: boolean }) => void;
};

export function OfferBannerCard({ title, body, published, saving, onSave }: OfferBannerCardProps) {
  const [draftTitle, setDraftTitle] = React.useState(title);
  const [draftBody, setDraftBody] = React.useState(body);
  const [draftPublished, setDraftPublished] = React.useState(published);

  React.useEffect(() => {
    setDraftTitle(title);
    setDraftBody(body);
    setDraftPublished(published);
  }, [title, body, published]);

  return (
    <Card className="overflow-hidden rounded-2xl border border-black/[0.04] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:border-white/[0.06] dark:bg-white/[0.03] lg:col-span-2">
      <CardHeader>
        <CardTitle className="text-lg">Guest offer banner</CardTitle>
        <CardDescription>
          Shown at the top of the QR menu only while it is published.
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
            onChange={(e) => setDraftBody(e.target.value)}
            placeholder="Valid on dine-in orders until 10 pm."
          />
        </div>
        <div className="flex items-center justify-between gap-4 rounded-xl border border-border/60 bg-muted/30 p-4">
          <div>
            <p className="text-sm font-medium">Published</p>
            <p className="text-xs text-muted-foreground">Guests see this banner when it is on.</p>
          </div>
          <Switch
            checked={draftPublished}
            onCheckedChange={(checked) => {
              setDraftPublished(checked);
              onSave({
                offerTitle: draftTitle,
                offerBody: draftBody,
                offerPublished: checked,
              });
            }}
            aria-label="Publish offer"
          />
        </div>
        <Button
          type="button"
          disabled={saving}
          onClick={() =>
            onSave({
              offerTitle: draftTitle,
              offerBody: draftBody,
              offerPublished: draftPublished,
            })
          }
        >
          {saving ? "Saving…" : "Save offer"}
        </Button>
      </CardContent>
    </Card>
  );
}
