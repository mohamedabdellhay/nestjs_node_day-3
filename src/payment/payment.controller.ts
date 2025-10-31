import {
  Controller,
  Post,
  Body,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { PaymentService } from './payment.service';
import { CreatePaymentDto } from '../dto/create-payment.dto';

@Controller('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('create')
  @UsePipes(new ValidationPipe({ transform: true }))
  async createPayment(@Body() dto: CreatePaymentDto) {
    return this.paymentService.createPaymentSession(dto);
  }
}
