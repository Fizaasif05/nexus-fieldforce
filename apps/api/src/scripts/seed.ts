/* eslint-disable no-console */
import 'dotenv/config';
import { connectDB, disconnectDB } from '../db/connect.js';
import { Distributor, User, AuditLog, Shop, Route } from '../models/index.js';
import { hashPassword } from '../lib/password.js';
import { env } from '../config/env.js';

function todayUtcRange() {
  const now = new Date();
  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0),
  );
  const end = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999),
  );
  return { start, end };
}

async function seed() {
  const email = env.SEED_MANAGER_EMAIL;
  const password = env.SEED_MANAGER_PASSWORD;
  const name = env.SEED_MANAGER_NAME ?? 'Local Manager';

  if (!email || !password) {
    console.error(
      'Seed skipped: SEED_MANAGER_EMAIL and SEED_MANAGER_PASSWORD must be set in apps/api/.env',
    );
    process.exit(1);
  }

  await connectDB();

  let distributor = await Distributor.findOne({ name: 'Demo Distributor' });
  if (!distributor) {
    distributor = await Distributor.create({
      name: 'Demo Distributor',
      region: 'Local',
      contact: { name: 'Demo Contact' },
      isActive: true,
    });
    console.log('Created demo distributor');
  } else {
    console.log('Demo distributor exists');
  }

  let manager = await User.findOne({ email: email.toLowerCase() });
  if (!manager) {
    const passwordHash = await hashPassword(password);
    manager = await User.create({
      name,
      email: email.toLowerCase(),
      phone: '0000000000',
      passwordHash,
      role: 'manager',
      distributorId: distributor._id,
      isActive: true,
    });
    await AuditLog.create({
      actorId: manager._id,
      actorRole: 'manager',
      action: 'seed_manager_created',
      entityType: 'User',
      entityId: String(manager._id),
      distributorId: distributor._id,
    });
    console.log('Created seed manager user');
  } else {
    console.log('Seed manager already exists (no changes)');
  }

  // Distributor user
  const distributorEmail = env.SEED_DISTRIBUTOR_EMAIL ?? 'distributor@example.local';
  const distributorPassword = env.SEED_DISTRIBUTOR_PASSWORD ?? 'DistributorPass123!';
  const distributorName = env.SEED_DISTRIBUTOR_NAME ?? 'Demo Distributor';

  let distributorUser = await User.findOne({
    email: distributorEmail.toLowerCase(),
    role: 'distributor',
  });
  if (!distributorUser) {
    const distributorPasswordHash = await hashPassword(distributorPassword);
    distributorUser = await User.create({
      name: distributorName,
      email: distributorEmail.toLowerCase(),
      phone: '0000000000',
      passwordHash: distributorPasswordHash,
      role: 'distributor',
      distributorId: distributor._id,
      isActive: true,
    });
    await AuditLog.create({
      actorId: distributorUser._id,
      actorRole: 'distributor',
      action: 'seed_distributor_created',
      entityType: 'User',
      entityId: String(distributorUser._id),
      distributorId: distributor._id,
    });
    console.log('Created seed distributor user');
  } else {
    console.log('Seed distributor user already exists (no changes)');
  }

  const agentEmail = 'agent@nexus.local';
  const agentPassword = 'Agent123!';
  let agent = await User.findOne({ email: agentEmail }).select('+passwordHash');
  if (!agent) {
    agent = await User.create({
      name: 'Demo Agent',
      email: agentEmail,
      phone: '0000000001',
      passwordHash: await hashPassword(agentPassword),
      role: 'agent',
      distributorId: distributor._id,
      isActive: true,
    });
    console.log(`Created demo agent (${agentEmail} / ${agentPassword})`);
  } else {
    let changed = false;
    if (!agent.distributorId) {
      agent.distributorId = distributor._id;
      changed = true;
    }
    if (agent.role !== 'agent') {
      agent.role = 'agent' as any;
      changed = true;
    }
    if (agent.isActive !== true) {
      agent.isActive = true;
      changed = true;
    }
    if (changed) {
      await agent.save();
      console.log('Updated demo agent (distributor/role/active)');
    } else {
      console.log('Demo agent exists');
    }
  }

  const shopSpecs = [
    {
      name: 'Al Noor Mart',
      address: 'Main Street 12',
      coordinates: [31.2357, 30.0444] as [number, number],
    },
    {
      name: 'City Grocers',
      address: 'Market Road 5',
      coordinates: [31.2401, 30.0501] as [number, number],
    },
  ];
  const shops = [];
  for (const s of shopSpecs) {
    let shop = await Shop.findOne({ name: s.name, distributorId: distributor._id });
    if (!shop) {
      shop = await Shop.create({
        distributorId: distributor._id,
        name: s.name,
        address: s.address,
        location: { type: 'Point', coordinates: s.coordinates },
        isActive: true,
      });
      console.log(`Created shop: ${s.name}`);
    }
    shops.push(shop);
  }

  const { start, end } = todayUtcRange();
  const existingRoute = await Route.findOne({
    agentId: agent._id,
    date: { $gte: start, $lte: end },
  });
  if (!existingRoute) {
    await Route.create({
      agentId: agent._id,
      distributorId: distributor._id,
      date: start,
      status: 'planned',
      stops: shops.map((shop, i) => ({ shopId: shop._id, order: i + 1, status: 'pending' })),
    });
    console.log("Created today's route for demo agent");
  } else {
    console.log("Today's route already exists for demo agent");
  }

  console.log('Seed complete.');
  console.log(`Manager: ${email}`);
  console.log(`Agent:   ${agentEmail} / ${agentPassword}`);
  await disconnectDB();
}

seed().catch((err) => {
  console.error('Seed failed:', err instanceof Error ? err.message : 'unknown error');
  process.exit(1);
});
