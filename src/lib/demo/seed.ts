/**
 * Demo data — every person and number here is fictional (DEMO).
 * The seed runs the app's REAL database functions as each demo user, so the
 * demo shows exactly the behaviour of production (inventory, reports,
 * reconciliation…), then shifts some timestamps into the past.
 */
import type { DemoDb } from "./postgrest";

export const DEMO_USERS = {
  admin: { email: "demo.admin@example.com", name: "Demo Admin", role: "admin" },
  leader: { email: "demo.leader@example.com", name: "Jane Doe", role: "leader" },
  student1: { email: "demo.student1@example.com", name: "Student One", role: "student" },
  student2: { email: "demo.student2@example.com", name: "Student Two", role: "student" },
  student3: { email: "demo.student3@example.com", name: "Student Three", role: "student" },
  student4: { email: "demo.student4@example.com", name: "Student Four", role: "student" },
} as const;

export type DemoKey = keyof typeof DEMO_USERS;

const PLACES = {
  riverside: { lat: 39.8966, lng: -89.4823, accuracy: 14, city: "Springfield", neighborhood: "Riverside", status: "ok" },
  achrafieh: { lat: 39.8886, lng: -89.5195, accuracy: 18, city: "Springfield", neighborhood: "Hillcrest", status: "ok" },
  gemmayze: { lat: 39.8957, lng: -89.5147, accuracy: 11, city: "Springfield", neighborhood: "Old Town", status: "ok" },
  jounieh: { lat: 39.9808, lng: -89.6178, accuracy: 25, city: "Lakeside", neighborhood: "Harbor", status: "ok" },
};

export async function seedDemo(db: DemoDb): Promise<Record<DemoKey, string>> {
  const ids = {} as Record<DemoKey, string>;
  for (const [key, u] of Object.entries(DEMO_USERS) as [DemoKey, (typeof DEMO_USERS)[DemoKey]][]) {
    const r = await db.query<{ id: string }>(
      `insert into auth.users (email, raw_user_meta_data, raw_app_meta_data) values ($1, $2, $3) returning id`,
      [u.email, JSON.stringify({ full_name: u.name }), JSON.stringify({ provisioned: "true", role: u.role })],
    );
    ids[key] = r.rows[0].id;
  }
  await db.query(`update profiles set privacy_accepted_at = now(), phone = '+1 555 000 0000'`);

  async function as<T = unknown>(key: DemoKey, fn: string, args: Record<string, unknown> = {}): Promise<T> {
    const names = Object.keys(args);
    return db.transaction(async (tx) => {
      await tx.exec("set local role authenticated");
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [ids[key]]);
      const r = await tx.query<{ v: T }>(
        `select to_jsonb(public.${fn}(${names.map((n, i) => `${n} => $${i + 1}`).join(", ")})) as v`,
        names.map((n) => (args[n] !== null && typeof args[n] === "object" ? JSON.stringify(args[n]) : args[n])),
      );
      return r.rows[0].v;
    });
  }

  // Organisation, team, territories
  await db.query(`update app_settings set privacy_contact = 'privacy@demo.example', campaign_start_date = app_today() - 21`);
  const team = await as<{ id: string }>("admin", "upsert_team", { p_id: null, p_name: "Springfield Team", p_leader: ids.leader, p_active: true, p_notes: "DEMO" });
  for (const k of ["student1", "student2", "student3", "student4"] as DemoKey[]) await as("admin", "admin_assign_team", { p_user: ids[k], p_team: team.id });
  await db.query(`insert into territories (territory_name, city, area, territory_type, latitude, longitude, notes) values
    ('Riverside', 'Springfield', 'Midtown', 'Residential', 39.8966, -89.4823, 'DEMO'),
    ('Hillcrest', 'Springfield', 'Hillcrest', 'Residential', 39.8886, -89.5195, 'DEMO'),
    ('University campus', 'Springfield', 'Midtown', 'Institution', 39.9006, -89.4800, 'DEMO'),
    ('Lakeside market', 'Lakeside', 'Harbor', 'Business', 39.9808, -89.6178, 'DEMO')`);

  // Warehouse stock and assignments
  const books = (await db.query<{ id: string; code: string }>(`select id, code from books where code in ('FTH','HYP','NML','EGS','HVS','SWH','PATS','GDA')`)).rows;
  const B = Object.fromEntries(books.map((b) => [b.code, b.id])) as Record<string, string>;
  for (const id of Object.values(B)) await as("admin", "warehouse_adjust", { p_book: id, p_delta: 60, p_notes: "DEMO stock received" });
  const kit = [{ book_id: B.FTH, quantity: 8 }, { book_id: B.HYP, quantity: 8 }, { book_id: B.NML, quantity: 5 }, { book_id: B.HVS, quantity: 5 }, { book_id: B.SWH, quantity: 4 }];
  for (const k of ["student1", "student2", "student3", "student4"] as DemoKey[]) await as("leader", "assign_inventory", { p_student: ids[k], p_items: kit, p_notes: "DEMO weekly kit" });

  // ── The past week: students worked and sold; the leader closed and approved every day
  const week = [
    [6, "student1", PLACES.riverside, [[B.FTH, 1, 5, 10, "cash"], [B.NML, 1, 0, 10, "cash"]]],
    [6, "student3", PLACES.jounieh, [[B.HYP, 1, 0, 10, "wallet"]]],
    [5, "student2", PLACES.gemmayze, [[B.FTH, 2, 10, 20, "cash"], [B.HVS, 1, 0, 10, "cash"]]],
    [5, "student4", PLACES.achrafieh, [[B.SWH, 1, 0, 10, "cash"], [B.HYP, 1, 0, 10, "cash"]]],
    [5, "student3", PLACES.riverside, [[B.NML, 1, 5, 10, "cash"]]],
    [4, "student1", PLACES.achrafieh, [[B.HYP, 2, 0, 20, "wallet"], [B.FTH, 1, 5, 10, "cash"], [B.HVS, 1, 0, 10, "cash"]]],
    [4, "student3", PLACES.riverside, [[B.HVS, 2, 10, 20, "cash"], [B.FTH, 1, 0, 10, "cash"]]],
    [4, "student4", PLACES.gemmayze, [[B.NML, 1, 0, 10, "cash"]]],
    [3, "student2", PLACES.jounieh, [[B.NML, 1, 0, 10, "cash"], [B.SWH, 1, 0, 10, "wallet"]]],
    [3, "student4", PLACES.riverside, [[B.FTH, 1, 0, 10, "cash"]]],
    [2, "student1", PLACES.gemmayze, [[B.FTH, 2, 0, 20, "cash"], [B.SWH, 1, 5, 10, "wallet"]]],
    [2, "student4", PLACES.riverside, [[B.HYP, 1, 0, 10, "cash"], [B.HVS, 1, 0, 10, "cash"]]],
    [2, "student3", PLACES.achrafieh, [[B.HYP, 2, 0, 20, "cash"], [B.FTH, 1, 0, 10, "cash"], [B.NML, 1, 0, 10, "wallet"]]],
    [2, "student2", PLACES.achrafieh, [[B.HYP, 1, 0, 10, "cash"]]],
    [1, "student1", PLACES.achrafieh, [[B.FTH, 2, 20, 20, "cash"], [B.HYP, 1, 0, 10, "wallet"], [B.NML, 1, 5, 10, "cash"]]],
    [1, "student2", PLACES.gemmayze, [[B.HYP, 2, 0, 20, "cash"], [B.SWH, 1, 10, 10, "wallet"]]],
  ] as [number, DemoKey, typeof PLACES.riverside, [string, number, number, number, string][]][];
  for (const [off, k, place, sales] of week) {
    const s = await as<{ id: string }>(k, "start_work", { p_loc: place });
    for (const [book, qty, donation, paid, method] of sales) {
      await as(k, "create_transaction", { p: {
        items: [{ book_id: book, quantity: qty }], donation: donation ? { amount: donation } : undefined,
        payments: [{ amount: paid + donation, method }], city: place.city, neighborhood: place.neighborhood, location: place,
      } });
    }
    await as(k, "add_presentations", { p_delta: 14 });
    await as(k, "stop_work", { p_loc: place });
    await db.query(`
      update work_sessions set work_date = app_today() - $2::int, started_at = now() - make_interval(days => $2::int, hours => 5),
             ended_at = now() - make_interval(days => $2::int, hours => 1), duration_minutes = 240 where id = $1;
      `, [s.id, off]);
    await db.query(`update work_session_events set occurred_at = occurred_at - make_interval(days => $2::int, hours => 3) where session_id = $1`, [s.id, off]);
    await db.query(`update transactions set work_date = app_today() - $2::int, transaction_datetime = transaction_datetime - make_interval(days => $2::int, hours => 3) where session_id = $1`, [s.id, off]);
    await db.query(`update inventory_movements set created_at = created_at - make_interval(days => $2::int, hours => 3)
                     where movement_type = 'SALE' and related_transaction_id in (select id from transactions where session_id = $1)`, [s.id, off]);
  }
  for (const [off, k] of week) {
    const day = daysAgo(off);
    const d = await as<{ finance: { expected: number }; payments: { cash: number; wallet: number } }>("leader", "day_summary", { p_student: ids[k], p_date: day });
    const r = await as<{ id: string }>("leader", "close_day", {
      p_student: ids[k], p_date: day, p_cash: d.payments.cash, p_wallet: d.payments.wallet, p_other: 0, p_books_counted: null, p_notes: null, p_override: false,
    });
    await as("leader", "approve_day", { p_id: r.id, p_notes: null });
  }

  // ── Today: Student One is working in Riverside, Student Two is on a break, Student Three already finished, Student Four hasn't started
  const student1 = await as<{ id: string }>("student1", "start_work", { p_loc: PLACES.riverside });
  await as("student1", "create_transaction", { p: {
    items: [{ book_id: B.FTH, quantity: 1 }, { book_id: B.NML, quantity: 1 }], donation: { amount: 10 },
    payments: [{ amount: 30, method: "cash" }], city: "Springfield", neighborhood: "Riverside", location: PLACES.riverside,
    customer: { name: "Jane Doe (DEMO)", phone: "+1 555 000 0001", consent: true, notes: "Wants the large-print edition" },
  } });
  await as("student1", "create_transaction", { p: {
    items: [{ book_id: B.HVS, quantity: 1 }], payments: [{ amount: 5, method: "wallet", reference: "W-2231" }],
    city: "Springfield", neighborhood: "Riverside", location: PLACES.riverside,
  } });
  await as("student1", "add_presentations", { p_delta: 9 });
  await db.query(`update work_sessions set started_at = now() - interval '2 hours 10 minutes' where id = $1`, [student1.id]);
  await db.query(`update work_session_events set occurred_at = now() - interval '2 hours 10 minutes' where session_id = $1 and event_type = 'start'`, [student1.id]);
  await db.query(`insert into work_session_events (session_id, user_id, event_type, occurred_at, latitude, longitude, accuracy_m, city, neighborhood, location_status)
                  select $1, $2, 'ping', now() - (g * interval '10 minutes'), 39.8966 + g * 0.0004, -89.4823 + g * 0.0003, 15, 'Springfield', 'Riverside', 'ok'
                  from generate_series(1, 6) g`, [student1.id, ids.student1]);

  const student2 = await as<{ id: string }>("student2", "start_work", { p_loc: PLACES.gemmayze });
  await as("student2", "create_transaction", { p: {
    items: [{ book_id: B.HYP, quantity: 2 }], payments: [{ amount: 15, method: "cash" }],
    city: "Springfield", neighborhood: "Old Town", location: PLACES.gemmayze,
  } });
  await as("student2", "pause_work", { p_loc: PLACES.gemmayze });
  await db.query(`update work_sessions set started_at = now() - interval '1 hour 35 minutes', paused_at = now() - interval '12 minutes' where id = $1`, [student2.id]);

  await as("student3", "start_work", { p_loc: PLACES.jounieh });
  await as("student3", "create_transaction", { p: {
    items: [{ book_id: B.SWH, quantity: 1 }], donation: { amount: 5 }, payments: [{ amount: 15, method: "cash" }],
    city: "Lakeside", neighborhood: "Harbor", location: PLACES.jounieh,
  } });
  await as("student3", "stop_work", { p_loc: PLACES.jounieh });

  return ids;
}

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "UTC", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}
