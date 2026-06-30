import { BadRequestException, Controller, Headers, HttpCode, Post, Req } from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { SubscriptionsService } from './subscriptions.service';

/** Public endpoint — authenticated by Razorpay's HMAC signature, not a JWT. */
@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly subs: SubscriptionsService) {}

  @Post('payments')
  @HttpCode(200)
  async razorpay(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-razorpay-signature') signature: string,
  ) {
    const raw = req.rawBody;
    if (!raw || !this.subs.verifyWebhook(raw, signature)) {
      throw new BadRequestException('Invalid signature');
    }
    await this.subs.handleEvent(JSON.parse(raw.toString('utf8')));
    return { ok: true };
  }
}
