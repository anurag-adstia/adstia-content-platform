export interface CarrierStats {
  name: string;
  logo_url: string | null;
  avg_experience_rating: string;
  avg_claims_handling: string;
  avg_coverage_options: string;
  avg_customer_service: string;
  avg_discount_availability: string;
  avg_policy_flexibility: string;
  avg_policy_transparency: string;
  avg_value_for_money: string;
  total_reviews: number;
  state_code: string;
  avg_liability_price?: string | null;
  avg_full_coverage_price?: string | null;
  page_slug?: string;
}

export interface Review {
  id: string;
  author_name: string;
  title: string;
  body: string;
  score_overall: number;
  is_verified_purchase: boolean;
  submitted_at: string;
  state_code: string;
}

export interface StatePrice {
  state_code: string;
  liability_price: string;
  full_coverage_price: string;
}

export interface CarrierCard {
  id: string;
  carrier_id: string;
  state_code: string;
  quoted_date: string;
  mini_description: string;
  created_at: string;
  carrier_name: string;
  logo_url: string | null;
  page_slug: string;
  liability_price: string | null;
  full_coverage_price: string | null;
}
