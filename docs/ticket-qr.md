# Loopi ticket QR, format 1

How to check a Loopi ticket QR code with no connection. This is for the operator's checking tools; in development, `pnpm verify-ticket` does the same. `ticket-qr-vectors.json` beside this file holds keys, a credential, a frame and the expected answer for each kind of check. A checker should pass all of them.

All integers are big-endian. base64url is RFC 4648 §5 without padding. Signatures are Ed25519 (RFC 8032).

## Keys

`GET /v1/ticket-keys` (no sign-in) lists the server's public signing keys:

```json
{ "keys": [{ "key_id": "21fe31dfa154a261", "public_key": "<32 bytes, base64url>", "created_at": "…" }] }
```

`key_id` is the first 8 bytes of SHA-256 of the raw 32-byte public key, as hex. Keys are never removed from the list, so a checker can cache it and refresh it when it has a connection.

## The QR text

```
LP1:<base64url(signed credential ‖ frame time ‖ device signature)>
```

| Part | Bytes | |
|---|---|---|
| signed credential | varies | the credential, then the server signature (64) |
| frame time | 4 | u32, unix seconds, the start of a 30-second window |
| device signature | 64 | over `"loopi-frame-v1"` ‖ signed credential ‖ frame time |

A frame is about 300 characters; the app draws it at error correction level M.

## The credential

| Field | Bytes | |
|---|---|---|
| version | 1 | `1` |
| key ID | 8 | the server key that signed it |
| ticket count | 1 | 1 to 8: the riders it covers |
| ticket IDs | 16 each | UUIDs |
| product code length | 1 | |
| product code | varies | ASCII, e.g. `M30` |
| valid from | 4 | u32, unix seconds |
| valid until | 4 | u32, unix seconds |
| device public key | 32 | the phone's Ed25519 key |

The server signature covers `"loopi-credential-v1"` ‖ credential.

## Checking a frame

In this order; the first failure is the answer:

| Check | Rejection |
|---|---|
| starts with `LP1:`, decodes, lengths add up, version is 1 | `bad_format` |
| the key ID is in the cached key list | `unknown_key` |
| the server signature verifies | `bad_server_signature` |
| the device signature verifies against the credential's device key | `bad_device_signature` |
| the frame is at most 45 seconds old | `stale_frame` |
| the frame is at most 45 seconds ahead | `future_frame` |
| now ≥ valid from | `not_yet_valid` |
| now < valid until | `expired` |

A frame that passes is a valid ticket for the number of riders in the credential.

## Short code

For reading out when a code won't scan: the first 30 bits of SHA-256(signed credential) as 6 Crockford base32 characters (`0123456789ABCDEFGHJKMNPQRSTVWXYZ`). It identifies a credential; it doesn't prove one.

## Limits

A copied QR scans for up to 45 seconds. The phone corrects its clock by the server's time when the credential was issued. A new phone gets a new credential, which an offline checker can't tell apart from the old one.
