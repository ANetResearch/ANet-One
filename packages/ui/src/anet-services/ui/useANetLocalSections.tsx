import { useEffect, useMemo } from "react";
import type { ANetLocalDeviceSummary, ANetPageLocalDevices } from "@/anet-link/contract.js";
import type { ANetLocalDevice, IANetLocalService } from "@/anet-services/contract.js";
import { useANetLocal } from "@/anet-services/app/useANetLocal.js";
import { useANetLocalCoreSupport } from "@/anet-services/app/useANetLocalCoreSupport.js";
import { useANetLocalService } from "@/anet-services/app/useANetLocalService.js";
import {
  ANetLocalCardPairing,
  ANetLocalDeviceControls,
} from "@/anet-services/ui/ANetLocalDevicesSection.js";

/** A device of the local core as the ANet page's Devices section needs it. */
export function localDeviceSummaryOf(device: ANetLocalDevice): ANetLocalDeviceSummary {
  return {
    id: device.id,
    aid: device.aid,
    kind: device.kind === "card" ? "card" : device.kind === "phone" ? "phone" : "other",
    name: device.name || device.displayName || device.id,
    online: device.online,
    lastSeen: device.lastSeen,
    pairedAt: device.enrolledAt,
  };
}

/**
 * What the ANet local core adds to the ANet page (ia-spec 2.8): its devices, merged into Devices;
 * their controls in the device panel; and the ANet Card tab of Pair a device. The sections that
 * left the page (services, models, data, diagnostics) are mounted in Settings > ANet. Without a
 * local core (systems other than macOS) there is no extension. readOnly (phone remote control):
 * the controls only read and cards are not paired.
 */
export function useANetLocalDevicesExtension(
  options: { readonly readOnly?: boolean } = {},
): ANetPageLocalDevices | undefined {
  const service = useANetLocalService();
  const support = useANetLocalCoreSupport(service);
  const readOnly = options.readOnly === true;
  return useMemo(() => {
    if (!service || support !== "supported") return undefined;
    return {
      Reader: createLocalDevicesReader(service, readOnly),
      renderDetail: (id: string) => (
        <ANetLocalDeviceControls service={service} id={id} readOnly={readOnly} />
      ),
      renderCardPairing: readOnly
        ? null
        : (active: boolean) => <ANetLocalCardPairing service={service} active={active} />,
    };
  }, [readOnly, service, support]);
}

function createLocalDevicesReader(
  service: IANetLocalService,
  readOnly: boolean,
): ANetPageLocalDevices["Reader"] {
  return function ANetLocalDevicesReader({ active, onDevices }) {
    const controller = useANetLocal(service, { section: "devices", active, readOnly });
    const devices = controller.state.devices;
    useEffect(() => {
      onDevices(devices ? devices.devices.map(localDeviceSummaryOf) : null);
    }, [devices, onDevices]);
    return null;
  };
}
