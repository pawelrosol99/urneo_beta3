export type GlobalRole = 'USER' | 'SUPERADMIN';
export type SubscriptionType = 'FIRMA' | 'SKLEP' | 'KREMATORIUM';
export type BranchType = 'FIRMA' | 'KREMATORIUM' | 'FIRMA_KREMATORIUM';
export type SubscriptionStatus = 'DEMO' | 'ACTIVE' | 'EXPIRED' | 'PAST_DUE';
export type CompanyRole = 'ADMIN' | 'WORKER';
export type ShopRole = 'ADMIN' | 'WORKER';
export type InventoryOwnerType = 'BRANCH' | 'SHOP';
export type CartStatus = 'ACTIVE' | 'CHECKED_OUT' | 'ABANDONED';
export type OrderStatus = 'WAITING' | 'IN_PREPARATION' | 'SENT' | 'RECEIVED' | 'CANCELLED';

export type AccessLevel = 'NO_ACCESS' | 'VIEWER' | 'EDITOR' | 'FULL';

export interface UserPermissions {
  settings_branch?: AccessLevel;
  settings_warehouse?: AccessLevel;
  settings_supplements?: AccessLevel;
  settings_fleet?: AccessLevel;
  settings_checklist?: AccessLevel;
  settings_other?: AccessLevel;
  settings_shifts?: AccessLevel;

  partners?: AccessLevel;
  documents?: AccessLevel;
  warehouse?: AccessLevel;
  shops?: AccessLevel;
  orders?: AccessLevel;
  employees?: AccessLevel;
  funerals?: AccessLevel;
  cremations?: AccessLevel;
  payroll?: AccessLevel;
  settings?: AccessLevel;
}

export interface CompanySubscription {
  id: string;
  company_id: string;
  subscription_type: SubscriptionType;
  subscription_plan_id?: string | null;
  status: SubscriptionStatus;
  purchased_at: string;
  starts_at: string;
  expires_at?: string | null;
  demo_days: number;
  created_at: string;
}

export interface User {
  id: string;
  user_number: string;
  first_name: string;
  last_name: string;
  email: string;
  global_role: GlobalRole;
  photo_url?: string | null;
  birth_date?: string | null;
  city?: string | null;
  phone?: string | null;
  has_driving_license: boolean;
  created_at: string;
  updated_at: string;
  /** Firma utworzona przez użytkownika (gdy jest twórcą) */
  company_id?: string | null;
  /** Pierwszy oddział utworzony automatycznie przy tworzeniu firmy */
  /** Pielęgnacja preferencji notyfikacji */
  notification_preferences?: { orders: boolean; system: boolean } | null;
}

export interface Company {
  id: string;
  company_number: string;
  nip: string;
  name: string;
  street: string;
  city: string;
  email: string;
  phone: string;
  subscription: SubscriptionType;
  created_at: string;
  updated_at: string;
}

export interface Branch {
  id: string;
  branch_number: string;
  company_id: string;
  name: string;
  street: string;
  city: string;
  email: string;
  phone: string;
  billing_cycle_start_day: number;
  is_crematorium: boolean;  // @deprecated — używaj branch_type
  branch_type: BranchType;  // FIRMA | KREMATORIUM | FIRMA_KREMATORIUM
  document_editor_settings?: { starred_placeholders?: string[] } | null;
  created_at: string;
  updated_at: string;
}

export interface Shop {
  id: string;
  shop_number: string;
  nip: string;
  name: string;
  street: string;
  city: string;
  email: string;
  phone: string;
  billing_cycle_start_day: number;
  created_at: string;
  updated_at: string;
}

export interface UserCompanyRole {
  id: string;
  user_id: string;
  company_id: string;
  branch_id: string | null;
  role: CompanyRole;
  contract_start?: string | null;
  contract_end?: string | null;
  hourly_rate?: number | null;
  vacation_days_total?: number | null;
  vacation_days_used?: number | null;
  permissions?: UserPermissions;
  created_at: string;
  company?: Company;
  branch?: Branch;
}

export interface UserShopRole {
  id: string;
  user_id: string;
  shop_id: string;
  role: ShopRole;
  created_at: string;
  shop?: Shop;
}

export interface CategoryGroup {
  id: string;
  name: string;
  is_products_type: boolean;
  type: 'PRODUCT' | 'SERVICE';
  created_at: string;
}

export interface Category {
  id: string;
  group_id: string;
  parent_id: string | null;
  name: string;
  is_global: boolean;
  branch_id: string | null;
  created_at: string;
  children?: Category[];
  group?: CategoryGroup;
}

export interface Product {
  id: string;
  product_number: string;
  name: string;
  description?: string | null;
  dimensions?: string | null;
  purchase_price: number;
  sale_price: number;
  category_group_id: string | null;
  category_id: string | null;
  subcategory_id: string | null;
  photo_url?: string | null;
  created_by_shop_id: string | null;
  created_by_branch_id: string | null;
  unit?: string | null;
  is_service: boolean;
  created_at: string;
  updated_at: string;
  category_group?: CategoryGroup;
  category?: Category;
  subcategory?: Category;
}

export interface InventoryItem {
  id: string;
  product_id: string;
  quantity: number;
  owner_type: InventoryOwnerType;
  owner_id: string;
  updated_at: string;
  product?: Product;
}

export interface Cart {
  id: string;
  cart_number: string;
  user_id: string;
  branch_id: string;
  shop_id: string;
  status: CartStatus;
  created_at: string;
  updated_at: string;
  items?: CartItem[];
  shop?: Shop;
}

export interface FuneralProduct {
  id: string;
  funeral_id: string;
  product_id: string;
  quantity: number;
  product?: Product;
}

export type ScheduleType = 'WORK' | 'VACATION' | 'SICK_LEAVE';

export interface Schedule {
  id: string;
  user_id: string;
  branch_id: string | null;
  shop_id: string | null;
  date: string;
  start_time: string | null;
  end_time: string | null;
  type: ScheduleType;
  created_at: string;
  created_by: string | null;
}

export interface SalaryAdvance {
  id: string;
  user_id: string;
  branch_id: string | null;
  shop_id: string | null;
  amount: number;
  given_at: string;
  notes: string | null;
  added_by_user_id: string | null;
  created_at: string;
}

export type PayrollPeriodStatus = 'OPEN' | 'CLOSED';

/** Okres rozliczeniowy (oddział albo sklep) — sumy w `totals` po zamknięciu */
export interface PayrollPeriod {
  id: string;
  branch_id: string | null;
  shop_id: string | null;
  period_year: number;
  period_month: number;
  date_from: string;
  date_to: string;
  status: PayrollPeriodStatus;
  closed_at: string | null;
  closed_by_user_id: string | null;
  totals: unknown;
  created_at: string;
  updated_at: string;
}

/** Rollup pracownik × dzień w ramach okresu (pochodny od sesji i schematu) */
export interface PayrollDayEmployee {
  id: string;
  period_id: string;
  calendar_date: string;
  user_id: string;
  branch_id: string | null;
  shop_id: string | null;
  shift_scheme_id: string | null;
  shift_scheme_week_index: number | null;
  day_of_week: number | null;
  rate_kind: 'NORMAL' | 'PREMIUM' | null;
  premium_percent: number | null;
  base_hourly_rate: number | null;
  hourly_rate_multiplier: number;
  effective_hourly_rate: number | null;
  minutes_worked: number;
  base_pay_amount: number | null;
  absence_type: 'VACATION' | 'SICK_LEAVE' | null;
  absence_leave_request_id: string | null;
  computed_at: string;
}

export interface CartItem {
  id: string;
  cart_id: string;
  product_id: string;
  quantity: number;
  added_at: string;
  product?: Product;
}

export interface OrderStatusHistoryEntry {
  id: string;
  order_id: string;
  from_status: string | null;
  to_status: string;
  changed_by: string | null;
  user_name: string | null;
  changed_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  cart_id: string | null;
  user_id: string;
  branch_id: string;
  shop_id: string;
  status: OrderStatus;
  delivery_method?: string | null;
  payment_method?: string | null;
  payment_status?: string | null;
  notes?: string | null;
  ordered_at: string;
  received_at?: string | null;
  received_by_user_id?: string | null;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
  user?: User;
  branch?: Branch;
  shop?: Shop;
  received_by_user?: User;
  status_history?: OrderStatusHistoryEntry[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_number_snapshot: string | null;
  product_name_snapshot: string;
  quantity: number;
  purchase_price_snapshot: number;
  sale_price_snapshot: number;
  is_verified: boolean;
  created_at: string;
  shop_stock?: number;
}

// Auth context types
export interface AuthUser extends User {
  companyRoles: UserCompanyRole[];
  shopRoles: UserShopRole[];
}
