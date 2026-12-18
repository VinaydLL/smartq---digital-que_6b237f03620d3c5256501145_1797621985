export interface Hospital {
  id: number;
  name: string;
  code: string;
  address: string;
  city: string;
  state: string;
  phone?: string;
  is_active: boolean;
  created_at: string;
  active_services_count: number;
  total_waiting: number;
  services: ServiceSummary[];
}

export interface ServiceSummary {
  id: number;
  name: string;
  code: string;
  avg_service_minutes: number;
  current_waiting: number;
  estimated_wait_minutes: number;
  active_counters: number;
  is_active: boolean;
}

export interface Service {
  id: number;
  hospital_id: number;
  name: string;
  code: string;
  description?: string;
  avg_service_minutes: number;
  is_active: boolean;
  created_at: string;
  active_counters_count: number;
  current_waiting: number;
  estimated_wait_minutes: number;
}

export interface Counter {
  id: number;
  hospital_id: number;
  service_id?: number;
  counter_number: number;
  name: string;
  is_active: boolean;
  service_name?: string;
  current_token_number?: string;
  staff_user_name?: string;
}

export interface CustomerTokenStatus {
  token: string;
  queue_id: number;
  status: 'WAITING' | 'CALLED' | 'SERVING' | 'SERVED' | 'SKIPPED' | 'CANCELLED';
  position: number;
  people_ahead: number;
  estimated_wait_minutes: number;
  confidence: number;
  active_counters: number;
  now_serving?: string;
  service_name: string;
  hospital_name: string;
  counter_name?: string;
  queue_progress: string[];
  joined_at: string;
  called_at?: string;
  served_at?: string;
  last_updated: string;
}

export interface QueueAdminItem {
  id: number;
  hospital_id: number;
  service_id: number;
  service_name: string;
  service_code: string;
  status: 'ACTIVE' | 'PAUSED' | 'CLOSED';
  waiting_count: number;
  serving_token?: string;
  avg_wait_minutes: number;
  active_counters: number;
  total_joined_today: number;
  total_served_today: number;
}

export interface QueueEntryItem {
  id: number;
  token_number: string;
  customer_name: string;
  customer_phone?: string;
  position: number;
  status: string;
  joined_at: string;
  called_at?: string;
  served_at?: string;
  estimated_wait_minutes: number;
  counter_name?: string;
}

export interface QueueDetailAdmin {
  id: number;
  service_id: number;
  service_name: string;
  hospital_name: string;
  status: string;
  current_serving?: QueueEntryItem;
  waiting_entries: QueueEntryItem[];
  served_entries: QueueEntryItem[];
  skipped_entries: QueueEntryItem[];
  active_counters: Counter[];
  avg_wait_minutes: number;
}

export interface DashboardStats {
  active_queues: number;
  waiting_customers: number;
  served_today: number;
  average_wait_minutes: number;
  active_counters: number;
  queue_abandonment_rate: number;
  total_hospitals: number;
  total_services: number;
}

export interface HourlyTrafficItem {
  hour: string;
  customers_joined: number;
  customers_served: number;
}

export interface ServiceMetricItem {
  service_name: string;
  served_count: number;
  avg_wait_minutes: number;
  avg_service_minutes: number;
  abandoned_count: number;
}

export interface AnalyticsData {
  period: string;
  customers_served_today: number;
  customers_served_this_week: number;
  customers_served_this_month: number;
  average_waiting_time_minutes: number;
  average_service_time_minutes: number;
  peak_hours: string;
  active_counters_count: number;
  cancelled_tokens_count: number;
  abandonment_rate_percent: number;
  hourly_traffic: HourlyTrafficItem[];
  service_metrics: ServiceMetricItem[];
}

export interface AuditLog {
  id: number;
  user_email: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  details?: string;
  timestamp: string;
}

export interface AuthUser {
  email: string;
  full_name: string;
  role: 'SUPER_ADMIN' | 'HOSPITAL_ADMIN' | 'QUEUE_STAFF';
  token: string;
}

export interface CustomerUser {
  id: number;
  email: string;
  full_name: string;
  phone?: string | null;
  role: 'CUSTOMER';
  token: string;
}
