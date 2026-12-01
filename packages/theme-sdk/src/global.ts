/**
 * Types for the single-file version (dist/miss-els-ui-theme-sdk.js), which
 * puts the SDK on window.MissElsUi. In a JavaScript or TypeScript theme that
 * loads it with a <script> tag:
 *
 *   /// <reference types="@justinrijsdijk/miss-els-ui-theme-sdk/global" />
 */
import type * as Sdk from "./index.js";

declare global {
  /** The theme SDK, from miss-els-ui-theme-sdk.js. */
  var MissElsUi: typeof Sdk;
}

export {};
