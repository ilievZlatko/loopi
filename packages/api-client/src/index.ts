import createFetchClient, { type ClientOptions } from 'openapi-fetch';

import type { components, operations, paths } from './schema';

export type { components, operations, paths };

/** A typed client for the Loopi API, generated from `apps/api/openapi.json`. */
export function createApiClient(options: ClientOptions) {
  return createFetchClient<paths>(options);
}

export type ApiClient = ReturnType<typeof createApiClient>;

type Schemas = components['schemas'];
export type Session = Schemas['SessionDto'];
export type User = Schemas['UserDto'];
export type AuthProviders = Schemas['AuthProvidersDto'];
export type ApiErrorBody = Schemas['ErrorDto'];
export type Locale = User['locale'];
export type Journeys = Schemas['JourneysDto'];
export type Journey = Schemas['JourneyDto'];
export type Leg = Schemas['LegDto'];
export type LegPlace = Schemas['LegPlaceDto'];
export type Place = Schemas['PlaceDto'];
export type TimeMode = Schemas['PlanJourneysDto']['time_mode'];
export type Product = Schemas['ProductDto'];
export type Order = Schemas['OrderDto'];
export type CreatedOrder = Schemas['CreatedOrderDto'];
export type CreateOrder = Schemas['CreateOrderDto'];
export type PaymentMethod = CreateOrder['payment_method'];
export type PaymentMethodOption = Schemas['PaymentMethodDto'];
export type Ticket = Schemas['TicketDto'];
export type TicketStatus = Ticket['status'];
export type Transfer = Schemas['TransferDto'];
export type CreatedTransfer = Schemas['CreatedTransferDto'];
export type ClaimPreview = Schemas['ClaimPreviewDto'];
export type SavedPlace = Schemas['SavedPlaceDto'];
export type SavedPlaceKind = SavedPlace['kind'];
export type CreateSavedPlace = Schemas['CreateSavedPlaceDto'];
