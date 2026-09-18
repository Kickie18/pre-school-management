import { Injectable } from '@angular/core';
import { CrudService } from '../../core/services/crud.service';
import { API_ENDPOINTS } from '../../core/constants/api-endpoints.constant';
import { CreatePaymentRequest, Payment, UpdatePaymentRequest } from '../../core/models/payment.model';

@Injectable({ providedIn: 'root' })
export class PaymentsApiService extends CrudService<Payment, CreatePaymentRequest, UpdatePaymentRequest> {
  protected readonly resourcePath = API_ENDPOINTS.payments;
}
