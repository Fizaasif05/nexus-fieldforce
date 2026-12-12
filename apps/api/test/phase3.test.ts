import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import bcrypt from "bcrypt";

process.env.NODE_ENV = "test";
process.env.MONGO_URI = "mongodb://127.0.0.1:27017/nexus_fieldforce_test";
process.env.JWT_ACCESS_SECRET = "test-access-secret-12345678";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-12345678";
process.env.COOKIE_SECURE = "false";
process.env.CORS_ORIGINS = "http://localhost:5173";

import { createApp } from "../src/app.js";
import { User, Distributor, Shop, Visit, Order, AuditLog, Route } from "../src/models/index.js";

const app = createApp();

async function clearDb() {
  await Promise.all([
    User.deleteMany({}),
    Distributor.deleteMany({}),
    Shop.deleteMany({}),
    Visit.deleteMany({}),
    Order.deleteMany({}),
    AuditLog.deleteMany({}),
    Route.deleteMany({}),
  ]);
}

async function makeUser(overrides: {
  name: string;
  email: string;
  phone: string;
  role: "agent" | "manager" | "distributor";
  distributorId: mongoose.Types.ObjectId | null;
  password: string;
}) {
  const passwordHash = await bcrypt.hash(overrides.password, 12);
  return User.create({
    name: overrides.name,
    email: overrides.email.toLowerCase(),
    phone: overrides.phone,
    passwordHash,
    role: overrides.role,
    distributorId: overrides.distributorId,
    isActive: true,
  });
}

async function login(email: string, password: string) {
  return request(app).post("/auth/login").send({ email, password });
}

describe("Phase 3 core flows", () => {
  let distributor: mongoose.Document & { _id: mongoose.Types.ObjectId };
  let agent: mongoose.Document & { _id: mongoose.Types.ObjectId };
  let agentToken: string;
  let managerToken: string;
  let shopNear: mongoose.Document & { _id: mongoose.Types.ObjectId };

  beforeAll(async () => {
    await mongoose.connect(process.env.MONGO_URI as string);
  });

  afterAll(async () => {
    await clearDb();
    await mongoose.disconnect();
  });

  beforeEach(async () => {
    await clearDb();
    distributor = (await Distributor.create({ name: "D1", region: "R1", isActive: true })) as mongoose.Document & {
      _id: mongoose.Types.ObjectId;
    };
    agent = (await makeUser({
      name: "Agent",
      email: "agent@test.local",
      phone: "1234567890",
      role: "agent",
      distributorId: distributor._id,
      password: "Password123!",
    })) as mongoose.Document & { _id: mongoose.Types.ObjectId };
    await makeUser({
      name: "Manager",
      email: "manager@test.local",
      phone: "1234567891",
      role: "manager",
      distributorId: distributor._id,
      password: "Password123!",
    });

    shopNear = (await Shop.create({
      name: "Near Shop",
      address: "A",
      location: { type: "Point", coordinates: [31.2357, 30.0444] },
      distributorId: distributor._id,
      isActive: true,
    })) as mongoose.Document & { _id: mongoose.Types.ObjectId };
    await Shop.create({
      name: "Far Shop",
      address: "B",
      location: { type: "Point", coordinates: [31.3, 30.1] },
      distributorId: distributor._id,
      isActive: true,
    });

    const agentLogin = await login("agent@test.local", "Password123!");
    expect(agentLogin.status).toBe(200);
    agentToken = agentLogin.body.data.accessToken as string;
    const managerLogin = await login("manager@test.local", "Password123!");
    expect(managerLogin.status).toBe(200);
    managerToken = managerLogin.body.data.accessToken as string;
  });

  it("check-in succeeds within 100m", async () => {
    const res = await request(app)
      .post("/visits/checkin")
      .set("Authorization", `Bearer ${agentToken}`)
      .send({
        shopId: String(shopNear._id),
        location: { type: "Point", coordinates: [31.2357, 30.04445] },
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.visit.shopId).toBe(String(shopNear._id));
  });

  it("check-in fails outside 100m geofence", async () => {
    const res = await request(app)
      .post("/visits/checkin")
      .set("Authorization", `Bearer ${agentToken}`)
      .send({
        shopId: String(shopNear._id),
        location: { type: "Point", coordinates: [31.2367, 30.0454] },
      });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("OUTSIDE_GEOFENCE");
  });

  it("check-in rejects mock location", async () => {
    const res = await request(app)
      .post("/visits/checkin")
      .set("Authorization", `Bearer ${agentToken}`)
      .send({
        shopId: String(shopNear._id),
        location: { type: "Point", coordinates: [31.2357, 30.0444] },
        isMockLocation: true,
      });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("MOCK_LOCATION_REJECTED");
  });

  it("order total is calculated server-side", async () => {
    const res = await request(app)
      .post("/orders")
      .set("Authorization", `Bearer ${agentToken}`)
      .send({
        shopId: String(shopNear._id),
        items: [
          { sku: "SKU1", name: "Item 1", qty: 2, unitPrice: 10.5 },
          { sku: "SKU2", name: "Item 2", qty: 3, unitPrice: 4 },
        ],
      });
    expect(res.status).toBe(201);
    expect(res.body.data.order.totalAmount).toBe(33);
    const stored = await Order.findById(res.body.data.order._id).lean();
    expect(stored?.totalAmount).toBe(33);
  });

  it("selfie upload stores file and returns safe path", async () => {
    const res = await request(app)
      .post("/uploads/selfie")
      .set("Authorization", `Bearer ${agentToken}`)
      .attach("selfie", Buffer.from([0xff, 0xd8, 0xff, 0xd9]), { filename: "test.jpg", contentType: "image/jpeg" });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(String(res.body.data.file.path)).toContain("uploads/selfies/");
    expect(res.body.data.file.mimeType).toBe("image/jpeg");
  });

  it("manager can list live agents after checkin", async () => {
    const checkin = await request(app)
      .post("/visits/checkin")
      .set("Authorization", `Bearer ${agentToken}`)
      .send({ shopId: String(shopNear._id), location: { type: "Point", coordinates: [31.2357, 30.0444] } });
    expect(checkin.status).toBe(201);

    const res = await request(app).get("/manager/live-agents").set("Authorization", `Bearer ${managerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.agents.length).toBe(1);
    expect(res.body.data.agents[0].agentId).toBe(String(agent._id));
  });
});
