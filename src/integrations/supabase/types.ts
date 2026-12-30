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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      affiliate_events: {
        Row: {
          affiliate_id: string
          campaign: string | null
          created_at: string
          event_type: string
          id: string
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          affiliate_id: string
          campaign?: string | null
          created_at?: string
          event_type: string
          id?: string
          visitor_id?: string | null
        }
        Update: {
          affiliate_id?: string
          campaign?: string | null
          created_at?: string
          event_type?: string
          id?: string
          visitor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_events_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
        ]
      }
      affiliates: {
        Row: {
          active: boolean
          channel: string
          commission_percent: number
          created_at: string
          id: string
          name: string
          notes: string | null
          slug: string
          stats_reset_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          channel?: string
          commission_percent?: number
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          slug: string
          stats_reset_at?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          channel?: string
          commission_percent?: number
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          slug?: string
          stats_reset_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      category_images: {
        Row: {
          image_url: string
          key: string
          label: string | null
          promo_text: string | null
          subtitle: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          image_url: string
          key: string
          label?: string | null
          promo_text?: string | null
          subtitle?: string | null
          updated_at?: string
        }
        Update: {
          image_url?: string
          key?: string
          label?: string | null
          promo_text?: string | null
          subtitle?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      club_discount_request_limits: {
        Row: {
          bucket: string
          requests: number
          window_start: string
        }
        ComputedFields: never
        Insert: {
          bucket: string
          requests?: number
          window_start?: string
        }
        Update: {
          bucket?: string
          requests?: number
          window_start?: string
        }
        Relationships: []
      }
      daily_mission_completions: {
        Row: {
          created_at: string
          id: string
          mission_date: string
          mission_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          mission_date: string
          mission_key: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          mission_date?: string
          mission_key?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_prayers: {
        Row: {
          chapter_number: number
          created_at: string
          id: string
          is_completed: boolean
          prayer_date: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chapter_number: number
          created_at?: string
          id?: string
          is_completed?: boolean
          prayer_date: string
          updated_at?: string
          user_id: string
        }
        Update: {
          chapter_number?: number
          created_at?: string
          id?: string
          is_completed?: boolean
          prayer_date?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      discount_codes: {
        Row: {
          active: boolean
          affiliate_id: string | null
          amount_off: number | null
          club_owner_email: string | null
          code: string
          created_at: string
          description: string | null
          discount_scope: string
          expires_at: string | null
          first_order_only: boolean
          id: string
          max_uses: number | null
          min_order_amount: number | null
          percent_off: number | null
          updated_at: string
          used_count: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          affiliate_id?: string | null
          amount_off?: number | null
          club_owner_email?: string | null
          code: string
          created_at?: string
          description?: string | null
          discount_scope?: string
          expires_at?: string | null
          first_order_only?: boolean
          id?: string
          max_uses?: number | null
          min_order_amount?: number | null
          percent_off?: number | null
          updated_at?: string
          used_count?: number
        }
        Update: {
          active?: boolean
          affiliate_id?: string | null
          amount_off?: number | null
          club_owner_email?: string | null
          code?: string
          created_at?: string
          description?: string | null
          discount_scope?: string
          expires_at?: string | null
          first_order_only?: boolean
          id?: string
          max_uses?: number | null
          min_order_amount?: number | null
          percent_off?: number | null
          updated_at?: string
          used_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "discount_codes_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      feedback: {
        Row: {
          created_at: string
          email: string | null
          id: string
          is_resolved: boolean
          message: string
          name: string | null
          page_url: string | null
          phone: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          is_resolved?: boolean
          message: string
          name?: string | null
          page_url?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          is_resolved?: boolean
          message?: string
          name?: string | null
          page_url?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      fitting_advice_cache: {
        Row: {
          advice: string
          created_at: string
          image_url: string
          product_id: string
          tying_style: string
        }
        ComputedFields: never
        Insert: {
          advice: string
          created_at?: string
          image_url: string
          product_id: string
          tying_style: string
        }
        Update: {
          advice?: string
          created_at?: string
          image_url?: string
          product_id?: string
          tying_style?: string
        }
        Relationships: []
      }
      gift_cards: {
        Row: {
          amount: number
          balance: number
          code: string
          created_at: string
          currency: string
          delivered_at: string | null
          delivery_date: string | null
          delivery_method: string
          id: string
          message: string | null
          order_id: string | null
          recipient_email: string
          recipient_name: string
          sender_email: string | null
          sender_name: string
          sender_phone: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance: number
          code: string
          created_at?: string
          currency?: string
          delivered_at?: string | null
          delivery_date?: string | null
          delivery_method?: string
          id?: string
          message?: string | null
          order_id?: string | null
          recipient_email: string
          recipient_name: string
          sender_email?: string | null
          sender_name: string
          sender_phone?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          balance?: number
          code?: string
          created_at?: string
          currency?: string
          delivered_at?: string | null
          delivery_date?: string | null
          delivery_method?: string
          id?: string
          message?: string | null
          order_id?: string | null
          recipient_email?: string
          recipient_name?: string
          sender_email?: string | null
          sender_name?: string
          sender_phone?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      giveaway_entries: {
        Row: {
          consent: boolean
          created_at: string
          email: string
          id: string
          name: string
          phone: string
          source: string | null
        }
        ComputedFields: never
        Insert: {
          consent?: boolean
          created_at?: string
          email: string
          id?: string
          name: string
          phone: string
          source?: string | null
        }
        Update: {
          consent?: boolean
          created_at?: string
          email?: string
          id?: string
          name?: string
          phone?: string
          source?: string | null
        }
        Relationships: []
      }
      giving_grants: {
        Row: {
          amount_spent: number
          brides_count: number
          created_at: string
          grant_date: string
          id: string
          note: string | null
          scarves_count: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_spent?: number
          brides_count?: number
          created_at?: string
          grant_date?: string
          id?: string
          note?: string | null
          scarves_count?: number
          updated_at?: string
        }
        Update: {
          amount_spent?: number
          brides_count?: number
          created_at?: string
          grant_date?: string
          id?: string
          note?: string | null
          scarves_count?: number
          updated_at?: string
        }
        Relationships: []
      }
      gratitude_entries: {
        Row: {
          content: string
          created_at: string
          entry_date: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          entry_date?: string
          id?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          entry_date?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      halacha_chat_usage: {
        Row: {
          count: number
          updated_at: string
          usage_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          updated_at?: string
          usage_date?: string
          user_id: string
        }
        Update: {
          count?: number
          updated_at?: string
          usage_date?: string
          user_id?: string
        }
        Relationships: []
      }
      hilula_lightings: {
        Row: {
          count: number
          hilula_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          hilula_id: string
          updated_at?: string
        }
        Update: {
          count?: number
          hilula_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      in_app_notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          is_read: boolean
          title: string
          url: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          title: string
          url?: string | null
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          title?: string
          url?: string | null
          user_id?: string
        }
        Relationships: []
      }
      newsletter_subscribers: {
        Row: {
          club_mailing_consent_at: string | null
          club_mailing_consent_version: string | null
          created_at: string
          email: string
          id: string
          source: string
          unsubscribed_at: string | null
          updated_at: string
          welcome_sent_at: string | null
        }
        ComputedFields: never
        Insert: {
          club_mailing_consent_at?: string | null
          club_mailing_consent_version?: string | null
          created_at?: string
          email: string
          id?: string
          source?: string
          unsubscribed_at?: string | null
          updated_at?: string
          welcome_sent_at?: string | null
        }
        Update: {
          club_mailing_consent_at?: string | null
          club_mailing_consent_version?: string | null
          created_at?: string
          email?: string
          id?: string
          source?: string
          unsubscribed_at?: string | null
          updated_at?: string
          welcome_sent_at?: string | null
        }
        Relationships: []
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          order_id: string
          price: number
          product_id: string | null
          quantity: number
          title: string
          variant_id: string | null
          variant_title: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          order_id: string
          price: number
          product_id?: string | null
          quantity: number
          title: string
          variant_id?: string | null
          variant_title?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          order_id?: string
          price?: number
          product_id?: string | null
          quantity?: number
          title?: string
          variant_id?: string | null
          variant_title?: string | null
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
          affiliate_campaign: string | null
          affiliate_id: string | null
          club_discount_amount: number
          created_at: string
          customer_email: string
          customer_name: string
          customer_phone: string | null
          delivery_preference: string
          discount_amount: number
          discount_code: string | null
          fulfillment_status: Database["public"]["Enums"]["fulfillment_status"]
          gift_card_amount: number
          gift_card_code: string | null
          id: string
          notes: string | null
          order_number: number
          payment_status: Database["public"]["Enums"]["payment_status"]
          request_key: string | null
          shipping: number
          shipping_address: NonNullable<Json>
          stock_released: boolean
          stock_reserved: boolean
          subtotal: number
          total: number
          tranzila_response: Json | null
          tranzila_transaction_id: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          affiliate_campaign?: string | null
          affiliate_id?: string | null
          club_discount_amount?: number
          created_at?: string
          customer_email: string
          customer_name: string
          customer_phone?: string | null
          delivery_preference?: string
          discount_amount?: number
          discount_code?: string | null
          fulfillment_status?: Database["public"]["Enums"]["fulfillment_status"]
          gift_card_amount?: number
          gift_card_code?: string | null
          id?: string
          notes?: string | null
          order_number?: number
          payment_status?: Database["public"]["Enums"]["payment_status"]
          request_key?: string | null
          shipping?: number
          shipping_address: NonNullable<Json>
          stock_released?: boolean
          stock_reserved?: boolean
          subtotal: number
          total: number
          tranzila_response?: Json | null
          tranzila_transaction_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          affiliate_campaign?: string | null
          affiliate_id?: string | null
          club_discount_amount?: number
          created_at?: string
          customer_email?: string
          customer_name?: string
          customer_phone?: string | null
          delivery_preference?: string
          discount_amount?: number
          discount_code?: string | null
          fulfillment_status?: Database["public"]["Enums"]["fulfillment_status"]
          gift_card_amount?: number
          gift_card_code?: string | null
          id?: string
          notes?: string | null
          order_number?: number
          payment_status?: Database["public"]["Enums"]["payment_status"]
          request_key?: string | null
          shipping?: number
          shipping_address?: NonNullable<Json>
          stock_released?: boolean
          stock_reserved?: boolean
          subtotal?: number
          total?: number
          tranzila_response?: Json | null
          tranzila_transaction_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
        ]
      }
      personal_miracles: {
        Row: {
          audio_path: string | null
          created_at: string
          id: string
          location: string | null
          miracle_date: string | null
          scope: Database["public"]["Enums"]["miracle_scope"]
          title: string
          transcript: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          audio_path?: string | null
          created_at?: string
          id?: string
          location?: string | null
          miracle_date?: string | null
          scope?: Database["public"]["Enums"]["miracle_scope"]
          title: string
          transcript?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          audio_path?: string | null
          created_at?: string
          id?: string
          location?: string | null
          miracle_date?: string | null
          scope?: Database["public"]["Enums"]["miracle_scope"]
          title?: string
          transcript?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      personal_reminders: {
        Row: {
          created_at: string
          day_of_month: number | null
          description: string | null
          hebrew_day: number | null
          hebrew_month: number | null
          id: string
          is_active: boolean
          last_sent_date: string | null
          recurrence: string
          remind_date: string | null
          remind_time: string
          title: string
          updated_at: string
          user_id: string
          weekday: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_of_month?: number | null
          description?: string | null
          hebrew_day?: number | null
          hebrew_month?: number | null
          id?: string
          is_active?: boolean
          last_sent_date?: string | null
          recurrence?: string
          remind_date?: string | null
          remind_time: string
          title: string
          updated_at?: string
          user_id: string
          weekday?: number | null
        }
        Update: {
          created_at?: string
          day_of_month?: number | null
          description?: string | null
          hebrew_day?: number | null
          hebrew_month?: number | null
          id?: string
          is_active?: boolean
          last_sent_date?: string | null
          recurrence?: string
          remind_date?: string | null
          remind_time?: string
          title?: string
          updated_at?: string
          user_id?: string
          weekday?: number | null
        }
        Relationships: []
      }
      prayer_acknowledgments: {
        Row: {
          ack_date: string
          created_at: string
          id: string
          prayer_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ack_date?: string
          created_at?: string
          id?: string
          prayer_id: string
          user_id: string
        }
        Update: {
          ack_date?: string
          created_at?: string
          id?: string
          prayer_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prayer_acknowledgments_prayer_id_fkey"
            columns: ["prayer_id"]
            isOneToOne: false
            referencedRelation: "prayer_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      prayer_requests: {
        Row: {
          category: Database["public"]["Enums"]["prayer_category"]
          created_at: string
          expires_at: string
          id: string
          is_active: boolean
          name_for_prayer: string
          note: string | null
          prayer_count: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: Database["public"]["Enums"]["prayer_category"]
          created_at?: string
          expires_at?: string
          id?: string
          is_active?: boolean
          name_for_prayer: string
          note?: string | null
          prayer_count?: number
          user_id: string
        }
        Update: {
          category?: Database["public"]["Enums"]["prayer_category"]
          created_at?: string
          expires_at?: string
          id?: string
          is_active?: boolean
          name_for_prayer?: string
          note?: string | null
          prayer_count?: number
          user_id?: string
        }
        Relationships: []
      }
      product_images: {
        Row: {
          alt_text: string | null
          created_at: string
          id: string
          position: number
          product_id: string
          thumb_url: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          created_at?: string
          id?: string
          position?: number
          product_id: string
          thumb_url?: string | null
          url: string
        }
        Update: {
          alt_text?: string | null
          created_at?: string
          id?: string
          position?: number
          product_id?: string
          thumb_url?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          baseline_stock: number
          created_at: string
          id: string
          options: NonNullable<Json>
          position: number
          price: number
          product_id: string
          stock: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          baseline_stock?: number
          created_at?: string
          id?: string
          options?: NonNullable<Json>
          position?: number
          price?: number
          product_id: string
          stock?: number
          title?: string
          updated_at?: string
        }
        Update: {
          baseline_stock?: number
          created_at?: string
          id?: string
          options?: NonNullable<Json>
          position?: number
          price?: number
          product_id?: string
          stock?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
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
          active: boolean
          created_at: string
          deleted_at: string | null
          description: string | null
          id: string
          price: number
          product_type: string[] | null
          slug: string
          sort_order: number
          tags: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          id?: string
          price?: number
          product_type?: string[] | null
          slug: string
          sort_order?: number
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          id?: string
          price?: number
          product_type?: string[] | null
          slug?: string
          sort_order?: number
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          children_names: string | null
          created_at: string
          first_name: string | null
          gender: string | null
          id: string
          last_name: string | null
          life_stage: string | null
          prayer_names: string | null
          signup_source: string | null
          spouse_name: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          children_names?: string | null
          created_at?: string
          first_name?: string | null
          gender?: string | null
          id?: string
          last_name?: string | null
          life_stage?: string | null
          prayer_names?: string | null
          signup_source?: string | null
          spouse_name?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          children_names?: string | null
          created_at?: string
          first_name?: string | null
          gender?: string | null
          id?: string
          last_name?: string | null
          life_stage?: string | null
          prayer_names?: string | null
          signup_source?: string | null
          spouse_name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      push_send_log: {
        Row: {
          id: string
          reminder_id: string
          sent_at: string
          sent_for_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          reminder_id: string
          sent_at?: string
          sent_for_date: string
          user_id: string
        }
        Update: {
          id?: string
          reminder_id?: string
          sent_at?: string
          sent_for_date?: string
          user_id?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          updated_at: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      pwa_installations: {
        Row: {
          created_at: string
          id: string
          install_id: string
          platform: string | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          install_id: string
          platform?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          install_id?: string
          platform?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      rabbi_subscriptions: {
        Row: {
          channel_key: string
          created_at: string
          id: string
          last_checked_at: string | null
          last_video_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel_key: string
          created_at?: string
          id?: string
          last_checked_at?: string | null
          last_video_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          channel_key?: string
          created_at?: string
          id?: string
          last_checked_at?: string | null
          last_video_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reminders: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_completed: boolean
          remind_at: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_completed?: boolean
          remind_at: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_completed?: boolean
          remind_at?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      shipping_settings: {
        Row: {
          flat_rate: number
          free_shipping_threshold: number | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          flat_rate?: number
          free_shipping_threshold?: number | null
          id?: string
          updated_at?: string
        }
        Update: {
          flat_rate?: number
          free_shipping_threshold?: number | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      tahara_counts: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          start_date: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          start_date: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          start_date?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_journeys: {
        Row: {
          created_at: string
          current_day: number
          id: string
          is_completed: boolean
          journey_key: string
          last_completed_date: string | null
          last_completed_day: number
          started_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_day?: number
          id?: string
          is_completed?: boolean
          journey_key: string
          last_completed_date?: string | null
          last_completed_day?: number
          started_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_day?: number
          id?: string
          is_completed?: boolean
          journey_key?: string
          last_completed_date?: string | null
          last_completed_day?: number
          started_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_streaks: {
        Row: {
          current_streak: number
          last_active_date: string | null
          longest_streak: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          current_streak?: number
          last_active_date?: string | null
          longest_streak?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          current_streak?: number
          last_active_date?: string | null
          longest_streak?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      virtual_tryon_usage: {
        Row: {
          count: number
          id: string
          updated_at: string
          usage_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          id?: string
          updated_at?: string
          usage_date?: string
          user_id: string
        }
        Update: {
          count?: number
          id?: string
          updated_at?: string
          usage_date?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_delete_user: { Args: { _user_id: string }; Returns: undefined }
      admin_list_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          email: string
          first_name: string
          gender: string
          is_admin: boolean
          last_name: string
          last_sign_in_at: string
          user_id: string
        }[]
      }
      affiliate_campaign_stats: {
        Args: { _period?: string }
        Returns: {
          add_to_carts: number
          affiliate_id: string
          campaign: string
          cancelled_orders: number
          commission: number
          pending_orders: number
          purchases: number
          revenue: number
          unique_visitors: number
          visits: number
        }[]
      }
      affiliate_period_end: { Args: { _period: string }; Returns: string }
      affiliate_period_start: { Args: { _period: string }; Returns: string }
      affiliate_stats: {
        Args: { _period?: string }
        Returns: {
          add_to_carts: number
          affiliate_id: string
          cancelled_orders: number
          commission: number
          pending_orders: number
          purchases: number
          revenue: number
          unique_visitors: number
          visits: number
        }[]
      }
      am_i_club_member: { Args: Record<PropertyKey, never>; Returns: boolean }
      check_club_discount_request_limit: {
        Args: { _bucket: string }
        Returns: boolean
      }
      current_verified_email: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      ensure_my_club_coupon: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      first_purchase_club_eligible: {
        Args: { _email: string }
        Returns: boolean
      }
      get_bestseller_variants: {
        Args: { _limit?: number }
        Returns: {
          product_id: string
          sold: number
          variant_id: string
        }[]
      }
      get_bestsellers: {
        Args: { _limit?: number }
        Returns: {
          product_id: string
          sold: number
        }[]
      }
      get_club_member_checkout_details: {
        Args: { _email: string }
        Returns: {
          customer_name: string
          customer_phone: string
          shipping_address: Json
        }[]
      }
      get_user_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          total_users: number
          users_last_30_days: number
          users_last_7_days: number
        }[]
      }
      giving_brides_total: { Args: Record<PropertyKey, never>; Returns: number }
      giving_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          amount_raised: number
          amount_spent: number
          brides_count: number
          grants_count: number
          paid_orders: number
          scarves_granted: number
          scarves_sold: number
        }[]
      }
      has_mailbox_code_proof: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_club_member: { Args: { _email: string }; Returns: boolean }
      join_club: {
        Args: { _email: string; _source?: string }
        Returns: boolean
      }
      join_club_by_email: {
        Args: { _email: string; _mailing_consent: boolean }
        Returns: Json
      }
      light_hilula_candle: { Args: { _hilula_id: string }; Returns: number }
      live_prayer_count: { Args: { window_minutes?: number }; Returns: number }
      redeem_gift_card: {
        Args: { _amount: number; _code: string }
        Returns: boolean
      }
      register_verified_club: {
        Args: { _mailing_consent?: boolean }
        Returns: Json
      }
      reserve_order_stock: { Args: { _order_id: string }; Returns: boolean }
      reset_affiliate_stats: {
        Args: { _affiliate_id: string }
        Returns: string
      }
      restore_gift_card: {
        Args: { _amount: number; _code: string }
        Returns: undefined
      }
      touch_streak: {
        Args: Record<PropertyKey, never>
        Returns: {
          current_streak: number
          last_active_date: string
          longest_streak: number
        }[]
      }
      track_affiliate_event: {
        Args: {
          _campaign?: string
          _event: string
          _slug: string
          _visitor: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
      fulfillment_status: "unfulfilled" | "shipped" | "delivered" | "cancelled"
      miracle_scope: "private" | "family" | "public"
      payment_status: "pending" | "paid" | "failed" | "refunded"
      prayer_category:
        | "refuah"
        | "shidduch"
        | "parnasa"
        | "zera"
        | "shalom_bayit"
        | "aliyat_neshama"
        | "other"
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
      app_role: ["admin", "user"],
      fulfillment_status: ["unfulfilled", "shipped", "delivered", "cancelled"],
      miracle_scope: ["private", "family", "public"],
      payment_status: ["pending", "paid", "failed", "refunded"],
      prayer_category: [
        "refuah",
        "shidduch",
        "parnasa",
        "zera",
        "shalom_bayit",
        "aliyat_neshama",
        "other",
      ],
    },
  },
} as const
