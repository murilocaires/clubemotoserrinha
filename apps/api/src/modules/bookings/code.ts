import { randomInt } from "node:crypto";
import { BOOKING_CODE_ALPHABET, BOOKING_CODE_LENGTH } from "@clube/contracts";

export const drawCode = () =>
  Array.from({ length: BOOKING_CODE_LENGTH }, () =>
    BOOKING_CODE_ALPHABET.charAt(randomInt(BOOKING_CODE_ALPHABET.length)),
  ).join("");
