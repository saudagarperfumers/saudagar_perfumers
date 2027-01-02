export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      addresses: {
        Row: {
          city: string
          created_at: string
          full_name: string
          id: string
          is_default: boolean
          label: string
          landmark: string | null
          line1: string
          line2: string | null
          phone: string
          pincode: string
          state: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          city: string
          created_at?: string
          full_name: string
          id?: string
          is_default?: boolean
          label?: string
          landmark?: string | null
          line1: string
          line2?: string | null
          phone: string
          pincode: string
          state: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          city?: string
          created_at?: string
          full_name?: string
          id?: string
          is_default?: boolean
          label?: string
          landmark?: string | null
          line1?: string
          line2?: string | null
          phone?: string
          pincode?: string
          state?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_notifications: {
        Row: {
          body: string | null
          created_at: string
          id: number
          kind: string
          link: string | null
          read_at: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: never
          kind: string
          link?: string | null
          read_at?: string | null
          title: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: never
          kind?: string
          link?: string | null
          read_at?: string | null
          title?: string
        }
        Relationships: []
      }
      announcements: {
        Row: {
          created_at: string
          ends_at: string | null
          id: string
          is_active: boolean
          link: Json | null
          position: number
          starts_at: string | null
          text: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at?: string | null
          id?: string
          is_active?: boolean
          link?: Json | null
          position?: number
          starts_at?: string | null
          text: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          ends_at?: string | null
          id?: string
          is_active?: boolean
          link?: Json | null
          position?: number
          starts_at?: string | null
          text?: string
          updated_at?: string
        }
        Relationships: []
      }
      attribute_options: {
        Row: {
          badge: string | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          kind: string
          label: string
          position: number
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          badge?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          kind: string
          label: string
          position?: number
          slug: string
          updated_at?: string
        }
        Update: {
          badge?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          kind?: string
          label?: string
          position?: number
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      back_in_stock_requests: {
        Row: {
          back_in_stock_at: string | null
          created_at: string
          email: string | null
          id: string
          notified_at: string | null
          phone: string | null
          user_id: string | null
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          back_in_stock_at?: string | null
          created_at?: string
          email?: string | null
          id?: string
          notified_at?: string | null
          phone?: string | null
          user_id?: string | null
          variant_id: string
        }
        Update: {
          back_in_stock_at?: string | null
          created_at?: string
          email?: string | null
          id?: string
          notified_at?: string | null
          phone?: string | null
          user_id?: string | null
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "back_in_stock_requests_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      carts: {
        Row: {
          coupon_code: string | null
          items: NonNullable<Json>
          note: string | null
          samples: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coupon_code?: string | null
          items?: NonNullable<Json>
          note?: string | null
          samples?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Update: {
          coupon_code?: string | null
          items?: NonNullable<Json>
          note?: string | null
          samples?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          mobile_media: NonNullable<Json>
          name: string
          parent_id: string | null
          position: number
          seo_description: string | null
          seo_title: string | null
          slug: string
          updated_at: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          mobile_media?: NonNullable<Json>
          name: string
          parent_id?: string | null
          position?: number
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          mobile_media?: NonNullable<Json>
          name?: string
          parent_id?: string | null
          position?: number
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      collections: {
        Row: {
          aliases: string[]
          created_at: string
          descriptor: string | null
          headline: string | null
          hero_accent_tag: string | null
          hero_badge: string | null
          hero_poster_url: string | null
          hero_subtext: string | null
          hero_tagline: string | null
          hero_title: string | null
          hero_video_url: string | null
          id: string
          image_url: string | null
          is_active: boolean
          mobile_media: NonNullable<Json>
          name: string
          notes_subtitle: string | null
          position: number
          seo_description: string | null
          seo_title: string | null
          short_name: string | null
          slug: string
          tagline: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aliases?: string[]
          created_at?: string
          descriptor?: string | null
          headline?: string | null
          hero_accent_tag?: string | null
          hero_badge?: string | null
          hero_poster_url?: string | null
          hero_subtext?: string | null
          hero_tagline?: string | null
          hero_title?: string | null
          hero_video_url?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          mobile_media?: NonNullable<Json>
          name: string
          notes_subtitle?: string | null
          position?: number
          seo_description?: string | null
          seo_title?: string | null
          short_name?: string | null
          slug: string
          tagline?: string | null
          updated_at?: string
        }
        Update: {
          aliases?: string[]
          created_at?: string
          descriptor?: string | null
          headline?: string | null
          hero_accent_tag?: string | null
          hero_badge?: string | null
          hero_poster_url?: string | null
          hero_subtext?: string | null
          hero_tagline?: string | null
          hero_title?: string | null
          hero_video_url?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          mobile_media?: NonNullable<Json>
          name?: string
          notes_subtitle?: string | null
          position?: number
          seo_description?: string | null
          seo_title?: string | null
          short_name?: string | null
          slug?: string
          tagline?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      coupon_categories: {
        Row: {
          category_id: string
          coupon_id: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          coupon_id: string
        }
        Update: {
          category_id?: string
          coupon_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupon_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_categories_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
        ]
      }
      coupon_excluded_products: {
        Row: {
          coupon_id: string
          product_id: string
        }
        ComputedFields: never
        Insert: {
          coupon_id: string
          product_id: string
        }
        Update: {
          coupon_id?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupon_excluded_products_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_excluded_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      coupon_redemptions: {
        Row: {
          coupon_id: string
          created_at: string
          discount: number
          id: string
          order_id: string
          released_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          coupon_id: string
          created_at?: string
          discount?: number
          id?: string
          order_id: string
          released_at?: string | null
          user_id?: string | null
        }
        Update: {
          coupon_id?: string
          created_at?: string
          discount?: number
          id?: string
          order_id?: string
          released_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "coupon_redemptions_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_redemptions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          admin_note: string | null
          assigned_user_id: string | null
          birthday_year: number | null
          code: string
          created_at: string
          description: string | null
          discount_type: string
          expires_at: string | null
          first_order_only: boolean
          id: string
          is_active: boolean
          is_listed: boolean
          kind: string
          max_discount: number | null
          min_order: number
          per_customer_limit: number | null
          starts_at: string | null
          updated_at: string
          usage_limit: number | null
          value: number
          welcome_tier_id: string | null
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          assigned_user_id?: string | null
          birthday_year?: number | null
          code: string
          created_at?: string
          description?: string | null
          discount_type: string
          expires_at?: string | null
          first_order_only?: boolean
          id?: string
          is_active?: boolean
          is_listed?: boolean
          kind?: string
          max_discount?: number | null
          min_order?: number
          per_customer_limit?: number | null
          starts_at?: string | null
          updated_at?: string
          usage_limit?: number | null
          value: number
          welcome_tier_id?: string | null
        }
        Update: {
          admin_note?: string | null
          assigned_user_id?: string | null
          birthday_year?: number | null
          code?: string
          created_at?: string
          description?: string | null
          discount_type?: string
          expires_at?: string | null
          first_order_only?: boolean
          id?: string
          is_active?: boolean
          is_listed?: boolean
          kind?: string
          max_discount?: number | null
          min_order?: number
          per_customer_limit?: number | null
          starts_at?: string | null
          updated_at?: string
          usage_limit?: number | null
          value?: number
          welcome_tier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "coupons_welcome_tier_id_fkey"
            columns: ["welcome_tier_id"]
            isOneToOne: false
            referencedRelation: "welcome_tiers"
            referencedColumns: ["id"]
          },
        ]
      }
      email_campaigns: {
        Row: {
          audience: string
          body: string
          button_label: string
          button_path: string
          button2_label: string
          button2_path: string
          created_at: string
          finished_at: string | null
          heading: string
          id: string
          name: string
          preheader: string
          ramp: number[]
          show_products: boolean
          started_at: string | null
          status: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audience?: string
          body?: string
          button_label?: string
          button_path?: string
          button2_label?: string
          button2_path?: string
          created_at?: string
          finished_at?: string | null
          heading?: string
          id?: string
          name: string
          preheader?: string
          ramp?: number[]
          show_products?: boolean
          started_at?: string | null
          status?: string
          subject: string
          updated_at?: string
        }
        Update: {
          audience?: string
          body?: string
          button_label?: string
          button_path?: string
          button2_label?: string
          button2_path?: string
          created_at?: string
          finished_at?: string | null
          heading?: string
          id?: string
          name?: string
          preheader?: string
          ramp?: number[]
          show_products?: boolean
          started_at?: string | null
          status?: string
          subject?: string
          updated_at?: string
        }
        Relationships: []
      }
      email_contacts: {
        Row: {
          created_at: string
          email: string
          token: string
          unsubscribed_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          token?: string
          unsubscribed_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          token?: string
          unsubscribed_at?: string | null
        }
        Relationships: []
      }
      email_outbox: {
        Row: {
          attempted_at: string | null
          attempts: number
          campaign_id: string | null
          created_at: string
          dedupe_key: string | null
          error: string | null
          id: string
          kind: string
          order_id: string | null
          position: number
          send_after: string
          sent_at: string | null
          status: string
          to_email: string
          to_name: string | null
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string | null
          attempts?: number
          campaign_id?: string | null
          created_at?: string
          dedupe_key?: string | null
          error?: string | null
          id?: string
          kind: string
          order_id?: string | null
          position?: number
          send_after?: string
          sent_at?: string | null
          status?: string
          to_email: string
          to_name?: string | null
        }
        Update: {
          attempted_at?: string | null
          attempts?: number
          campaign_id?: string | null
          created_at?: string
          dedupe_key?: string | null
          error?: string | null
          id?: string
          kind?: string
          order_id?: string | null
          position?: number
          send_after?: string
          sent_at?: string | null
          status?: string
          to_email?: string
          to_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_outbox_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "email_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_outbox_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      email_templates: {
        Row: {
          body: string
          button_label: string
          button_path: string
          button2_label: string
          button2_path: string
          heading: string
          is_active: boolean
          key: string
          preheader: string
          show_products: boolean
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          button_label?: string
          button_path?: string
          button2_label?: string
          button2_path?: string
          heading?: string
          is_active?: boolean
          key: string
          preheader?: string
          show_products?: boolean
          subject: string
          updated_at?: string
        }
        Update: {
          body?: string
          button_label?: string
          button_path?: string
          button2_label?: string
          button2_path?: string
          heading?: string
          is_active?: boolean
          key?: string
          preheader?: string
          show_products?: boolean
          subject?: string
          updated_at?: string
        }
        Relationships: []
      }
      faqs: {
        Row: {
          answer: string
          created_at: string
          group_name: string | null
          id: string
          is_active: boolean
          position: number
          question: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          created_at?: string
          group_name?: string | null
          id?: string
          is_active?: boolean
          position?: number
          question: string
          updated_at?: string
        }
        Update: {
          answer?: string
          created_at?: string
          group_name?: string | null
          id?: string
          is_active?: boolean
          position?: number
          question?: string
          updated_at?: string
        }
        Relationships: []
      }
      inventory_movements: {
        Row: {
          actor: string | null
          created_at: string
          delta: number
          id: number
          ml_after: number | null
          ml_delta: number | null
          note: string | null
          order_id: string | null
          product_id: string | null
          reason: string
          stock_after: number
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          actor?: string | null
          created_at?: string
          delta: number
          id?: never
          ml_after?: number | null
          ml_delta?: number | null
          note?: string | null
          order_id?: string | null
          product_id?: string | null
          reason: string
          stock_after: number
          variant_id?: string | null
        }
        Update: {
          actor?: string | null
          created_at?: string
          delta?: number
          id?: never
          ml_after?: number | null
          ml_delta?: number | null
          note?: string | null
          order_id?: string | null
          product_id?: string | null
          reason?: string
          stock_after?: number
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      media_assets: {
        Row: {
          alt: string | null
          bucket: string
          bytes: number | null
          created_at: string
          height: number | null
          id: string
          kind: string
          mime: string | null
          original_name: string | null
          path: string
          uploaded_by: string | null
          url: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          alt?: string | null
          bucket?: string
          bytes?: number | null
          created_at?: string
          height?: number | null
          id?: string
          kind: string
          mime?: string | null
          original_name?: string | null
          path: string
          uploaded_by?: string | null
          url: string
          width?: number | null
        }
        Update: {
          alt?: string | null
          bucket?: string
          bytes?: number | null
          created_at?: string
          height?: number | null
          id?: string
          kind?: string
          mime?: string | null
          original_name?: string | null
          path?: string
          uploaded_by?: string | null
          url?: string
          width?: number | null
        }
        Relationships: []
      }
      newsletter_signups: {
        Row: {
          created_at: string
          email: string
          id: string
          source: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          source?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          source?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      notes: {
        Row: {
          created_at: string
          family_option_id: string | null
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          position: number
          short_description: string | null
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          family_option_id?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          position?: number
          short_description?: string | null
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          family_option_id?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          position?: number
          short_description?: string | null
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notes_family_option_id_fkey"
            columns: ["family_option_id"]
            isOneToOne: false
            referencedRelation: "attribute_options"
            referencedColumns: ["id"]
          },
        ]
      }
      order_events: {
        Row: {
          actor: string | null
          actor_role: string | null
          created_at: string
          from_status: string | null
          id: number
          kind: string
          message: string | null
          order_id: string
          to_status: string | null
        }
        ComputedFields: never
        Insert: {
          actor?: string | null
          actor_role?: string | null
          created_at?: string
          from_status?: string | null
          id?: never
          kind: string
          message?: string | null
          order_id: string
          to_status?: string | null
        }
        Update: {
          actor?: string | null
          actor_role?: string | null
          created_at?: string
          from_status?: string | null
          id?: never
          kind?: string
          message?: string | null
          order_id?: string
          to_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          compare_at_price: number | null
          gst_rate: number | null
          hsn_code: string | null
          id: string
          image_url: string | null
          line_total: number
          line_type: string
          order_id: string
          parent_item_id: string | null
          position: number
          product_id: string | null
          product_name: string
          product_slug: string | null
          qty: number
          sample_auto: boolean
          size_ml: number | null
          sku: string | null
          unit_price: number
          variant_id: string | null
          variant_label: string | null
        }
        ComputedFields: never
        Insert: {
          compare_at_price?: number | null
          gst_rate?: number | null
          hsn_code?: string | null
          id?: string
          image_url?: string | null
          line_total?: number
          line_type?: string
          order_id: string
          parent_item_id?: string | null
          position?: number
          product_id?: string | null
          product_name: string
          product_slug?: string | null
          qty: number
          sample_auto?: boolean
          size_ml?: number | null
          sku?: string | null
          unit_price?: number
          variant_id?: string | null
          variant_label?: string | null
        }
        Update: {
          compare_at_price?: number | null
          gst_rate?: number | null
          hsn_code?: string | null
          id?: string
          image_url?: string | null
          line_total?: number
          line_type?: string
          order_id?: string
          parent_item_id?: string | null
          position?: number
          product_id?: string | null
          product_name?: string
          product_slug?: string | null
          qty?: number
          sample_auto?: boolean
          size_ml?: number | null
          sku?: string | null
          unit_price?: number
          variant_id?: string | null
          variant_label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_parent_item_id_fkey"
            columns: ["parent_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          admin_note: string | null
          amount_refunded: number
          cancel_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          client_ref: string | null
          coupon_code: string | null
          coupon_id: string | null
          courier: string | null
          courier_name: string | null
          courier_order_id: string | null
          created_at: string
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          delivered_at: string | null
          discount: number
          id: string
          label_url: string | null
          note: string | null
          order_number: string
          out_for_delivery_at: string | null
          packed_at: string | null
          paid_at: string | null
          payment_failure_reason: string | null
          payment_method: string
          payment_status: string
          pickup_error: string | null
          pickup_scheduled_at: string | null
          razorpay_order_id: string | null
          razorpay_payment_id: string | null
          replacement_for: string | null
          rto_at: string | null
          sample_picks: NonNullable<Json>
          samples_entitled: number
          samples_short: number
          ship_city: string | null
          ship_pincode: string
          ship_state: string
          shipped_at: string | null
          shipping_address: NonNullable<Json>
          shipping_error: string | null
          shipping_fee: number
          shipping_status: string | null
          shipping_synced_at: string | null
          status: string
          stock_reserved_at: string | null
          stock_restored_at: string | null
          subtotal: number
          total: number
          tracking_number: string | null
          tracking_url: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount_refunded?: number
          cancel_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          client_ref?: string | null
          coupon_code?: string | null
          coupon_id?: string | null
          courier?: string | null
          courier_name?: string | null
          courier_order_id?: string | null
          created_at?: string
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          delivered_at?: string | null
          discount?: number
          id?: string
          label_url?: string | null
          note?: string | null
          order_number: string
          out_for_delivery_at?: string | null
          packed_at?: string | null
          paid_at?: string | null
          payment_failure_reason?: string | null
          payment_method: string
          payment_status?: string
          pickup_error?: string | null
          pickup_scheduled_at?: string | null
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          replacement_for?: string | null
          rto_at?: string | null
          sample_picks?: NonNullable<Json>
          samples_entitled?: number
          samples_short?: number
          ship_city?: string | null
          ship_pincode: string
          ship_state: string
          shipped_at?: string | null
          shipping_address: NonNullable<Json>
          shipping_error?: string | null
          shipping_fee?: number
          shipping_status?: string | null
          shipping_synced_at?: string | null
          status?: string
          stock_reserved_at?: string | null
          stock_restored_at?: string | null
          subtotal: number
          total: number
          tracking_number?: string | null
          tracking_url?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          admin_note?: string | null
          amount_refunded?: number
          cancel_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          client_ref?: string | null
          coupon_code?: string | null
          coupon_id?: string | null
          courier?: string | null
          courier_name?: string | null
          courier_order_id?: string | null
          created_at?: string
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          delivered_at?: string | null
          discount?: number
          id?: string
          label_url?: string | null
          note?: string | null
          order_number?: string
          out_for_delivery_at?: string | null
          packed_at?: string | null
          paid_at?: string | null
          payment_failure_reason?: string | null
          payment_method?: string
          payment_status?: string
          pickup_error?: string | null
          pickup_scheduled_at?: string | null
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          replacement_for?: string | null
          rto_at?: string | null
          sample_picks?: NonNullable<Json>
          samples_entitled?: number
          samples_short?: number
          ship_city?: string | null
          ship_pincode?: string
          ship_state?: string
          shipped_at?: string | null
          shipping_address?: NonNullable<Json>
          shipping_error?: string | null
          shipping_fee?: number
          shipping_status?: string | null
          shipping_synced_at?: string | null
          status?: string
          stock_reserved_at?: string | null
          stock_restored_at?: string | null
          subtotal?: number
          total?: number
          tracking_number?: string | null
          tracking_url?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_replacement_for_fkey"
            columns: ["replacement_for"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      pages: {
        Row: {
          body: string | null
          created_at: string
          id: string
          is_published: boolean
          is_system: boolean
          layout: string
          og_image: string | null
          position: number
          seo_description: string | null
          seo_title: string | null
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          is_published?: boolean
          is_system?: boolean
          layout?: string
          og_image?: string | null
          position?: number
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          is_published?: boolean
          is_system?: boolean
          layout?: string
          og_image?: string | null
          position?: number
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      product_attributes: {
        Row: {
          is_primary: boolean
          option_id: string
          product_id: string
          strength: number | null
        }
        ComputedFields: never
        Insert: {
          is_primary?: boolean
          option_id: string
          product_id: string
          strength?: number | null
        }
        Update: {
          is_primary?: boolean
          option_id?: string
          product_id?: string
          strength?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "product_attributes_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "attribute_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_attributes_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_categories: {
        Row: {
          category_id: string
          product_id: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          product_id: string
        }
        Update: {
          category_id?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_categories_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_collections: {
        Row: {
          collection_id: string
          position: number
          product_id: string
        }
        ComputedFields: never
        Insert: {
          collection_id: string
          position?: number
          product_id: string
        }
        Update: {
          collection_id?: string
          position?: number
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_collections_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_collections_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_media: {
        Row: {
          alt: string | null
          id: string
          kind: string
          position: number
          product_id: string
          url: string
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          alt?: string | null
          id?: string
          kind?: string
          position?: number
          product_id: string
          url: string
          variant_id?: string | null
        }
        Update: {
          alt?: string | null
          id?: string
          kind?: string
          position?: number
          product_id?: string
          url?: string
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_media_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_media_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      product_notes: {
        Row: {
          note_id: string
          position: number
          product_id: string
          tier: string
        }
        ComputedFields: never
        Insert: {
          note_id: string
          position?: number
          product_id: string
          tier: string
        }
        Update: {
          note_id?: string
          position?: number
          product_id?: string
          tier?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_notes_note_id_fkey"
            columns: ["note_id"]
            isOneToOne: false
            referencedRelation: "notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_notes_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          compare_at_price: number | null
          concentration_option_id: string | null
          created_at: string
          height_mm: number | null
          id: string
          in_sample_pool: boolean
          is_active: boolean
          is_hidden: boolean
          kind: string
          label: string
          length_mm: number | null
          position: number
          price: number | null
          product_id: string
          purpose: string | null
          size_ml: number | null
          sku: string
          stock: number
          track_stock: boolean
          units_sold: number
          updated_at: string
          weight_g: number | null
          width_mm: number | null
        }
        ComputedFields: never
        Insert: {
          compare_at_price?: number | null
          concentration_option_id?: string | null
          created_at?: string
          height_mm?: number | null
          id?: string
          in_sample_pool?: boolean
          is_active?: boolean
          is_hidden?: boolean
          kind?: string
          label: string
          length_mm?: number | null
          position?: number
          price?: number | null
          product_id: string
          purpose?: string | null
          size_ml?: number | null
          sku: string
          stock?: number
          track_stock?: boolean
          units_sold?: number
          updated_at?: string
          weight_g?: number | null
          width_mm?: number | null
        }
        Update: {
          compare_at_price?: number | null
          concentration_option_id?: string | null
          created_at?: string
          height_mm?: number | null
          id?: string
          in_sample_pool?: boolean
          is_active?: boolean
          is_hidden?: boolean
          kind?: string
          label?: string
          length_mm?: number | null
          position?: number
          price?: number | null
          product_id?: string
          purpose?: string | null
          size_ml?: number | null
          sku?: string
          stock?: number
          track_stock?: boolean
          units_sold?: number
          updated_at?: string
          weight_g?: number | null
          width_mm?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_concentration_option_id_fkey"
            columns: ["concentration_option_id"]
            isOneToOne: false
            referencedRelation: "attribute_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          admin_note: string | null
          allergens: string | null
          archived_at: string | null
          available_sizes: number[]
          badge: string | null
          base_price: number
          caution_text: string | null
          compare_at_price: number | null
          concentration_note: string | null
          consumer_care: string | null
          country_of_origin: string | null
          counts_toward_samples: boolean
          created_at: string
          description: string | null
          gst_rate: number | null
          how_to_wear: string | null
          hsn_code: string | null
          id: string
          importer_address: string | null
          importer_name: string | null
          ingredients: string | null
          inspiration: string | null
          is_active: boolean
          is_cruelty_free: boolean
          is_featured: boolean
          is_gift_pack: boolean
          is_vegan: boolean
          launch_year: number | null
          manufacturer_address: string | null
          manufacturer_name: string | null
          max_price: number | null
          min_price: number | null
          name: string
          packer_address: string | null
          packer_name: string | null
          page_sections: NonNullable<Json>
          perfumer: string | null
          primary_category_id: string | null
          rating_avg: number
          rating_count: number
          related_product_ids: string[]
          search_text: string | null
          search_vector: unknown
          seo_description: string | null
          seo_title: string | null
          shelf_life: string | null
          ships_surface_only: boolean
          short_description: string | null
          slug: string
          stock_ml: number
          stock_unit: string
          total_stock: number
          units_sold: number
          updated_at: string
          use_default_sections: boolean
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          allergens?: string | null
          archived_at?: string | null
          available_sizes?: number[]
          badge?: string | null
          base_price: number
          caution_text?: string | null
          compare_at_price?: number | null
          concentration_note?: string | null
          consumer_care?: string | null
          country_of_origin?: string | null
          counts_toward_samples?: boolean
          created_at?: string
          description?: string | null
          gst_rate?: number | null
          how_to_wear?: string | null
          hsn_code?: string | null
          id?: string
          importer_address?: string | null
          importer_name?: string | null
          ingredients?: string | null
          inspiration?: string | null
          is_active?: boolean
          is_cruelty_free?: boolean
          is_featured?: boolean
          is_gift_pack?: boolean
          is_vegan?: boolean
          launch_year?: number | null
          manufacturer_address?: string | null
          manufacturer_name?: string | null
          max_price?: number | null
          min_price?: number | null
          name: string
          packer_address?: string | null
          packer_name?: string | null
          page_sections?: NonNullable<Json>
          perfumer?: string | null
          primary_category_id?: string | null
          rating_avg?: number
          rating_count?: number
          related_product_ids?: string[]
          search_text?: string | null
          search_vector?: unknown
          seo_description?: string | null
          seo_title?: string | null
          shelf_life?: string | null
          ships_surface_only?: boolean
          short_description?: string | null
          slug: string
          stock_ml?: number
          stock_unit?: string
          total_stock?: number
          units_sold?: number
          updated_at?: string
          use_default_sections?: boolean
        }
        Update: {
          admin_note?: string | null
          allergens?: string | null
          archived_at?: string | null
          available_sizes?: number[]
          badge?: string | null
          base_price?: number
          caution_text?: string | null
          compare_at_price?: number | null
          concentration_note?: string | null
          consumer_care?: string | null
          country_of_origin?: string | null
          counts_toward_samples?: boolean
          created_at?: string
          description?: string | null
          gst_rate?: number | null
          how_to_wear?: string | null
          hsn_code?: string | null
          id?: string
          importer_address?: string | null
          importer_name?: string | null
          ingredients?: string | null
          inspiration?: string | null
          is_active?: boolean
          is_cruelty_free?: boolean
          is_featured?: boolean
          is_gift_pack?: boolean
          is_vegan?: boolean
          launch_year?: number | null
          manufacturer_address?: string | null
          manufacturer_name?: string | null
          max_price?: number | null
          min_price?: number | null
          name?: string
          packer_address?: string | null
          packer_name?: string | null
          page_sections?: NonNullable<Json>
          perfumer?: string | null
          primary_category_id?: string | null
          rating_avg?: number
          rating_count?: number
          related_product_ids?: string[]
          search_text?: string | null
          search_vector?: unknown
          seo_description?: string | null
          seo_title?: string | null
          shelf_life?: string | null
          ships_surface_only?: boolean
          short_description?: string | null
          slug?: string
          stock_ml?: number
          stock_unit?: string
          total_stock?: number
          units_sold?: number
          updated_at?: string
          use_default_sections?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "products_primary_category_id_fkey"
            columns: ["primary_category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          date_of_birth: string | null
          dob_locked: boolean
          email: string | null
          full_name: string | null
          id: string
          marketing_opt_in: boolean
          phone: string | null
          updated_at: string
          whatsapp_opt_in: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date_of_birth?: string | null
          dob_locked?: boolean
          email?: string | null
          full_name?: string | null
          id: string
          marketing_opt_in?: boolean
          phone?: string | null
          updated_at?: string
          whatsapp_opt_in?: boolean
        }
        Update: {
          created_at?: string
          date_of_birth?: string | null
          dob_locked?: boolean
          email?: string | null
          full_name?: string | null
          id?: string
          marketing_opt_in?: boolean
          phone?: string | null
          updated_at?: string
          whatsapp_opt_in?: boolean
        }
        Relationships: []
      }
      reel_products: {
        Row: {
          position: number
          product_id: string
          reel_id: string
        }
        ComputedFields: never
        Insert: {
          position?: number
          product_id: string
          reel_id: string
        }
        Update: {
          position?: number
          product_id?: string
          reel_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reel_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reel_products_reel_id_fkey"
            columns: ["reel_id"]
            isOneToOne: false
            referencedRelation: "reels"
            referencedColumns: ["id"]
          },
        ]
      }
      reels: {
        Row: {
          caption: string | null
          created_at: string
          external_url: string | null
          id: string
          is_active: boolean
          mobile_media: NonNullable<Json>
          position: number
          thumbnail_url: string | null
          title: string
          updated_at: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          external_url?: string | null
          id?: string
          is_active?: boolean
          mobile_media?: NonNullable<Json>
          position?: number
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          caption?: string | null
          created_at?: string
          external_url?: string | null
          id?: string
          is_active?: boolean
          mobile_media?: NonNullable<Json>
          position?: number
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: []
      }
      refunds: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          id: string
          method: string
          note: string | null
          order_id: string
          razorpay_refund_id: string | null
          reference: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          id?: string
          method: string
          note?: string | null
          order_id: string
          razorpay_refund_id?: string | null
          reference?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          method?: string
          note?: string | null
          order_id?: string
          razorpay_refund_id?: string | null
          reference?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "refunds_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      returns: {
        Row: {
          approved_at: string | null
          created_at: string
          customer_note: string | null
          details: string | null
          id: string
          internal_note: string | null
          items: NonNullable<Json>
          media: NonNullable<Json>
          order_id: string
          reason: string
          received_at: string | null
          refund_amount: number | null
          rejected_at: string | null
          replacement_order_id: string | null
          resolution: string | null
          resolved_at: string | null
          return_courier: string | null
          return_method: string | null
          return_tracking: string | null
          status: string
          stock_decision: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          created_at?: string
          customer_note?: string | null
          details?: string | null
          id?: string
          internal_note?: string | null
          items?: NonNullable<Json>
          media?: NonNullable<Json>
          order_id: string
          reason: string
          received_at?: string | null
          refund_amount?: number | null
          rejected_at?: string | null
          replacement_order_id?: string | null
          resolution?: string | null
          resolved_at?: string | null
          return_courier?: string | null
          return_method?: string | null
          return_tracking?: string | null
          status?: string
          stock_decision?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          approved_at?: string | null
          created_at?: string
          customer_note?: string | null
          details?: string | null
          id?: string
          internal_note?: string | null
          items?: NonNullable<Json>
          media?: NonNullable<Json>
          order_id?: string
          reason?: string
          received_at?: string | null
          refund_amount?: number | null
          rejected_at?: string | null
          replacement_order_id?: string | null
          resolution?: string | null
          resolved_at?: string | null
          return_courier?: string | null
          return_method?: string | null
          return_tracking?: string | null
          status?: string
          stock_decision?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "returns_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "returns_replacement_order_id_fkey"
            columns: ["replacement_order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      review_media: {
        Row: {
          id: string
          path: string
          position: number
          review_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          path: string
          position?: number
          review_id: string
        }
        Update: {
          id?: string
          path?: string
          position?: number
          review_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_media_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      review_votes: {
        Row: {
          created_at: string
          review_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          review_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          review_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_votes_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          admin_note: string | null
          approved_at: string | null
          body: string | null
          city: string | null
          created_at: string
          display_name: string
          helpful_count: number
          id: string
          longevity_option_id: string | null
          order_item_id: string | null
          product_id: string
          rating: number
          sillage_option_id: string | null
          status: string
          title: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          approved_at?: string | null
          body?: string | null
          city?: string | null
          created_at?: string
          display_name: string
          helpful_count?: number
          id?: string
          longevity_option_id?: string | null
          order_item_id?: string | null
          product_id: string
          rating: number
          sillage_option_id?: string | null
          status?: string
          title?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          admin_note?: string | null
          approved_at?: string | null
          body?: string | null
          city?: string | null
          created_at?: string
          display_name?: string
          helpful_count?: number
          id?: string
          longevity_option_id?: string | null
          order_item_id?: string | null
          product_id?: string
          rating?: number
          sillage_option_id?: string | null
          status?: string
          title?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reviews_longevity_option_id_fkey"
            columns: ["longevity_option_id"]
            isOneToOne: false
            referencedRelation: "attribute_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: true
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_sillage_option_id_fkey"
            columns: ["sillage_option_id"]
            isOneToOne: false
            referencedRelation: "attribute_options"
            referencedColumns: ["id"]
          },
        ]
      }
      settings: {
        Row: {
          description: string | null
          is_public: boolean
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          is_public?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          description?: string | null
          is_public?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      site_blocks: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      stockists: {
        Row: {
          address: string | null
          city: string | null
          created_at: string
          hours: string | null
          id: string
          image_url: string | null
          is_active: boolean
          map_url: string | null
          mobile_media: NonNullable<Json>
          name: string
          phone: string | null
          position: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          created_at?: string
          hours?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          map_url?: string | null
          mobile_media?: NonNullable<Json>
          name: string
          phone?: string | null
          position?: number
          updated_at?: string
        }
        Update: {
          address?: string | null
          city?: string | null
          created_at?: string
          hours?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          map_url?: string | null
          mobile_media?: NonNullable<Json>
          name?: string
          phone?: string | null
          position?: number
          updated_at?: string
        }
        Relationships: []
      }
      stories: {
        Row: {
          created_at: string
          duration_ms: number
          id: string
          image_url: string | null
          is_active: boolean
          mobile_media: NonNullable<Json>
          position: number
          product_id: string | null
          subtitle: string | null
          tag: string | null
          title: string
          updated_at: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_ms?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          mobile_media?: NonNullable<Json>
          position?: number
          product_id?: string | null
          subtitle?: string | null
          tag?: string | null
          title: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          created_at?: string
          duration_ms?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          mobile_media?: NonNullable<Json>
          position?: number
          product_id?: string | null
          subtitle?: string | null
          tag?: string | null
          title?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stories_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      testimonials: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          location: string | null
          mobile_media: NonNullable<Json>
          name: string
          position: number
          product_id: string | null
          quote: string
          rating: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          location?: string | null
          mobile_media?: NonNullable<Json>
          name: string
          position?: number
          product_id?: string | null
          quote: string
          rating?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          location?: string | null
          mobile_media?: NonNullable<Json>
          name?: string
          position?: number
          product_id?: string | null
          quote?: string
          rating?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "testimonials_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      website_sections: {
        Row: {
          config: NonNullable<Json>
          created_at: string
          id: string
          is_visible: boolean
          label: string | null
          page_id: string
          position: number
          section_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          created_at?: string
          id?: string
          is_visible?: boolean
          label?: string | null
          page_id: string
          position?: number
          section_type: string
          updated_at?: string
        }
        Update: {
          config?: NonNullable<Json>
          created_at?: string
          id?: string
          is_visible?: boolean
          label?: string | null
          page_id?: string
          position?: number
          section_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "website_sections_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
        ]
      }
      welcome_tiers: {
        Row: {
          created_at: string
          discount_type: string
          id: string
          is_active: boolean
          label: string
          position: number
          updated_at: string
          value: number
          weight: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discount_type: string
          id?: string
          is_active?: boolean
          label: string
          position?: number
          updated_at?: string
          value: number
          weight?: number
        }
        Update: {
          created_at?: string
          discount_type?: string
          id?: string
          is_active?: boolean
          label?: string
          position?: number
          updated_at?: string
          value?: number
          weight?: number
        }
        Relationships: []
      }
      wishlists: {
        Row: {
          created_at: string
          product_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wishlists_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      adjust_liquid: {
        Args: {
          p_amount: number
          p_mode: string
          p_note?: string
          p_product: string
          p_reason?: string
          p_unit: string
        }
        Returns: number
      }
      adjust_stock: {
        Args: {
          p_delta: number
          p_note?: string
          p_reason: string
          p_variant: string
        }
        Returns: number
      }
      admin_customers: {
        Args: {
          p_filter?: string
          p_page?: number
          p_page_size?: number
          p_search?: string
        }
        Returns: Json
      }
      admin_dashboard: {
        Args: { p_days?: number; p_from?: string; p_to?: string }
        Returns: Json
      }
      admin_insights: {
        Args: { p_days?: number; p_from?: string; p_to?: string }
        Returns: Json
      }
      apply_shipment_status: {
        Args: { p_awb: string; p_raw: string; p_status: string }
        Returns: Json
      }
      archive_product: {
        Args: { p_archived?: boolean; p_id: string }
        Returns: undefined
      }
      available_coupons: { Args: { p_items: Json }; Returns: Json }
      begin_refund: {
        Args: {
          p_actor: string
          p_amount: number
          p_note: string
          p_order: string
        }
        Returns: Json
      }
      birthday_customers: {
        Args: { p_day: number; p_month: number; p_year?: number }
        Returns: {
          date_of_birth: string
          email: string
          full_name: string
          has_code: boolean
          phone: string
          user_id: string
        }[]
      }
      bulk_order_status: {
        Args: { p_note?: string; p_orders: string[]; p_status: string }
        Returns: Json
      }
      bulk_product_action: {
        Args: { p_action: string; p_ids: string[]; p_value?: string }
        Returns: number
      }
      bulk_ship_orders: { Args: { p_rows: Json }; Returns: Json }
      bulk_update_variants: { Args: { p_rows: Json }; Returns: Json }
      cancel_order: {
        Args: { p_order: string; p_reason?: string }
        Returns: undefined
      }
      catalog_filters: { Args: Record<PropertyKey, never>; Returns: Json }
      category_with_children: { Args: { p_slug: string }; Returns: string[] }
      check_pincode: {
        Args: { p_pincode: string; p_surface?: boolean }
        Returns: Json
      }
      confirm_order_payment: {
        Args: {
          p_amount_paise: number
          p_order: string
          p_payment_id: string
          p_razorpay_order_id: string
        }
        Returns: Json
      }
      create_order: {
        Args: {
          p_address_id: string
          p_client_ref?: string
          p_coupon_code?: string
          p_items: Json
          p_note?: string
          p_payment_method?: string
          p_samples?: Json
        }
        Returns: Json
      }
      create_replacement_order: { Args: { p_return: string }; Returns: string }
      create_sample_variant: {
        Args: { p_product: string; p_size_ml?: number; p_stock?: number }
        Returns: string
      }
      delete_product: { Args: { p_id: string }; Returns: undefined }
      duplicate_product: { Args: { p_id: string }; Returns: string }
      duplicate_section: { Args: { p_id: string }; Returns: string }
      email_claim: {
        Args: { p_limit?: number }
        Returns: {
          attempted_at: string | null
          attempts: number
          campaign_id: string | null
          created_at: string
          dedupe_key: string | null
          error: string | null
          id: string
          kind: string
          order_id: string | null
          position: number
          send_after: string
          sent_at: string | null
          status: string
          to_email: string
          to_name: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "email_outbox"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      email_finish: {
        Args: {
          p_error?: string
          p_hold_minutes?: number
          p_id: string
          p_result: string
        }
        Returns: undefined
      }
      email_log_direct: {
        Args: { p_email: string; p_kind: string }
        Returns: string
      }
      email_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      email_pause_campaign: {
        Args: { p_campaign: string; p_paused: boolean }
        Returns: undefined
      }
      email_start_campaign: { Args: { p_campaign: string }; Returns: number }
      email_unsubscribe: { Args: { p_token: string }; Returns: boolean }
      finish_refund: {
        Args: {
          p_note?: string
          p_razorpay_refund_id: string
          p_refund: string
          p_status: string
        }
        Returns: undefined
      }
      gift_pack_options: { Args: Record<PropertyKey, never>; Returns: Json }
      has_role: {
        Args: { _role: Database["public"]["Enums"]["app_role"]; _uid: string }
        Returns: boolean
      }
      integration_readiness: { Args: Record<PropertyKey, never>; Returns: Json }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      jsonb_text_array: { Args: { j: Json }; Returns: string[] }
      mark_payment_failed: {
        Args: { p_order: string; p_reason: string }
        Returns: undefined
      }
      mark_return_refunded: { Args: { p_return: string }; Returns: undefined }
      moderate_review: {
        Args: { p_note?: string; p_review: string; p_status: string }
        Returns: undefined
      }
      my_wishlist: { Args: Record<PropertyKey, never>; Returns: string[] }
      normalize_indian_phone: { Args: { input: string }; Returns: string }
      order_transition_allowed: {
        Args: {
          p_from: string
          p_payment_method: string
          p_payment_status: string
          p_to: string
        }
        Returns: boolean
      }
      page_content: { Args: { p_slug: string }; Returns: Json }
      page_is_published: { Args: { pid: string }; Returns: boolean }
      product_card: { Args: { pid: string }; Returns: Json }
      product_detail: { Args: { p_slug: string }; Returns: Json }
      product_is_visible: { Args: { pid: string }; Returns: boolean }
      product_reviews: {
        Args: {
          p_page?: number
          p_page_size?: number
          p_slug: string
          p_sort?: string
        }
        Returns: Json
      }
      product_stock_history: {
        Args: { p_limit?: number; p_product: string }
        Returns: Json
      }
      quote_order: {
        Args: {
          p_coupon_code?: string
          p_items: Json
          p_payment_method?: string
          p_samples?: Json
        }
        Returns: Json
      }
      receive_return: {
        Args: { p_decision: string; p_return: string }
        Returns: undefined
      }
      record_refund: {
        Args: {
          p_actor: string
          p_amount: number
          p_method: string
          p_note: string
          p_order: string
          p_razorpay_refund_id: string
          p_reference: string
          p_status: string
        }
        Returns: string
      }
      refund_return_manually: {
        Args: {
          p_amount: number
          p_note: string
          p_reference: string
          p_return: string
        }
        Returns: undefined
      }
      refunds_due: {
        Args: Record<PropertyKey, never>
        Returns: {
          customer_name: string
          due: number
          order_id: string
          order_number: string
          since: string
          status: string
        }[]
      }
      release_birthday_coupons: {
        Args: { p_day: number; p_month: number; p_year: number; payload: Json }
        Returns: number
      }
      reorder_collection_products: {
        Args: { p_collection: string; p_product_ids: string[] }
        Returns: undefined
      }
      reorder_rows: {
        Args: { p_ids: string[]; p_table: string }
        Returns: undefined
      }
      request_back_in_stock: {
        Args: { p_email?: string; p_variant: string }
        Returns: undefined
      }
      request_return: {
        Args: {
          p_details: string
          p_items: Json
          p_media?: Json
          p_order: string
          p_reason: string
        }
        Returns: string
      }
      resolve_category: { Args: { p_slug: string }; Returns: Json }
      resolve_collection: { Args: { p_slug: string }; Returns: Json }
      resolve_note: { Args: { p_slug: string }; Returns: Json }
      review_return: {
        Args: {
          p_approve: boolean
          p_method?: string
          p_note: string
          p_return: string
        }
        Returns: undefined
      }
      reviewable_items: {
        Args: Record<PropertyKey, never>
        Returns: {
          delivered_at: string
          image_url: string
          order_item_id: string
          order_number: string
          product_id: string
          product_name: string
          product_slug: string
        }[]
      }
      safe_birthday: { Args: { input: string }; Returns: string }
      sample_pool: {
        Args: Record<PropertyKey, never>
        Returns: {
          family: string
          image: string
          label: string
          name: string
          product_id: string
          slug: string
          variant_id: string
        }[]
      }
      save_coupon: { Args: { payload: Json }; Returns: string }
      save_pickup: {
        Args: { p_error: string; p_order: string; p_pickup: string }
        Returns: undefined
      }
      save_product: { Args: { payload: Json }; Returns: string }
      save_shipment_booking: {
        Args: {
          p_awb: string
          p_courier_order_id: string
          p_error: string
          p_label_url: string
          p_order: string
          p_pickup: string
        }
        Returns: undefined
      }
      search_products: { Args: { p?: Json }; Returns: Json }
      search_suggest: { Args: { q: string }; Returns: Json }
      set_customer_birthday: {
        Args: { p_date: string; p_user: string }
        Returns: undefined
      }
      set_order_courier: {
        Args: { p_courier: string; p_order: string }
        Returns: undefined
      }
      set_order_status: {
        Args: { p_note?: string; p_order: string; p_status: string }
        Returns: undefined
      }
      set_razorpay_order: {
        Args: { p_order: string; p_razorpay_order_id: string }
        Returns: undefined
      }
      set_return_tracking: {
        Args: { p_courier: string; p_return: string; p_tracking: string }
        Returns: undefined
      }
      set_stock_mode: {
        Args: { p_product: string; p_unit: string }
        Returns: undefined
      }
      set_wishlist: { Args: { p_slugs: string[] }; Returns: string[] }
      ship_order: {
        Args: {
          p_courier: string
          p_note?: string
          p_order: string
          p_tracking: string
        }
        Returns: undefined
      }
      similar_products: {
        Args: { p_limit?: number; p_slug: string }
        Returns: Json
      }
      site_bootstrap: { Args: Record<PropertyKey, never>; Returns: Json }
      submit_review: {
        Args: {
          p_body: string
          p_city: string
          p_display_name: string
          p_longevity: string
          p_media?: Json
          p_order_item: string
          p_rating: number
          p_sillage: string
          p_title: string
        }
        Returns: string
      }
      subscribe_newsletter: {
        Args: { p_email: string; p_source?: string }
        Returns: undefined
      }
      suggest_samples: {
        Args: { p_avoid?: string[]; p_count: number }
        Returns: Json
      }
      track_order: {
        Args: { p_email: string; p_order_number: string }
        Returns: Json
      }
      update_refund: {
        Args: { p_note: string; p_refund: string; p_status: string }
        Returns: undefined
      }
      update_refund_status: {
        Args: { p_razorpay_refund_id: string; p_status: string }
        Returns: boolean
      }
      update_return: {
        Args: {
          p_courier?: string
          p_return: string
          p_status: string
          p_tracking?: string
        }
        Returns: undefined
      }
      vote_review: { Args: { p_review: string }; Returns: Json }
    }
    Enums: {
      app_role: "admin" | "customer"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "customer"],
    },
  },
} as const
