import { CanActivate, createParamDecorator, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';

import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { type Principal, TokensService } from './tokens.service';

type AuthedRequest = Request & { principal?: Principal };

/** Lets a request through only with a valid access token; 401 otherwise. */
@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(
    private readonly tokens: TokensService,
    private readonly clock: Clock,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) throw ApiError.unauthorized();
    const principal = await this.tokens.verifyAccessToken(token, this.clock.now());
    if (!principal) throw ApiError.unauthorized();
    req.principal = principal;
    return true;
  }
}

/** The signed-in user. Use with `AccessTokenGuard`. */
export const CurrentUser = createParamDecorator((_: unknown, context: ExecutionContext) => {
  const principal = context.switchToHttp().getRequest<AuthedRequest>().principal;
  if (!principal) throw ApiError.unauthorized();
  return principal;
});
