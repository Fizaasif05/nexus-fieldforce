import { AppError } from '../lib/errors.js';
import { Order, Shop, Visit, AuditLog } from '../models/index.js';
import type { AuthUser } from '../middleware/auth.js';
import type { z } from 'zod';
import type { createOrderSchema } from '../schemas/order.js';
import { emitToDistributor } from '../lib/socket.js';

type CreateOrderInput = z.infer<typeof createOrderSchema>;

export async function createOrder(input: CreateOrderInput, actor: AuthUser) {
  if (actor.role !== 'agent') throw new AppError('Forbidden', 403, 'FORBIDDEN');

  const shop = await Shop.findById(input.shopId);
  if (!shop || !shop.isActive) throw new AppError('Shop not found', 404, 'NOT_FOUND');
  if (actor.distributorId && String(shop.distributorId) !== String(actor.distributorId)) {
    throw new AppError('Forbidden', 403, 'FORBIDDEN');
  }

  if (input.visitId) {
    const visit = await Visit.findOne({ _id: input.visitId, agentId: actor.id });
    if (!visit) throw new AppError('Visit not found', 404, 'NOT_FOUND');
  }

  // @ts-ignore
  const items = input.items.map((i) => ({
    sku: i.sku,
    name: i.name,
    qty: i.qty,
    unitPrice: i.unitPrice,
  }));
  const totalAmount = items.reduce((sum, i) => sum + i.qty * i.unitPrice, 0);

  const order = await Order.create({
    visitId: input.visitId ?? null,
    shopId: shop._id,
    agentId: actor.id,
    distributorId: shop.distributorId,
    items,
    totalAmount,
    status: 'placed',
    placedAt: new Date(),
  });

  await AuditLog.create({
    actorId: actor.id,
    actorRole: actor.role,
    action: 'order_placed',
    entityType: 'Order',
    entityId: String(order._id),
    distributorId: shop.distributorId,
    meta: { shopId: String(shop._id), totalAmount, itemCount: items.length },
  });

  emitToDistributor(String(shop.distributorId), 'order:placed', {
    orderId: String(order._id),
    agentId: actor.id,
    shopId: String(shop._id),
    distributorId: String(shop.distributorId),
    totalAmount,
    placedAt: order.placedAt,
  });

  return order;
}

export async function listMyOrders(actor: AuthUser) {
  if (actor.role !== 'agent') throw new AppError('Forbidden', 403, 'FORBIDDEN');
  return Order.find({ agentId: actor.id }).sort({ placedAt: -1 }).limit(100).lean();
}

export async function listOrdersForManager(actor: AuthUser) {
  if (actor.role === 'agent') throw new AppError('Forbidden', 403, 'FORBIDDEN');
  const filter: Record<string, unknown> = {};
  if (actor.distributorId) filter.distributorId = actor.distributorId;
  return Order.find(filter)
    .sort({ placedAt: -1 })
    .limit(200)
    .populate('shopId', 'name address')
    .lean();
}
