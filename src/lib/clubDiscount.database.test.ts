import { afterAll, describe, expect, it } from "vitest";
import postgres from "postgres";

const databaseUrl = process.env["SUPABASE_DB_URL"];
const sql = databaseUrl ? postgres(databaseUrl, { max: 2, prepare: false, ssl: "require" }) : null;
const rollback = new Error("ROLL_BACK_CLUB_TEST");

afterAll(async () => { if (sql) await sql.end(); });

describe.skipIf(!sql)("live first-purchase club rules (rolled-back fixtures)", () => {
  it("recognizes email only, grants 10%, blocks reuse and releases cancelled orders", async (context) => {
    if (!sql) throw new Error("Database unavailable");
    const [permissions] = await sql`select has_table_privilege(current_user, 'public.orders', 'INSERT') and has_column_privilege(current_user, 'public.orders', 'club_discount_amount', 'SELECT') and has_table_privilege(current_user, 'public.orders', 'UPDATE') as can_test_orders`;
    if (permissions?.["can_test_orders"] !== true) {
      context.skip(); // Sandbox deliberately cannot create orders outside the order server.
      return;
    }
    await expect(sql.begin(async (tx) => {
      const email = `club-first-${crypto.randomUUID()}@example.invalid`;
      await tx`select set_config('request.jwt.claims', '{"role":"service_role"}', true)`;
      await tx`insert into public.newsletter_subscribers(email, source) values (${email}, 'test-rollback')`;
      const [order] = await tx`insert into public.orders(customer_name, shipping_address, customer_email, subtotal, total, discount_amount, club_discount_amount) values ('Rollback test', '{}', ${email}, 100, 90, 10, 10) returning id, club_discount_amount`;
      expect(Number(order?.["club_discount_amount"])).toBe(10);
      const id = order?.["id"];
      if (typeof id !== "string") throw new Error("Missing test order");
      await expect(tx.savepoint(async (sp) => {
        await sp`insert into public.orders(customer_name, shipping_address, customer_email, subtotal, total, club_discount_amount) values ('Rollback test', '{}', ${email}, 100, 90, 10)`;
      })).rejects.toThrow("CLUB_FIRST_PURCHASE_ONLY");

      await tx`update public.orders set payment_status = 'paid' where id = ${id}`;
      await expect(tx.savepoint(async (sp) => {
        await sp`insert into public.orders(customer_name, shipping_address, customer_email, subtotal, total, club_discount_amount) values ('Rollback test', '{}', ${email.toUpperCase()}, 100, 90, 10)`;
      })).rejects.toThrow("CLUB_FIRST_PURCHASE_ONLY");
      await tx`update public.orders set fulfillment_status = 'cancelled' where id = ${id}`;
      const [replacement] = await tx`insert into public.orders(customer_name, shipping_address, customer_email, subtotal, total, club_discount_amount) values ('Rollback test', '{}', ${email}, 100, 90, 10) returning id`;
      expect(typeof replacement?.["id"]).toBe("string");
      await tx`update public.newsletter_subscribers set unsubscribed_at = now() where email = ${email}`;
      await expect(tx.savepoint(async (sp) => {
        await sp`insert into public.orders(customer_name, shipping_address, customer_email, subtotal, total, club_discount_amount) values ('Rollback test', '{}', ${email}, 100, 90, 10)`;
      })).rejects.toThrow("CLUB_FIRST_PURCHASE_ONLY");
      throw rollback;
    })).rejects.toBe(rollback);
  });

  it("does not expose eligibility RPCs to anonymous callers or unlock personal details", async () => {
    if (!sql) throw new Error("Database unavailable");
    const [grants] = await sql`select has_function_privilege('anon', 'public.first_purchase_club_eligible(text)', 'execute') as anonymous, has_function_privilege('authenticated', 'public.first_purchase_club_eligible(text)', 'execute') as authenticated, has_function_privilege('service_role', 'public.first_purchase_club_eligible(text)', 'execute') as service`;
    expect(grants?.["anonymous"]).toBe(false);
    expect(grants?.["authenticated"]).toBe(false);
    expect(grants?.["service"]).toBe(true);
    await expect(sql`select * from public.get_club_member_checkout_details('some-member@example.invalid')`).rejects.toThrow("permission denied");
  });
});