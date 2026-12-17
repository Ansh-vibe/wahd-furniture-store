import { Router } from 'express';
import { currentUser, requireAdmin, requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/error-handler.js';
import {
  checkoutSchema, idParamSchema, loginSchema, newsletterSchema, orderStatusSchema,
  productInputSchema, productSearchSchema, registerSchema,
} from '../schemas/schemas.js';
import * as svc from '../services/services.js';
import { prisma } from '../utils/core.js';

export const healthRoutes = Router();
healthRoutes.get('/health', (_req, res) => res.json({ status: 'ok' }));
healthRoutes.get('/ready', asyncHandler(async (_req, res) => { await prisma.$queryRaw`SELECT 1`; res.json({ status: 'ready' }); }));

export const authRoutes = Router();
authRoutes.post('/register', asyncHandler(async (req, res) => { const b = registerSchema.parse(req.body); res.status(201).json(await svc.register(b.name, b.email, b.password)); }));
authRoutes.post('/login', asyncHandler(async (req, res) => { const b = loginSchema.parse(req.body); res.json(await svc.login(b.email, b.password)); }));
authRoutes.get('/me', requireAuth, (req, res) => res.json({ user: currentUser(res) }));

export const productRoutes = Router();
productRoutes.get('/', asyncHandler(async (req, res) => res.json(await svc.searchProducts(productSearchSchema.parse(req.query)))));
productRoutes.get('/:id', asyncHandler(async (req, res) => res.json({ product: await svc.getProduct(idParamSchema.parse(req.params).id) })));
productRoutes.post('/', requireAuth, requireAdmin, asyncHandler(async (req, res) => res.status(201).json({ product: await svc.createProduct(productInputSchema.parse(req.body)) })));
productRoutes.put('/:id', requireAuth, requireAdmin, asyncHandler(async (req, res) => res.json({ product: await svc.updateProduct(idParamSchema.parse(req.params).id, productInputSchema.parse(req.body)) })));
productRoutes.delete('/:id', requireAuth, requireAdmin, asyncHandler(async (req, res) => { await svc.deleteProduct(idParamSchema.parse(req.params).id); res.status(204).send(); }));

export const orderRoutes = Router();
orderRoutes.post('/checkout', requireAuth, asyncHandler(async (req, res) => {
  const order = await svc.checkout(currentUser(res).id, checkoutSchema.parse(req.body));
  res.status(201).json({ order });
}));
orderRoutes.get('/me', requireAuth, asyncHandler(async (_req, res) => res.json({ data: await svc.listMyOrders(currentUser(res).id) })));
orderRoutes.post('/:id/cancel', requireAuth, asyncHandler(async (req, res) => res.json({ order: await svc.cancelOrder({ userId: currentUser(res).id, orderId: idParamSchema.parse(req.params).id }) })));

export const newsletterRoutes = Router();
newsletterRoutes.post('/', asyncHandler(async (req, res) => {
  const b = newsletterSchema.parse(req.body);
  res.status(201).json(await svc.subscribeNewsletter(b.email));
}));

export const adminRoutes = Router();
adminRoutes.use(requireAuth, requireAdmin);
adminRoutes.get('/products', asyncHandler(async (req, res) => res.json(await svc.searchProducts(productSearchSchema.parse(req.query), true))));
adminRoutes.get('/products/low-stock', asyncHandler(async (_req, res) => res.json({ data: await svc.lowStockProducts() })));
adminRoutes.get('/orders', asyncHandler(async (req, res) => res.json({ data: await svc.listAllOrders(typeof req.query.status === 'string' ? req.query.status : undefined) })));
adminRoutes.patch('/orders/:id/status', asyncHandler(async (req, res) => res.json({ order: await svc.updateOrderStatus(idParamSchema.parse(req.params).id, orderStatusSchema.parse(req.body).status) })));
