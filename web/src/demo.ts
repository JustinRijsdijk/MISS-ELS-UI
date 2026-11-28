import { handleMessage } from "./nui";

/** Development only: fills the UI with a vehicle, so it can be styled in a browser. */
export const startDemo = () => {
  handleMessage({
    type: "settings",
    showHud: true,
    position: "bottom-right",
    scale: 1,
  });
  handleMessage({
    type: "vehicle",
    canControl: true,
    indicators: { left: true, right: false },
    view: {
      stages: [
        { number: 1, name: "Primary", key: "Q", on: true, isEmergency: true },
        {
          number: 2,
          name: "Secondary",
          key: "K",
          on: false,
          isEmergency: false,
        },
        { number: 3, name: "Warning", key: "L", on: false, isEmergency: true },
        {
          number: 4,
          name: "Scene lights",
          key: null,
          on: true,
          isEmergency: false,
        },
      ],
      siren: 2,
      sirens: [1, 2, 3],
      sirenNeedsStage: true,
      horn: false,
      hornAllowed: true,
      highBeam: true,
      detailed: true,
    },
  });
  handleMessage({ type: "panel", open: true });
};
