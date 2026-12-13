import type { ClaimPreview, CreatedTransfer, Ticket, Transfer } from '@loopi/api-client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, useSession } from '@/core/api/api';
import { guardApi } from '@/core/api/errors';

/** Letters and digits a claim code is made of: no 0/O, 1/I/L. */
const CODE_SYMBOLS = /^[A-HJKMNP-Z2-9]{7}$/;
export const CODE_LENGTH = 7;

/**
 * The claim code in what a friend typed, pasted or scanned: the code itself
 * (any case, with spaces or dashes) or a claim link. Undefined when there
 * is none.
 */
export function parseClaimInput(input: string): string | undefined {
  // A whole pasted message works too: the link is found anywhere in it.
  const link = /claim\/([A-Za-z0-9]{7})\b/.exec(input);
  const code = (link ? link[1]! : input).toUpperCase().replace(/[\s-]/g, '');
  return CODE_SYMBOLS.test(code) ? code : undefined;
}

/**
 * The claim code in a scanned QR: only a Loopi claim link or a bare code,
 * never a code picked out of some other text, so a stranger's QR can't
 * pass for one.
 */
export function scannedClaimCode(data: string): string | undefined {
  const text = data.trim();
  const link = /^(?:loopi:\/\/|https:\/\/[^/\s]+\/)claim\/([A-Za-z0-9]{7})\/?(?:[?#].*)?$/.exec(
    text,
  );
  const code = (link ? link[1]! : text).toUpperCase().replace(/[\s-]/g, '');
  return CODE_SYMBOLS.test(code) ? code : undefined;
}

/** What a typed code looks like so far: upper case, only the allowed symbols, at most 7. */
export function cleanCodeTyping(input: string): string {
  return input
    .toUpperCase()
    .replace(/[^A-HJKMNP-Z2-9]/g, '')
    .slice(0, CODE_LENGTH);
}

/** A code split for reading out: `K7M 2QXR`. */
export function spacedCode(code: string): string {
  return `${code.slice(0, 3)} ${code.slice(3)}`;
}

/** The rider's shares still waiting to be claimed. */
export function usePendingTransfers() {
  const signedIn = useSession().status === 'signedIn';
  return useQuery({
    queryKey: ['transfers'],
    enabled: signedIn,
    queryFn: async (): Promise<Transfer[]> =>
      (await guardApi(() => api.GET('/v1/transfers'))).transfers,
  });
}

/** Shares some of a purchase's ready tickets. The answer has the code, shown once. */
export function useShare() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      ticketId,
      count,
    }: {
      ticketId: string;
      count: number;
    }): Promise<CreatedTransfer> =>
      guardApi(() => api.POST('/v1/transfers', { body: { ticket_id: ticketId, count } })),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['tickets'] });
      void client.invalidateQueries({ queryKey: ['transfers'] });
    },
  });
}

/** Takes back a share nobody has claimed. */
export function useRevoke() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (transferId: string): Promise<void> => {
      await guardApi(() =>
        api.DELETE('/v1/transfers/{id}', { params: { path: { id: transferId } } }),
      );
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey: ['tickets'] });
      void client.invalidateQueries({ queryKey: ['transfers'] });
    },
  });
}

/** What a claim code holds and who shared it. */
export function useClaimPreview(code: string | undefined) {
  return useQuery({
    queryKey: ['claim', code],
    enabled: code !== undefined,
    retry: false,
    queryFn: (): Promise<ClaimPreview> =>
      guardApi(() => api.GET('/v1/transfers/{code}', { params: { path: { code: code! } } })),
  });
}

/** Adds the shared tickets to the rider's own. */
export function useClaim() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (code: string): Promise<Ticket[]> =>
      (await guardApi(() => api.POST('/v1/transfers/{code}/claim', { params: { path: { code } } })))
        .tickets,
    onSuccess: () => void client.invalidateQueries({ queryKey: ['tickets'] }),
  });
}
