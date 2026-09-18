export enum PaymentMethod {
  Cash = 1,
  Card = 2,
  BankTransfer = 3,
  Upi = 4,
  Wallet = 5,
}

export const PaymentMethodLabels: Record<PaymentMethod, string> = {
  [PaymentMethod.Cash]: 'Cash',
  [PaymentMethod.Card]: 'Card',
  [PaymentMethod.BankTransfer]: 'Bank Transfer',
  [PaymentMethod.Upi]: 'UPI',
  [PaymentMethod.Wallet]: 'Wallet',
};