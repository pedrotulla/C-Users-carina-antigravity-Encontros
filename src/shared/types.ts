export type PaymentStatus = 'PENDING' | 'PAID' | 'EXPIRED' | 'CANCELLED' | 'REFUNDED';
export type TicketStatus = 'GENERATED' | 'ACTIVE' | 'USED' | 'CANCELLED';
export type CheckinStatus = 'NOT_CHECKED_IN' | 'CHECKED_IN';
export type AdminRole = 'SUPER_ADMIN' | 'STAFF';

export interface Participant {
  id: string;
  full_name: string;
  phone: string;
  email: string;
  city: string;
  ticket_number: string;
  ticket_code: string;
  payment_status: PaymentStatus;
  ticket_status: TicketStatus;
  checkin_status: CheckinStatus;
  checkin_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Admin {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  created_at: string;
}
