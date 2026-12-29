module.exports=[(()=>{"use strict";return["[project]/src/app/api/auth/status/route.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "GET",
    ()=>GET,
    "dynamic",
    ()=>dynamic
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/server/auth.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/server/db.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$prismaHelpers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/server/prismaHelpers.ts [app-route] (ecmascript)");
;
;
;
const dynamic = 'force-dynamic';
async function GET() {
    try {
        const envConfigured = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$prismaHelpers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["hasConfiguredAdminPasscode"])();
        const bootstrapAllowed = !envConfigured && (("TURBOPACK compile-time value", "development") !== 'production' || process.env.ENABLE_STAFF_BOOTSTRAP === 'true');
        const settings = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].storeSettings.findUnique({
            where: {
                id: 'default'
            },
            select: {
                staffClaimed: true
            }
        });
        const staffSetupRequired = bootstrapAllowed ? !(settings?.staffClaimed ?? false) : false;
        return Response.json({
            staffSetupRequired,
            envAdminPasscodeConfigured: envConfigured,
            demoLoginEnabled: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["isDemoLoginEnabled"])()
        });
    } catch (err) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$prismaHelpers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["handlePrismaError"])(err, 'Failed to load authentication status.');
    }
}
}),"[project]/src/server/auth.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "SESSION_COOKIE_NAME",
    ()=>SESSION_COOKIE_NAME,
    "buildSessionCookie",
    ()=>buildSessionCookie,
    "checkRateLimit",
    ()=>checkRateLimit,
    "clearSessionCookie",
    ()=>clearSessionCookie,
    "createSession",
    ()=>createSession,
    "extractBearerToken",
    ()=>extractBearerToken,
    "extractCookieToken",
    ()=>extractCookieToken,
    "extractSessionToken",
    ()=>extractSessionToken,
    "getSession",
    ()=>getSession,
    "hashPassword",
    ()=>hashPassword,
    "hashSessionToken",
    ()=>hashSessionToken,
    "isDemoLoginEnabled",
    ()=>isDemoLoginEnabled,
    "revokeSession",
    ()=>revokeSession,
    "safeCompareStrings",
    ()=>safeCompareStrings,
    "verifyCsrfOrigin",
    ()=>verifyCsrfOrigin,
    "verifyPassword",
    ()=>verifyPassword,
    "verifyPayHereMd5Signature",
    ()=>verifyPayHereMd5Signature
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/node:crypto [external] (node:crypto, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/server/db.ts [app-route] (ecmascript)");
;
;
const SESSION_COOKIE_NAME = 'sth_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const globalForAuth = globalThis;
const rateBuckets = globalForAuth.__sisiraRateBuckets ??= new Map();
function hashSessionToken(rawToken) {
    return __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["default"].createHash('sha256').update(rawToken).digest('hex');
}
function safeCompareStrings(a, b) {
    const hashA = __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["default"].createHash('sha256').update(a, 'utf8').digest();
    const hashB = __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["default"].createHash('sha256').update(b, 'utf8').digest();
    return __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["default"].timingSafeEqual(hashA, hashB);
}
function hashPassword(password) {
    const salt = __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["default"].randomBytes(16).toString('hex');
    const derived = __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["default"].scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
}
function verifyPassword(password, storedHash) {
    if (!storedHash || !storedHash.includes(':')) return false;
    const [salt, keyHex] = storedHash.split(':');
    if (!salt || !keyHex) return false;
    const derived = __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["default"].scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(keyHex, 'hex');
    if (derived.length !== keyBuf.length) return false;
    return __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["default"].timingSafeEqual(derived, keyBuf);
}
async function createSession(user) {
    const rawToken = __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["default"].randomBytes(32).toString('hex');
    const tokenHash = hashSessionToken(rawToken);
    const expiresAt = Date.now() + SESSION_TTL_MS;
    // Opportunistically clean up expired sessions
    await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].session.deleteMany({
        where: {
            expiresAt: {
                lt: new Date()
            }
        }
    }).catch(()=>{});
    await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].session.create({
        data: {
            tokenHash,
            userId: user.id,
            role: user.role,
            expiresAt: new Date(expiresAt)
        }
    });
    return {
        token: rawToken,
        userId: user.id,
        role: user.role,
        expiresAt
    };
}
async function getSession(rawToken) {
    if (!rawToken) return null;
    const tokenHash = hashSessionToken(rawToken);
    const record = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].session.findUnique({
        where: {
            tokenHash
        }
    });
    if (!record) return null;
    if (Date.now() > record.expiresAt.getTime()) {
        await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].session.delete({
            where: {
                tokenHash
            }
        }).catch(()=>{});
        return null;
    }
    return {
        token: rawToken,
        userId: record.userId,
        role: record.role,
        expiresAt: record.expiresAt.getTime()
    };
}
async function revokeSession(rawToken) {
    if (!rawToken) return;
    const tokenHash = hashSessionToken(rawToken);
    await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].session.delete({
        where: {
            tokenHash
        }
    }).catch(()=>{});
}
function extractBearerToken(req) {
    const header = req.headers.get('authorization');
    if (!header || !header.startsWith('Bearer ')) return undefined;
    return header.slice('Bearer '.length).trim();
}
function extractCookieToken(req) {
    const cookieHeader = req.headers.get('cookie');
    if (!cookieHeader) return undefined;
    const parts = cookieHeader.split(';');
    for (const part of parts){
        const eqIdx = part.indexOf('=');
        if (eqIdx === -1) continue;
        const name = part.slice(0, eqIdx).trim();
        if (name === SESSION_COOKIE_NAME) {
            const rawVal = part.slice(eqIdx + 1).trim();
            if (!rawVal) return undefined;
            try {
                return decodeURIComponent(rawVal);
            } catch  {
                return rawVal;
            }
        }
    }
    return undefined;
}
function extractSessionToken(req) {
    const bearer = extractBearerToken(req);
    if (bearer) return {
        token: bearer,
        source: 'bearer'
    };
    const cookie = extractCookieToken(req);
    if (cookie) return {
        token: cookie,
        source: 'cookie'
    };
    return {
        source: 'none'
    };
}
function buildSessionCookie(rawToken, expiresAtMs) {
    const maxAge = Math.max(0, Math.floor((expiresAtMs - Date.now()) / 1000));
    const isProd = ("TURBOPACK compile-time value", "development") === 'production';
    return `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${("TURBOPACK compile-time falsy", 0) ? "TURBOPACK unreachable" : ''}`;
}
function clearSessionCookie() {
    const isProd = ("TURBOPACK compile-time value", "development") === 'production';
    return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${("TURBOPACK compile-time falsy", 0) ? "TURBOPACK unreachable" : ''}`;
}
function verifyCsrfOrigin(req) {
    const method = req.method.toUpperCase();
    if (![
        'POST',
        'PUT',
        'PATCH',
        'DELETE'
    ].includes(method)) {
        return null;
    }
    const originHeader = req.headers.get('origin');
    if (!originHeader) {
        return Response.json({
            error: 'CSRF validation failed: missing Origin header.'
        }, {
            status: 403
        });
    }
    let parsedOrigin;
    try {
        parsedOrigin = new URL(originHeader).origin;
    } catch  {
        return Response.json({
            error: 'CSRF validation failed: malformed Origin header.'
        }, {
            status: 403
        });
    }
    const allowedOrigins = new Set();
    if (process.env.APP_URL) {
        try {
            allowedOrigins.add(new URL(process.env.APP_URL).origin);
        } catch  {
        // Ignore malformed APP_URL
        }
    }
    const rawHost = process.env.TRUST_PROXY === 'true' ? req.headers.get('x-forwarded-host') || req.headers.get('host') : req.headers.get('host');
    const host = rawHost ? rawHost.split(',')[0].trim() : null;
    if (host) {
        const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1');
        const proto = process.env.TRUST_PROXY === 'true' && req.headers.get('x-forwarded-proto') ? req.headers.get('x-forwarded-proto').split(',')[0].trim() : ("TURBOPACK compile-time truthy", 1) ? 'http' : "TURBOPACK unreachable";
        allowedOrigins.add(`${proto}://${host}`);
    }
    if (!allowedOrigins.has(parsedOrigin)) {
        return Response.json({
            error: 'CSRF validation failed: cross-origin request rejected.'
        }, {
            status: 403
        });
    }
    return null;
}
function verifyPayHereMd5Signature(params) {
    const secretHash = __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["default"].createHash('md5').update(params.merchantSecret).digest('hex').toUpperCase();
    const localSig = __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["default"].createHash('md5').update(`${params.merchantId}${params.orderId}${params.payhereAmount}${params.payhereCurrency}${params.statusCode}${secretHash}`).digest('hex').toUpperCase();
    const a = Buffer.from(localSig, 'utf8');
    const b = Buffer.from(params.md5sig.toUpperCase(), 'utf8');
    if (a.length !== b.length) return false;
    return __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["default"].timingSafeEqual(a, b);
}
function getTrustedClientIp(req) {
    if (process.env.TRUST_PROXY === 'true') {
        const realIp = req.headers.get('x-real-ip')?.trim();
        if (realIp) return realIp;
        const forwarded = req.headers.get('x-forwarded-for');
        if (forwarded) {
            const parts = forwarded.split(',').map((p)=>p.trim()).filter(Boolean);
            if (parts.length > 0) return parts[parts.length - 1];
        }
    }
    return 'direct';
}
function pruneExpiredRateBuckets(now) {
    if (rateBuckets.size <= 500) return;
    for (const [k, v] of rateBuckets.entries()){
        if (now > v.resetAt) {
            rateBuckets.delete(k);
        }
    }
}
function checkInMemoryRateLimit(key, maxRequests, windowMs) {
    const now = Date.now();
    pruneExpiredRateBuckets(now);
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
        rateBuckets.set(key, {
            count: 1,
            resetAt: now + windowMs
        });
        return null;
    }
    if (bucket.count >= maxRequests) {
        return Response.json({
            error: 'Too many requests. Please wait a moment and try again.'
        }, {
            status: 429
        });
    }
    bucket.count += 1;
    return null;
}
async function checkRateLimit(req, pathKey, maxRequests, windowMs, identifier) {
    const clientKey = identifier ? identifier : getTrustedClientIp(req);
    const key = `sth:rl:${pathKey}:${clientKey}`;
    const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
    const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
    const isProd = ("TURBOPACK compile-time value", "development") === 'production';
    const allowInMemoryInProd = process.env.ALLOW_IN_MEMORY_RATE_LIMIT === 'true';
    if (redisUrl && redisToken) {
        try {
            const endpoint = `${redisUrl.replace(/\/$/, '')}/pipeline`;
            const res = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${redisToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify([
                    [
                        'INCR',
                        key
                    ],
                    [
                        'PEXPIRE',
                        key,
                        String(windowMs),
                        'NX'
                    ],
                    [
                        'PTTL',
                        key
                    ]
                ]),
                cache: 'no-store'
            });
            if (!res.ok) {
                throw new Error(`Upstash HTTP ${res.status}`);
            }
            const results = await res.json();
            if (!Array.isArray(results) || results[0]?.error || typeof results[0]?.result !== 'number') {
                throw new Error(results?.[0]?.error || 'Invalid Upstash pipeline response');
            }
            const currentCount = results[0].result;
            const ttlMs = typeof results[2]?.result === 'number' && results[2].result > 0 ? results[2].result : windowMs;
            if (currentCount > maxRequests) {
                return Response.json({
                    error: 'Too many requests. Please wait a moment and try again.'
                }, {
                    status: 429,
                    headers: {
                        'Retry-After': String(Math.ceil(ttlMs / 1000))
                    }
                });
            }
            return null;
        } catch (err) {
            console.error('Shared rate limiter unavailable:', err instanceof Error ? err.message : err);
            if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
            ;
            return checkInMemoryRateLimit(key, maxRequests, windowMs);
        }
    }
    if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
    ;
    return checkInMemoryRateLimit(key, maxRequests, windowMs);
}
function isDemoLoginEnabled() {
    if (process.env.ADMIN_BOOTSTRAP_PASSCODE && process.env.ADMIN_BOOTSTRAP_PASSCODE.trim().length > 0) {
        return false;
    }
    if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
    ;
    return true;
}
}),"[project]/src/server/db.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "prisma",
    ()=>prisma
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__ = __turbopack_context__.i("[externals]/@prisma/client [external] (@prisma/client, cjs, [project]/node_modules/@prisma/client)");
;
const globalForPrisma = globalThis;
const prisma = globalForPrisma.__sisiraPrisma ?? new __TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["PrismaClient"]({
    log: ("TURBOPACK compile-time truthy", 1) ? [
        'error',
        'warn'
    ] : "TURBOPACK unreachable"
});
if ("TURBOPACK compile-time truthy", 1) {
    globalForPrisma.__sisiraPrisma = prisma;
}
}),"[project]/src/server/prismaHelpers.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "createId",
    ()=>createId,
    "generateOrderNumber",
    ()=>generateOrderNumber,
    "handlePrismaError",
    ()=>handlePrismaError,
    "hasConfiguredAdminPasscode",
    ()=>hasConfiguredAdminPasscode
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/node:crypto [external] (node:crypto, cjs)");
var __TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__ = __turbopack_context__.i("[externals]/@prisma/client [external] (@prisma/client, cjs, [project]/node_modules/@prisma/client)");
;
;
function createId(prefix) {
    return `${prefix}-${__TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["default"].randomBytes(5).toString('hex')}`;
}
function generateOrderNumber(existingCount) {
    const year = new Date().getFullYear();
    const seq = 1005 + existingCount;
    const suffix = __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["default"].randomBytes(2).toString('hex').toUpperCase();
    return `STH-${year}-${seq}-${suffix}`;
}
function hasConfiguredAdminPasscode() {
    return Boolean(process.env.ADMIN_BOOTSTRAP_PASSCODE && process.env.ADMIN_BOOTSTRAP_PASSCODE.trim().length > 0);
}
function handlePrismaError(err, fallback = 'Database operation failed.') {
    if (err instanceof __TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["Prisma"].PrismaClientKnownRequestError) {
        if (err.code === 'P2002') {
            return Response.json({
                error: 'A record with this unique identifier already exists.'
            }, {
                status: 409
            });
        }
        if (err.code === 'P2003') {
            return Response.json({
                error: 'Cannot complete operation because referenced records exist or are missing.'
            }, {
                status: 409
            });
        }
        if (err.code === 'P2025') {
            return Response.json({
                error: 'Requested record was not found.'
            }, {
                status: 404
            });
        }
    }
    console.error('Database route error:', err instanceof Error ? err.message : err);
    return Response.json({
        error: fallback
    }, {
        status: 500
    });
}
})]})(),"[externals]/crypto [external] (crypto, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("crypto", () => require("crypto"));

module.exports = mod;
}),"[externals]/next/dist/compiled/@opentelemetry/api [external] (next/dist/compiled/@opentelemetry/api, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/@opentelemetry/api", () => require("next/dist/compiled/@opentelemetry/api"));

module.exports = mod;
}),"[externals]/next/dist/compiled/next-server/app-page-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-page-turbo.runtime.dev.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js"));

module.exports = mod;
}),"[externals]/next/dist/compiled/next-server/app-route-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-route-turbo.runtime.dev.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/work-async-storage.external.js [external] (next/dist/server/app-render/work-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/work-async-storage.external.js", () => require("next/dist/server/app-render/work-async-storage.external.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/work-unit-async-storage.external.js [external] (next/dist/server/app-render/work-unit-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/work-unit-async-storage.external.js", () => require("next/dist/server/app-render/work-unit-async-storage.external.js"));

module.exports = mod;
}),"[externals]/next/dist/server/runtime-reacts.external.js [external] (next/dist/server/runtime-reacts.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/runtime-reacts.external.js", () => require("next/dist/server/runtime-reacts.external.js"));

module.exports = mod;
}),"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

module.exports = mod;
}),"[externals]/node:crypto [external] (node:crypto, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:crypto", () => require("node:crypto"));

module.exports = mod;
}),"[externals]/node:stream [external] (node:stream, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:stream", () => require("node:stream"));

module.exports = mod;
}),"[externals]/path [external] (path, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("path", () => require("path"));

module.exports = mod;
})];

//# sourceMappingURL=%5Broot-of-the-server%5D__0674t8yndn2n-._.js.map