/* eslint-disable @typescript-eslint/no-unsafe-call */
import {
  IsString,
  IsNumber,
  IsEmail,
  Min,
  IsOptional,
  IsBoolean,
  IsDateString,
  ValidateNested,
  IsIn,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  PaymentType,
  DisplayLanguage,
  AllowedMethod,
  SaveCardOption,
  InteractionSource,
  PaymentSessionType,
  RedirectMethod,
} from '../payment/payment.service'; // FIXED: import الـ types من الـ service

class CustomerDto {
  @IsEmail()
  email: string;

  @IsString()
  reference: string;
}

export class CreatePaymentDto {
  @IsString()
  orderId: string;

  @IsNumber()
  @Min(0.01)
  @Type(() => Number)
  amount: number;

  // Flat options
  @IsOptional()
  @IsEmail()
  customerEmail?: string;

  @IsOptional()
  @IsString()
  customerReference?: string;

  // Nested customer
  @IsOptional()
  @ValidateNested()
  @Type(() => CustomerDto)
  customer?: CustomerDto;

  @IsOptional()
  @IsString()
  merchantRedirect?: string;

  @IsOptional()
  @IsBoolean()
  failureRedirect?: boolean;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsDateString()
  expireAt?: string;

  @IsOptional()
  @IsNumber()
  maxFailureAttempts?: number;

  // FIXED: استخدم الـ type المحدد مع IsIn للـ validation
  @IsOptional()
  @IsIn(['credit', 'debit'])
  paymentType?: PaymentType;

  @IsOptional()
  @IsIn(['en', 'ar'])
  display?: DisplayLanguage;

  @IsOptional()
  @IsString()
  allowedMethods?: AllowedMethod;

  @IsOptional()
  @IsString()
  brandColor?: string;

  @IsOptional()
  @IsBoolean()
  enable3DS?: boolean;

  @IsOptional()
  @IsString()
  serverWebhook?: string;

  @IsOptional()
  @IsIn(['optional', 'required', 'disabled'])
  saveCard?: SaveCardOption;

  @IsOptional()
  @IsBoolean()
  retrieveSavedCard?: boolean;

  @IsOptional()
  metaData?: Record<string, any>;

  @IsOptional()
  @IsString()
  notes?: string;

  // Full body fields (optional)
  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsIn(['one-time', 'recurring'])
  type?: PaymentSessionType;

  @IsOptional()
  redirectMethod?: RedirectMethod;

  @IsOptional()
  @IsString()
  iframeBackgroundColor?: string;

  @IsOptional()
  @IsString()
  merchantId?: string;

  @IsOptional()
  @IsBoolean()
  manualCapture?: boolean;

  @IsOptional()
  @IsIn(['ECOMMERCE', 'MOTO', 'RECURRING'])
  interactionSource?: InteractionSource;

  @IsOptional()
  @IsString()
  defaultMethod?: string;
}
