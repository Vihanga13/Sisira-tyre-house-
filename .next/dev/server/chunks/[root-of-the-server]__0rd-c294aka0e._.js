module.exports=[(()=>{"use strict";return["[project]/src/app/api/bootstrap/route.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "GET",
    ()=>GET,
    "dynamic",
    ()=>dynamic
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$store$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/server/store.ts [app-route] (ecmascript)");
;
const dynamic = 'force-dynamic';
async function GET() {
    const store = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$store$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["loadStore"])();
    const visibleCategories = store.categories.filter((c)=>c.visible).sort((a, b)=>a.displayOrder - b.displayOrder);
    const visibleBrands = store.brands.filter((b)=>b.visible);
    const activeProducts = store.products.filter((p)=>p.available);
    const widths = Array.from(new Set(store.products.map((p)=>p.spec.width))).sort((a, b)=>a - b);
    const aspectRatios = Array.from(new Set(store.products.map((p)=>p.spec.aspectRatio))).sort((a, b)=>a - b);
    const rimDiameters = Array.from(new Set(store.products.map((p)=>p.spec.rimDiameter))).sort((a, b)=>a - b);
    return Response.json({
        categories: visibleCategories,
        brands: visibleBrands,
        featuredProducts: activeProducts.filter((p)=>p.featured).slice(0, 6),
        bestSellers: activeProducts.filter((p)=>p.bestSeller).slice(0, 6),
        specialOffers: activeProducts.filter((p)=>p.discountPrice && p.discountPrice < p.regularPrice).slice(0, 6),
        content: store.websiteContent,
        tyreSpecsIndex: {
            widths,
            aspectRatios,
            rimDiameters
        },
        payHereConfigured: Boolean(process.env.PAYHERE_MERCHANT_ID && process.env.PAYHERE_MERCHANT_SECRET)
    });
}
}),"[project]/src/server/seedData.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "ASSET_IMAGES",
    ()=>ASSET_IMAGES,
    "createInitialDatabaseState",
    ()=>createInitialDatabaseState
]);
const ASSET_IMAGES = {
    hero: '/assets/images/hero_tyre_banner_1796804205539.jpg',
    car: '/assets/images/tyre_car_sedan_1796804204247.jpg',
    suv: '/assets/images/tyre_suv_allterrain_1796804206806.jpg',
    moto: '/assets/images/tyre_motorcycle_sport_1796804226212.jpg',
    commercial: '/assets/images/tyre_commercial_truck_1796804204946.jpg'
};
function createInitialDatabaseState() {
    const brands = [
        {
            id: 'brand-bridgestone',
            name: 'Bridgestone',
            slug: 'bridgestone',
            country: 'Japan',
            description: 'Global touring, performance, and commercial radial tyres engineered for wet grip and longevity.',
            visible: true,
            featured: true
        },
        {
            id: 'brand-michelin',
            name: 'Michelin',
            slug: 'michelin',
            country: 'France',
            description: 'High-mileage passenger and SUV tyres built for quiet comfort and braking precision.',
            visible: true,
            featured: true
        },
        {
            id: 'brand-dunlop',
            name: 'Dunlop',
            slug: 'dunlop',
            country: 'Japan / UK',
            description: 'Responsive highway and all-terrain tyres popular across Sri Lankan sedans and 4x4 vehicles.',
            visible: true,
            featured: true
        },
        {
            id: 'brand-ceat',
            name: 'CEAT',
            slug: 'ceat',
            country: 'Sri Lanka / India',
            description: 'Dependable everyday value tyres engineered specifically for local road conditions and commercial fleets.',
            visible: true,
            featured: true
        },
        {
            id: 'brand-yokohama',
            name: 'Yokohama',
            slug: 'yokohama',
            country: 'Japan',
            description: 'Fuel-efficient BluEarth and Geolandar series for hybrid cars and crossover SUVs.',
            visible: true,
            featured: true
        },
        {
            id: 'brand-pirelli',
            name: 'Pirelli',
            slug: 'pirelli',
            country: 'Italy',
            description: 'Precision sport and executive touring tyres for European and high-performance vehicles.',
            visible: true,
            featured: true
        }
    ];
    const categories = [
        {
            id: 'cat-car',
            name: 'Car Tyres',
            slug: 'car-tyres',
            description: 'Touring, hybrid, and performance radial tyres for hatchbacks and sedans.',
            imageUrl: ASSET_IMAGES.car,
            visible: true,
            displayOrder: 1
        },
        {
            id: 'cat-suv',
            name: 'SUV Tyres',
            slug: 'suv-tyres',
            description: 'Highway-terrain and rugged all-terrain tyres for SUVs, crossovers, and 4x4 pickups.',
            imageUrl: ASSET_IMAGES.suv,
            visible: true,
            displayOrder: 2
        },
        {
            id: 'cat-van',
            name: 'Van Tyres',
            slug: 'van-tyres',
            description: 'Reinforced 8-ply light-commercial tyres for passenger and delivery vans.',
            imageUrl: ASSET_IMAGES.commercial,
            visible: true,
            displayOrder: 3
        },
        {
            id: 'cat-motorcycle',
            name: 'Motorcycle Tyres',
            slug: 'motorcycle-tyres',
            description: 'High-grip tubeless commuter and sport motorcycle tyres for wet and dry tarmac.',
            imageUrl: ASSET_IMAGES.moto,
            visible: true,
            displayOrder: 4
        },
        {
            id: 'cat-threewheeler',
            name: 'Three-Wheeler Tyres',
            slug: 'three-wheeler-tyres',
            description: 'Heavy-duty nylon and radial tyres designed for daily city mileage.',
            imageUrl: ASSET_IMAGES.moto,
            visible: true,
            displayOrder: 5
        },
        {
            id: 'cat-truck',
            name: 'Truck Tyres',
            slug: 'truck-tyres',
            description: 'All-steel radial tyres for regional haulage and heavy logistics.',
            imageUrl: ASSET_IMAGES.commercial,
            visible: true,
            displayOrder: 6
        },
        {
            id: 'cat-commercial',
            name: 'Commercial Vehicle Tyres',
            slug: 'commercial-vehicle-tyres',
            description: 'Fleet-grade tyres built for maximum load stability and retread durability.',
            imageUrl: ASSET_IMAGES.commercial,
            visible: true,
            displayOrder: 7
        }
    ];
    const products = [
        {
            id: 'prod-01',
            slug: 'bridgestone-turanza-t005a-205-55-r16',
            sku: 'BS-T005A-2055516',
            name: 'Bridgestone Turanza T005A',
            model: 'Turanza T005A',
            brandId: 'brand-bridgestone',
            brandName: 'Bridgestone',
            categoryId: 'cat-car',
            categoryName: 'Car Tyres',
            description: 'Engineered for serene cabin acoustics and confident wet braking on expressways. Variable pitch tread blocks dampen road noise while deep circumferential channels clear monsoon rain swiftly.',
            regularPrice: 38500,
            discountPrice: 34900,
            stock: 22,
            lowStockThreshold: 6,
            available: true,
            featured: true,
            bestSeller: true,
            images: [
                ASSET_IMAGES.car,
                ASSET_IMAGES.hero
            ],
            spec: {
                width: 205,
                aspectRatio: 55,
                rimDiameter: 16,
                loadIndex: '91',
                speedRating: 'V',
                tyreType: 'Tubeless',
                vehicleCompatibility: 'Toyota Corolla, Honda Civic, Mazda 3, Audi A3',
                seasonality: 'All-Season',
                warrantyMonths: 36
            },
            rating: 4.9,
            reviewCount: 48,
            reviews: [
                {
                    id: 'rev-1',
                    authorName: 'Dinesh Jayawardena',
                    rating: 5,
                    comment: 'Noticeably quieter on the Southern Expressway compared to my previous set.',
                    createdAt: '2026-10-14T08:30:00.000Z'
                },
                {
                    id: 'rev-2',
                    authorName: 'Roshani Silva',
                    rating: 5,
                    comment: 'Delivered to Nugegoda the next morning with fresh DOT manufacturing dates.',
                    createdAt: '2026-11-02T11:15:00.000Z'
                }
            ],
            createdAt: '2026-08-12T08:00:00.000Z',
            updatedAt: '2026-11-20T08:00:00.000Z'
        },
        {
            id: 'prod-02',
            slug: 'michelin-primacy-4-205-55-r16',
            sku: 'MC-PR4-2055516',
            name: 'Michelin Primacy 4',
            model: 'Primacy 4',
            brandId: 'brand-michelin',
            brandName: 'Michelin',
            categoryId: 'cat-car',
            categoryName: 'Car Tyres',
            description: 'Built with EverGrip wet-braking architecture that maintains water evacuation performance even as the tread wears down. Ideal for daily executive commuting.',
            regularPrice: 42500,
            discountPrice: 39800,
            stock: 14,
            lowStockThreshold: 5,
            available: true,
            featured: true,
            bestSeller: true,
            images: [
                ASSET_IMAGES.car
            ],
            spec: {
                width: 205,
                aspectRatio: 55,
                rimDiameter: 16,
                loadIndex: '91',
                speedRating: 'W',
                tyreType: 'Tubeless',
                vehicleCompatibility: 'Toyota Prius, Honda Civic, Volkswagen Golf, BMW 1 Series',
                seasonality: 'All-Season',
                warrantyMonths: 48
            },
            rating: 4.9,
            reviewCount: 61,
            reviews: [
                {
                    id: 'rev-3',
                    authorName: 'Asanka Perera',
                    rating: 5,
                    comment: 'Exceptional wet grip in heavy Colombo rain. Worth every rupee.',
                    createdAt: '2026-10-28T09:00:00.000Z'
                }
            ],
            createdAt: '2026-08-15T08:00:00.000Z',
            updatedAt: '2026-11-22T08:00:00.000Z'
        },
        {
            id: 'prod-03',
            slug: 'yokohama-bluearth-es32-195-65-r15',
            sku: 'YK-ES32-1956515',
            name: 'Yokohama BluEarth-Es ES32',
            model: 'BluEarth-Es ES32',
            brandId: 'brand-yokohama',
            brandName: 'Yokohama',
            categoryId: 'cat-car',
            categoryName: 'Car Tyres',
            description: 'NanoBLEND rubber compound balances fuel efficiency, wet traction, and even treadwear for hybrid and compact passenger cars.',
            regularPrice: 28900,
            discountPrice: 26500,
            stock: 28,
            lowStockThreshold: 6,
            available: true,
            featured: true,
            bestSeller: true,
            images: [
                ASSET_IMAGES.car
            ],
            spec: {
                width: 195,
                aspectRatio: 65,
                rimDiameter: 15,
                loadIndex: '91',
                speedRating: 'H',
                tyreType: 'Tubeless',
                vehicleCompatibility: 'Toyota Axio, Toyota Prius, Nissan Tiida, Suzuki Ciaz',
                seasonality: 'All-Season',
                warrantyMonths: 36
            },
            rating: 4.8,
            reviewCount: 37,
            reviews: [],
            createdAt: '2026-09-01T08:00:00.000Z',
            updatedAt: '2026-11-20T08:00:00.000Z'
        },
        {
            id: 'prod-04',
            slug: 'dunlop-grandtrek-at5-265-65-r17',
            sku: 'DL-AT5-2656517',
            name: 'Dunlop Grandtrek AT5',
            model: 'Grandtrek AT5',
            brandId: 'brand-dunlop',
            brandName: 'Dunlop',
            categoryId: 'cat-suv',
            categoryName: 'SUV Tyres',
            description: 'Stone-ejector tread blocks and reinforced sidewall plies deliver calm highway cruising alongside confident traction on gravel and hill-country estates.',
            regularPrice: 59500,
            discountPrice: 54900,
            stock: 12,
            lowStockThreshold: 4,
            available: true,
            featured: true,
            bestSeller: true,
            images: [
                ASSET_IMAGES.suv
            ],
            spec: {
                width: 265,
                aspectRatio: 65,
                rimDiameter: 17,
                loadIndex: '112',
                speedRating: 'T',
                tyreType: 'All-Terrain',
                vehicleCompatibility: 'Toyota Land Cruiser Prado, Toyota Hilux, Mitsubishi Montero Sport',
                seasonality: 'All-Terrain',
                warrantyMonths: 36
            },
            rating: 4.8,
            reviewCount: 29,
            reviews: [],
            createdAt: '2026-09-04T08:00:00.000Z',
            updatedAt: '2026-11-18T08:00:00.000Z'
        },
        {
            id: 'prod-05',
            slug: 'bridgestone-dueler-ht-684-265-60-r18',
            sku: 'BS-D684-2656018',
            name: 'Bridgestone Dueler H/T 684 II',
            model: 'Dueler H/T 684 II',
            brandId: 'brand-bridgestone',
            brandName: 'Bridgestone',
            categoryId: 'cat-suv',
            categoryName: 'SUV Tyres',
            description: 'Original-equipment highway terrain SUV tyre engineered for smooth ride stability and high-speed responsiveness.',
            regularPrice: 66000,
            stock: 8,
            lowStockThreshold: 4,
            available: true,
            featured: false,
            bestSeller: true,
            images: [
                ASSET_IMAGES.suv
            ],
            spec: {
                width: 265,
                aspectRatio: 60,
                rimDiameter: 18,
                loadIndex: '110',
                speedRating: 'H',
                tyreType: 'Highway Terrain',
                vehicleCompatibility: 'Toyota Fortuner, Ford Ranger, Isuzu D-Max, Prado VX',
                seasonality: 'Highway',
                warrantyMonths: 36
            },
            rating: 4.7,
            reviewCount: 21,
            reviews: [],
            createdAt: '2026-09-10T08:00:00.000Z',
            updatedAt: '2026-11-15T08:00:00.000Z'
        },
        {
            id: 'prod-06',
            slug: 'ceat-securadrive-185-65-r15',
            sku: 'CT-SD-1856515',
            name: 'CEAT SecuraDrive',
            model: 'SecuraDrive',
            brandId: 'brand-ceat',
            brandName: 'CEAT',
            categoryId: 'cat-car',
            categoryName: 'Car Tyres',
            description: 'Dependable everyday radial tyre with wide longitudinal grooves and chamfered shoulder blocks for confident braking on city streets.',
            regularPrice: 22800,
            discountPrice: 20900,
            stock: 34,
            lowStockThreshold: 8,
            available: true,
            featured: true,
            bestSeller: true,
            images: [
                ASSET_IMAGES.car
            ],
            spec: {
                width: 185,
                aspectRatio: 65,
                rimDiameter: 15,
                loadIndex: '88',
                speedRating: 'H',
                tyreType: 'Tubeless',
                vehicleCompatibility: 'Toyota Aqua, Honda Fit, Suzuki Swift, Toyota Vitz',
                seasonality: 'All-Season',
                warrantyMonths: 24
            },
            rating: 4.6,
            reviewCount: 54,
            reviews: [],
            createdAt: '2026-09-12T08:00:00.000Z',
            updatedAt: '2026-11-25T08:00:00.000Z'
        },
        {
            id: 'prod-07',
            slug: 'pirelli-cinturato-p7-225-45-r17',
            sku: 'PR-CP7-2254517',
            name: 'Pirelli Cinturato P7',
            model: 'Cinturato P7',
            brandId: 'brand-pirelli',
            brandName: 'Pirelli',
            categoryId: 'cat-car',
            categoryName: 'Car Tyres',
            description: 'High-performance European touring tyre with asymmetric tread design for razor-sharp cornering stability and reduced rolling resistance.',
            regularPrice: 52000,
            discountPrice: 48500,
            stock: 4,
            lowStockThreshold: 5,
            available: true,
            featured: true,
            bestSeller: false,
            images: [
                ASSET_IMAGES.car,
                ASSET_IMAGES.hero
            ],
            spec: {
                width: 225,
                aspectRatio: 45,
                rimDiameter: 17,
                loadIndex: '94',
                speedRating: 'W',
                tyreType: 'Run Flat',
                vehicleCompatibility: 'Mercedes-Benz C-Class, BMW 3 Series, Audi A4, Lexus IS',
                seasonality: 'All-Season',
                warrantyMonths: 36
            },
            rating: 4.9,
            reviewCount: 19,
            reviews: [],
            createdAt: '2026-10-01T08:00:00.000Z',
            updatedAt: '2026-11-24T08:00:00.000Z'
        },
        {
            id: 'prod-08',
            slug: 'yokohama-geolandar-g015-235-55-r18',
            sku: 'YK-G015-2355518',
            name: 'Yokohama Geolandar A/T G015',
            model: 'Geolandar A/T G015',
            brandId: 'brand-yokohama',
            brandName: 'Yokohama',
            categoryId: 'cat-suv',
            categoryName: 'SUV Tyres',
            description: 'Triple-polymer all-terrain compound resists cuts and chips while delivering refined road manners for crossover SUVs.',
            regularPrice: 54500,
            stock: 10,
            lowStockThreshold: 4,
            available: true,
            featured: false,
            bestSeller: false,
            images: [
                ASSET_IMAGES.suv
            ],
            spec: {
                width: 235,
                aspectRatio: 55,
                rimDiameter: 18,
                loadIndex: '104',
                speedRating: 'H',
                tyreType: 'All-Terrain',
                vehicleCompatibility: 'Toyota RAV4, Honda CR-V, Kia Sorento, Mitsubishi Outlander',
                seasonality: 'All-Terrain',
                warrantyMonths: 36
            },
            rating: 4.8,
            reviewCount: 16,
            reviews: [],
            createdAt: '2026-10-05T08:00:00.000Z',
            updatedAt: '2026-11-20T08:00:00.000Z'
        },
        {
            id: 'prod-09',
            slug: 'dunlop-sp-lt30-195-80-r15',
            sku: 'DL-LT30-1958015',
            name: 'Dunlop SP LT30 Commercial Van',
            model: 'SP LT30 8PR',
            brandId: 'brand-dunlop',
            brandName: 'Dunlop',
            categoryId: 'cat-van',
            categoryName: 'Van Tyres',
            description: 'Heavy-duty 8-ply radial built for continuous passenger transport and cargo delivery vans with reinforced carcass durability.',
            regularPrice: 31500,
            discountPrice: 29400,
            stock: 18,
            lowStockThreshold: 6,
            available: true,
            featured: false,
            bestSeller: true,
            images: [
                ASSET_IMAGES.commercial
            ],
            spec: {
                width: 195,
                aspectRatio: 80,
                rimDiameter: 15,
                loadIndex: '107/105',
                speedRating: 'R',
                tyreType: 'Heavy Duty',
                vehicleCompatibility: 'Toyota HiAce KDH, Nissan Caravan, Mitsubishi L300',
                seasonality: 'Commercial',
                warrantyMonths: 24
            },
            rating: 4.8,
            reviewCount: 33,
            reviews: [],
            createdAt: '2026-10-08T08:00:00.000Z',
            updatedAt: '2026-11-22T08:00:00.000Z'
        },
        {
            id: 'prod-10',
            slug: 'michelin-pilot-street-2-140-70-r17',
            sku: 'MC-PS2-1407017',
            name: 'Michelin Pilot Street 2',
            model: 'Pilot Street 2',
            brandId: 'brand-michelin',
            brandName: 'Michelin',
            categoryId: 'cat-motorcycle',
            categoryName: 'Motorcycle Tyres',
            description: 'Progressive lateral grooves inspired by MotoGP wet tyres deliver agile lean stability and high urban mileage for 150cc–300cc motorcycles.',
            regularPrice: 18500,
            discountPrice: 16900,
            stock: 20,
            lowStockThreshold: 5,
            available: true,
            featured: true,
            bestSeller: true,
            images: [
                ASSET_IMAGES.moto
            ],
            spec: {
                width: 140,
                aspectRatio: 70,
                rimDiameter: 17,
                loadIndex: '66',
                speedRating: 'S',
                tyreType: 'Tubeless',
                vehicleCompatibility: 'Yamaha FZ, Honda Hornet, Bajaj Pulsar NS200, KTM Duke',
                seasonality: 'All-Season',
                warrantyMonths: 18
            },
            rating: 4.9,
            reviewCount: 44,
            reviews: [],
            createdAt: '2026-10-12T08:00:00.000Z',
            updatedAt: '2026-11-26T08:00:00.000Z'
        },
        {
            id: 'prod-11',
            slug: 'ceat-zoom-plus-100-90-r17',
            sku: 'CT-ZP-1009017',
            name: 'CEAT Zoom Plus Tubeless',
            model: 'Zoom Plus',
            brandId: 'brand-ceat',
            brandName: 'CEAT',
            categoryId: 'cat-motorcycle',
            categoryName: 'Motorcycle Tyres',
            description: 'Directional zig-zag centre groove enhances straight-line control and wet cornering grip for daily commuter motorcycles.',
            regularPrice: 11200,
            stock: 30,
            lowStockThreshold: 6,
            available: true,
            featured: false,
            bestSeller: false,
            images: [
                ASSET_IMAGES.moto
            ],
            spec: {
                width: 100,
                aspectRatio: 90,
                rimDiameter: 17,
                loadIndex: '55',
                speedRating: 'P',
                tyreType: 'Tubeless',
                vehicleCompatibility: 'Honda CB125, Bajaj Pulsar 150, TVS Apache, Hero Hunk',
                seasonality: 'All-Season',
                warrantyMonths: 18
            },
            rating: 4.5,
            reviewCount: 25,
            reviews: [],
            createdAt: '2026-10-14T08:00:00.000Z',
            updatedAt: '2026-11-18T08:00:00.000Z'
        },
        {
            id: 'prod-12',
            slug: 'ceat-anamika-hd-100-80-r8',
            sku: 'CT-3W-4008',
            name: 'CEAT Milaze 3W Heavy Duty (4.00-8)',
            model: 'Milaze 3W 6PR',
            brandId: 'brand-ceat',
            brandName: 'CEAT',
            categoryId: 'cat-threewheeler',
            categoryName: 'Three-Wheeler Tyres',
            description: 'Extra-deep tread compound built for high-kilometre urban three-wheeler fleets with puncture-resistant shoulder ribs.',
            regularPrice: 7800,
            discountPrice: 7250,
            stock: 46,
            lowStockThreshold: 10,
            available: true,
            featured: false,
            bestSeller: true,
            images: [
                ASSET_IMAGES.moto
            ],
            spec: {
                width: 100,
                aspectRatio: 80,
                rimDiameter: 8,
                loadIndex: '71',
                speedRating: 'J',
                tyreType: 'Tube Type',
                vehicleCompatibility: 'Bajaj RE 4S, TVS King, Piaggio Ape Three-Wheelers',
                seasonality: 'Commercial',
                warrantyMonths: 12
            },
            rating: 4.7,
            reviewCount: 52,
            reviews: [],
            createdAt: '2026-10-18T08:00:00.000Z',
            updatedAt: '2026-11-26T08:00:00.000Z'
        },
        {
            id: 'prod-13',
            slug: 'bridgestone-r156-295-80-r22',
            sku: 'BS-R156-2958022',
            name: 'Bridgestone R156 Regional Haul',
            model: 'R156 All-Position',
            brandId: 'brand-bridgestone',
            brandName: 'Bridgestone',
            categoryId: 'cat-truck',
            categoryName: 'Truck Tyres',
            description: 'All-steel radial commercial truck tyre engineered for steer and regional haulage axles with low heat generation and retreadable casing.',
            regularPrice: 128000,
            discountPrice: 121500,
            stock: 3,
            lowStockThreshold: 4,
            available: true,
            featured: false,
            bestSeller: false,
            images: [
                ASSET_IMAGES.commercial
            ],
            spec: {
                width: 295,
                aspectRatio: 80,
                rimDiameter: 22,
                loadIndex: '152/148',
                speedRating: 'M',
                tyreType: 'Heavy Duty',
                vehicleCompatibility: 'Isuzu Giga, Hino 500, Tata Prima, Ashok Leyland Lorries',
                seasonality: 'Commercial',
                warrantyMonths: 24
            },
            rating: 4.8,
            reviewCount: 11,
            reviews: [],
            createdAt: '2026-10-20T08:00:00.000Z',
            updatedAt: '2026-11-20T08:00:00.000Z'
        },
        {
            id: 'prod-14',
            slug: 'dunlop-sp-touring-r1-215-60-r16',
            sku: 'DL-SPR1-2156016',
            name: 'Dunlop SP Touring R1',
            model: 'SP Touring R1',
            brandId: 'brand-dunlop',
            brandName: 'Dunlop',
            categoryId: 'cat-commercial',
            categoryName: 'Commercial Vehicle Tyres',
            description: 'Durable high-mileage touring radial suited for corporate fleet sedans, crossovers, and airport transfer MPVs.',
            regularPrice: 34200,
            stock: 2,
            lowStockThreshold: 5,
            available: true,
            featured: false,
            bestSeller: false,
            images: [
                ASSET_IMAGES.car
            ],
            spec: {
                width: 215,
                aspectRatio: 60,
                rimDiameter: 16,
                loadIndex: '95',
                speedRating: 'H',
                tyreType: 'Tubeless',
                vehicleCompatibility: 'Honda Vezel, Toyota CH-R, Toyota Camry, Nissan X-Trail',
                seasonality: 'Highway',
                warrantyMonths: 36
            },
            rating: 4.7,
            reviewCount: 15,
            reviews: [],
            createdAt: '2026-10-25T08:00:00.000Z',
            updatedAt: '2026-11-25T08:00:00.000Z'
        }
    ];
    const users = [
        {
            id: 'user-admin-1',
            email: 'admin@sisiratyre.example',
            fullName: 'Sisira Store Administrator',
            phone: '0770000001',
            role: 'ADMIN',
            addresses: [],
            createdAt: '2026-08-01T08:00:00.000Z',
            active: true
        },
        {
            id: 'user-driver-1',
            email: 'delivery@sisiratyre.example',
            fullName: 'Nimal Perera',
            phone: '0775551122',
            role: 'DELIVERY',
            addresses: [],
            createdAt: '2026-08-05T08:00:00.000Z',
            active: true
        },
        {
            id: 'user-driver-2',
            email: 'kasun.delivery@sisiratyre.example',
            fullName: 'Kasun Silva',
            phone: '0775553344',
            role: 'DELIVERY',
            addresses: [],
            createdAt: '2026-08-10T08:00:00.000Z',
            active: true
        },
        {
            id: 'user-customer-1',
            email: 'tharindu@example.com',
            fullName: 'Tharindu Fernando',
            phone: '0771234567',
            role: 'CUSTOMER',
            vehicleInfo: 'Toyota Corolla 2019 (205/55 R16)',
            addresses: [
                {
                    id: 'addr-1',
                    label: 'Home',
                    recipientName: 'Tharindu Fernando',
                    phone: '0771234567',
                    line1: '42 Nawala Road, Rajagiriya',
                    city: 'Rajagiriya',
                    district: 'Colombo',
                    postalCode: '10107',
                    isDefault: true
                }
            ],
            createdAt: '2026-09-15T10:00:00.000Z',
            active: true
        }
    ];
    const orders = [
        {
            id: 'ord-1001',
            orderNumber: 'STH-2026-1001',
            userId: 'user-customer-1',
            customer: {
                fullName: 'Tharindu Fernando',
                email: 'tharindu@example.com',
                phone: '0771234567',
                address: '42 Nawala Road, Rajagiriya',
                district: 'Colombo',
                city: 'Rajagiriya',
                postalCode: '10107',
                instructions: 'Call 15 minutes before arrival at the gate.'
            },
            items: [
                {
                    productId: 'prod-01',
                    sku: 'BS-T005A-2055516',
                    name: 'Bridgestone Turanza T005A',
                    brandName: 'Bridgestone',
                    sizeLabel: '205/55 R16',
                    imageUrl: ASSET_IMAGES.car,
                    unitPrice: 34900,
                    quantity: 4,
                    lineTotal: 139600
                }
            ],
            subtotal: 139600,
            discount: 0,
            deliveryFee: 0,
            total: 139600,
            status: 'OUT_FOR_DELIVERY',
            paymentMethod: 'COD',
            paymentStatus: 'PENDING',
            paymentReference: 'COD-2026-1001',
            delivery: {
                driverId: 'user-driver-1',
                driverName: 'Nimal Perera',
                driverPhone: '0775551122',
                acceptedByDriver: true,
                estimatedDeliveryDate: '2026-12-09',
                deliveryNotes: 'Loaded on Western Route Van #02',
                gpsEnabled: false
            },
            trackingHistory: [
                {
                    id: 'trk-1',
                    status: 'ORDER_PLACED',
                    note: 'Order placed online via Sisira Tyre House.',
                    updatedBy: 'System',
                    timestamp: '2026-12-07T09:15:00.000Z'
                },
                {
                    id: 'trk-2',
                    status: 'ORDER_CONFIRMED',
                    note: 'Tyre size & DOT batch confirmed by store desk.',
                    updatedBy: 'Sisira Store Administrator',
                    timestamp: '2026-12-07T10:05:00.000Z'
                },
                {
                    id: 'trk-3',
                    status: 'PROCESSING',
                    note: '4x Bridgestone Turanza T005A inspected and tagged.',
                    updatedBy: 'Sisira Store Administrator',
                    timestamp: '2026-12-07T13:20:00.000Z'
                },
                {
                    id: 'trk-4',
                    status: 'READY_FOR_DISPATCH',
                    note: 'Staged at dispatch bay for Colombo route.',
                    updatedBy: 'Sisira Store Administrator',
                    timestamp: '2026-12-08T08:10:00.000Z'
                },
                {
                    id: 'trk-5',
                    status: 'DISPATCHED',
                    note: 'Handed over to delivery rider Nimal Perera.',
                    updatedBy: 'Nimal Perera',
                    timestamp: '2026-12-08T14:00:00.000Z'
                },
                {
                    id: 'trk-6',
                    status: 'OUT_FOR_DELIVERY',
                    note: 'En route to Rajagiriya delivery address.',
                    updatedBy: 'Nimal Perera',
                    timestamp: '2026-12-09T07:45:00.000Z'
                }
            ],
            createdAt: '2026-12-07T09:15:00.000Z',
            updatedAt: '2026-12-09T07:45:00.000Z'
        },
        {
            id: 'ord-1002',
            orderNumber: 'STH-2026-1002',
            userId: 'user-customer-1',
            customer: {
                fullName: 'Dilshan Wickramasinghe',
                email: 'dilshan.w@example.com',
                phone: '0719876543',
                address: '18 Peradeniya Road',
                district: 'Kandy',
                city: 'Kandy',
                postalCode: '20000'
            },
            items: [
                {
                    productId: 'prod-04',
                    sku: 'DL-AT5-2656517',
                    name: 'Dunlop Grandtrek AT5',
                    brandName: 'Dunlop',
                    sizeLabel: '265/65 R17',
                    imageUrl: ASSET_IMAGES.suv,
                    unitPrice: 54900,
                    quantity: 4,
                    lineTotal: 219600
                }
            ],
            subtotal: 219600,
            discount: 10980,
            promoCode: 'SISIRA5',
            deliveryFee: 0,
            total: 208620,
            status: 'DELIVERED',
            paymentMethod: 'BANK_TRANSFER',
            paymentStatus: 'PAID',
            paymentReference: 'BT-2026-88412',
            delivery: {
                driverId: 'user-driver-2',
                driverName: 'Kasun Silva',
                driverPhone: '0775553344',
                acceptedByDriver: true,
                estimatedDeliveryDate: '2026-12-05',
                deliveryNotes: 'Signed by recipient at garage.',
                gpsEnabled: false
            },
            trackingHistory: [
                {
                    id: 'trk-21',
                    status: 'ORDER_PLACED',
                    note: 'Order placed online.',
                    updatedBy: 'System',
                    timestamp: '2026-12-02T08:00:00.000Z'
                },
                {
                    id: 'trk-22',
                    status: 'ORDER_CONFIRMED',
                    note: 'Bank transfer slip verified.',
                    updatedBy: 'Sisira Store Administrator',
                    timestamp: '2026-12-02T11:30:00.000Z'
                },
                {
                    id: 'trk-23',
                    status: 'DISPATCHED',
                    note: 'Dispatched via Central Province delivery van.',
                    updatedBy: 'Kasun Silva',
                    timestamp: '2026-12-04T06:30:00.000Z'
                },
                {
                    id: 'trk-24',
                    status: 'DELIVERED',
                    note: 'Delivered in good condition and signed.',
                    updatedBy: 'Kasun Silva',
                    timestamp: '2026-12-05T13:15:00.000Z'
                }
            ],
            createdAt: '2026-12-02T08:00:00.000Z',
            updatedAt: '2026-12-05T13:15:00.000Z'
        },
        {
            id: 'ord-1003',
            orderNumber: 'STH-2026-1003',
            customer: {
                fullName: 'Malith Bandara',
                email: 'malith.b@example.com',
                phone: '0764422110',
                address: '105 Negombo Road, Wattala',
                district: 'Gampaha',
                city: 'Wattala',
                postalCode: '11300'
            },
            items: [
                {
                    productId: 'prod-10',
                    sku: 'MC-PS2-1407017',
                    name: 'Michelin Pilot Street 2',
                    brandName: 'Michelin',
                    sizeLabel: '140/70 R17',
                    imageUrl: ASSET_IMAGES.moto,
                    unitPrice: 16900,
                    quantity: 2,
                    lineTotal: 33800
                }
            ],
            subtotal: 33800,
            discount: 0,
            deliveryFee: 1200,
            total: 35000,
            status: 'READY_FOR_DISPATCH',
            paymentMethod: 'COD',
            paymentStatus: 'PENDING',
            paymentReference: 'COD-2026-1003',
            delivery: {
                driverId: 'user-driver-1',
                driverName: 'Nimal Perera',
                driverPhone: '0775551122',
                acceptedByDriver: false,
                estimatedDeliveryDate: '2026-12-10',
                gpsEnabled: false
            },
            trackingHistory: [
                {
                    id: 'trk-31',
                    status: 'ORDER_PLACED',
                    note: 'Order submitted by guest customer.',
                    updatedBy: 'System',
                    timestamp: '2026-12-08T10:15:00.000Z'
                },
                {
                    id: 'trk-32',
                    status: 'ORDER_CONFIRMED',
                    note: 'Confirmed phone number and delivery window.',
                    updatedBy: 'Sisira Store Administrator',
                    timestamp: '2026-12-08T11:00:00.000Z'
                },
                {
                    id: 'trk-33',
                    status: 'READY_FOR_DISPATCH',
                    note: 'Assigned to Nimal Perera for Gampaha drop.',
                    updatedBy: 'Sisira Store Administrator',
                    timestamp: '2026-12-08T15:40:00.000Z'
                }
            ],
            createdAt: '2026-12-08T10:15:00.000Z',
            updatedAt: '2026-12-08T15:40:00.000Z'
        },
        {
            id: 'ord-1004',
            orderNumber: 'STH-2026-1004',
            customer: {
                fullName: 'Chamara Gunasekara',
                email: 'chamara.g@example.com',
                phone: '0778899001',
                address: '77 Galle Road, Moratuwa',
                district: 'Colombo',
                city: 'Moratuwa',
                postalCode: '10400'
            },
            items: [
                {
                    productId: 'prod-03',
                    sku: 'YK-ES32-1956515',
                    name: 'Yokohama BluEarth-Es ES32',
                    brandName: 'Yokohama',
                    sizeLabel: '195/65 R15',
                    imageUrl: ASSET_IMAGES.car,
                    unitPrice: 26500,
                    quantity: 2,
                    lineTotal: 53000
                }
            ],
            subtotal: 53000,
            discount: 0,
            deliveryFee: 1200,
            total: 54200,
            status: 'ORDER_PLACED',
            paymentMethod: 'PAYHERE',
            paymentStatus: 'PENDING',
            paymentReference: 'PH-2026-1004',
            delivery: {
                acceptedByDriver: false,
                gpsEnabled: false
            },
            trackingHistory: [
                {
                    id: 'trk-41',
                    status: 'ORDER_PLACED',
                    note: 'Order placed; awaiting payment confirmation.',
                    updatedBy: 'System',
                    timestamp: '2026-12-09T06:20:00.000Z'
                }
            ],
            createdAt: '2026-12-09T06:20:00.000Z',
            updatedAt: '2026-12-09T06:20:00.000Z'
        }
    ];
    const payments = orders.map((order)=>({
            id: `pay-${order.id}`,
            orderId: order.id,
            orderNumber: order.orderNumber,
            customerName: order.customer.fullName,
            amount: order.total,
            method: order.paymentMethod,
            status: order.paymentStatus,
            reference: order.paymentReference,
            gatewayMode: order.paymentMethod === 'PAYHERE' ? 'SANDBOX' : 'OFFLINE',
            createdAt: order.createdAt,
            updatedAt: order.updatedAt
        }));
    const inventoryTransactions = [
        {
            id: 'inv-1',
            productId: 'prod-01',
            productName: 'Bridgestone Turanza T005A',
            sku: 'BS-T005A-2055516',
            delta: -4,
            previousStock: 26,
            newStock: 22,
            reason: 'ORDER_RESERVED',
            reference: 'STH-2026-1001',
            performedBy: 'System',
            createdAt: '2026-12-07T09:15:00.000Z'
        },
        {
            id: 'inv-2',
            productId: 'prod-04',
            productName: 'Dunlop Grandtrek AT5',
            sku: 'DL-AT5-2656517',
            delta: -4,
            previousStock: 16,
            newStock: 12,
            reason: 'ORDER_RESERVED',
            reference: 'STH-2026-1002',
            performedBy: 'System',
            createdAt: '2026-12-02T08:00:00.000Z'
        },
        {
            id: 'inv-3',
            productId: 'prod-06',
            productName: 'CEAT SecuraDrive',
            sku: 'CT-SD-1856515',
            delta: 20,
            previousStock: 14,
            newStock: 34,
            reason: 'RESTOCK',
            reference: 'PO-2026-412',
            performedBy: 'Sisira Store Administrator',
            createdAt: '2026-11-28T09:30:00.000Z'
        }
    ];
    const enquiries = [
        {
            id: 'enq-1',
            name: 'Nuwan Pradeep',
            email: 'nuwan.p@example.com',
            phone: '0773344556',
            subject: 'Bulk quote for 12 commercial van tyres',
            message: 'Looking for 195/80 R15 8PR tyres for our company fleet. Please share fleet pricing and delivery lead time.',
            status: 'NEW',
            createdAt: '2026-12-08T11:45:00.000Z'
        }
    ];
    const websiteContent = {
        heroHeadline: 'Find the Perfect Tyres for Every Journey.',
        heroSubheadline: 'Discover quality tyres, trusted brands, and reliable service at Sisira Tyre House. Shop online and get your tyres delivered to your doorstep.',
        promoBannerText: 'Free islandwide delivery on orders over LKR 75,000 · Use code SISIRA5 for 5% off.',
        promoBannerActive: true,
        aboutIntro: 'Sisira Tyre House is a trusted Sri Lankan tyre retail and distribution specialist serving everyday motorists, SUV drivers, motorcycle riders, and commercial fleet operators with genuine manufacturer stock and transparent LKR pricing.',
        aboutHistory: 'Starting from our flagship showroom on High Level Road, Nugegoda, Sisira Tyre House expanded into an islandwide online tyre store with dedicated dispatch vans, precision Tyre Finder sizing tools, and real-time order tracking across all 25 districts.',
        aboutMission: 'To make finding, buying, and receiving the right tyres effortless through honest guidance, genuine manufacturer stock, and dependable doorstep delivery.',
        aboutVision: 'To be Sri Lanka’s most trusted online tyre partner for safety-first motorists and commercial fleets.',
        businessAddress: 'No. 248 High Level Road, Nugegoda, Colombo, Sri Lanka',
        businessPhone: '+94 11 285 4321',
        businessEmail: 'sales@sisiratyrehouse.lk',
        whatsappNumber: '94771234567',
        openingHours: 'Monday – Saturday: 8:30 AM – 6:30 PM | Sunday: 9:00 AM – 2:00 PM',
        locationNote: 'Main showroom & dispatch hub on High Level Road, Nugegoda with on-site parking and fitting bay.',
        freeDeliveryThreshold: 75000,
        enablePayHere: true,
        enableCod: true,
        enableBankTransfer: true,
        bankTransferDetails: 'Commercial Bank of Ceylon (Nugegoda Branch) · Account Name: Sisira Tyre House (Pvt) Ltd · Account No: 1000-4528-9102 · Reference: Your Order Number.',
        testimonials: [
            {
                id: 'test-1',
                authorName: 'Dinesh Jayawardena',
                role: 'Fleet Coordinator',
                vehicle: 'Toyota Corolla & HiAce Fleet',
                quote: 'We used the Tyre Finder to match exact load ratings for our vans and tracked every dispatch online without a single follow-up phone call.',
                rating: 5
            },
            {
                id: 'test-2',
                authorName: 'Roshani Silva',
                role: 'Daily Commuter',
                vehicle: 'Honda Civic 2020',
                quote: 'Clear LKR pricing with zero hidden fitting surprises, fresh Bridgestone stock, and next-day doorstep delivery right to Rajagiriya.',
                rating: 5
            },
            {
                id: 'test-3',
                authorName: 'Dilshan Wickramasinghe',
                role: 'Plantation Manager',
                vehicle: 'Toyota Land Cruiser Prado',
                quote: 'Finding genuine 265/65 R17 all-terrain tyres delivered all the way to Kandy with status updates at each step made the process seamless.',
                rating: 5
            }
        ]
    };
    const auditLogs = [
        {
            id: 'aud-1',
            actorId: 'user-admin-1',
            actorName: 'Sisira Store Administrator',
            actorRole: 'ADMIN',
            action: 'ORDER_STATUS_UPDATED',
            target: 'STH-2026-1001',
            details: 'Assigned delivery driver Nimal Perera and moved to READY_FOR_DISPATCH.',
            timestamp: '2026-12-08T08:10:00.000Z'
        }
    ];
    const notifications = [
        {
            id: 'not-1',
            audience: 'ADMIN',
            channel: 'IN_APP',
            title: 'Low stock alert: Bridgestone R156',
            message: 'Stock level is 3 units (threshold: 4). Restock recommended.',
            read: false,
            createdAt: '2026-12-08T16:00:00.000Z'
        },
        {
            id: 'not-2',
            audience: 'ADMIN',
            channel: 'IN_APP',
            title: 'New order STH-2026-1004 received',
            message: 'Chamara Gunasekara placed an order for LKR 54,200.',
            read: false,
            createdAt: '2026-12-09T06:20:00.000Z'
        }
    ];
    return {
        staffClaimed: false,
        users,
        brands,
        categories,
        products,
        orders,
        payments,
        inventoryTransactions,
        enquiries,
        websiteContent,
        auditLogs,
        notifications
    };
}
}),"[project]/src/server/store.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "appendAuditLog",
    ()=>appendAuditLog,
    "appendNotification",
    ()=>appendNotification,
    "createId",
    ()=>createId,
    "findUserById",
    ()=>findUserById,
    "findUserByRole",
    ()=>findUserByRole,
    "generateOrderNumber",
    ()=>generateOrderNumber,
    "hasConfiguredAdminPasscode",
    ()=>hasConfiguredAdminPasscode,
    "isStaffSetupRequired",
    ()=>isStaffSetupRequired,
    "loadStore",
    ()=>loadStore,
    "saveStore",
    ()=>saveStore,
    "toPublicUser",
    ()=>toPublicUser
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$fs__$5b$external$5d$__$28$node$3a$fs$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/node:fs [external] (node:fs, cjs)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$path__$5b$external$5d$__$28$node$3a$path$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/node:path [external] (node:path, cjs)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/node:crypto [external] (node:crypto, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$seedData$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/server/seedData.ts [app-route] (ecmascript)");
;
;
;
;
const DATA_DIR = __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$path__$5b$external$5d$__$28$node$3a$path$2c$__cjs$29$__["default"].resolve(process.cwd(), 'data');
const DATA_FILE = __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$path__$5b$external$5d$__$28$node$3a$path$2c$__cjs$29$__["default"].join(DATA_DIR, 'store.json');
const globalForStore = globalThis;
function ensureDataDir() {
    if (!__TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$fs__$5b$external$5d$__$28$node$3a$fs$2c$__cjs$29$__["default"].existsSync(DATA_DIR)) {
        __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$fs__$5b$external$5d$__$28$node$3a$fs$2c$__cjs$29$__["default"].mkdirSync(DATA_DIR, {
            recursive: true
        });
    }
}
function loadStore() {
    if (globalForStore.__sisiraStoreState) return globalForStore.__sisiraStoreState;
    ensureDataDir();
    if (__TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$fs__$5b$external$5d$__$28$node$3a$fs$2c$__cjs$29$__["default"].existsSync(DATA_FILE)) {
        try {
            const raw = __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$fs__$5b$external$5d$__$28$node$3a$fs$2c$__cjs$29$__["default"].readFileSync(DATA_FILE, 'utf8');
            const parsed = JSON.parse(raw);
            if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.orders)) {
                globalForStore.__sisiraStoreState = parsed;
                return globalForStore.__sisiraStoreState;
            }
        } catch (err) {
            console.error('Failed to parse persisted store.json, re-initializing seed data:', err);
        }
    }
    const initial = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$server$2f$seedData$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createInitialDatabaseState"])();
    globalForStore.__sisiraStoreState = initial;
    saveStore(initial);
    return initial;
}
function saveStore(state) {
    globalForStore.__sisiraStoreState = state;
    ensureDataDir();
    const tmpFile = `${DATA_FILE}.${__TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["default"].randomBytes(4).toString('hex')}.tmp`;
    __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$fs__$5b$external$5d$__$28$node$3a$fs$2c$__cjs$29$__["default"].writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
    __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$fs__$5b$external$5d$__$28$node$3a$fs$2c$__cjs$29$__["default"].renameSync(tmpFile, DATA_FILE);
}
function toPublicUser(user) {
    const { passwordHash: _omit, ...rest } = user;
    return rest;
}
function appendAuditLog(state, entry) {
    state.auditLogs.unshift({
        ...entry,
        id: `aud-${__TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["default"].randomBytes(4).toString('hex')}`,
        timestamp: new Date().toISOString()
    });
    if (state.auditLogs.length > 200) {
        state.auditLogs.length = 200;
    }
}
function appendNotification(state, entry) {
    state.notifications.unshift({
        ...entry,
        id: `not-${__TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["default"].randomBytes(4).toString('hex')}`,
        read: false,
        createdAt: new Date().toISOString()
    });
    if (state.notifications.length > 200) {
        state.notifications.length = 200;
    }
}
function generateOrderNumber(existingCount) {
    const year = new Date().getFullYear();
    const seq = 1005 + existingCount;
    const suffix = __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["default"].randomBytes(2).toString('hex').toUpperCase();
    return `STH-${year}-${seq}-${suffix}`;
}
function createId(prefix) {
    return `${prefix}-${__TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["default"].randomBytes(5).toString('hex')}`;
}
function hasConfiguredAdminPasscode() {
    return Boolean(process.env.ADMIN_BOOTSTRAP_PASSCODE && process.env.ADMIN_BOOTSTRAP_PASSCODE.trim().length > 0);
}
function isStaffSetupRequired(state) {
    if (hasConfiguredAdminPasscode()) return false;
    return !state.staffClaimed;
}
function findUserById(state, id) {
    return state.users.find((u)=>u.id === id);
}
function findUserByRole(state, role) {
    return state.users.find((u)=>u.role === role);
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
}),"[externals]/node:fs [external] (node:fs, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:fs", () => require("node:fs"));

module.exports = mod;
}),"[externals]/node:path [external] (node:path, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:path", () => require("node:path"));

module.exports = mod;
}),"[externals]/node:stream [external] (node:stream, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:stream", () => require("node:stream"));

module.exports = mod;
}),"[externals]/path [external] (path, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("path", () => require("path"));

module.exports = mod;
})];

//# sourceMappingURL=%5Broot-of-the-server%5D__0rd-c294aka0e._.js.map