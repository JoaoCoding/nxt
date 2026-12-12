/**
 * Types Supabase générés à la main pour coller au schéma de `supabase/migrations`.
 * Une fois le projet Supabase lié, régénérer avec :
 *   supabase gen types typescript --linked > src/types/database.ts
 * (et réintégrer les ajustements manuels de confort si besoin).
 */

export type AdminRole = "owner" | "admin" | "manager" | "support" | "editor";
export type ProductStatus = "draft" | "active" | "archived";
export type CategoryKind = "clothing" | "nutrition" | "other";
export type CartStatus = "active" | "merged" | "converted" | "abandoned";
export type OrderStatus =
  | "pending"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded"
  | "partially_refunded";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded" | "partially_refunded";
export type FulfillmentStatus = "unfulfilled" | "partial" | "fulfilled";
export type DiscountType = "percentage" | "fixed" | "free_shipping";
export type DiscountTarget = "all" | "products" | "collections";
export type PreorderStatus = "scheduled" | "active" | "goal_reached" | "production" | "fulfilled" | "cancelled";
export type ReturnStatus = "requested" | "approved" | "rejected" | "received" | "refunded";
export type InventoryReason = "initial" | "order" | "restock" | "adjustment" | "return" | "release";
export type SeoEntityType = "product" | "category" | "collection" | "page";
export type AddressType = "shipping" | "billing";

export interface Database {
  public: {
    Tables: {
      admin_users: {
        Row: {
          id: string;
          role: AdminRole;
          full_name: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["admin_users"]["Row"]> & { id: string };
        Update: Partial<Database["public"]["Tables"]["admin_users"]["Row"]>;
        Relationships: [];
      };
      customers: {
        Row: {
          id: string;
          email: string;
          first_name: string | null;
          last_name: string | null;
          phone: string | null;
          accepts_marketing: boolean;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["customers"]["Row"]> & { id: string; email: string };
        Update: Partial<Database["public"]["Tables"]["customers"]["Row"]>;
        Relationships: [];
      };
      addresses: {
        Row: {
          id: string;
          customer_id: string | null;
          type: AddressType;
          full_name: string;
          company: string | null;
          line1: string;
          line2: string | null;
          city: string;
          postal_code: string;
          country_code: string;
          phone: string | null;
          is_default: boolean;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["addresses"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["addresses"]["Row"]>;
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          parent_id: string | null;
          name: string;
          slug: string;
          kind: CategoryKind;
          description: string | null;
          image_url: string | null;
          position: number;
          is_visible: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["categories"]["Row"]> & { name: string; slug: string };
        Update: Partial<Database["public"]["Tables"]["categories"]["Row"]>;
        Relationships: [];
      };
      collections: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          image_url: string | null;
          starts_at: string | null;
          ends_at: string | null;
          is_visible: boolean;
          position: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["collections"]["Row"]> & { name: string; slug: string };
        Update: Partial<Database["public"]["Tables"]["collections"]["Row"]>;
        Relationships: [];
      };
      collection_products: {
        Row: { collection_id: string; product_id: string; position: number };
        Insert: Database["public"]["Tables"]["collection_products"]["Row"];
        Update: Partial<Database["public"]["Tables"]["collection_products"]["Row"]>;
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          status: ProductStatus;
          kind: CategoryKind;
          category_id: string | null;
          brand: string;
          is_featured: boolean;
          requires_shipping: boolean;
          created_at: string;
          updated_at: string;
          published_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["products"]["Row"]> & { name: string; slug: string };
        Update: Partial<Database["public"]["Tables"]["products"]["Row"]>;
        Relationships: [];
      };
      product_options: {
        Row: { id: string; product_id: string; name: string; position: number };
        Insert: Partial<Database["public"]["Tables"]["product_options"]["Row"]> & {
          product_id: string;
          name: string;
        };
        Update: Partial<Database["public"]["Tables"]["product_options"]["Row"]>;
        Relationships: [];
      };
      product_option_values: {
        Row: { id: string; option_id: string; value: string; position: number };
        Insert: Partial<Database["public"]["Tables"]["product_option_values"]["Row"]> & {
          option_id: string;
          value: string;
        };
        Update: Partial<Database["public"]["Tables"]["product_option_values"]["Row"]>;
        Relationships: [];
      };
      product_variants: {
        Row: {
          id: string;
          product_id: string;
          sku: string;
          barcode: string | null;
          title: string | null;
          price_cents: number;
          compare_at_price_cents: number | null;
          currency: string;
          weight_grams: number | null;
          available_stock: number;
          reserved_stock: number;
          incoming_stock: number;
          allow_preorder: boolean;
          is_active: boolean;
          position: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["product_variants"]["Row"]> & {
          product_id: string;
          sku: string;
          price_cents: number;
        };
        Update: Partial<Database["public"]["Tables"]["product_variants"]["Row"]>;
        Relationships: [];
      };
      product_variant_options: {
        Row: { variant_id: string; option_value_id: string };
        Insert: Database["public"]["Tables"]["product_variant_options"]["Row"];
        Update: Partial<Database["public"]["Tables"]["product_variant_options"]["Row"]>;
        Relationships: [];
      };
      product_images: {
        Row: {
          id: string;
          product_id: string;
          variant_id: string | null;
          url: string;
          alt: string;
          position: number;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["product_images"]["Row"]> & {
          product_id: string;
          url: string;
        };
        Update: Partial<Database["public"]["Tables"]["product_images"]["Row"]>;
        Relationships: [];
      };
      product_relations: {
        Row: {
          product_id: string;
          related_product_id: string;
          kind: "cross_sell" | "upsell" | "related";
          position: number;
        };
        Insert: Database["public"]["Tables"]["product_relations"]["Row"];
        Update: Partial<Database["public"]["Tables"]["product_relations"]["Row"]>;
        Relationships: [];
      };
      inventory_movements: {
        Row: {
          id: string;
          variant_id: string;
          delta: number;
          reason: InventoryReason;
          reference_type: string | null;
          reference_id: string | null;
          resulting_available: number;
          note: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["inventory_movements"]["Row"]> & {
          variant_id: string;
          delta: number;
          reason: InventoryReason;
          resulting_available: number;
        };
        Update: Partial<Database["public"]["Tables"]["inventory_movements"]["Row"]>;
        Relationships: [];
      };
      preorders: {
        Row: {
          id: string;
          product_id: string;
          variant_id: string | null;
          name: string;
          goal_units: number;
          max_units: number | null;
          reserved_units: number;
          starts_at: string;
          ends_at: string | null;
          status: PreorderStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["preorders"]["Row"]> & {
          product_id: string;
          name: string;
          goal_units: number;
        };
        Update: Partial<Database["public"]["Tables"]["preorders"]["Row"]>;
        Relationships: [];
      };
      carts: {
        Row: {
          id: string;
          customer_id: string | null;
          session_token: string | null;
          currency: string;
          status: CartStatus;
          discount_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["carts"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["carts"]["Row"]>;
        Relationships: [];
      };
      cart_items: {
        Row: {
          id: string;
          cart_id: string;
          variant_id: string;
          quantity: number;
          price_at_add_cents: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["cart_items"]["Row"]> & {
          cart_id: string;
          variant_id: string;
          quantity: number;
          price_at_add_cents: number;
        };
        Update: Partial<Database["public"]["Tables"]["cart_items"]["Row"]>;
        Relationships: [];
      };
      discounts: {
        Row: {
          id: string;
          code: string;
          type: DiscountType;
          percentage: number | null;
          amount_cents: number | null;
          min_subtotal_cents: number;
          applies_to: DiscountTarget;
          starts_at: string;
          ends_at: string | null;
          usage_limit: number | null;
          usage_limit_per_customer: number | null;
          times_used: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["discounts"]["Row"]> & { code: string; type: DiscountType };
        Update: Partial<Database["public"]["Tables"]["discounts"]["Row"]>;
        Relationships: [];
      };
      discount_products: {
        Row: { discount_id: string; product_id: string };
        Insert: Database["public"]["Tables"]["discount_products"]["Row"];
        Update: Partial<Database["public"]["Tables"]["discount_products"]["Row"]>;
        Relationships: [];
      };
      discount_collections: {
        Row: { discount_id: string; collection_id: string };
        Insert: Database["public"]["Tables"]["discount_collections"]["Row"];
        Update: Partial<Database["public"]["Tables"]["discount_collections"]["Row"]>;
        Relationships: [];
      };
      discount_redemptions: {
        Row: {
          id: string;
          discount_id: string;
          order_id: string | null;
          customer_id: string | null;
          amount_cents: number;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["discount_redemptions"]["Row"]> & {
          discount_id: string;
          amount_cents: number;
        };
        Update: Partial<Database["public"]["Tables"]["discount_redemptions"]["Row"]>;
        Relationships: [];
      };
      loyalty_transactions: {
        Row: {
          id: string;
          customer_id: string;
          order_id: string | null;
          type: "earn" | "reverse" | "adjust";
          points: number;
          note: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["loyalty_transactions"]["Row"]> & {
          customer_id: string;
          type: "earn" | "reverse" | "adjust";
          points: number;
        };
        Update: Partial<Database["public"]["Tables"]["loyalty_transactions"]["Row"]>;
        Relationships: [];
      };
      loyalty_rewards: {
        Row: {
          id: string;
          customer_id: string;
          tier_id: string;
          discount_id: string | null;
          amount_cents: number;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["loyalty_rewards"]["Row"]> & {
          customer_id: string;
          tier_id: string;
          amount_cents: number;
        };
        Update: Partial<Database["public"]["Tables"]["loyalty_rewards"]["Row"]>;
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          order_number: string;
          customer_id: string | null;
          email: string;
          status: OrderStatus;
          payment_status: PaymentStatus;
          fulfillment_status: FulfillmentStatus;
          currency: string;
          subtotal_cents: number;
          discount_cents: number;
          shipping_cents: number;
          tax_cents: number;
          total_cents: number;
          discount_id: string | null;
          discount_code: string | null;
          shipping_address: Record<string, unknown> | null;
          billing_address: Record<string, unknown> | null;
          shipping_method: string | null;
          carrier: string | null;
          tracking_number: string | null;
          tracking_url: string | null;
          customer_note: string | null;
          internal_note: string | null;
          stripe_customer_id: string | null;
          stripe_checkout_session_id: string | null;
          stripe_payment_intent_id: string | null;
          cart_id: string | null;
          shipped_at: string | null;
          delivered_at: string | null;
          cancelled_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["orders"]["Row"]> & { email: string };
        Update: Partial<Database["public"]["Tables"]["orders"]["Row"]>;
        Relationships: [];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          variant_id: string | null;
          product_name: string;
          variant_title: string | null;
          sku: string | null;
          image_url: string | null;
          unit_price_cents: number;
          quantity: number;
          total_cents: number;
          is_preorder: boolean;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["order_items"]["Row"]> & {
          order_id: string;
          product_name: string;
          unit_price_cents: number;
          quantity: number;
          total_cents: number;
        };
        Update: Partial<Database["public"]["Tables"]["order_items"]["Row"]>;
        Relationships: [];
      };
      order_status_history: {
        Row: {
          id: string;
          order_id: string;
          status: string;
          note: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["order_status_history"]["Row"]> & {
          order_id: string;
          status: string;
        };
        Update: Partial<Database["public"]["Tables"]["order_status_history"]["Row"]>;
        Relationships: [];
      };
      refunds: {
        Row: {
          id: string;
          order_id: string;
          stripe_refund_id: string | null;
          amount_cents: number;
          reason: string | null;
          status: string;
          created_by: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["refunds"]["Row"]> & {
          order_id: string;
          amount_cents: number;
        };
        Update: Partial<Database["public"]["Tables"]["refunds"]["Row"]>;
        Relationships: [];
      };
      returns: {
        Row: {
          id: string;
          order_id: string;
          status: ReturnStatus;
          reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["returns"]["Row"]> & { order_id: string };
        Update: Partial<Database["public"]["Tables"]["returns"]["Row"]>;
        Relationships: [];
      };
      return_items: {
        Row: { id: string; return_id: string; order_item_id: string; quantity: number };
        Insert: Partial<Database["public"]["Tables"]["return_items"]["Row"]> & {
          return_id: string;
          order_item_id: string;
          quantity: number;
        };
        Update: Partial<Database["public"]["Tables"]["return_items"]["Row"]>;
        Relationships: [];
      };
      seo_meta: {
        Row: {
          id: string;
          entity_type: SeoEntityType;
          entity_id: string | null;
          path: string | null;
          title: string | null;
          description: string | null;
          og_image_url: string | null;
          canonical_path: string | null;
          no_index: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["seo_meta"]["Row"]> & { entity_type: SeoEntityType };
        Update: Partial<Database["public"]["Tables"]["seo_meta"]["Row"]>;
        Relationships: [];
      };
      redirects: {
        Row: { id: string; from_path: string; to_path: string; status_code: number; created_at: string };
        Insert: Partial<Database["public"]["Tables"]["redirects"]["Row"]> & {
          from_path: string;
          to_path: string;
        };
        Update: Partial<Database["public"]["Tables"]["redirects"]["Row"]>;
        Relationships: [];
      };
      stripe_events: {
        Row: { id: string; type: string; processed_at: string };
        Insert: { id: string; type: string; processed_at?: string };
        Update: Partial<Database["public"]["Tables"]["stripe_events"]["Row"]>;
        Relationships: [];
      };
      settings: {
        Row: { key: string; value: Record<string, unknown>; updated_at: string };
        Insert: { key: string; value: Record<string, unknown> };
        Update: Partial<Database["public"]["Tables"]["settings"]["Row"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      reserve_variant_stock: {
        Args: { p_variant_id: string; p_qty: number };
        Returns: boolean;
      };
      release_variant_stock: {
        Args: { p_variant_id: string; p_qty: number };
        Returns: undefined;
      };
      commit_variant_stock: {
        Args: { p_variant_id: string; p_qty: number; p_order_id: string };
        Returns: boolean;
      };
      adjust_variant_stock: {
        Args: {
          p_variant_id: string;
          p_delta: number;
          p_reason: InventoryReason;
          p_note: string | null;
          p_created_by: string | null;
        };
        Returns: number;
      };
      award_loyalty_points: {
        Args: { p_order_id: string; p_customer_id: string; p_points: number };
        Returns: number;
      };
      reverse_loyalty_points: {
        Args: { p_order_id: string; p_refunded_cents: number; p_charge_cents: number };
        Returns: number;
      };
      increment_discount_usage: {
        Args: { p_discount_id: string };
        Returns: undefined;
      };
    };
  };
}
