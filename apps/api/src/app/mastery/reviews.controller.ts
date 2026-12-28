import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import type { ApiUser } from '../auth/auth.types.js';
import {
  ReviewQueueQueryDto,
  SubmitReviewDto,
  type ReviewQueue,
  type ReviewResult,
} from './reviews.dto.js';
import { ReviewsService } from './reviews.service.js';

/** Same shape the quiz attempts endpoint accepts. */
const IDEMPOTENCY_KEY_PATTERN = /^[A-Za-z0-9_.:-]{8,128}$/;

/** Spaced-repetition mastery checks (docs/10 §7). */
@Controller('me/reviews')
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  /** Due review cards (oldest first) with their quiz questions, keys stripped. */
  @Roles('STUDENT')
  @Get()
  queue(
    @CurrentUser() actor: ApiUser,
    @Query() query: ReviewQueueQueryDto,
  ): Promise<ReviewQueue> {
    return this.reviews.queue(actor.userId, query.limit);
  }

  /**
   * Grade a due review; moves the card between Leitner boxes and pays a
   * pass. A repeated `Idempotency-Key` gets the first answer again.
   */
  @Roles('STUDENT')
  @Post(':lessonId')
  @HttpCode(200)
  submit(
    @CurrentUser() actor: ApiUser,
    @Param('lessonId') lessonId: string,
    @Body() body: SubmitReviewDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ): Promise<ReviewResult> {
    if (
      idempotencyKey !== undefined &&
      !IDEMPOTENCY_KEY_PATTERN.test(idempotencyKey)
    )
      throw new BadRequestException({
        statusCode: 400,
        code: 'INVALID_IDEMPOTENCY_KEY',
        message: 'Idempotency-Key must be 8–128 characters of [A-Za-z0-9_.:-]',
      });
    return this.reviews.submit(
      actor.userId,
      lessonId,
      body.answers,
      new Date(),
      idempotencyKey,
    );
  }
}
