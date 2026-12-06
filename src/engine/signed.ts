import type { Representation } from './types';
import { mask, widthCheck, bits } from './validation';
export function limits(width: number, representation: Representation) { widthCheck(width); const half = 1n << BigInt(width - 1); return { min: representation === 'unsigned' ? 0n : representation === 'twos' ? -half : 1n - half, max: representation === 'unsigned' ? (half * 2n - 1n) : half - 1n }; }
export function decode(raw: bigint, width: number, representation: Representation) {
  raw &= mask(width); const sign = raw >> BigInt(width - 1), magnitude = raw & ((1n << BigInt(width - 1)) - 1n);
  const value = representation === 'unsigned' ? raw : !sign ? raw : representation === 'twos' ? raw - (1n << BigInt(width)) : representation === 'ones' ? -(~raw & mask(width)) : -magnitude;
  return { value, negativeZero: Boolean(sign && value === 0n && (representation === 'ones' || representation === 'sign-magnitude')) };
}
export function encode(value: bigint, width: number, representation: Representation, negativeZero = false) {
  const range = limits(width, representation), overflow = value < range.min || value > range.max; const negative = value < 0n || negativeZero;
  const magnitude = value < 0n ? -value : value; let raw: bigint;
  if (representation === 'unsigned' || representation === 'twos') raw = value & mask(width);
  else { const mag = magnitude & ((1n << BigInt(width - 1)) - 1n); raw = negative ? representation === 'ones' ? ~mag & mask(width) : mag | (1n << BigInt(width - 1)) : mag; }
  return { raw, binary: bits(raw, width), overflow, ...range, ...decode(raw, width, representation) };
}
