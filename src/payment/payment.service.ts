/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-call */
import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import axios, { AxiosError } from 'axios';

export type PaymentType = 'credit' | 'debit';
export type DisplayLanguage = 'en' | 'ar';
export type PaymentSessionType = 'one-time' | 'recurring';
export type AllowedMethod = 'card' | 'wallet' | 'card,wallet';
export type RedirectMethod = 'get' | 'post' | null;
export type SaveCardOption = 'optional' | 'required' | 'disabled';
export type InteractionSource = 'ECOMMERCE' | 'MOTO' | 'RECURRING';

interface KashierCustomer {
  email: string;
  reference?: string;
  name?: string;
  phone?: string;
}

interface KashierMetaData {
  [key: string]: unknown;
}

interface KashierPaymentSessionRequest {
  amount: string;
  currency: string;
  order: string;
  merchantRedirect: string;
  customer: KashierCustomer;
  expireAt?: string;
  maxFailureAttempts?: number;
  paymentType?: PaymentType;
  display?: DisplayLanguage;
  type?: PaymentSessionType;
  allowedMethods?: AllowedMethod;
  redirectMethod?: RedirectMethod;
  iframeBackgroundColor?: string;
  metaData?: KashierMetaData;
  merchantId?: string;
  failureRedirect?: boolean;
  brandColor?: string;
  defaultMethod?: string;
  description?: string;
  manualCapture?: boolean;
  saveCard?: SaveCardOption;
  retrieveSavedCard?: boolean;
  interactionSource?: InteractionSource;
  enable3DS?: boolean;
  serverWebhook?: string;
  notes?: string;
}

export interface KashierPaymentSessionResponse {
  sessionId: string;
  paymentUrl: string;
  status: string;
  expiresAt?: string;
  orderId?: string;
  amount?: string;
  currency?: string;
  [key: string]: unknown;
}

interface KashierErrorResponse {
  message: string;
  code?: string;
  status?: number;
  errors?: Record<string, string[]>;
}

export interface CreatePaymentSessionParams {
  orderId: string;
  amount: number | string;
  customerEmail?: string; // FIXED: optional دلوقتي (nested أولوية)
  customerReference?: string;
  customer?: {
    email: string;
    reference: string;
  };
  // باقي الحقول زي قبل...
  merchantRedirect?: string;
  failureRedirect?: string | boolean;
  description?: string;
  expireAt?: string | Date;
  maxFailureAttempts?: number;
  paymentType?: PaymentType;
  display?: DisplayLanguage;
  allowedMethods?: AllowedMethod;
  brandColor?: string;
  enable3DS?: boolean;
  serverWebhook?: string;
  saveCard?: SaveCardOption;
  retrieveSavedCard?: boolean;
  metaData?: KashierMetaData;
  notes?: string;
  currency?: string;
  type?: PaymentSessionType;
  redirectMethod?: RedirectMethod;
  iframeBackgroundColor?: string;
  merchantId?: string;
  manualCapture?: boolean;
  interactionSource?: InteractionSource;
  defaultMethod?: string;
}

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);
  private readonly KASHIER_API =
    'https://test-api.kashier.io/v3/payment/sessions' as const;
  private readonly KASHIER_API_KEY: string;
  private readonly KASHIER_MERCHANT_ID: string;
  private readonly KASHIER_KEY: string;
  constructor() {
    const apiKey = process.env.KASHIER_API_KEY;
    const merchantId = process.env.KASHIER_MERCHANT_ID;
    const api_key = process.env.API_KEY;

    if (!apiKey) {
      throw new Error('KASHIER_API_KEY environment variable is not set');
    }
    if (!merchantId) {
      throw new Error('KASHIER_MERCHANT_ID environment variable is not set');
    }
    if (!api_key) {
      throw new Error('KASHIER_KEY environment variable is not set');
    }

    this.KASHIER_API_KEY = apiKey;
    this.KASHIER_MERCHANT_ID = merchantId;
    this.KASHIER_KEY = api_key;
  }

  async createPaymentSession(
    params: CreatePaymentSessionParams,
  ): Promise<KashierPaymentSessionResponse> {
    this.logger.debug('Incoming params:', JSON.stringify(params, null, 2));

    const {
      orderId,
      amount,
      customerEmail,
      customerReference,
      customer, // FIXED: nested
      merchantRedirect = 'https://abdellhay-portfolio.netlify.app/',
      failureRedirect = false,
      description,
      expireAt,
      maxFailureAttempts = 3,
      paymentType = 'credit',
      display = 'en',
      allowedMethods = 'card,wallet',
      brandColor = '#15eb32ff',
      enable3DS = true,
      serverWebhook,
      saveCard = 'optional',
      retrieveSavedCard = true,
      metaData,
      notes,
      currency = 'EGP',
      type = 'one-time',
      redirectMethod = null,
      iframeBackgroundColor = '#15eb32ff',
      merchantId: paramsMerchantId,
      manualCapture = false,
      interactionSource = 'ECOMMERCE',
      defaultMethod = 'card',
    } = params;

    // FIXED: استخراج customer من nested أو flat
    const finalCustomerEmail = customer?.email || customerEmail;
    const finalCustomerReference = customer?.reference || customerReference;

    if (!orderId || typeof orderId !== 'string' || orderId.trim() === '') {
      throw new BadRequestException(
        'orderId is required and must be a non-empty string',
      );
    }
    if (
      !finalCustomerEmail ||
      typeof finalCustomerEmail !== 'string' ||
      !finalCustomerEmail.includes('@')
    ) {
      throw new BadRequestException(
        'customer.email or customerEmail is required and must be a valid email',
      );
    }
    if (
      !finalCustomerReference ||
      typeof finalCustomerReference !== 'string' ||
      finalCustomerReference.trim() === ''
    ) {
      throw new BadRequestException(
        'customer.reference or customerReference is required and must be a non-empty string',
      );
    }

    try {
      let amountNum: number;
      if (typeof amount === 'number') {
        amountNum = amount;
      } else if (typeof amount === 'string') {
        amountNum = parseFloat(amount);
        if (isNaN(amountNum) || amountNum <= 0) {
          throw new BadRequestException(
            `Invalid amount: ${amount}. Must be a positive number.`,
          );
        }
      } else {
        throw new BadRequestException(
          `Invalid amount type: expected number or string, got ${typeof amount}`,
        );
      }

      let expireAtIso: string | undefined;
      if (expireAt) {
        if (typeof expireAt === 'string') {
          expireAtIso = expireAt;
        } else if (expireAt instanceof Date) {
          expireAtIso = expireAt.toISOString();
        } else {
          throw new BadRequestException(
            `Invalid expireAt type: expected string or Date, got ${typeof expireAt}`,
          );
        }
      }

      const requestBody: KashierPaymentSessionRequest = {
        amount: amountNum.toFixed(2),
        currency,
        order: orderId,
        merchantRedirect,
        customer: {
          email: finalCustomerEmail,
          reference: finalCustomerReference,
        },
        expireAt: expireAtIso,
        maxFailureAttempts,
        paymentType,
        display,
        type,
        allowedMethods,
        redirectMethod,
        iframeBackgroundColor,
        metaData,
        merchantId: paramsMerchantId || this.KASHIER_MERCHANT_ID,
        failureRedirect: Boolean(failureRedirect),
        brandColor,
        defaultMethod,
        description,
        manualCapture,
        saveCard,
        retrieveSavedCard,
        interactionSource,
        enable3DS,
        serverWebhook,
        notes,
      };

      this.logger.debug(
        'Request body to Kashier:',
        JSON.stringify(requestBody, null, 2),
      );

      const response = await axios.post<KashierPaymentSessionResponse>(
        this.KASHIER_API,
        requestBody,
        {
          headers: {
            Authorization: `${this.KASHIER_API_KEY}`,
            'api-key': `${this.KASHIER_KEY}`,
            'Content-Type': 'application/json',
          },
        },
      );

      this.logger.log(
        `Payment session created successfully for order: ${orderId}`,
      );
      return response.data;
    } catch (error) {
      this.handlePaymentError(error, orderId);
    }
  }

  private handlePaymentError(error: unknown, orderId: string): never {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<KashierErrorResponse>;
      const errorData = axiosError.response?.data;
      const errorMessage = errorData?.message || axiosError.message;

      // FIXED: log full errorData و headers للـ debug
      this.logger.error('❌ Full Kashier error response:', {
        orderId,
        fullData: JSON.stringify(errorData, null, 2), // كامل الـ response.data
        status: axiosError.response?.status,
        code: errorData?.code,
        errors: errorData?.errors,
        message: errorMessage,
      });

      // FIXED: log الـ headers المرسلة لو error (للـ check auth)
      this.logger.error('❌ Sent headers for debugging:', {
        orderId,
        authorization: `${this.KASHIER_API_KEY ? 'SET' : 'MISSING'}`, // مش نبعت الـ key كامل
        'api-key': `${this.KASHIER_KEY ? 'SET' : 'MISSING'}`,
      });

      throw new Error(`Failed to create payment session: ${errorMessage}`);
    }

    this.logger.error('Unexpected error creating payment session:', {
      orderId,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    throw new Error(
      `Failed to create payment session due to unexpected error: ${error instanceof Error ? error.message : 'Unknown error'}`,
    );
  }
}
