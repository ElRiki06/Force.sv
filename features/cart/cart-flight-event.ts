/** Ephemeral visual feedback only: never persisted with cart data. */
export const CART_FLIGHT_EVENT = "force:cart-flight";
export function launchCartFlight(source: HTMLElement) {
  window.dispatchEvent(new CustomEvent<HTMLElement>(CART_FLIGHT_EVENT, { detail: source }));
}
