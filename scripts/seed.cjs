/* Seed script: creates demo farmer + realistic data so the app feels alive. */
require("dotenv").config();
const { Pool } = require("pg");
const bcrypt = require("bcryptjs");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const DEMO_MOBILE = "01700000000";
const DEMO_EMAIL = "demo@carpcare.bd";
const DEMO_PASS = "demo1234";

async function q(sql, params) {
  const r = await pool.query(sql, params);
  return r.rows;
}

async function main() {
  console.log("Seeding CarpCare BD demo data...");

  // ---- 1. Demo user ----
  let user = (
    await q(`SELECT id FROM users WHERE mobile=$1 OR email=$2 LIMIT 1`, [
      DEMO_MOBILE,
      DEMO_EMAIL,
    ])
  )[0];

  if (!user) {
    const hash = await bcrypt.hash(DEMO_PASS, 10);
    user = (
      await q(
        `INSERT INTO users (email, mobile, password_hash, language, research_consent)
         VALUES ($1,$2,$3,'bn',true) RETURNING id`,
        [DEMO_EMAIL, DEMO_MOBILE, hash]
      )
    )[0];
    console.log("  created demo user", user.id);
  }

  // ---- 2. Farmer profile ----
  let profile = (
    await q(`SELECT id FROM farmer_profiles WHERE user_id=$1 LIMIT 1`, [user.id])
  )[0];
  if (!profile) {
    const total = Number(
      (await q(`SELECT COUNT(*)::int AS c FROM farmer_profiles`))[0].c
    );
    profile = (
      await q(
        `INSERT INTO farmer_profiles
          (user_id, farmer_id, name, mobile, email, age, gender, district, upazila,
           union_name, village, ownership, lease_cost, lease_cost_per_bigha,
           lease_duration, profile_complete)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,true)
         RETURNING id`,
        [
          user.id,
          `CCBD-${String(total + 1).padStart(6, "0")}`,
          "আব্দুল করিম",
          DEMO_MOBILE,
          DEMO_EMAIL,
          45,
          "পুরুষ",
          "সাতক্ষীরা",
          "দেবহাটা",
          "বড়া",
          "প্রতাপনগর",
          "নিজস্ব পুকুর",
          null,
          null,
          null,
        ]
      )
    )[0];
    console.log("  created farmer profile", profile.id);
  }

  // ---- 3. Default species (global) ----
  const DEFAULT_SPECIES = [
    ["Rui", "রুই"],
    ["Catla", "কাতলা"],
    ["Mrigal", "মৃগেল"],
    ["Grass Carp", "গ্রাস কার্প"],
    ["Silver Carp", "সিলভার কার্প"],
    ["Common Carp", "কমন কার্প"],
    ["Kalibaus", "কালিবাউস"],
    ["Tilapia", "তেলাপিয়া"],
  ];
  for (const [name, nameBn] of DEFAULT_SPECIES) {
    const exists = (
      await q(`SELECT id FROM fish_species WHERE name=$1 AND is_default=true`, [name])
    )[0];
    if (!exists) {
      await q(
        `INSERT INTO fish_species (user_id, name, name_bn, is_default) VALUES (NULL,$1,$2,true)`,
        [name, nameBn]
      );
    }
  }
  const speciesRows = await q(
    `SELECT id, name FROM fish_species WHERE is_default=true`
  );
  const sp = Object.fromEntries(speciesRows.map((s) => [s.name, s.id]));
  console.log("  species ready:", speciesRows.length);

  // ---- 4. Farm ----
  let farm = (
    await q(`SELECT id FROM farms WHERE user_id=$1 LIMIT 1`, [user.id])
  )[0];
  if (!farm) {
    farm = (
      await q(
        `INSERT INTO farms (user_id, name, district, upazila, union_name, village, ownership, total_area, pond_count)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
        [
          user.id,
          "করিম ফিশ ফার্ম",
          "সাতক্ষীরা",
          "দেবহাটা",
          "বড়া",
          "প্রতাপনগর",
          "নিজস্ব পুকুর",
          "4.50",
          3,
        ]
      )
    )[0];
    console.log("  created farm", farm.id);
  }

  // ---- 5. Ponds ----
  const existingPonds = await q(`SELECT id, pond_id FROM ponds WHERE farm_id=$1`, [
    farm.id,
  ]);
  let ponds = existingPonds;

  if (existingPonds.length === 0) {
    const pondDefs = [
      {
        pondId: "P-01",
        name: "পুকুর ০১ (বড়)",
        area: "2.00",
        depth: "6.50",
        type: "স্টকিং পুকুর",
        water: "গভীর নলকূপ",
        status: "growing",
        start: 120,
        species: ["Rui", "Catla", "Mrigal", "Silver Carp"],
      },
      {
        pondId: "P-02",
        name: "পুকুর ০২ (মাঝারি)",
        area: "1.50",
        depth: "5.00",
        type: "রিয়ারিং পুকুর",
        water: "বৃষ্টির পানি",
        status: "growing",
        start: 90,
        species: ["Rui", "Catla", "Tilapia"],
      },
      {
        pondId: "P-03",
        name: "পুকুর ০৩ (নার্সারি)",
        area: "1.00",
        depth: "4.00",
        type: "নার্সারি পুকুর",
        water: "অগভীর নলকূপ",
        status: "stocked",
        start: 40,
        species: ["Mrigal", "Common Carp", "Grass Carp"],
      },
    ];

    for (const d of pondDefs) {
      const p = (
        await q(
          `INSERT INTO ponds (farm_id, user_id, pond_id, name, area_bigha, pond_type,
             water_source, depth_ft, culture_status, culture_start_date)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9, NOW() - ($10 || ' days')::interval)
           RETURNING id`,
          [
            farm.id,
            user.id,
            d.pondId,
            d.name,
            d.area,
            d.type,
            d.water,
            d.depth,
            d.status,
            String(d.start),
          ]
        )
      )[0];
      for (const s of d.species) {
        await q(
          `INSERT INTO pond_species (pond_id, species_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`,
          [p.id, sp[s]]
        );
      }
      ponds.push(p);
      console.log("  created pond", d.pondId);
    }
  }

  const allPondSpecies = await q(
    `SELECT ps.pond_id, fs.id AS species_id, fs.name, fs.name_bn
     FROM pond_species ps JOIN fish_species fs ON fs.id = ps.species_id`
  );

  // ---- 6. Stocking records ----
  const stockingCount = (
    await q(`SELECT COUNT(*)::int AS c FROM stocking_records WHERE user_id=$1`, [
      user.id,
    ])
  )[0].c;

  if (stockingCount === 0) {
    const sources = ["হ্যাচারি", "নার্সারি", "স্থানীয় মাছের বাজার"];
    const sizes = ["৪ ইঞ্চি", "৫ ইঞ্চি", "৩ ইঞ্চি"];
    let i = 0;
    for (const ps of allPondSpecies) {
      const count = 300 + ((i * 137) % 500);
      const price = (5 + (i % 12)).toFixed(2);
      const total = (count * Number(price)).toFixed(2);
      await q(
        `INSERT INTO stocking_records
          (pond_id, user_id, species_id, fingerling_count, stocking_density,
           fingerling_size, average_weight_g, stocking_date, source,
           price_per_fingerling, total_cost, notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7, NOW() - ($8 || ' days')::interval, $9,$10,$11,$12)`,
        [
          ps.pond_id,
          user.id,
          ps.species_id,
          count,
          (count / 2).toFixed(2),
          sizes[i % sizes.length],
          (12 + (i % 20)).toFixed(2),
          String(100 - i * 7),
          sources[i % sources.length],
          price,
          total,
          "সুস্থ সবল পোনা, ভালো হ্যাচারি থেকে সংগ্রহ",
        ]
      );
      i++;
    }
    console.log("  created stocking records:", i);
  }

  // ---- 7. Water quality records (last 14 days per pond) ----
  const wCount = (
    await q(`SELECT COUNT(*)::int AS c FROM water_quality_records WHERE user_id=$1`, [
      user.id,
    ])
  )[0].c;

  if (wCount === 0) {
    const colors = ["স্বাভাবিক সবুজ", "হালকা সবুজ", "গাঢ় সবুজ", "পরিষ্কার"];
    const smells = ["কোনো গন্ধ নেই", "হালকা গন্ধ", "বাজে গন্ধ", "পচা গন্ধ"];
    const feeding = ["স্বাভাবিক", "কম খাচ্ছে", "একদম খাচ্ছে না", "স্বাভাবিক"];
    const behavior = ["স্বাভাবিক", "পানির উপরে ভাসছে", "অস্থির", "স্বাভাবিক"];
    const conditions = ["ভালো", "মাঝারি", "খারাপ", "ভালো"];
    let n = 0;
    for (const p of ponds) {
      for (let d = 13; d >= 0; d--) {
        const wave = Math.sin((13 - d) / 2.2);
        const badDay = d === 4 || d === 3; // a problem day
        const ph = (7.4 + wave * 0.45 - (badDay ? 0.9 : 0)).toFixed(2);
        const dox = (badDay ? 3.2 : 5.8 + wave * 0.9).toFixed(2);
        const temp = (28.5 + wave * 1.8).toFixed(2);
        const nh3 = (badDay ? 0.18 : 0.02 + Math.abs(wave) * 0.015).toFixed(3);
        const no2 = (badDay ? 0.12 : 0.01).toFixed(3);
        const transp = (badDay ? 15 : 32 + wave * 5).toFixed(2);
        const alk = (110 + wave * 18).toFixed(2);
        const ci = badDay ? 2 : (13 - d) % 2;
        await q(
          `INSERT INTO water_quality_records
            (pond_id, user_id, recorded_at, temperature_c, ph, dissolved_oxygen,
             ammonia_mg_l, nitrite_mg_l, transparency_cm, alkalinity_mg_l,
             water_color, water_smell, fish_feeding, fish_behavior,
             overall_condition, notes, source)
           VALUES ($1,$2, NOW() - ($3 || ' days')::interval, $4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,'manual')`,
          [
            p.id,
            user.id,
            String(d),
            temp,
            ph,
            dox,
            nh3,
            no2,
            transp,
            alk,
            colors[ci],
            smells[badDay ? 3 : ci],
            feeding[badDay ? 2 : ci],
            behavior[badDay ? 1 : ci],
            conditions[badDay ? 2 : ci],
            badDay
              ? "মাছ উপরে ভাসছে, গন্ধ হচ্ছে — পানি পরিবর্তন করেছি"
              : "অবস্থা স্বাভাবিক",
          ]
        );
        n++;
      }
    }
    console.log("  created water quality records:", n);
  }

  // ---- 8. Disease + treatment records ----
  const dCount = (
    await q(`SELECT COUNT(*)::int AS c FROM disease_records WHERE user_id=$1`, [
      user.id,
    ])
  )[0].c;

  if (dCount === 0) {
    const diseaseDefs = [
      {
        pond: 0,
        name: "এপিজুটিক আলসারেটিভ সিন্ড্রোম (EUS)",
        symptoms: ["ঘা / আলসার", "লাল দাগ", "হঠাৎ মৃত্যু"],
        mort: 42,
        sev: "অতি জরুরি",
        days: 20,
        notes: "শীতের শুরুতে লক্ষণ দেখা দিয়েছে। আক্রান্ত মাছ আলাদা করা হয়েছে।",
      },
      {
        pond: 1,
        name: "পানির গুণমানজনিত সমস্যা",
        symptoms: ["মাছ পানির উপরে ভেসে থাকা", "খাদ্য গ্রহণ কমে যাওয়া"],
        mort: 12,
        sev: "জরুরি",
        days: 5,
        notes: "অক্সিজেন কম ছিল। এরেটর চালিয়ে ও পানি পরিবর্তন করে সমাধান হয়েছে।",
      },
    ];
    for (const dd of diseaseDefs) {
      const dr = (
        await q(
          `INSERT INTO disease_records
            (pond_id, user_id, symptoms, possible_disease, severity, mortality_count, notes, recorded_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7, NOW() - ($8 || ' days')::interval)
           RETURNING id`,
          [
            ponds[dd.pond].id,
            user.id,
            JSON.stringify(dd.symptoms),
            dd.name,
            dd.sev,
            dd.mort,
            dd.notes,
            String(dd.days),
          ]
        )
      )[0];

      await q(
        `INSERT INTO treatment_records
          (pond_id, user_id, disease_record_id, date, problem, product, quantity, unit,
           cost, application_method, result, notes)
         VALUES ($1,$2,$3, NOW() - ($4 || ' days')::interval,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [
          ponds[dd.pond].id,
          user.id,
          dr.id,
          String(dd.days - 1),
          dd.name,
          "চুন (CaCO3) + CIFAX",
          "8.00",
          "কেজি",
          "2400.00",
          "পানিতে মিশিয়ে পুরো পুকুরে ছিটানো হয়েছে",
          "ভালো ফল পাওয়া গেছে, মৃত্যুহার কমেছে",
          "৫ দিন পর আবার প্রয়োগ করা হয়েছে",
        ]
      );
    }
    console.log("  created disease + treatment records");
  }

  // ---- 9. Economic records ----
  const eCount = (
    await q(`SELECT COUNT(*)::int AS c FROM economic_records WHERE user_id=$1`, [
      user.id,
    ])
  )[0].c;

  if (eCount === 0) {
    const econDefs = [
      { pond: 0, fingerling: 12000, feed: 38000, treatment: 6000, lime: 3500, labour: 9000, lease: 0, other: 2500, sale: 142000, price: 220, kg: 645, exp: 165000, mort: 48, reduced: true },
      { pond: 1, fingerling: 8000, feed: 24000, treatment: 2400, lime: 2000, labour: 6000, lease: 0, other: 1500, sale: 96000, price: 210, kg: 457, exp: 105000, mort: 14, reduced: false },
    ];
    for (const e of econDefs) {
      await q(
        `INSERT INTO economic_records
          (pond_id, user_id, fingerling_cost, feed_cost, treatment_cost,
           lime_chemical_cost, labour_cost, lease_cost, other_cost,
           total_sale_value, expected_sale_value, average_price_per_kg,
           total_production_kg, mortality_kg, reduced_growth, abandoned_farming, notes, recorded_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,false,$16, NOW() - ($17 || ' days')::interval)`,
        [
          ponds[e.pond].id,
          user.id,
          String(e.fingerling),
          String(e.feed),
          String(e.treatment),
          String(e.lime),
          String(e.labour),
          String(e.lease),
          String(e.other),
          String(e.sale),
          String(e.exp),
          String(e.price),
          String(e.kg),
          String(e.mort),
          e.reduced,
          "রোগের কারণে চিকিৎসা খরচ বেশি হয়েছে এবং উৎপাদন কিছুটা কমেছে।",
          String(e.pond === 0 ? 25 : 15),
        ]
      );
    }
    console.log("  created economic records");
  }

  // ---- 10. Biosecurity checklist ----
  const bCount = (
    await q(`SELECT COUNT(*)::int AS c FROM biosecurity_checklists WHERE user_id=$1`, [
      user.id,
    ])
  )[0].c;

  if (bCount === 0) {
    for (const p of ponds) {
      await q(
        `INSERT INTO biosecurity_checklists
          (pond_id, user_id, checklist_date, new_fish_quarantined, sick_fish_isolated,
           equipment_disinfected, external_water_risk, dead_fish_disposed,
           visitor_control, fingerling_source_verified, notes)
         VALUES ($1,$2, NOW() - interval '2 days', $3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          p.id,
          user.id,
          "done",
          "done",
          "done",
          "not_done",
          "done",
          "not_done",
          "done",
          "নতুন পোনা কোয়ারেন্টাইন করতে হবে এবং দর্শনার্থী নিয়ন্ত্রণ জরুরি।",
        ]
      );
    }
    console.log("  created biosecurity checklists");
  }

  console.log("\n✅ Demo seed complete!");
  console.log("   Login with mobile: " + DEMO_MOBILE);
  console.log("   Password: " + DEMO_PASS);
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
