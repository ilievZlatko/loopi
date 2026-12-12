const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford: no I, L, O or U

/**
 * The order number on a receipt, such as `LP-4F7K-2941`: the first 40 bits
 * of the order's ID in Crockford base 32, easy to read out to support.
 */
export function orderNumber(orderId: string): string {
  let bits = BigInt(`0x${orderId.replace(/-/g, '').slice(0, 10)}`);
  let out = '';
  for (let i = 0; i < 8; i++) {
    out = ALPHABET[Number(bits & 31n)] + out;
    bits >>= 5n;
  }
  return `LP-${out.slice(0, 4)}-${out.slice(4)}`;
}
