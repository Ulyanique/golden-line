/** Height of the wing-wall coping along the portal approach, ending where the wall returns to open ground. */
export function portalCopingHeight(distance) {
  return distance < 19.6
    ? 11.3 - 10.2 * Math.min(1, Math.max(0, distance / 18.5)) ** 0.9
    : -9;
}
