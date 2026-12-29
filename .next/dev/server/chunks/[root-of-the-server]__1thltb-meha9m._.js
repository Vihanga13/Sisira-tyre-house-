module.exports=[(()=>{"use strict";return["[project]/src/app/api/bootstrap/route.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "GET",
    ()=>GET,
    "dynamic",
    ()=>dynamic
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$prismaHelpers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/server/prismaHelpers.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$storefrontQueries$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/server/storefrontQueries.ts [app-route] (ecmascript)");
;
;
const dynamic = 'force-dynamic';
async function GET() {
    try {
        const data = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$storefrontQueries$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getPublicBootstrapData"])();
        return Response.json(data, {
            headers: {
                'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300'
            }
        });
    } catch (err) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$prismaHelpers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["handlePrismaError"])(err, 'Failed to load store bootstrap data.');
    }
}
}),"[project]/src/lib/domain.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "ORDER_STATUS_LABELS",
    ()=>ORDER_STATUS_LABELS,
    "ORDER_TIMELINE_STEPS",
    ()=>ORDER_TIMELINE_STEPS,
    "SRI_LANKA_DISTRICTS",
    ()=>SRI_LANKA_DISTRICTS,
    "calculateDeliveryCharge",
    ()=>calculateDeliveryCharge,
    "calculateOrderTotals",
    ()=>calculateOrderTotals,
    "filterAndSortProducts",
    ()=>filterAndSortProducts,
    "formatLkr",
    ()=>formatLkr,
    "formatTyreSize",
    ()=>formatTyreSize,
    "getAllowedStatusUpdates",
    ()=>getAllowedStatusUpdates,
    "getEffectivePrice",
    ()=>getEffectivePrice,
    "isSafeHttpUrl",
    ()=>isSafeHttpUrl,
    "normalizePhone",
    ()=>normalizePhone
]);
const SRI_LANKA_DISTRICTS = [
    'Colombo',
    'Gampaha',
    'Kalutara',
    'Kandy',
    'Galle',
    'Matara',
    'Kurunegala',
    'Negombo',
    'Ratnapura',
    'Anuradhapura',
    'Jaffna',
    'Badulla',
    'Nuwara Eliya',
    'Kegalle',
    'Matale',
    'Hambantota',
    'Puttalam',
    'Trincomalee',
    'Batticaloa',
    'Ampara',
    'Polonnaruwa',
    'Monaragala',
    'Vavuniya',
    'Mannar',
    'Kilinochchi',
    'Mullaitivu'
];
const ORDER_TIMELINE_STEPS = [
    'ORDER_PLACED',
    'ORDER_CONFIRMED',
    'PROCESSING',
    'READY_FOR_DISPATCH',
    'DISPATCHED',
    'OUT_FOR_DELIVERY',
    'DELIVERED'
];
const ORDER_STATUS_LABELS = {
    ORDER_PLACED: 'Order Placed',
    ORDER_CONFIRMED: 'Order Confirmed',
    PROCESSING: 'Processing',
    READY_FOR_DISPATCH: 'Ready for Dispatch',
    DISPATCHED: 'Dispatched',
    OUT_FOR_DELIVERY: 'Out for Delivery',
    DELIVERED: 'Delivered',
    CANCELLED: 'Cancelled',
    DELIVERY_FAILED: 'Delivery Failed',
    RETURNED: 'Returned'
};
const WESTERN_PROVINCE_DISTRICTS = new Set([
    'colombo',
    'gampaha',
    'kalutara',
    'negombo'
]);
const PROMO_CODES = {
    SISIRA5: {
        percent: 5,
        maxDiscount: 15000
    },
    TYRE10: {
        percent: 10,
        maxDiscount: 25000
    }
};
function formatLkr(amount) {
    const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
    return `LKR ${safe.toLocaleString('en-LK')}`;
}
function formatTyreSize(spec) {
    if (spec.aspectRatio <= 0) {
        return `${spec.width} R${spec.rimDiameter}`;
    }
    return `${spec.width}/${spec.aspectRatio} R${spec.rimDiameter}`;
}
function getEffectivePrice(product) {
    if (typeof product.discountPrice === 'number' && product.discountPrice > 0 && product.discountPrice < product.regularPrice) {
        return product.discountPrice;
    }
    return product.regularPrice;
}
function normalizePhone(phone) {
    const digits = phone.replace(/\D/g, '');
    if (digits.startsWith('94') && digits.length === 11) {
        return `0${digits.slice(2)}`;
    }
    if (digits.length === 9 && digits.startsWith('7')) {
        return `0${digits}`;
    }
    return digits;
}
function calculateDeliveryCharge(district, subtotal, freeDeliveryThreshold = 75000) {
    if (subtotal <= 0) return 0;
    if (subtotal >= freeDeliveryThreshold) return 0;
    const key = district.trim().toLowerCase();
    if (!key) return 1500;
    if (WESTERN_PROVINCE_DISTRICTS.has(key)) {
        return 1200;
    }
    return 2200;
}
function calculateOrderTotals(items, district, promoCode, freeDeliveryThreshold = 75000) {
    let subtotal = 0;
    for (const item of items){
        if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
            throw new Error('Item quantity must be a positive integer.');
        }
        if (!Number.isFinite(item.unitPrice) || item.unitPrice < 0) {
            throw new Error('Item unit price must be a non-negative number.');
        }
        subtotal += item.unitPrice * item.quantity;
    }
    let discount = 0;
    let appliedPromo;
    const cleanPromo = promoCode?.trim().toUpperCase();
    if (cleanPromo && PROMO_CODES[cleanPromo]) {
        const rule = PROMO_CODES[cleanPromo];
        discount = Math.min(Math.round(subtotal * rule.percent / 100), rule.maxDiscount);
        appliedPromo = cleanPromo;
    }
    const discountedSubtotal = Math.max(0, subtotal - discount);
    const deliveryFee = calculateDeliveryCharge(district, discountedSubtotal, freeDeliveryThreshold);
    const total = discountedSubtotal + deliveryFee;
    return {
        subtotal,
        discount,
        deliveryFee,
        total,
        appliedPromo
    };
}
function filterAndSortProducts(products, filters) {
    const searchTerm = filters.search?.trim().toLowerCase() || '';
    const filtered = products.filter((p)=>{
        if (filters.brandId && p.brandId !== filters.brandId) return false;
        if (filters.categoryId && p.categoryId !== filters.categoryId) return false;
        if (typeof filters.width === 'number' && filters.width > 0 && p.spec.width !== filters.width) {
            return false;
        }
        if (typeof filters.aspectRatio === 'number' && filters.aspectRatio > 0 && p.spec.aspectRatio !== filters.aspectRatio) {
            return false;
        }
        if (typeof filters.rimDiameter === 'number' && filters.rimDiameter > 0 && p.spec.rimDiameter !== filters.rimDiameter) {
            return false;
        }
        const effective = getEffectivePrice(p);
        if (typeof filters.minPrice === 'number' && effective < filters.minPrice) return false;
        if (typeof filters.maxPrice === 'number' && effective > filters.maxPrice) return false;
        if (filters.inStockOnly && (!p.available || p.stock <= 0)) return false;
        if (filters.offersOnly && !(p.discountPrice && p.discountPrice < p.regularPrice)) return false;
        if (searchTerm) {
            const sizeStr = formatTyreSize(p.spec).toLowerCase();
            const compactSize = `${p.spec.width}/${p.spec.aspectRatio}r${p.spec.rimDiameter}`;
            const haystack = [
                p.name,
                p.model,
                p.brandName,
                p.categoryName,
                p.sku,
                sizeStr,
                compactSize,
                p.spec.vehicleCompatibility,
                p.spec.tyreType
            ].join(' ').toLowerCase();
            if (!haystack.includes(searchTerm)) return false;
        }
        return true;
    });
    const sorted = [
        ...filtered
    ];
    switch(filters.sortBy){
        case 'price_asc':
            sorted.sort((a, b)=>getEffectivePrice(a) - getEffectivePrice(b));
            break;
        case 'price_desc':
            sorted.sort((a, b)=>getEffectivePrice(b) - getEffectivePrice(a));
            break;
        case 'newest':
            sorted.sort((a, b)=>b.createdAt.localeCompare(a.createdAt));
            break;
        case 'bestsellers':
            sorted.sort((a, b)=>Number(b.bestSeller) - Number(a.bestSeller) || b.reviewCount - a.reviewCount);
            break;
        case 'popular':
        default:
            sorted.sort((a, b)=>b.rating * b.reviewCount - a.rating * a.reviewCount);
            break;
    }
    return sorted;
}
function getAllowedStatusUpdates(current, role) {
    if (role === 'CUSTOMER') return [];
    if (role === 'DELIVERY') {
        const deliveryMap = {
            READY_FOR_DISPATCH: [
                'DISPATCHED',
                'OUT_FOR_DELIVERY'
            ],
            DISPATCHED: [
                'OUT_FOR_DELIVERY',
                'DELIVERED',
                'DELIVERY_FAILED'
            ],
            OUT_FOR_DELIVERY: [
                'DELIVERED',
                'DELIVERY_FAILED'
            ],
            DELIVERY_FAILED: [
                'OUT_FOR_DELIVERY',
                'RETURNED'
            ]
        };
        return deliveryMap[current] ?? [];
    }
    return [
        'ORDER_PLACED',
        'ORDER_CONFIRMED',
        'PROCESSING',
        'READY_FOR_DISPATCH',
        'DISPATCHED',
        'OUT_FOR_DELIVERY',
        'DELIVERED',
        'CANCELLED',
        'DELIVERY_FAILED',
        'RETURNED'
    ].filter((s)=>s !== current);
}
function isSafeHttpUrl(url) {
    if (!url) return false;
    if (url.startsWith('/')) return !url.startsWith('//');
    try {
        const parsed = new URL(url);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch  {
        return false;
    }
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
}),"[project]/src/server/prismaMappers.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "PRISMA_TO_SEASONALITY",
    ()=>PRISMA_TO_SEASONALITY,
    "PRISMA_TO_TYRE_TYPE",
    ()=>PRISMA_TO_TYRE_TYPE,
    "SEASONALITY_TO_PRISMA",
    ()=>SEASONALITY_TO_PRISMA,
    "TYRE_TYPE_TO_PRISMA",
    ()=>TYRE_TYPE_TO_PRISMA,
    "mapAddress",
    ()=>mapAddress,
    "mapAuditLog",
    ()=>mapAuditLog,
    "mapBrand",
    ()=>mapBrand,
    "mapCategory",
    ()=>mapCategory,
    "mapEnquiry",
    ()=>mapEnquiry,
    "mapInventoryTransaction",
    ()=>mapInventoryTransaction,
    "mapNotification",
    ()=>mapNotification,
    "mapOrder",
    ()=>mapOrder,
    "mapPaymentRecord",
    ()=>mapPaymentRecord,
    "mapProduct",
    ()=>mapProduct,
    "mapUser",
    ()=>mapUser,
    "mapWebsiteContent",
    ()=>mapWebsiteContent
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__ = __turbopack_context__.i("[externals]/@prisma/client [external] (@prisma/client, cjs, [project]/node_modules/@prisma/client)");
;
const TYRE_TYPE_TO_PRISMA = {
    Tubeless: __TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["TyreType"].TUBELESS,
    'Tube Type': __TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["TyreType"].TUBE_TYPE,
    'Run Flat': __TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["TyreType"].RUN_FLAT,
    'All-Terrain': __TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["TyreType"].ALL_TERRAIN,
    'Highway Terrain': __TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["TyreType"].HIGHWAY_TERRAIN,
    'Heavy Duty': __TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["TyreType"].HEAVY_DUTY
};
const PRISMA_TO_TYRE_TYPE = {
    [__TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["TyreType"].TUBELESS]: 'Tubeless',
    [__TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["TyreType"].TUBE_TYPE]: 'Tube Type',
    [__TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["TyreType"].RUN_FLAT]: 'Run Flat',
    [__TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["TyreType"].ALL_TERRAIN]: 'All-Terrain',
    [__TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["TyreType"].HIGHWAY_TERRAIN]: 'Highway Terrain',
    [__TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["TyreType"].HEAVY_DUTY]: 'Heavy Duty'
};
const SEASONALITY_TO_PRISMA = {
    'All-Season': __TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["Seasonality"].ALL_SEASON,
    Highway: __TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["Seasonality"].HIGHWAY,
    'All-Terrain': __TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["Seasonality"].ALL_TERRAIN,
    Commercial: __TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["Seasonality"].COMMERCIAL
};
const PRISMA_TO_SEASONALITY = {
    [__TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["Seasonality"].ALL_SEASON]: 'All-Season',
    [__TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["Seasonality"].HIGHWAY]: 'Highway',
    [__TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["Seasonality"].ALL_TERRAIN]: 'All-Terrain',
    [__TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["Seasonality"].COMMERCIAL]: 'Commercial'
};
function mapAddress(a) {
    return {
        id: a.id,
        label: a.label,
        recipientName: a.recipientName,
        phone: a.phone,
        line1: a.line1,
        city: a.city,
        district: a.district,
        postalCode: a.postalCode,
        isDefault: a.isDefault
    };
}
function mapUser(u) {
    return {
        id: u.id,
        email: u.email,
        fullName: u.fullName,
        phone: u.phone,
        role: u.role,
        vehicleInfo: u.vehicleInfo ?? undefined,
        addresses: (u.addresses ?? []).map(mapAddress),
        createdAt: u.createdAt.toISOString(),
        active: u.active
    };
}
function mapBrand(b) {
    return {
        id: b.id,
        name: b.name,
        slug: b.slug,
        country: b.country,
        description: b.description,
        visible: b.visible,
        featured: b.featured
    };
}
function mapCategory(c) {
    return {
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        imageUrl: c.imageUrl,
        visible: c.visible,
        displayOrder: c.displayOrder
    };
}
function mapProduct(p) {
    const spec = p.spec;
    return {
        id: p.id,
        slug: p.slug,
        sku: p.sku,
        name: p.name,
        model: p.model,
        brandId: p.brandId,
        brandName: p.brand.name,
        categoryId: p.categoryId,
        categoryName: p.category.name,
        description: p.description,
        regularPrice: p.regularPrice,
        discountPrice: p.discountPrice ?? undefined,
        stock: p.stock,
        lowStockThreshold: p.lowStockThreshold,
        available: p.available,
        featured: p.featured,
        bestSeller: p.bestSeller,
        images: p.images,
        spec: spec ? {
            width: spec.width,
            aspectRatio: spec.aspectRatio,
            rimDiameter: spec.rimDiameter,
            loadIndex: spec.loadIndex,
            speedRating: spec.speedRating,
            tyreType: PRISMA_TO_TYRE_TYPE[spec.tyreType],
            vehicleCompatibility: spec.vehicleCompatibility,
            seasonality: PRISMA_TO_SEASONALITY[spec.seasonality],
            warrantyMonths: spec.warrantyMonths
        } : {
            width: 0,
            aspectRatio: 0,
            rimDiameter: 0,
            loadIndex: '-',
            speedRating: '-',
            tyreType: 'Tubeless',
            vehicleCompatibility: '',
            seasonality: 'All-Season',
            warrantyMonths: 24
        },
        rating: p.rating,
        reviewCount: p.reviewCount,
        reviews: (p.reviews ?? []).map((r)=>({
                id: r.id,
                authorName: r.authorName,
                rating: r.rating,
                comment: r.comment,
                createdAt: r.createdAt.toISOString()
            })),
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString()
    };
}
function mapOrder(o) {
    const d = o.delivery;
    return {
        id: o.id,
        orderNumber: o.orderNumber,
        userId: o.userId ?? undefined,
        customer: {
            fullName: o.customerFullName,
            email: o.customerEmail,
            phone: o.customerPhone,
            address: o.customerAddress,
            district: o.customerDistrict,
            city: o.customerCity,
            postalCode: o.customerPostalCode,
            instructions: o.customerInstructions ?? undefined
        },
        items: o.items.map((i)=>({
                productId: i.productId ?? i.sku,
                sku: i.sku,
                name: i.name,
                brandName: i.brandName,
                sizeLabel: i.sizeLabel,
                imageUrl: i.imageUrl,
                unitPrice: i.unitPrice,
                quantity: i.quantity,
                lineTotal: i.lineTotal
            })),
        subtotal: o.subtotal,
        discount: o.discount,
        promoCode: o.promoCode ?? undefined,
        deliveryFee: o.deliveryFee,
        total: o.total,
        status: o.status,
        paymentMethod: o.paymentMethod,
        paymentStatus: o.paymentStatus,
        paymentReference: o.paymentReference,
        delivery: d ? {
            driverId: d.driverId ?? undefined,
            driverName: d.driverName ?? undefined,
            driverPhone: d.driverPhone ?? undefined,
            acceptedByDriver: d.acceptedByDriver,
            estimatedDeliveryDate: d.estimatedDeliveryDate ?? undefined,
            deliveryNotes: d.deliveryNotes ?? undefined,
            gpsEnabled: d.gpsEnabled,
            lastLocation: d.lastLat !== null && d.lastLng !== null && d.lastLocationUpdatedAt ? {
                lat: d.lastLat,
                lng: d.lastLng,
                accuracy: d.lastAccuracy ?? undefined,
                updatedAt: d.lastLocationUpdatedAt.toISOString()
            } : undefined
        } : {
            acceptedByDriver: false,
            gpsEnabled: false
        },
        trackingHistory: [
            ...o.trackingHistory
        ].sort((a, b)=>a.timestamp.getTime() - b.timestamp.getTime()).map((ev)=>({
                id: ev.id,
                status: ev.status,
                note: ev.note,
                updatedBy: ev.updatedBy,
                timestamp: ev.timestamp.toISOString()
            })),
        createdAt: o.createdAt.toISOString(),
        updatedAt: o.updatedAt.toISOString()
    };
}
function mapPaymentRecord(p) {
    return {
        id: p.id,
        orderId: p.orderId,
        orderNumber: p.orderNumber,
        customerName: p.customerName,
        amount: p.amount,
        method: p.method,
        status: p.status,
        reference: p.reference,
        gatewayMode: p.gatewayMode,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString()
    };
}
function mapInventoryTransaction(t) {
    return {
        id: t.id,
        productId: t.productId,
        productName: t.productName,
        sku: t.sku,
        delta: t.delta,
        previousStock: t.previousStock,
        newStock: t.newStock,
        reason: t.reason,
        reference: t.reference ?? undefined,
        performedBy: t.performedBy,
        createdAt: t.createdAt.toISOString()
    };
}
function mapEnquiry(e) {
    return {
        id: e.id,
        name: e.name,
        email: e.email,
        phone: e.phone,
        subject: e.subject,
        message: e.message,
        status: e.status,
        createdAt: e.createdAt.toISOString()
    };
}
function mapAuditLog(a) {
    return {
        id: a.id,
        actorId: a.actorId,
        actorName: a.actorName,
        actorRole: a.actorRole,
        action: a.action,
        target: a.target,
        details: a.details,
        timestamp: a.timestamp.toISOString()
    };
}
function mapNotification(n) {
    return {
        id: n.id,
        audience: n.audience,
        recipientId: n.recipientId ?? undefined,
        channel: n.channel,
        title: n.title,
        message: n.message,
        read: n.read,
        createdAt: n.createdAt.toISOString()
    };
}
function mapWebsiteContent(s) {
    return {
        heroHeadline: s.heroHeadline,
        heroSubheadline: s.heroSubheadline,
        promoBannerText: s.promoBannerText,
        promoBannerActive: s.promoBannerActive,
        aboutIntro: s.aboutIntro,
        aboutHistory: s.aboutHistory,
        aboutMission: s.aboutMission,
        aboutVision: s.aboutVision,
        businessAddress: s.businessAddress,
        businessPhone: s.businessPhone,
        businessEmail: s.businessEmail,
        whatsappNumber: s.whatsappNumber,
        openingHours: s.openingHours,
        locationNote: s.locationNote,
        freeDeliveryThreshold: s.freeDeliveryThreshold,
        enablePayHere: s.enablePayHere,
        enableCod: s.enableCod,
        enableBankTransfer: s.enableBankTransfer,
        bankTransferDetails: s.bankTransferDetails,
        testimonials: s.testimonials.map((t)=>({
                id: t.id,
                authorName: t.authorName,
                role: t.role,
                vehicle: t.vehicle,
                quote: t.quote,
                rating: t.rating
            }))
    };
}
}),"[project]/src/server/storefrontQueries.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "getPublicBootstrapData",
    ()=>getPublicBootstrapData,
    "getPublicProductBySlug",
    ()=>getPublicProductBySlug,
    "getPublicProductsPage",
    ()=>getPublicProductsPage
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$domain$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/domain.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/server/db.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$prismaMappers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/server/prismaMappers.ts [app-route] (ecmascript)");
;
;
;
async function getPublicBootstrapData() {
    const [categories, brands, activeProducts, specs, settings] = await Promise.all([
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].category.findMany({
            where: {
                visible: true
            },
            orderBy: {
                displayOrder: 'asc'
            }
        }),
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].brand.findMany({
            where: {
                visible: true
            }
        }),
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].product.findMany({
            where: {
                available: true
            },
            include: {
                brand: true,
                category: true,
                spec: true,
                reviews: true
            },
            orderBy: {
                createdAt: 'desc'
            }
        }),
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].productSpec.findMany({
            select: {
                width: true,
                aspectRatio: true,
                rimDiameter: true
            }
        }),
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].storeSettings.findUnique({
            where: {
                id: 'default'
            },
            include: {
                testimonials: true
            }
        })
    ]);
    const mappedProducts = activeProducts.map(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$prismaMappers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["mapProduct"]);
    const widths = Array.from(new Set(specs.map((s)=>s.width))).sort((a, b)=>a - b);
    const aspectRatios = Array.from(new Set(specs.map((s)=>s.aspectRatio))).sort((a, b)=>a - b);
    const rimDiameters = Array.from(new Set(specs.map((s)=>s.rimDiameter))).sort((a, b)=>a - b);
    return {
        categories: categories.map(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$prismaMappers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["mapCategory"]),
        brands: brands.map(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$prismaMappers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["mapBrand"]),
        featuredProducts: mappedProducts.filter((p)=>p.featured).slice(0, 6),
        bestSellers: mappedProducts.filter((p)=>p.bestSeller).slice(0, 6),
        specialOffers: mappedProducts.filter((p)=>p.discountPrice && p.discountPrice < p.regularPrice).slice(0, 6),
        content: settings ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$prismaMappers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["mapWebsiteContent"])(settings) : null,
        tyreSpecsIndex: {
            widths,
            aspectRatios,
            rimDiameters
        },
        payHereConfigured: Boolean(process.env.PAYHERE_MERCHANT_ID && process.env.PAYHERE_MERCHANT_SECRET)
    };
}
async function getPublicProductsPage(filters) {
    const page = Math.max(1, filters.page ?? 1);
    const pageSize = Math.min(48, Math.max(1, filters.pageSize ?? 12));
    const specWhere = {};
    if (typeof filters.width === 'number' && filters.width > 0) {
        specWhere.width = filters.width;
    }
    if (typeof filters.aspectRatio === 'number' && filters.aspectRatio > 0) {
        specWhere.aspectRatio = filters.aspectRatio;
    }
    if (typeof filters.rimDiameter === 'number' && filters.rimDiameter > 0) {
        specWhere.rimDiameter = filters.rimDiameter;
    }
    const where = {
        ...filters.brandId ? {
            brandId: filters.brandId
        } : {},
        ...filters.categoryId ? {
            categoryId: filters.categoryId
        } : {},
        ...filters.inStockOnly ? {
            available: true,
            stock: {
                gt: 0
            }
        } : {},
        ...filters.offersOnly ? {
            discountPrice: {
                not: null
            }
        } : {},
        ...Object.keys(specWhere).length > 0 ? {
            spec: {
                is: specWhere
            }
        } : {}
    };
    const dbProducts = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].product.findMany({
        where,
        include: {
            brand: true,
            category: true,
            spec: true,
            reviews: true
        }
    });
    const results = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$domain$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["filterAndSortProducts"])(dbProducts.map(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$prismaMappers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["mapProduct"]), filters);
    const total = results.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const start = (page - 1) * pageSize;
    const items = results.slice(start, start + pageSize);
    return {
        items,
        total,
        page,
        pageSize,
        totalPages
    };
}
async function getPublicProductBySlug(slug) {
    const product = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].product.findFirst({
        where: {
            OR: [
                {
                    slug
                },
                {
                    id: slug
                }
            ]
        },
        include: {
            brand: true,
            category: true,
            spec: true,
            reviews: true
        }
    });
    if (!product) return null;
    const rimDiameter = product.spec?.rimDiameter;
    const relatedDb = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].product.findMany({
        where: {
            id: {
                not: product.id
            },
            available: true,
            OR: [
                {
                    categoryId: product.categoryId
                },
                ...typeof rimDiameter === 'number' ? [
                    {
                        spec: {
                            rimDiameter
                        }
                    }
                ] : []
            ]
        },
        include: {
            brand: true,
            category: true,
            spec: true,
            reviews: true
        },
        take: 4
    });
    return {
        product: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$prismaMappers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["mapProduct"])(product),
        related: relatedDb.map(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$prismaMappers$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["mapProduct"])
    };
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

//# sourceMappingURL=%5Broot-of-the-server%5D__1thltb-meha9m._.js.map