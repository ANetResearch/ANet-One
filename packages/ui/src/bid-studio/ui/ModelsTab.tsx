import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { BidStudioController } from "@/bid-studio/app/useBidStudio.js";
import type { BidSeat, BidStudioOverview } from "@/bid-studio/contract.js";
import { Panel } from "@/bid-studio/ui/parts.js";

interface ProviderDraft {
  readonly id: string;
  readonly label: string;
  readonly baseUrl: string;
  readonly hasKey: boolean;
  /** undefined 表示不改动已存的密钥。 */
  readonly apiKey?: string;
}

const ROLES = ["judge", "holdout", "driver"] as const;
const freshId = (prefix: string, taken: readonly { id: string }[]) => {
  for (let n = 1; ; n += 1)
    if (!taken.some((item) => item.id === `${prefix}-${n}`)) return `${prefix}-${n}`;
};

export function ModelsTab({
  overview,
  controller,
}: {
  overview: BidStudioOverview;
  controller: BidStudioController;
}) {
  const { intl } = useANetOneIntl();
  const t = (key: string, values?: Record<string, string | number>) =>
    intl.formatMessage({ id: `bidStudio.${key}` }, values);
  const [providers, setProviders] = useState<readonly ProviderDraft[]>(overview.settings.providers);
  const [seats, setSeats] = useState<readonly BidSeat[]>(overview.settings.seats);
  const [dirty, setDirty] = useState(false);
  const [tests, setTests] = useState<Readonly<Record<string, string>>>({});

  const editProvider = (id: string, change: Partial<ProviderDraft>) => {
    setProviders((list) => list.map((item) => (item.id === id ? { ...item, ...change } : item)));
    setDirty(true);
  };
  const editSeat = (id: string, change: Partial<BidSeat>) => {
    setSeats((list) => list.map((item) => (item.id === id ? { ...item, ...change } : item)));
    setDirty(true);
  };
  const save = async () => {
    const ok = await controller.run(async () => {
      const next = await controller.service.saveSettings({
        providers: providers.map(({ id, label, baseUrl, apiKey }) => ({
          id,
          label,
          baseUrl,
          ...(apiKey === undefined ? {} : { apiKey }),
        })),
        seats,
      });
      setProviders(next.settings.providers);
      setSeats(next.settings.seats);
    });
    if (ok) setDirty(false);
  };
  const test = async (seat: BidSeat) => {
    setTests((all) => ({ ...all, [seat.id]: t("seat.testing") }));
    try {
      const result = await controller.service.testSeat(seat.id);
      const text = result.ok
        ? t("seat.ok", { seconds: (result.ms / 1000).toFixed(1) })
        : t("seat.failed", { detail: result.detail });
      setTests((all) => ({ ...all, [seat.id]: text }));
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      setTests((all) => ({ ...all, [seat.id]: t("seat.failed", { detail }) }));
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <Panel
        title={t("providers.title")}
        testId="bid-studio-providers"
        action={
          <Button
            variant="outline"
            onClick={() => {
              const id = freshId("service", providers);
              setProviders((list) => [
                ...list,
                { id, label: "", baseUrl: "https://", hasKey: false },
              ]);
              setDirty(true);
            }}
          >
            <Plus />
            {t("providers.add")}
          </Button>
        }
      >
        <p className="text-ui-sm text-foreground-subtle">{t("providers.description")}</p>
        <ul className="flex flex-col gap-2">
          {providers.map((provider) => (
            <li key={provider.id} className="grid grid-cols-[1fr_2fr_2fr_auto] items-center gap-2">
              <Input
                aria-label={t("providers.label")}
                placeholder={t("providers.label")}
                value={provider.label}
                onChange={(e) => editProvider(provider.id, { label: e.target.value })}
              />
              <Input
                aria-label={t("providers.url")}
                value={provider.baseUrl}
                onChange={(e) => editProvider(provider.id, { baseUrl: e.target.value })}
              />
              <Input
                type="password"
                autoComplete="off"
                aria-label={t("providers.key")}
                placeholder={t(provider.hasKey ? "providers.key.stored" : "providers.key")}
                value={provider.apiKey ?? ""}
                onChange={(e) => editProvider(provider.id, { apiKey: e.target.value || undefined })}
                data-testid={`bid-studio-key-${provider.id}`}
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("remove")}
                disabled={seats.some((seat) => seat.providerId === provider.id)}
                onClick={() => {
                  setProviders((list) => list.filter((item) => item.id !== provider.id));
                  setDirty(true);
                }}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel
        title={t("seats.title")}
        testId="bid-studio-seats"
        action={
          <Button
            variant="outline"
            disabled={providers.length === 0}
            onClick={() => {
              const id = freshId("judge", seats);
              setSeats((list) => [
                ...list,
                { id, role: "judge", providerId: providers[0]!.id, model: "" },
              ]);
              setDirty(true);
            }}
          >
            <Plus />
            {t("seats.add")}
          </Button>
        }
      >
        <p className="text-ui-sm text-foreground-subtle">{t("seats.description")}</p>
        <ul className="flex flex-col gap-2">
          {seats.map((seat) => (
            <li key={seat.id} className="flex flex-col gap-1">
              <div className="grid grid-cols-[1fr_1fr_2fr_auto_auto] items-center gap-2">
                <Select
                  value={seat.role}
                  onValueChange={(role) => editSeat(seat.id, { role: role as BidSeat["role"] })}
                >
                  <SelectTrigger className="w-full" aria-label={t("seat.role")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((role) => (
                      <SelectItem key={role} value={role}>
                        {t(`role.${role}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={seat.providerId}
                  onValueChange={(providerId) => editSeat(seat.id, { providerId })}
                >
                  <SelectTrigger className="w-full" aria-label={t("providers.label")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {providers.map((provider) => (
                      <SelectItem key={provider.id} value={provider.id}>
                        {provider.label || provider.id}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  aria-label={t("seat.model")}
                  placeholder={t("seat.model")}
                  value={seat.model}
                  onChange={(e) => editSeat(seat.id, { model: e.target.value })}
                />
                <Button variant="ghost" disabled={dirty} onClick={() => void test(seat)}>
                  {t("seat.test")}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t("remove")}
                  onClick={() => {
                    setSeats((list) => list.filter((item) => item.id !== seat.id));
                    setDirty(true);
                  }}
                >
                  <Trash2 />
                </Button>
              </div>
              {tests[seat.id] ? (
                <p className="text-ui-xs text-foreground-subtle" role="status">
                  {tests[seat.id]}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      </Panel>
      <div className="flex justify-end">
        <Button disabled={!dirty} onClick={() => void save()} data-testid="bid-studio-save-models">
          {t("save")}
        </Button>
      </div>
    </div>
  );
}
