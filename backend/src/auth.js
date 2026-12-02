import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.PRISMKIT_JWT_SECRET || 'prismkit-local-dev-secret-change-in-prod';

export function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, name: user.name },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export function optionalAuth(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      req.user = { id: payload.sub, email: payload.email, name: payload.name };
    } catch {
      req.user = null;
    }
  } else {
    req.user = null;
  }

  const clientId = req.headers['x-prismkit-client'] || 'guest-default';
  req.ownerKey = req.user ? `user:${req.user.id}` : `guest:${String(clientId).slice(0, 64)}`;
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
}
