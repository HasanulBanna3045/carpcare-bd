import {
  pgTable,
  text,
  varchar,
  integer,
  numeric,
  boolean,
  timestamp,
  uuid,
  jsonb,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// Helper for primary id + timestamps
const id = uuid("id").primaryKey().defaultRandom();
const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

// ============== AUTH / FARMER ==============
export const users = pgTable("users", {
  id,
  email: varchar("email", { length: 255 }).unique(),
  mobile: varchar("mobile", { length: 20 }).unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  language: varchar("language", { length: 10 }).default("bn"),
  researchConsent: boolean("research_consent").default(false),
  ...timestamps,
});

export const farmerProfiles = pgTable("farmer_profiles", {
  id,
  userId: uuid("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  farmerId: varchar("farmer_id", { length: 50 }).unique().notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  mobile: varchar("mobile", { length: 20 }).notNull(),
  email: varchar("email", { length: 255 }),
  age: integer("age"),
  gender: varchar("gender", { length: 20 }),
  district: varchar("district", { length: 100 }),
  upazila: varchar("upazila", { length: 100 }),
  union: varchar("union_name", { length: 100 }),
  village: varchar("village", { length: 200 }),
  ownership: varchar("ownership", { length: 50 }),
  leaseCost: numeric("lease_cost", { precision: 12, scale: 2 }),
  leaseCostPerBigha: numeric("lease_cost_per_bigha", { precision: 12, scale: 2 }),
  leaseDuration: varchar("lease_duration", { length: 50 }),
  profileComplete: boolean("profile_complete").default(false),
  ...timestamps,
});

// ============== FARM & POND ==============
export const farms = pgTable("farms", {
  id,
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  district: varchar("district", { length: 100 }),
  upazila: varchar("upazila", { length: 100 }),
  union: varchar("union_name", { length: 100 }),
  village: varchar("village", { length: 200 }),
  ownership: varchar("ownership", { length: 50 }),
  totalArea: numeric("total_area", { precision: 10, scale: 2 }),
  pondCount: integer("pond_count").default(0),
  ...timestamps,
});

export const ponds = pgTable("ponds", {
  id,
  farmId: uuid("farm_id").notNull().references(() => farms.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  pondId: varchar("pond_id", { length: 50 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  areaBigha: numeric("area_bigha", { precision: 10, scale: 2 }),
  pondType: varchar("pond_type", { length: 100 }),
  waterSource: varchar("water_source", { length: 100 }),
  depth: numeric("depth_ft", { precision: 6, scale: 2 }),
  cultureStatus: varchar("culture_status", { length: 50 }).default("preparation"),
  cultureStartDate: timestamp("culture_start_date", { withTimezone: true }),
  ...timestamps,
});

// ============== FISH SPECIES ==============
export const fishSpecies = pgTable("fish_species", {
  id,
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 100 }).notNull(),
  nameBn: varchar("name_bn", { length: 100 }),
  isDefault: boolean("is_default").default(false),
  ...timestamps,
});

// Pond <-> Species many-to-many
export const pondSpecies = pgTable("pond_species", {
  id,
  pondId: uuid("pond_id").notNull().references(() => ponds.id, { onDelete: "cascade" }),
  speciesId: uuid("species_id").notNull().references(() => fishSpecies.id, { onDelete: "cascade" }),
  ...timestamps,
});

// ============== STOCKING ==============
export const stockingRecords = pgTable("stocking_records", {
  id,
  pondId: uuid("pond_id").notNull().references(() => ponds.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  speciesId: uuid("species_id").notNull().references(() => fishSpecies.id, { onDelete: "restrict" }),
  fingerlingCount: integer("fingerling_count"),
  stockingDensity: numeric("stocking_density", { precision: 8, scale: 2 }),
  fingerlingSize: varchar("fingerling_size", { length: 50 }),
  averageWeightG: numeric("average_weight_g", { precision: 8, scale: 2 }),
  stockingDate: timestamp("stocking_date", { withTimezone: true }),
  source: varchar("source", { length: 100 }),
  pricePerFingerling: numeric("price_per_fingerling", { precision: 10, scale: 2 }),
  totalCost: numeric("total_cost", { precision: 12, scale: 2 }),
  notes: text("notes"),
  ...timestamps,
});

// ============== CULTURE CYCLE ==============
export const cultureCycles = pgTable("culture_cycles", {
  id,
  pondId: uuid("pond_id").notNull().references(() => ponds.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  cycleName: varchar("cycle_name", { length: 255 }),
  startDate: timestamp("start_date", { withTimezone: true }),
  endDate: timestamp("end_date", { withTimezone: true }),
  status: varchar("status", { length: 50 }).default("active"),
  notes: text("notes"),
  ...timestamps,
});

// ============== DISEASE & TREATMENT ==============
export const diseaseRecords = pgTable("disease_records", {
  id,
  pondId: uuid("pond_id").notNull().references(() => ponds.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  speciesId: uuid("species_id").references(() => fishSpecies.id, { onDelete: "set null" }),
  symptoms: jsonb("symptoms").$type<string[]>(),
  possibleDisease: varchar("possible_disease", { length: 255 }),
  severity: varchar("severity", { length: 50 }),
  mortalityCount: integer("mortality_count").default(0),
  notes: text("notes"),
  recordedAt: timestamp("recorded_at", { withTimezone: true }).defaultNow(),
  ...timestamps,
});

export const treatmentRecords = pgTable("treatment_records", {
  id,
  pondId: uuid("pond_id").notNull().references(() => ponds.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  diseaseRecordId: uuid("disease_record_id").references(() => diseaseRecords.id, { onDelete: "set null" }),
  date: timestamp("date", { withTimezone: true }),
  problem: text("problem"),
  product: varchar("product", { length: 255 }),
  quantity: numeric("quantity", { precision: 10, scale: 2 }),
  unit: varchar("unit", { length: 50 }),
  cost: numeric("cost", { precision: 12, scale: 2 }),
  applicationMethod: text("application_method"),
  result: text("result"),
  notes: text("notes"),
  ...timestamps,
});

// ============== WATER QUALITY ==============
export const waterQualityRecords = pgTable("water_quality_records", {
  id,
  pondId: uuid("pond_id").notNull().references(() => ponds.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  recordedAt: timestamp("recorded_at", { withTimezone: true }).defaultNow(),
  // Numeric params (optional)
  temperatureC: numeric("temperature_c", { precision: 5, scale: 2 }),
  ph: numeric("ph", { precision: 4, scale: 2 }),
  dissolvedOxygen: numeric("dissolved_oxygen", { precision: 5, scale: 2 }),
  ammoniaMgL: numeric("ammonia_mg_l", { precision: 6, scale: 3 }),
  nitriteMgL: numeric("nitrite_mg_l", { precision: 6, scale: 3 }),
  transparencyCm: numeric("transparency_cm", { precision: 6, scale: 2 }),
  alkalinityMgL: numeric("alkalinity_mg_l", { precision: 6, scale: 2 }),
  // Qualitative observations
  waterColor: varchar("water_color", { length: 100 }),
  waterSmell: varchar("water_smell", { length: 100 }),
  fishFeeding: varchar("fish_feeding", { length: 100 }),
  fishBehavior: varchar("fish_behavior", { length: 255 }),
  overallCondition: varchar("overall_condition", { length: 100 }),
  notes: text("notes"),
  source: varchar("source", { length: 50 }).default("manual"),
  ...timestamps,
});

// ============== BIOSECURITY ==============
export const biosecurityChecklists = pgTable("biosecurity_checklists", {
  id,
  pondId: uuid("pond_id").notNull().references(() => ponds.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  checklistDate: timestamp("checklist_date", { withTimezone: true }).defaultNow(),
  newFishQuarantined: varchar("new_fish_quarantined", { length: 20 }).default("not_done"),
  sickFishIsolated: varchar("sick_fish_isolated", { length: 20 }).default("not_done"),
  equipmentDisinfected: varchar("equipment_disinfected", { length: 20 }).default("not_done"),
  externalWaterRisk: varchar("external_water_risk", { length: 20 }).default("not_done"),
  deadFishDisposed: varchar("dead_fish_disposed", { length: 20 }).default("not_done"),
  visitorControl: varchar("visitor_control", { length: 20 }).default("not_done"),
  fingerlingSourceVerified: varchar("fingerling_source_verified", { length: 20 }).default("not_done"),
  notes: text("notes"),
  ...timestamps,
});

// ============== ECONOMIC ==============
export const economicRecords = pgTable("economic_records", {
  id,
  pondId: uuid("pond_id").notNull().references(() => ponds.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  cycleId: uuid("cycle_id").references(() => cultureCycles.id, { onDelete: "set null" }),
  // Costs
  fingerlingCost: numeric("fingerling_cost", { precision: 12, scale: 2 }).default("0"),
  feedCost: numeric("feed_cost", { precision: 12, scale: 2 }).default("0"),
  treatmentCost: numeric("treatment_cost", { precision: 12, scale: 2 }).default("0"),
  limeChemicalCost: numeric("lime_chemical_cost", { precision: 12, scale: 2 }).default("0"),
  labourCost: numeric("labour_cost", { precision: 12, scale: 2 }).default("0"),
  leaseCost: numeric("lease_cost", { precision: 12, scale: 2 }).default("0"),
  otherCost: numeric("other_cost", { precision: 12, scale: 2 }).default("0"),
  // Sales
  totalSaleValue: numeric("total_sale_value", { precision: 12, scale: 2 }).default("0"),
  averagePricePerKg: numeric("average_price_per_kg", { precision: 10, scale: 2 }),
  totalProductionKg: numeric("total_production_kg", { precision: 10, scale: 2 }),
  expectedSaleValue: numeric("expected_sale_value", { precision: 12, scale: 2 }),
  // Loss
  mortalityKg: numeric("mortality_kg", { precision: 10, scale: 2 }).default("0"),
  reducedGrowth: boolean("reduced_growth").default(false),
  abandonedFarming: boolean("abandoned_farming").default(false),
  notes: text("notes"),
  recordedAt: timestamp("recorded_at", { withTimezone: true }).defaultNow(),
  ...timestamps,
});

// ============== LEARNING (seeded) ==============
export const learningTopics = pgTable("learning_topics", {
  id,
  title: varchar("title", { length: 255 }).notNull(),
  titleBn: varchar("title_bn", { length: 255 }).notNull(),
  category: varchar("category", { length: 100 }),
  categoryBn: varchar("category_bn", { length: 100 }),
  content: text("content").notNull(),
  contentBn: text("content_bn").notNull(),
  voiceTextBn: text("voice_text_bn"),
  icon: varchar("icon", { length: 50 }).default("book-open"),
  ...timestamps,
});

// ============== WEATHER CACHE ==============
export const weatherCache = pgTable("weather_cache", {
  id,
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  district: varchar("district", { length: 100 }),
  todayData: jsonb("today_data"),
  tomorrowData: jsonb("tomorrow_data"),
  fetchedAt: timestamp("fetched_at", { withTimezone: true }).defaultNow(),
  ...timestamps,
});

// ============== FARMER CONTACTS (HELPLINE) ==============
export const farmerContacts = pgTable("farmer_contacts", {
  id,
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  role: varchar("role", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 50 }).notNull(),
  notes: text("notes"),
  ...timestamps,
});

// ============== FARMER QUICK NOTEPAD ==============
export const farmerNotes = pgTable("farmer_notes", {
  id,
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 255 }).default(""),
  content: text("content").notNull().default(""),
  category: varchar("category", { length: 50 }).default("general"),
  dateTag: varchar("date_tag", { length: 120 }),
  ...timestamps,
});

// ============== PILOT SURVEY RESPONSES (Q41 - Q46) ==============
export const pilotSurveyResponses = pgTable("pilot_survey_responses", {
  id,
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  farmerName: varchar("farmer_name", { length: 255 }).notNull(),
  farmerMobile: varchar("farmer_mobile", { length: 50 }).notNull(),
  district: varchar("district", { length: 100 }),
  upazila: varchar("upazila", { length: 100 }),
  // Q41. Total carp production last year
  q41TotalCarpProduction: varchar("q41_total_carp_production", { length: 100 }).notNull(),
  // Q42. Total production cost last year (BDT)
  q42TotalProductionCostBdt: numeric("q42_total_production_cost_bdt", { precision: 14, scale: 2 }),
  // Q43. Expected profit without disease (BDT)
  q43ExpectedProfitWithoutDiseaseBdt: numeric("q43_expected_profit_without_disease_bdt", { precision: 14, scale: 2 }),
  // Q44. Actual profit after disease loss (BDT)
  q44ActualProfitAfterDiseaseBdt: numeric("q44_actual_profit_after_disease_bdt", { precision: 14, scale: 2 }),
  // Q45. Total expenditure on disease treatment (BDT)
  q45DiseaseTreatmentCostBdt: numeric("q45_disease_treatment_cost_bdt", { precision: 14, scale: 2 }),
  // Q46. Took credit / loan to manage loss?
  q46TookLoan: varchar("q46_took_loan", { length: 20 }), // "yes" | "no"
  q46LoanAmountBdt: numeric("q46_loan_amount_bdt", { precision: 14, scale: 2 }),
  q46LoanSource: varchar("q46_loan_source", { length: 150 }),
  additionalFeedback: text("additional_feedback"),
  ...timestamps,
});

// Types
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type FarmerProfile = typeof farmerProfiles.$inferSelect;
export type NewFarmerProfile = typeof farmerProfiles.$inferInsert;
export type Farm = typeof farms.$inferSelect;
export type NewFarm = typeof farms.$inferInsert;
export type Pond = typeof ponds.$inferSelect;
export type NewPond = typeof ponds.$inferInsert;
export type FishSpecies = typeof fishSpecies.$inferSelect;
export type StockingRecord = typeof stockingRecords.$inferSelect;
export type DiseaseRecord = typeof diseaseRecords.$inferSelect;
export type TreatmentRecord = typeof treatmentRecords.$inferInsert;
export type WaterQualityRecord = typeof waterQualityRecords.$inferSelect;
export type BiosecurityChecklist = typeof biosecurityChecklists.$inferSelect;
export type EconomicRecord = typeof economicRecords.$inferSelect;
export type PilotSurveyResponse = typeof pilotSurveyResponses.$inferSelect;
export type NewPilotSurveyResponse = typeof pilotSurveyResponses.$inferInsert;
